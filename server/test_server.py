import datetime
import json
import tempfile
import threading
import unittest
import urllib.request
import urllib.error
import uuid
from pathlib import Path
from http.server import ThreadingHTTPServer
from server import Store, RateLimiter, handler, json_data

class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.store=Store(Path(self.tmp.name)/"db.sqlite")
        self.http=ThreadingHTTPServer(("127.0.0.1",0),handler(self.store,RateLimiter(limit=20)))
        self.thread=threading.Thread(target=self.http.serve_forever,daemon=True);self.thread.start()
        self.base=f"http://127.0.0.1:{self.http.server_port}"
    def tearDown(self):
        self.http.shutdown();self.http.server_close();self.tmp.cleanup()
    def call(self,path,body=None):
        req=urllib.request.Request(self.base+path,data=None if body is None else json.dumps(body).encode(),
              headers={"Content-Type":"application/json"} if body is not None else {})
        try:
            with urllib.request.urlopen(req,timeout=3) as r:return r.status,json.load(r)
        except urllib.error.HTTPError as e:return e.code,json.load(e)
    def test_empty_and_real_aggregate(self):
        code,b=self.call("/v1/global");self.assertEqual((code,b["submissions"],b["meanDisappointmentPercent"]),(200,0,None))
        e1=str(uuid.uuid4()); e2=str(uuid.uuid4())
        self.assertEqual(self.call("/v1/challenge",{"eventId":e1,"scoreBasisPoints":10000})[0],201)
        self.assertEqual(self.call("/v1/challenge",{"eventId":e2,"scoreBasisPoints":2500})[0],201)
        code,b=self.call("/v1/global");self.assertEqual((b["submissions"],b["meanDisappointmentPercent"],b["totalDisappointmentPoints"]),(2,62.5,125))
        self.assertEqual(Store(self.store.path).stats(),b)
    def test_retry_idempotency_and_conflict(self):
        e={"eventId":str(uuid.uuid4()),"scoreBasisPoints":6500}
        self.assertEqual(self.call("/v1/challenge",e)[0],201)
        code,b=self.call("/v1/challenge",e);self.assertEqual((code,b["status"],b["submissions"]),(200,"duplicate",1))
        e["scoreBasisPoints"]=500;self.assertEqual(self.call("/v1/challenge",e)[0],409)
        self.assertEqual(self.store.stats()["meanDisappointmentPercent"],65)
    def test_reject_invalid_or_extra_data(self):
        eid=str(uuid.uuid4())
        for score in [-1,10001,True,1.5,"10000"]:
            self.assertEqual(self.call("/v1/challenge",{"eventId":eid,"scoreBasisPoints":score})[0],400)
        self.assertEqual(self.call("/v1/challenge",{"eventId":eid,"scoreBasisPoints":12,"ingredients":["egg"]})[0],400)
        self.assertEqual(self.store.stats()["submissions"],0)
    def test_trend_is_real_bounded_and_suppresses_low_samples(self):
        today=datetime.datetime.now(datetime.timezone.utc).date()
        prior=(today-datetime.timedelta(days=1)).isoformat()
        old=(today-datetime.timedelta(days=7)).isoformat()
        current=today.isoformat()
        for day,scores in [(prior,[10000,5000,5000,0,10000]),(current,[10000]),(old,[8000]*5)]:
            for score in scores:
                event_id=str(uuid.uuid4())
                self.assertEqual(self.store.add(event_id,score),"accepted")
                with self.store.connect() as db:
                    db.execute("UPDATE events SET created=? WHERE id=?",(day+"T12:00:00+00:00",event_id))
        code,b=self.call("/v1/global")
        self.assertEqual(code,200)
        self.assertEqual(len(b["trend"]),7)
        by_day={r["day"]:r for r in b["trend"]}
        self.assertEqual(by_day[prior],{"day":prior,"submissions":5,"meanDisappointmentPercent":60.0})
        self.assertEqual(by_day[current],{"day":current,"submissions":None,"meanDisappointmentPercent":None})
        self.assertNotIn(old,by_day)
        self.assertEqual(list(by_day),sorted(by_day))
        self.assertEqual(set(by_day[current]),{"day","submissions","meanDisappointmentPercent"})
        self.assertEqual(b["submissions"],11)
    def test_location_fields_are_not_accepted(self):
        self.assertEqual(self.call("/v1/challenge",{"eventId":str(uuid.uuid4()),"scoreBasisPoints":9000,"country":"CN"})[0],400)
    def test_rate_limit(self):
        limiter=RateLimiter(limit=2,global_limit=3)
        self.assertTrue(limiter.allow("a"));self.assertTrue(limiter.allow("a"));self.assertFalse(limiter.allow("a"))
        self.assertTrue(limiter.allow("b"));self.assertFalse(limiter.allow("c"))
if __name__=="__main__":unittest.main()
