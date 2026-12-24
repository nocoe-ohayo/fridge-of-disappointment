'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('FridgeDesktopNewYear',Object.freeze({
 state:()=>ipcRenderer.invoke('newyear-state'),
 set:(enabled,locale)=>ipcRenderer.invoke('newyear-set',enabled,locale),
 locale:(locale)=>ipcRenderer.invoke('newyear-locale',locale)
}));
