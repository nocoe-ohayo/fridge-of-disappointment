const {app,BrowserWindow,protocol,net,shell,session}=require('electron');
const fs=require('node:fs');const path=require('node:path');const {pathToFileURL}=require('node:url');
protocol.registerSchemesAsPrivileged([{scheme:'fridge',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
app.setName('Fridge of Disappointment');
const userData=path.join(app.getPath('appData'),'FridgeOfDisappointment');
fs.mkdirSync(userData,{recursive:true}); app.setPath('userData',userData);
const allowed=new Set(['index.html','app.css','app.js','engine.js','data.js','icon.svg']);
const validExternal=url=>{try{const u=new URL(url);return u.protocol==='https:'&&['theunitools.com','creativecommons.org'].includes(u.hostname)}catch{return false}};
function create(){const win=new BrowserWindow({width:1180,height:880,minWidth:375,minHeight:600,title:'Fridge of Disappointment',backgroundColor:'#f6f6f2',autoHideMenuBar:true,show:false,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
win.webContents.setWindowOpenHandler(({url})=>{if(validExternal(url))shell.openExternal(url);return{action:'deny'}});
win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('fridge://app/')){event.preventDefault();if(validExternal(url))shell.openExternal(url)}});
win.once('ready-to-show',()=>win.show());win.loadURL('fridge://app/index.html');
}
app.whenReady().then(()=>{protocol.handle('fridge',request=>{const u=new URL(request.url),name=u.pathname.slice(1);if(u.hostname!=='app'||!allowed.has(name))return new Response('Not found',{status:404});return net.fetch(pathToFileURL(path.join(__dirname,'dist',name)).toString());});
session.defaultSession.setPermissionRequestHandler((_w,_p,callback)=>callback(false));session.defaultSession.setPermissionCheckHandler(()=>false);create();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)create()})});app.on('window-all-closed',()=>app.quit());
