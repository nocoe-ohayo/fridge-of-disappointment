#!/usr/bin/env node
// Merge one or more complete feature dictionaries after native prepare-ios.
'use strict';
const fs=require('node:fs');
const [file,...featureFiles]=process.argv.slice(2);
if(!file || !featureFiles.length)throw Error('Usage: node merge-native-feature-strings.cjs ios/Generated/languages.json feature-strings.json [extra-strings.json]');
const generated=JSON.parse(fs.readFileSync(file,'utf8'));
if(!generated.dictionaries || !Array.isArray(generated.options))throw Error('Invalid iOS languages.json');
let total=0;
for(const featureFile of featureFiles){
  const feature=JSON.parse(fs.readFileSync(featureFile,'utf8'));
  const keys=Object.keys(feature.en||{});
  if(!keys.length)throw Error('Missing English feature dictionary');
  let count=0;const missing=[];
  for(const {id} of generated.options){
    const row=feature[id];
    if(!row){missing.push(id);continue;}
    if(keys.some(key=>typeof row[key]!=='string' || (!row[key].length && id!=='zxx-x-silent')))throw Error('Incomplete feature locale '+id);
    generated.dictionaries[id]={...(generated.dictionaries[id]||{}),...Object.fromEntries(keys.map(key=>[key,row[key]]))};count++;
  }
  if(missing.length)throw Error('Missing locale rows: '+missing.join(','));
  total+=keys.length*count;
}
const temp=file+'.feature-merge.tmp';
fs.writeFileSync(temp,JSON.stringify(generated)+'\n');
fs.renameSync(temp,file);
console.log('Merged '+total+' feature labels across native locale dictionaries.');
