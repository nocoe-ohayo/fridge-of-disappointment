(function(root){
'use strict';
const key='fridge.christmasTurkey.v1';
function season(date=new Date()){
 if(!(date instanceof Date)||!Number.isFinite(date.getTime()))return null;
 const year=date.getFullYear();
 return year>=2026&&year<=9999&&date.getMonth()===11&&(date.getDate()===24||date.getDate()===25)?year:null;
}
function copy(locale='en'){
 if(locale==='zh-Hant'||locale==='yue')return {title:'聖誕火雞',greeting:'聖誕快樂！這隻火雞不是食材。',unlocked:'已解鎖 · 聖誕訪客'};
 if(locale.startsWith('zh'))return {title:'圣诞火鸡',greeting:'圣诞快乐！这只火鸡不是食材。',unlocked:'已解锁 · 圣诞访客'};
 if(locale.startsWith('ja'))return {title:'クリスマスの七面鳥',greeting:'メリークリスマス！この七面鳥は食材ではありません。',unlocked:'解除済み · クリスマスの来客'};
 if(locale.startsWith('ko'))return {title:'크리스마스 칠면조',greeting:'메리 크리스마스! 이 칠면조는 식재료가 아닙니다.',unlocked:'해금 · 크리스마스 손님'};
 return {title:'Christmas Turkey',greeting:'Merry Christmas! This turkey is not an ingredient.',unlocked:'Unlocked · Christmas visitor'};
}
function createStore(storage){
 let year=null;
 try{const v=JSON.parse(storage?.getItem(key)||'null');if(Number.isInteger(v)&&v>=2000&&v<=9999)year=v;}catch{}
 return Object.freeze({earned:()=>year, claim(date=new Date()){
  const current=season(date);if(current===null||(year!==null&&current<=year))return false;
  year=current;try{storage?.setItem(key,JSON.stringify(year));}catch{}return true;
 },state(date=new Date(),locale='en'){return {year:season(date),earned:year,...copy(locale)};}});
}
let browserStorage;try{browserStorage=root.localStorage;}catch{}
const api=Object.freeze({season,copy,createStore,store:createStore(browserStorage)});
if(typeof module==='object'&&module.exports)module.exports=api;else root.FridgeHoliday=api;
})(globalThis);
