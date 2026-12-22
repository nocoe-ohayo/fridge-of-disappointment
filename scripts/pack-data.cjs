'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),input=fs.readFileSync(path.join(root,'dist','data.js'));
const data=JSON.parse(input.toString('utf8').replace(/^globalThis\.FR_DATA\s*=\s*/,'').replace(/;\s*$/,''));
if(!data.recipes?.length||!data.catalog?.length)throw Error('Invalid dataset');
fs.mkdirSync(path.join(root,'data'),{recursive:true});
fs.writeFileSync(path.join(root,'data','catalog.js.gz'),zlib.gzipSync(input,{level:9}));
fs.writeFileSync(path.join(root,'data','catalog.sha256.json'),JSON.stringify({sha256:crypto.createHash('sha256').update(input).digest('hex'),recipes:data.recipes.length,catalog:data.catalog.length})+'\n');
