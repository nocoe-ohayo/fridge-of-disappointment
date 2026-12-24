'use strict';
const {app, Notification, ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const NewYear=require('./dist/newyear.js');
module.exports=function startNewYear(){
 const settings=path.join(app.getPath('userData'),'newyear-notification.json');
 let value={enabled:false,locale:'en',lastYear:0};
 try {const raw=JSON.parse(fs.readFileSync(settings,'utf8'));value={enabled:raw.enabled===true,locale:NewYear.language(raw.locale),lastYear:Number(raw.lastYear)||0}}catch{}
 function save(){fs.writeFileSync(settings+'.tmp',JSON.stringify(value),'utf8');fs.renameSync(settings+'.tmp',settings)}
 function trusted(e){return e.senderFrame&&e.senderFrame===e.sender.mainFrame&&e.senderFrame.url==='fridge://app/index.html'}
 function state(){return {enabled:value.enabled,permission:Notification.isSupported(),exact:false}}
 ipcMain.handle('newyear-state',e=>trusted(e)?state():{enabled:false,permission:false,exact:false});
 ipcMain.handle('newyear-set',(e,enabled,locale)=>{
  if(trusted(e)&&typeof enabled==='boolean'){value.enabled=enabled&&Notification.isSupported();value.locale=NewYear.language(locale);save()}
  return state();
 });
 ipcMain.handle('newyear-locale',(e,locale)=>{if(trusted(e)){value.locale=NewYear.language(locale);save()}return state()});
 const tick=()=>{
  const now=new Date();
  if(!value.enabled||!Notification.isSupported()||!NewYear.due(now,value.lastYear))return;
  const copy=NewYear.copy(value.locale);
  value.lastYear=now.getFullYear();save();
  new Notification({title:copy.title,body:copy.body}).show();
 };
 const timer=setInterval(tick,1000);app.once('before-quit',()=>clearInterval(timer));
 tick();
};
