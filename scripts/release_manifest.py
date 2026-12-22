"""Generate a SHA-256 release manifest for manually distributed update artifacts."""
import argparse,hashlib,json,pathlib
p=argparse.ArgumentParser();p.add_argument('--version',required=True);p.add_argument('--version-code',required=True,type=int);p.add_argument('artifacts',nargs='+',type=pathlib.Path);p.add_argument('-o','--output',type=pathlib.Path,default=pathlib.Path('build/release.json'));a=p.parse_args()
m={'version':a.version,'androidVersionCode':a.version_code,'artifacts':[]}
for x in a.artifacts:
 h=hashlib.sha256()
 with x.open('rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
 m['artifacts'].append({'file':x.name,'bytes':x.stat().st_size,'sha256':h.hexdigest()})
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(m,indent=2)+'\n');print(a.output)
