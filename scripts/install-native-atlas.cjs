#!/usr/bin/env node
// Install the verified local Natural Earth geometry to the Xcode resource bundle.
// Usage: node scripts/install-native-atlas.cjs <repo-root> <geometry-json>
'use strict';
const fs=require('node:fs'),path=require('node:path');
const [root,atlas]=process.argv.slice(2);
if(!root||!atlas)throw Error('Usage: node install-native-atlas.cjs <repo-root> <geometry-json>');
const geometry=JSON.parse(fs.readFileSync(atlas,'utf8'));
if(!Array.isArray(geometry.countries)||geometry.countries.filter(c=>c.recipes).length!==130)throw Error('Unexpected atlas recipe coverage');
const project=path.join(root,'ios','Fridge.xcodeproj','project.pbxproj');
let s=fs.readFileSync(project,'utf8');
const ref='F17D00000000000000000001', build='F17D00000000000000000002';
const already=s.includes(ref)||s.includes(build);
if(already){
  if(!(s.includes('path = "atlas-geometry.json"')&&s.includes(ref)&&s.includes(build)))throw Error('Atlas IDs already used by another resource');
}else{
  const objectMarker='objects = {';
  if(!s.includes(objectMarker))throw Error('Unknown project format');
  s=s.replace(objectMarker,objectMarker+'\n'+ref+' = {isa = PBXFileReference; lastKnownFileType = text.json; path = "atlas-geometry.json"; sourceTree = "<group>"; };\n'+build+' = {isa = PBXBuildFile; fileRef = '+ref+'; };');
  const group=/(000000000000000000000004 = \{isa = PBXGroup; children = \()([^)]*)(\); name = "Generated";)/;
  const resources=/(000000000000000000000009 = \{isa = PBXResourcesBuildPhase; buildActionMask = \d+; files = \()([^)]*)(\);)/;
  if(!group.test(s)||!resources.test(s))throw Error('Unknown Generated group/resource phase; review manually');
  s=s.replace(group,(_,a,b,c)=>a+b.trim()+', '+ref+c).replace(resources,(_,a,b,c)=>a+b.trim()+', '+build+c);
  fs.writeFileSync(project,s);
}
const destination=path.join(root,'ios','Generated','atlas-geometry.json');
fs.mkdirSync(path.dirname(destination),{recursive:true});
if(path.resolve(atlas)!==path.resolve(destination))fs.copyFileSync(atlas,destination);
console.log('Installed local atlas geometry for 130 known recipe origins.');
