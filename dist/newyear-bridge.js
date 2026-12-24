(function(root){
'use strict';
let foregroundLast=0;
let port=null, cached={enabled:false,permission:true,exact:false};
const key='fridge.newYear.foreground.v1';
function announce(){root.dispatchEvent(new CustomEvent('fridge-newyear-state'));}
const isAndroid=location.origin==='https://appassets.androidplatform.net';
if(isAndroid){
 root.addEventListener('message',event=>{
  if(event.data!=='fridge-newyear-port-v1'||event.ports.length!==1)return;
  if(port)port.close();port=event.ports[0];
  port.onmessage=e=>{
    try{const state=JSON.parse(e.data);if(typeof state.enabled==='boolean'){cached=state;announce()}}catch{}
  };
  port.postMessage(JSON.stringify({action:'state'}));announce();
 });
}
function browserState(){let enabled=false;try{enabled=localStorage.getItem(key)==='true'}catch{}return {enabled,permission:true,exact:false,platform:'foreground'}}
function state(){return isAndroid?{...cached,platform:'android',ready:!!port}:root.FridgeDesktopNewYear?{...cached,platform:'desktop'}:browserState()}
async function setEnabled(enabled,locale){
 if(isAndroid){if(!port)throw Error('Notification host not ready');port.postMessage(JSON.stringify({action:'set',enabled:!!enabled,locale}));return}
 if(root.FridgeDesktopNewYear){cached=await root.FridgeDesktopNewYear.set(!!enabled,locale);announce();return}
 try{localStorage.setItem(key,String(!!enabled))}catch{}announce();
}
function requestExact(){if(port)port.postMessage(JSON.stringify({action:'exact-settings'}));}
async function updateLocale(locale){
 if(port)port.postMessage(JSON.stringify({action:'locale',locale}));
 else if(root.FridgeDesktopNewYear){cached=await root.FridgeDesktopNewYear.locale(locale);announce()}
}
if(root.FridgeDesktopNewYear){root.FridgeDesktopNewYear.state().then(v=>{cached=v;announce()}).catch(()=>{})}
function foregroundTick(locale){
 if(isAndroid||root.FridgeDesktopNewYear||!browserState().enabled||document.hidden)return null;
 const now=new Date();let last=foregroundLast;try{last=Math.max(last,Number(localStorage.getItem('fridge.newYear.foreground.last.v1'))||0)}catch{}
 if(!root.FridgeNewYear.due(now,last))return null;
 foregroundLast=now.getFullYear();try{localStorage.setItem('fridge.newYear.foreground.last.v1',String(foregroundLast))}catch{}
 return root.FridgeNewYear.copy(locale);
}
root.FridgeNewYearBridge=Object.freeze({state,setEnabled,updateLocale,requestExact,foregroundTick});
})(globalThis);
