"""Import a versioned UniTools World Recipes JSON snapshot into a local JS data asset."""
import argparse,collections,hashlib,json,pathlib
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('--output',type=pathlib.Path,default=pathlib.Path('dist/data.js'));a=p.parse_args()
raw=a.source.read_bytes();d=json.loads(raw);assert d['license']=='CC BY-SA 4.0'
countries={x['code']:x['name']['en'] for x in d['countries']}; counts=collections.Counter(); labels=collections.defaultdict(collections.Counter);rows=[];seen=set()
for item in d['recipes']:
    rid=item['slug']; assert rid not in seen;seen.add(rid)
    ids={}
    for x in item['ingredients']:
        id=x['id']; name=x['name']['en']; low=name.casefold()
        id={'eggs':'egg','tomatoes':'tomato','onions':'onion'}.get(id,id)
        if id in ('pepper','peppers'):
            if 'black pepper' in low: id='black-pepper'
            elif 'white pepper' in low: id='white-pepper'
            elif any(k in low for k in ('bell pepper','sweet pepper')): id='bell-pepper'
        ids.setdefault(id,name);labels[id][name]+=1
    assert ids and all(ids.values())
    counts.update(ids.keys())
    rows.append({'id':rid,'name':item['name']['en'],'country':countries[item['country']],'category':item['category'],'minutes':(item.get('prepMinutes') or 0)+(item.get('cookMinutes') or 0),'diets':item.get('diets',[]),'ingredients':[{'id':id,'name':name} for id,name in ids.items()]})
catalog=[{'id':id,'name':id.replace('-',' ').replace('_',' ').capitalize(),'aliases':sorted(c),'count':counts[id]} for id,c in sorted(labels.items())]
# Prefer human-readable common labels for source-specific IDs.
display={'egg':'Eggs','onion':'Onions','tomato':'Tomatoes','potato':'Potatoes','oil':'Cooking oil','pepper':'Pepper (unspecified)','black-pepper':'Black pepper','white-pepper':'White pepper','bell-pepper':'Bell pepper','potatoes':'Chips','yolks':'Egg yolks','tomatopaste':'Tomato paste','flour':'Wheat flour','chicken':'Chicken','rice':'Rice','garlic':'Garlic','milk':'Milk','butter':'Butter','salt':'Salt','water':'Water','sugar':'Sugar','stock':'Stock'}
for c in catalog:
 c['name']=display.get(c['id'],c['name'] if c['name'].lower() in [s.lower() for s in c['aliases']] else labels[c['id']].most_common(1)[0][0])
data={'source':{'name':d['name'],'version':d['version'],'license':d['license'],'licenseUrl':d['licenseUrl'],'attribution':d['attribution'],'url':d['homepage'],'download':'https://theunitools.com/data/unitools-recipes-v1.json','sha256':hashlib.sha256(raw).hexdigest()},'recipes':rows,'catalog':catalog}
a.output.write_text('globalThis.FR_DATA = '+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n',encoding='utf-8')
print(f"Imported {len(rows)} recipes, {len(catalog)} normalized ingredient IDs, {len(set(x['country'] for x in rows))} countries")
