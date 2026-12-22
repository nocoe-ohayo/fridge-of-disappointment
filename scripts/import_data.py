"""Build the offline catalog from pinned, attributed CC BY-SA 4.0 snapshots.

Usage:
  python scripts/import_data.py sources/unitools.json --wikibooks-en sources/wikibooks-en.json \
      --corpus sources/open-recipe-corpus --output dist/data.js

The canonical pantry matching IDs and the original UniTools records/order are retained.
This importer never substitutes generated text for source instructions.
"""
import argparse, collections, hashlib, json, pathlib, re, unicodedata, urllib.parse
from difflib import SequenceMatcher

P = argparse.ArgumentParser()
P.add_argument("source", type=pathlib.Path)
P.add_argument("--wikibooks-en", type=pathlib.Path)
P.add_argument("--corpus", type=pathlib.Path)
P.add_argument("--output", type=pathlib.Path, default=pathlib.Path("dist/data.js"))
A = P.parse_args()
LIC = "CC BY-SA 4.0"
LIC_URL = "https://creativecommons.org/licenses/by-sa/4.0/"
UNITOOLS_URL = "https://theunitools.com/data/unitools-recipes-v1.json"
WB_DUMP = "https://huggingface.co/datasets/gossminn/wikibooks-cookbook/resolve/49fb73ea07d2a1380c15197db5589934937457ed/recipes_parsed.mini.json"
CORPUS_URL = "https://github.com/Rippy1911/open-recipe-corpus"
CORPUS_COMMIT = "86102603bac07d79b94bc35cba5b50346798cc09"

def filehash(p): return hashlib.sha256(p.read_bytes()).hexdigest()

def clean(s): return " ".join(str(s or "").split())

def english(v): return clean(v.get("en")) if isinstance(v,dict) else clean(v)

def val(v):
    if v is None or v == "": return None
    return str(v)

def key(s):
    s = unicodedata.normalize("NFKD", clean(s).casefold())
    return " ".join(re.findall(r"[^\W_]+", "".join(c for c in s if not unicodedata.combining(c)), re.UNICODE))

def slug(s): return re.sub(r"[^a-z0-9]+", "-", key(s)).strip("-")

def norm_original(x):
    id=x["id"]; name=x["name"]["en"]; low=name.casefold()
    id={"eggs":"egg","tomatoes":"tomato","onions":"onion"}.get(id,id)
    if id in ("pepper","peppers"):
        if "black pepper" in low: id="black-pepper"
        elif "white pepper" in low: id="white-pepper"
        elif any(k in low for k in ("bell pepper","sweet pepper")): id="bell-pepper"
    return id,name

def measurement(id,name,quantity=None,unit=None,note=None,raw=None):
    d={"id":id,"name":name}
    for k,x in (("quantity",val(quantity)),("unit",val(unit)),("note",val(note)),("raw",val(raw))):
        if x: d[k]=x
    return d

def unique_rows(measures):
    result={}
    for x in measures: result.setdefault(x["id"],{k:v for k,v in x.items() if k!="raw"})
    return list(result.values())

def source_obj(name,url,attribution,**kwargs):
    return {"name":name,"url":url,"license":LIC,"licenseUrl":LIC_URL,"attribution":attribution,**kwargs}

d=json.loads(A.source.read_bytes()); assert d["license"]==LIC
countries={x["code"]:x["name"]["en"] for x in d["countries"]}
rows=[]; ids_seen=set(); labels=collections.defaultdict(collections.Counter); counts=collections.Counter()
source_base=source_obj(d["name"],d["homepage"],d["attribution"],version=d["version"],download=UNITOOLS_URL,sha256=filehash(A.source))
sources=[source_base]

def add(row):
    assert row["id"] not in ids_seen
    ids_seen.add(row["id"]); rows.append(row)
    counts.update(x["id"] for x in row["ingredients"])
    for x in row["measurements"]: labels[x["id"]][x["name"]]+=1

for item in d["recipes"]:
    rid=item["slug"]
    measurements=[]
    for x in item["ingredients"]:
        id,name=norm_original(x)
        measurements.append(measurement(id,name,x.get("quantity"),x.get("unit"),english(x.get("note"))))
    row={"id":rid,"name":item["name"]["en"],"country":countries[item["country"]],
        "category":item["category"],"minutes":(item.get("prepMinutes") or 0)+(item.get("cookMinutes") or 0),
        "diets":item.get("diets",[]),"ingredients":unique_rows(measurements),"measurements":measurements,
        "steps":[{"text":english(s.get("text")),**({"minutes":s["minutes"]} if isinstance(s.get("minutes"),int) else {})} for s in item["steps"]],
        "source":{**source_base,"url":UNITOOLS_URL,"recordId":rid,"changes":"Ingredient identifiers normalized; original English quantities and steps retained."}}
    if val(item.get("baseServings")): row["servings"]=val(item.get("baseServings"))
    add(row)

# Preserve exact existing catalog display labels and common aliases.
display={"egg":"Eggs","onion":"Onions","tomato":"Tomatoes","potato":"Potatoes","oil":"Cooking oil","pepper":"Pepper (unspecified)","black-pepper":"Black pepper","white-pepper":"White pepper","bell-pepper":"Bell pepper","potatoes":"Chips","yolks":"Egg yolks","tomatopaste":"Tomato paste","flour":"Wheat flour","chicken":"Chicken","rice":"Rice","garlic":"Garlic","milk":"Milk","butter":"Butter","salt":"Salt","water":"Water","sugar":"Sugar","stock":"Stock"}
preferred={}
for id,c in labels.items():
    fallback=id.replace("-"," ").replace("_"," ").capitalize()
    preferred[id]=display.get(id,fallback if fallback.lower() in [s.lower() for s in c] else c.most_common(1)[0][0])
existing_ids=set(labels)

# An alias must identify a single ingredient. Prefer known exact IDs and explicit
# ingredient-form equivalences, never guess by fuzzy string similarity.
idx=collections.defaultdict(set)
for id,c in labels.items():
    for name in set(c)|{id,preferred[id]}: idx[key(name)].add(id)
aliases={
    "egg":"egg","eggs":"egg","whole eggs":"egg","whole egg":"egg",
    "onion":"onion","onions":"onion","tomatoes":"tomato","tomato":"tomato",
    "potato":"potato","potatoes":"potato","cooking oil":"oil","vegetable oil":"oil",
    "black pepper":"black-pepper","ground black pepper":"black-pepper",
    "white pepper":"white-pepper","ground white pepper":"white-pepper",
    "bell pepper":"bell-pepper","bell peppers":"bell-pepper","tomato paste":"tomatopaste",
    "scallion":"greenonion","scallions":"greenonion","spring onion":"greenonion","spring onions":"greenonion",
    "plain flour":"flour","all purpose flour":"flour","all purpose wheat flour":"flour",
    "garlic clove":"garlic","garlic cloves":"garlic","cloves garlic":"garlic","clove garlic":"garlic",
    "salt to taste":"salt","granulated sugar":"sugar","white granulated sugar":"sugar",
    "olive oil":"oliveoil","extra virgin olive oil":"oliveoil","light olive oil":"oliveoil",
    "soy sauce":"soysauce","light soy sauce":"soysauce","brown sugar":"brownsugar",
    "white sugar":"sugar","caster sugar":"sugar","icing sugar":"icingsugar","powdered sugar":"icingsugar",
    "confectioners sugar":"icingsugar","confectioner s sugar":"icingsugar",
    "egg yolk":"yolks","egg yolks":"yolks","egg whites":"eggwhite","egg white":"eggwhite",
    "parmesan cheese":"parmesan","parmesan":"parmesan","unsalted butter":"butter","salted butter":"butter",
    "bay leaf":"bayleaf","bay leaves":"bayleaf","curry powder":"currypowder",
    "ground ginger":"gingerpowder","ground cinnamon":"cinnamon","cinnamon powder":"cinnamon",
    "ground paprika":"paprika","red bell pepper":"bell-pepper","red bell peppers":"bell-pepper",
    "green bell pepper":"bell-pepper","green bell peppers":"bell-pepper","yellow bell pepper":"bell-pepper",
    "parsley leaves":"parsley","fresh parsley":"parsley","freshly ground black pepper":"black-pepper",
    "fresh ground black pepper":"black-pepper","freshly ground pepper":"pepper",
    "kosher salt":"salt","table salt":"salt","sea salt":"salt","fine salt":"salt",
    "chicken broth":"chickenstock","chicken stock":"chickenstock","beef broth":"beefstock","beef stock":"beefstock",
    "vegetable broth":"vegstock","vegetable stock":"vegstock",
    "heavy cream":"cream","whipping cream":"cream","double cream":"cream",
    "dried bay leaf":"bayleaf","dried bay leaves":"bayleaf","red onion":"onion","red onions":"onion",
    "white onion":"onion","white onions":"onion","yellow onion":"onion","yellow onions":"onion",
    "white flour":"flour","wheat flour":"flour","milk chocolate":"milkchocolate",
    "fresh lemon juice":"lemon","freshly squeezed lemon juice":"lemon","lemon juice":"lemon",
    "all purpose flour":"flour","self raising flour":"selfraisingflour",
    "baking soda":"soda","bicarbonate of soda":"soda","baking powder":"bakingpowder",
}
aliases={k:v for k,v in aliases.items() if v in existing_ids}

def ingredient_id(name):
    k=key(name)
    if k in aliases: return aliases[k]
    if k in existing_ids: return k
    matches=idx.get(k,set())
    if len(matches)==1:return next(iter(matches))
    # Strip preparation/size adjectives only; retain inherently distinctive
    # ingredient forms such as dried fruit or ground spices unless explicitly
    # mapped to a known old catalog alias.
    simple=re.sub(r"^(?:(?:freshly|fresh|finely|coarsely|roughly|chopped|diced|sliced|minced|grated|crushed|peeled|large sized|small sized|medium sized|large size|medium size|small size|large|small|medium|very ripe|overly ripe|ripe) )+","",k)
    if simple!=k:
        m=idx.get(simple,set())
        if simple in aliases:return aliases[simple]
        if len(m)==1:return next(iter(m))
        if simple in existing_ids:return simple
        compact=simple.replace(" ","")
        if compact in existing_ids:return compact
        # Reuse a previously registered new ingredient with unqualified name.
        if simple in idx and len(idx[simple])==1:return next(iter(idx[simple]))
    compact=k.replace(" ","")
    if compact in existing_ids:return compact
    candidate=slug(simple or k)
    if not candidate: candidate="ingredient-"+hashlib.sha256(name.encode()).hexdigest()[:12]
    if candidate in existing_ids and candidate not in matches:
        candidate="ingredient-"+candidate
    return candidate

def register(row):
    add(row)
    for x in row["measurements"]: idx[key(x["name"])].add(x["id"])

def title_keys(s):
    keys={key(s)}
    p=re.sub(r"\([^)]*\)"," ",s).strip()
    if p: keys.add(key(p))
    keys|={key(p) for p in re.findall(r"\(([^)]+)\)",s) if len(key(p).split())>=2}
    return {x for x in keys if x}

title_index=set()
comparisons=[]
for r in rows:
    title_index|=title_keys(r["name"])
    title_index.add(key(r["id"]))
    t=key(r["name"]); comparisons.append((t,set(t.split()),{x["id"] for x in r["ingredients"]}))

# Treat explicit variant titles as distinct only when their ingredients differ.
def duplicate(name, ingredient_ids):
    if title_keys(name)&title_index: return True
    t=key(name); ts=set(t.split())
    for u,us,other in comparisons:
        if not ts or not us: continue
        if len(ts&us)/len(ts|us)<0.65: continue
        if SequenceMatcher(None,t,u).ratio()<0.90: continue
        if len(ingredient_ids&other)/len(ingredient_ids|other)>=0.80:return True
    return False

def append_if_new(row):
    if duplicate(row["name"],{x["id"] for x in row["ingredients"]}): return False
    register(row); title_index.update(title_keys(row["name"])); t=key(row["name"]); comparisons.append((t,set(t.split()),{x["id"] for x in row["ingredients"]})); return True

# Exclude ingredients/procedures that are not actual cooking recipes, and all
# additional beverages, fermentation or preserves (special food safety methods).
excluded=re.compile(r"\b(?:cannabis|marijuana|magic mushrooms|moonshine|absinthe|cocktail|wine making|homebrew|distillation|beer brewing|raw milk cheese)\b",re.I)

def safe_text(text):
    return bool(text and len(text)<=6000 and not re.search(r"[\u0000-\u0008]",text))

COUNTRY={
    "nigerian":"Nigeria","ethiopian":"Ethiopia","indian":"India","italian":"Italy","thai":"Thailand","japanese":"Japan","spanish":"Spain","filipino":"Philippines","ugandan":"Uganda","french":"France","austrian":"Austria","chinese":"China","mexican":"Mexico","egyptian":"Egypt","colombian":"Colombia","american":"United States","bulgarian":"Bulgaria","indonesian":"Indonesia","vietnamese":"Vietnam","venezuelan":"Venezuela","hungarian":"Hungary","turkish":"Türkiye","rwandan":"Rwanda","albanian":"Albania","moroccan":"Morocco","brazilian":"Brazil","liberian":"Liberia","korean":"South Korea","cameroonian":"Cameroon","romanian":"Romania","peruvian":"Peru","dutch":"Netherlands","maltese":"Malta","gambian":"Gambia","iranian":"Iran","greek":"Greece","israeli":"Israel","jamaican":"Jamaica","czech":"Czech Republic","polish":"Poland","russian":"Russia","german":"Germany","british":"United Kingdom","georgian":"Georgia","ukrainian":"Ukraine"
}
# Prefer existing canonical country spelling.
for k,v in list(COUNTRY.items()):
    if v not in countries.values():
        variants={"Türkiye":"Turkey","Czech Republic":"Czechia","South Korea":"Korea","United States":"USA","United Kingdom":"UK"}
        if variants.get(v) in countries.values():COUNTRY[k]=variants[v]

def origin(category,name):
    ck=key(category).removesuffix(" recipes")
    if ck in COUNTRY:return COUNTRY[ck]
    # Titles such as French fries or American cheese are not evidence of
    # country of origin. Only use the explicit source cuisine category.
    return "Origin unspecified"

def category_for(category):
    c=key(category)
    if any(w in c for w in ("cake","dessert","confection","cookie","pudding","custard","cheesecake","ice cream","meringue","mousse","fudge","sweet pastry")): return "dessert"
    if any(w in c for w in ("soup","broth and stock")):return "soup"
    if "salad dressing" in c or any(w in c for w in ("sauce","dip recipes","condiment","mayonnaise","salsa","chutney")):return "sauce"
    if "salad" in c:return "salad"
    if any(w in c for w in ("bread","flatbread","scone")):return "bread"
    if any(w in c for w in ("breakfast","porridge","pancake","waffle")):return "breakfast"
    if any(w in c for w in ("snack","appetizer","sandwich","fritter")):return "snack"
    if "side dish" in c:return "side"
    return "main"

def parse_minutes(s):
    t=clean(s).lower()
    # Ranges use the source's upper bound. Uninterpretable values stay unknown.
    t=re.sub(r"(\d+)\s*[-–—]\s*(\d+)",r"\2",t)
    if not t or re.search(r"overnight|varies|unknown|days?|weeks?|\bplus\b",t):return 0
    hrs=re.findall(r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b",t)
    mins=re.findall(r"(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|min|m)\b",t)
    return round(sum(float(x)*60 for x in hrs)+sum(float(x) for x in mins))

# Parse conservative leading quantities; keep the unaltered source line even
# when a quantity, packaging notation or preparation detail cannot be resolved.
FRACTIONS="¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞"
NUM=rf"(?:\d+/\d+|\d+(?:\.\d+)?(?:\s+\d+/\d+|\s*[{FRACTIONS}])?|[{FRACTIONS}])"
MEASURE=re.compile(rf"^(?P<q>{NUM}(?:\s*[-–—]\s*{NUM})?)\s*(?P<rest>.*)$")
UNITS=re.compile(r"^(?:(?:heaped|level|scant)\s+)?(fluid ounces?|fl\.?\s*oz\.?|tablespoons?|tbsp\.?|teaspoons?|tsp\.?|kilograms?|kg|millilit(?:er|re)s?|ml|lit(?:er|re)s?|l\b|grams?|g\b|pounds?|lbs?\.?|ounces?|oz\.?|cups?|sticks?|pinch(?:es)?|cloves?|slices?|bunch(?:es)?|cans?|tins?|packages?|packets?|jars?|bottles?|heads?|pieces?|sprigs?|stalks?|drops?|handfuls?|quarts?|pints?|gallons?|ea\.?|each)\s*(?=\s|\(|$)",re.I)
QUAL=re.compile(r"^(?:(?:fresh|freshly|frozen|dried|finely|coarsely|roughly|lightly|well|large|small|medium|very ripe|ripe|grated|chopped|sliced|minced|diced|peeled|crushed)\s+)+",re.I)
def parse_ingredient(line):
    raw=clean(line)
    if len(raw)>400 or not safe_text(raw) or not re.search(r"[A-Za-z]",raw):return None
    if re.match(r"^(?:for the|optional toppings|ingredients|note:|or:|see notes|all ingredients)\b",raw,re.I):return None
    quantity=unit=None; text=raw
    m=MEASURE.match(text)
    if m and m["rest"].strip():
        quantity=m["q"]; text=m["rest"].lstrip()
        u=UNITS.match(text)
        if u:
            unit=u.group(1).strip(); text=text[u.end():].lstrip()
        else: unit="piece"
    text=re.sub(r"^(?:(?:or more|or less|more or less|approximately|about|a good amount|a little|a generous amount|a small amount|a sufficient amount|some)\s+(?:of\s+)?|of\s+)","",text,flags=re.I)
    # Parenthetical details often include alternate measurements or preparation.
    notes=re.findall(r"\(([^()]*)\)",text)
    text=re.sub(r"\([^()]*\)"," ",text)
    text=clean(text)
    if "," in text:
        part,extra=text.split(",",1)
        descriptor_only=bool(re.fullmatch(r"(?:very |extra )?(?:large|small|medium|ripe|overly ripe|fresh|frozen)",part.strip(),re.I))
        if descriptor_only:
            notes.append(part.strip()); text=extra.strip()
        elif part.strip() and re.match(r"^(?:\s*)(?:chopped|diced|sliced|minced|grated|crushed|peeled|washed|juiced|shredded|cut|drained|softened|melted|divided|beaten|smashed|broken|pounded|optional|to taste|for garnish|for serving|plus more|at room temperature|preferably|roughly|finely|coarsely|halved|quartered|seeded|cored|rinsed|trimmed|pitted|sifted|cubed|deseeded|skin removed)\b",extra,re.I):
            text=part; notes.append(extra.strip())
    if re.search(r"\bto taste\b",text,re.I):
        text=re.sub(r"\bto taste\b","",text,flags=re.I).strip()
        if not unit:unit="toTaste"
    # Strip exact trailing prep terms only. Keep other qualifiers in display.
    text=re.sub(r"\b(?:as needed|as desired|for garnish|for serving|optional)\s*$","",text,flags=re.I).strip(" ,-")
    text=clean(text)
    text=re.sub(r"\[\d+\]","",text).strip()
    if not text or not re.search(r"[A-Za-z]",text) or len(text)>95 or re.search(r"^[\d/–—-]",text):return None
    if re.fullmatch(r"(?:large|small|medium|fresh|frozen|ripe|pieces?|cups?|water for|optional|ground|chopped)",text,re.I):return None
    if re.match(r"^(?:or more|or less|and|or|to taste|about|as needed)\b",text,re.I):return None
    # Preserve alternatives literally; no fabricated AND/OR ingredient split.
    return measurement(ingredient_id(text),text,quantity,unit,"; ".join(notes),raw)

skip=collections.Counter(); extra_counts=collections.Counter()
if A.wikibooks_en:
    raw=json.loads(A.wikibooks_en.read_bytes())
    wb_source=source_obj("Wikibooks Cookbook (English)", "https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents",
        "English Wikibooks contributors",version="2024-07-31",snapshot="2024-07-31",download=WB_DUMP,sha256=filehash(A.wikibooks_en),dataset="gossminn/wikibooks-cookbook")
    sources.append(wb_source)
    # Retain only records with a conventional explicit ingredients list and
    # numbered preparation instructions, no drinks/preserving and no special
    # sources requiring unverified canning or fermentation instructions.
    for rec in raw:
        r=rec.get("recipe_data") or {}; name=clean(r.get("title")); inf=r.get("infobox") or {}
        url=r.get("url") or ""
        cc=(inf.get("category") or "").split("Category:")[-1].split("&")[0].replace("_"," ")
        if not name or excluded.search(name) or not url.startswith("https://en.wikibooks.org/wiki/Cookbook:"):skip["source/title"]+=1;continue
        if any(t in key(cc) for t in ("beverage","cocktail","wine recipe","fermented","pickle recipe","preserve","spice mix","marinade")):skip["category"]+=1;continue
        ls=r.get("text_lines") or []
        ing=[clean(x.get("text")) for x in ls if x.get("section")=="Ingredients" and x.get("line_type")=="ul"]
        steps=[clean(x.get("text")) for x in ls if x.get("section") in ("Procedure","Directions","Preparation","Method","Instructions") and x.get("line_type")=="ol"]
        if not (3<=len(ing)<=30 and 2<=len(steps)<=25 and all(safe_text(s) and len(s)>=12 for s in steps)):skip["incomplete"]+=1;continue
        mm=[parse_ingredient(s) for s in ing]
        if not all(mm):skip["ingredient parse"]+=1;continue
        # Most ingredient rows must include a recognizable measure; any unknown
        # amounts remain null and the original written line is always available.
        if sum(bool(x.get("quantity") or x.get("unit")=="toTaste") for x in mm)/len(mm)<.70:skip["insufficient measured ingredients"]+=1;continue
        # Optional or unmeasured items still count as named pantry ingredients
        # (same preexisting ranking semantics), never inferred quantities.
        ri="wikibooks-en-"+hashlib.sha256(url.encode()).hexdigest()[:16]
        hurl=url.replace("/wiki/","/w/index.php?title=")+"&action=history"
        source={"name":wb_source["name"],"url":url,"historyUrl":hurl,"license":LIC,"licenseUrl":LIC_URL,
            "attribution":wb_source["attribution"],"snapshot":"2024-07-31","datasetUrl":"https://huggingface.co/datasets/gossminn/wikibooks-cookbook",
            "changes":"Ingredient fields parsed and pantry IDs normalized; raw ingredient lines and numbered source instructions retained."}
        row={"id":ri,"name":name,"country":origin(cc,name),"category":category_for(cc),"minutes":parse_minutes(inf.get("time")),"diets":[],
            "ingredients":unique_rows(mm),"measurements":mm,"steps":[{"text":s} for s in steps],"source":source}
        if val(inf.get("servings")):row["servings"]=val(inf.get("servings"))
        if inf.get("time"):row["timeLabel"]=clean(inf["time"])
        if append_if_new(row):extra_counts["Wikibooks English"]+=1
        else:skip["duplicate"]+=1

if A.corpus:
    cat_map={"main":"main","soup":"soup","salad":"salad","dessert":"dessert","cake":"dessert","cookie":"dessert","sauce":"sauce","side":"side","snack":"snack","bread":"bread","breakfast":"breakfast"}
    meta_path=A.corpus/"data/recipes.jsonl"; txt_path=A.corpus/"data/text/en.jsonl"
    meta={r["id"]:r for r in map(json.loads,meta_path.open())}
    corpus_source=source_obj("Open recipe corpus (Polish Wikibooks)",CORPUS_URL,"Polish Wikibooks contributors; Open recipe corpus (Airon)",version="0.1.0",revision=CORPUS_COMMIT,sha256=filehash(meta_path),textSha256=filehash(txt_path))
    sources.append(corpus_source)
    for t in map(json.loads,txt_path.open()):
        r=meta[t["id"]]; p=r["provenance"]; name=clean(t.get("name")); kind=r["dish_type"]
        if p.get("source")!="pl-wikibooks" or p.get("license")!="CC-BY-SA-4.0" or kind not in cat_map: skip["corpus source/category"]+=1;continue
        if excluded.search(name) or not name:skip["corpus excluded title"]+=1;continue
        ii=t["ingredients"]; qq=r["ingredients"]; ss=t["steps"]
        if len(ii)!=len(qq) or not (3<=len(ii)<=30) or not (2<=len(ss)<=25) or not all(safe_text(clean(s)) and len(clean(s))>=12 for s in ss):skip["corpus incomplete"]+=1;continue
        mm=[]
        for n,q in zip(ii,qq):
            nm=clean(n.get("name"))
            if not nm or len(nm)>95 or not re.search(r"[A-Za-z]",nm):break
            mm.append(measurement(ingredient_id(nm),nm,q.get("qty"),q.get("unit"),clean(n.get("note"))))
        if len(mm)!=len(ii) or sum(bool(x.get("quantity") or x.get("unit")=="to_taste") for x in mm)/len(mm)<.70:skip["corpus ingredient quality"]+=1;continue
        ri="wikibooks-pl-"+t["id"].split(":")[-1]
        source={"name":corpus_source["name"],"url":p["url"],"historyUrl":p["history_url"],"revision":str(p["revision"]),"license":LIC,"licenseUrl":LIC_URL,
            "attribution":p["attribution"]+"; structured by Open recipe corpus", "datasetUrl":CORPUS_URL,
            "changes":p.get("changes","structured into fields")+"; app ingredient IDs normalized.",
            "machineTranslated":bool(t.get("machine_translated")),"translatedFrom":t.get("translated_from")}
        # Cuisine labels in this source are not verified national origin; map
        # only specific cuisine labels and preserve the source classification.
        row={"id":ri,"name":name,"country":COUNTRY.get(r.get("cuisine"),"Origin unspecified"),"category":cat_map[kind],
            "minutes":sum((r.get("time_min") or {}).get(k) or 0 for k in ("prep","cook")),
            "diets":[x.replace("_","-") for x in r.get("tags",[]) if x in ("vegetarian","vegan","gluten_free","dairy_free")],
            "ingredients":unique_rows(mm),"measurements":mm,"steps":[{"text":clean(s)} for s in ss],"source":source}
        if val(r.get("servings")):row["servings"]=val(r["servings"])
        if append_if_new(row):extra_counts["Wikibooks Polish"]+=1
        else:skip["corpus duplicate"]+=1

catalog=[]
for id,c in sorted(labels.items()):
    fallback=id.replace("-"," ").replace("_"," ").capitalize()
    name=preferred.get(id,c.most_common(1)[0][0])
    catalog.append({"id":id,"name":name,"aliases":sorted(c),"count":counts[id]})
source={**source_base}
if len(sources)>1:
    source.update(name="UniTools World Recipes and Wikibooks Cookbook",version="2.0.0 + Wikibooks snapshots",
        attribution="UniTools — theunitools.com; Wikibooks contributors; Open recipe corpus (where credited)")
data={"source":source,"sources":sources,"recipes":rows,"catalog":catalog}
A.output.parent.mkdir(parents=True,exist_ok=True)
A.output.write_text("globalThis.FR_DATA = "+json.dumps(data,ensure_ascii=False,separators=(",",":"),allow_nan=False).replace("</","<\\/")+";\n",encoding="utf-8")
print("Imported recipes:",len(rows), "catalog:",len(catalog),"countries/regions incl. unspecified:",len(set(r["country"] for r in rows)), "steps:",sum(len(r["steps"]) for r in rows))
print("Source breakdown:",dict(extra_counts),"skipped:",dict(skip))
print("Output bytes:",A.output.stat().st_size)
