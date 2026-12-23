#!/usr/bin/env python3
"""Anonymous, opt-in global challenge score aggregate. Python 3 standard library."""
import datetime
import ipaddress
import json
import os
import sqlite3
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

MAX_BODY = 1024
TREND_DAYS = 7
TREND_MIN_SUBMISSIONS = 5

def now_iso():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")

class Store:
    def __init__(self, path):
        self.path = str(path)
        with self.connect() as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.executescript("""
              CREATE TABLE IF NOT EXISTS events (
                id TEXT PRIMARY KEY, score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 10000),
                created TEXT NOT NULL);
              CREATE TABLE IF NOT EXISTS aggregate (
                singleton INTEGER PRIMARY KEY CHECK(singleton=1),
                count INTEGER NOT NULL, points INTEGER NOT NULL, updated TEXT);
              INSERT OR IGNORE INTO aggregate(singleton,count,points,updated) VALUES(1,0,0,NULL);
              CREATE INDEX IF NOT EXISTS events_created ON events(created);
            """)
    def connect(self):
        db=sqlite3.connect(self.path,timeout=5)
        db.row_factory=sqlite3.Row
        return db
    def stats(self):
        # One read snapshot keeps the headline and trend internally consistent.
        # UTC day aggregates only; do not expose per-event IDs, timestamps or
        # low-sample buckets, which could reveal individual challenge scores.
        today=datetime.datetime.now(datetime.timezone.utc).date()
        start=today-datetime.timedelta(days=TREND_DAYS-1)
        end=today+datetime.timedelta(days=1)
        with self.connect() as db:
            db.execute("BEGIN")
            row=db.execute("SELECT count,points,updated FROM aggregate WHERE singleton=1").fetchone()
            buckets=db.execute("""SELECT substr(created,1,10) day,count(*) n,sum(score) points
                FROM events WHERE created>=? AND created<?
                GROUP BY substr(created,1,10) HAVING count(*)>=?""",
                (start.isoformat(),end.isoformat(),TREND_MIN_SUBMISSIONS)).fetchall()
        permitted={bucket["day"]:bucket for bucket in buckets}
        trend=[]
        for i in range(TREND_DAYS):
            day=(start+datetime.timedelta(days=i)).isoformat()
            bucket=permitted.get(day)
            trend.append({"day":day,
                          "submissions":bucket["n"] if bucket else None,
                          "meanDisappointmentPercent":round(bucket["points"]/(100*bucket["n"]),2) if bucket else None})
        count,points=row["count"],row["points"]
        return {"submissions":count,"meanDisappointmentPercent":round(points/(100*count),2) if count else None,
                "totalDisappointmentPoints":round(points/100,2),"updatedAt":row["updated"],
                "trend":trend}
    def add(self, event_id, score):
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            existing=db.execute("SELECT score FROM events WHERE id=?",(event_id,)).fetchone()
            if existing is not None:
                return "duplicate" if existing["score"] == score else "conflict"
            stamp=now_iso()
            db.execute("INSERT INTO events VALUES(?,?,?)",(event_id,score,stamp))
            db.execute("UPDATE aggregate SET count=count+1, points=points+?, updated=? WHERE singleton=1",(score,stamp))
        return "accepted"

class RateLimiter:
    def __init__(self,limit=12,global_limit=180):
        self.limit=limit; self.global_limit=global_limit;self.entries={};self.lock=threading.Lock();self.minute=-1;self.total=0
    def allow(self, address):
        minute=int(time.monotonic()//60)
        with self.lock:
            if self.minute!=minute:
                self.minute=minute; self.total=0;self.entries.clear()
            n=self.entries.get(address,0)
            if n>=self.limit or self.total>=self.global_limit:return False
            self.entries[address]=n+1;self.total+=1;return True

def json_data(payload):
    if not isinstance(payload,dict) or set(payload)!= {"eventId","scoreBasisPoints"}: raise ValueError
    eid=payload["eventId"]; score=payload["scoreBasisPoints"]
    if not isinstance(eid,str) or len(eid)!=36:raise ValueError
    parsed=uuid.UUID(eid)
    if parsed.version != 4 or str(parsed)!=eid.lower():raise ValueError
    if type(score) is not int or not 0<=score<=10000:raise ValueError
    return str(parsed),score

def handler(store,limiter,trust_proxy=False):
    class Handler(BaseHTTPRequestHandler):
        server_version="FridgeAggregate/1"
        # No raw IP, User-Agent or request content logging.
        def log_message(self,*args): pass
        def setup(self):
            super().setup()
            self.connection.settimeout(10)
        def send_json(self,code,payload):
            body=json.dumps(payload,separators=(",",":"),ensure_ascii=False).encode()
            self.send_response(code);self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Cache-Control","no-store");self.send_header("Access-Control-Allow-Origin","*")
            self.send_header("X-Content-Type-Options","nosniff");self.send_header("Content-Length",str(len(body)));self.end_headers()
            self.wfile.write(body)
        def address(self):
            peer=self.client_address[0]
            if trust_proxy and ipaddress.ip_address(peer).is_loopback:
                try:return str(ipaddress.ip_address(self.headers.get("X-Real-IP","")))
                except ValueError:pass
            return peer
        def do_OPTIONS(self):
            self.send_response(204);self.send_header("Access-Control-Allow-Origin","*")
            self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers","Content-Type")
            self.send_header("Access-Control-Max-Age","600");self.send_header("Content-Length","0");self.end_headers()
        def do_GET(self):
            if self.path=="/healthz":self.send_json(200,{"ok":True})
            elif self.path=="/v1/global":self.send_json(200,store.stats())
            else:self.send_json(404,{"error":"not_found"})
        def do_POST(self):
            if self.path!="/v1/challenge":self.send_json(404,{"error":"not_found"});return
            if not limiter.allow(self.address()):self.send_json(429,{"error":"rate_limited"});return
            if self.headers.get("Content-Type","").split(";")[0].strip().lower()!="application/json":
                self.send_json(415,{"error":"content_type"});return
            try:
                length=int(self.headers.get("Content-Length",""))
                if length<=0 or length>MAX_BODY:self.send_json(413,{"error":"body_size"});return
                payload=json.loads(self.rfile.read(length));eid,score=json_data(payload)
            except (ValueError,UnicodeError,TypeError):
                self.send_json(400,{"error":"invalid_payload"});return
            try:result=store.add(eid,score)
            except sqlite3.Error:self.send_json(503,{"error":"temporarily_unavailable"});return
            if result=="conflict":self.send_json(409,{"error":"event_conflict"});return
            self.send_json(201 if result=="accepted" else 200,{"status":result,**store.stats()})
    return Handler

def main():
    path=Path(os.environ.get("FRIDGE_DB","data/global.sqlite3"));path.parent.mkdir(parents=True,exist_ok=True)
    store=Store(path);limiter=RateLimiter(int(os.environ.get("FRIDGE_RATE_LIMIT","12")),int(os.environ.get("FRIDGE_GLOBAL_RATE_LIMIT","180")))
    host=os.environ.get("FRIDGE_HOST","127.0.0.1");port=int(os.environ.get("FRIDGE_PORT","8787"))
    server=ThreadingHTTPServer((host,port),handler(store,limiter,os.environ.get("FRIDGE_TRUST_PROXY")=="1"))
    print(f"Fridge aggregate listening on {host}:{port}; challenge scores only; no raw request logs.",flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
if __name__=="__main__":main()
