"""Validate generated recipe data, source coverage, and backward compatibility."""
import collections,json,pathlib,sys,hashlib
p=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "dist/data.js")
d=json.loads(p.read_text().strip().removeprefix("globalThis.FR_DATA = ").removesuffix(";"))
rows=d["recipes"]; catalog=d["catalog"]; ci={i["id"]:i for i in catalog}
assert len(ci)==len(catalog)
assert len(rows)==len({r["id"] for r in rows})
assert len(rows)>=1000
assert set(r["category"] for r in rows)<=set(("main","soup","dessert","snack","breakfast","bread","side","salad","sauce","drink"))
counts=collections.Counter()
for r in rows:
    assert r["name"] and r["country"] and isinstance(r["minutes"],int) and r["minutes"]>=0
    assert r["ingredients"] and r["measurements"] and r["steps"]
    ids=[i["id"] for i in r["ingredients"]]; assert len(set(ids))==len(ids)
    assert all(i in ci for i in ids)
    assert set(ids)=={i["id"] for i in r["measurements"]}
    assert all(i["name"] for i in r["measurements"])
    for i in r["measurements"]:
        for k in ("quantity","unit","note","raw"):
            assert k not in i or isinstance(i[k],str)
    for s in r["steps"]:
        assert s["text"] and ("minutes" not in s or isinstance(s["minutes"],int))
    assert "servings" not in r or isinstance(r["servings"],str)
    assert r["source"]["license"]=="CC BY-SA 4.0"
    assert all(r["source"].get(k) for k in ("name","url","licenseUrl","attribution"))
    counts.update(ids)
assert all(i["count"]==counts[i["id"]] for i in catalog)
if len(sys.argv)>2:
    old=json.loads(pathlib.Path(sys.argv[2]).read_text().strip().removeprefix("globalThis.FR_DATA = ").removesuffix(";"))
    assert len(old["recipes"])==501
    assert set(i["id"] for i in old["catalog"])<=set(ci)
    for a,b in zip(rows,old["recipes"]):
        for k in ("id","name","country","category","minutes","diets"):
            assert a[k]==b[k],(k,a[k],b[k])
        assert [(i["id"],i["name"]) for i in a["ingredients"]]==[(i["id"],i["name"]) for i in b["ingredients"]]
        for k in ("id","name"):
            assert a[k]==b[k]
    for i in old["catalog"]:assert i["name"]==ci[i["id"]]["name"]
nknown=len({r["country"] for r in rows if r["country"]!="Origin unspecified"})
print("Verified",len(rows),"recipes,",len(catalog),"canonical pantry IDs,",nknown,"known country labels,",
      sum(len(r["steps"]) for r in rows),"steps,",sum(len(r["measurements"]) for r in rows),"measurement rows")
print("Source counts:",dict(collections.Counter(r["source"]["name"] for r in rows)))
print("Origin unspecified:",sum(r["country"]=="Origin unspecified" for r in rows))
print("Explicit quantity or to-taste/unit rows:",
      sum(bool(i.get("quantity") or i.get("unit") in ("toTaste","to_taste","pinch")) for r in rows for i in r["measurements"]))
print("Recipes where every ingredient has explicit quantity or to-taste:",
      sum(all(i.get("quantity") or i.get("unit") in ("toTaste","to_taste","pinch") for i in r["measurements"]) for r in rows))
print("Recipes with source-specified duration:",sum(r["minutes"]>0 for r in rows))
print("Recipes with source-specified servings:",sum(bool(r.get("servings")) for r in rows))
print("SHA256:",hashlib.sha256(p.read_bytes()).hexdigest())
