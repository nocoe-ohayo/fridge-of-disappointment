'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const zlib=require('node:zlib');
const root=path.resolve(__dirname,'..');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
function prepareData(){
  const out=path.join(root,'dist','data.js');
  const expected=JSON.parse(fs.readFileSync(path.join(root,'data','catalog.sha256.json'),'utf8')).sha256;
  if(fs.existsSync(out)&&hash(fs.readFileSync(out))===expected) { require('./prepare-content-locales.cjs').prepareContentLocales(); return; }
  const decoded=zlib.gunzipSync(fs.readFileSync(path.join(root,'data','catalog.js.gz')));
  if(hash(decoded)!==expected)throw Error('Recipe dataset checksum mismatch');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  const temporary=out+'.tmp';
  fs.writeFileSync(temporary,decoded);fs.renameSync(temporary,out);
  require('./prepare-content-locales.cjs').prepareContentLocales();
}
module.exports={prepareData};
if(require.main===module)prepareData();
