(function(root){
  'use strict';
  // All fridge inventories and checklists are local. The previous pantry is
  // imported exactly once, and the module never sends user data to a server.
  const STORAGE_KEY='fridge.stores.v1';
  const LEGACY_KEY='fridge.pantry.v1';
  const DEFAULT_ID='default';
  const SCHEMA=1;
  const cleanName=value=>typeof value==='string'?Array.from(value.trim()).slice(0,60).join(''):'';

  function createStore(storage){
    let valid=null;
    let state=null;
    let nextId=0;

    function uniqueIds(input){
      const ids=new Set();
      if(input && typeof input!=='string' && typeof input[Symbol.iterator]==='function'){
        for(const id of input){
          if(typeof id==='string' && id.length && (!valid||valid.has(id))) ids.add(id);
        }
      }
      return [...ids];
    }
    function cleanShopping(input){
      if(!Array.isArray(input))return [];
      const rows=new Map();
      for(const row of input){
        if(!row || typeof row!=='object' || !uniqueIds([row.id]).length) continue;
        const old=rows.get(row.id);
        rows.set(row.id,{id:row.id,checked:row.checked===true || old?.checked===true});
      }
      return [...rows.values()];
    }
    function copy(fridge){
      return {id:fridge.id,name:fridge.name,ingredients:[...fridge.ingredients],
        shopping:fridge.shopping.map(row=>({...row}))};
    }
    function read(key){
      try { const raw=storage?.getItem(key);return raw===null||raw===undefined?null:JSON.parse(raw); }
      catch { return null; }
    }
    function write(){
      try { storage?.setItem(STORAGE_KEY,JSON.stringify(state)); }
      catch { /* Unsupported storage: keep current session state usable. */ }
    }
    function initial(legacyIds) {
      const ids=uniqueIds(legacyIds);
      return {schema:SCHEMA,activeId:DEFAULT_ID,fridges:[
        {id:DEFAULT_ID,name:'',ingredients:ids,shopping:[]}
      ]};
    }
    function activeRef(){
      if(!state)throw new Error('FridgeStores.init must be called first');
      return state.fridges.find(f=>f.id===state.activeId);
    }
    function init(legacyIds, validIds){
      // Repeated init in a single app session is harmless; it does not
      // overwrite edits with the original legacy array.
      if(state)return active();
      if(validIds && typeof validIds[Symbol.iterator]==='function')valid=new Set(validIds);
      const legacy=legacyIds===undefined?read(LEGACY_KEY):legacyIds;
      const stored=read(STORAGE_KEY);
      if(stored && stored.schema===SCHEMA && Array.isArray(stored.fridges)){
        const seen=new Set(),fridges=[];
        for(const row of stored.fridges){
          if(!row || typeof row.id!=='string' || !row.id || seen.has(row.id) || !Array.isArray(row.ingredients))continue;
          const name=cleanName(row.name);
          // Empty names are reserved for the default fridge; malformed
          // nondefault names are ignored, not allowed to shadow another ID.
          if(!name && row.id!==DEFAULT_ID)continue;
          seen.add(row.id);
          fridges.push({id:row.id,name,ingredients:uniqueIds(row.ingredients),shopping:cleanShopping(row.shopping)});
        }
        if(fridges.length){
          state={schema:SCHEMA,activeId:fridges.some(f=>f.id===stored.activeId)
            ?stored.activeId:fridges.find(f=>f.id===DEFAULT_ID)?.id||fridges[0].id,fridges};
        }
      }
      // Invalid/corrupt or absent storage falls back to the legacy inventory,
      // never silently throws away a readable legacy pantry.
      if(!state)state=initial(legacy);
      write();
      return active();
    }
    function active(){return copy(activeRef());}
    function list(){if(!state)throw new Error('FridgeStores.init must be called first');return state.fridges.map(copy);}
    function saveActive(ids){activeRef().ingredients=uniqueIds(ids);write();return active();}
    function switchTo(id){
      if(!state.fridges.some(f=>f.id===id))return null;
      state.activeId=id;write();return active();
    }
    function create(name){
      name=cleanName(name);if(!name)return null;
      let id;
      do{
        try{id='fridge-'+root.crypto.randomUUID();}
        catch{id='fridge-'+Date.now().toString(36)+'-'+(++nextId).toString(36);}
      }while(state.fridges.some(f=>f.id===id));
      state.fridges.push({id,name,ingredients:[],shopping:[]});
      state.activeId=id;write();return active();
    }
    function rename(id,name){
      name=cleanName(name);
      const fridge=state.fridges.find(f=>f.id===id);
      if(!name||!fridge)return null;
      fridge.name=name;write();return copy(fridge);
    }
    function remove(id){
      if(state.fridges.length<=1||!state.fridges.some(f=>f.id===id))return false;
      state.fridges=state.fridges.filter(f=>f.id!==id);
      if(state.activeId===id) state.activeId=state.fridges[0].id;
      write();return true;
    }
    function addMissing(ids){
      const fridge=activeRef(),owned=new Set(fridge.ingredients),shopping=new Set(fridge.shopping.map(r=>r.id));
      let count=0;
      for(const id of uniqueIds(ids)){
        if(owned.has(id)||shopping.has(id))continue;
        fridge.shopping.push({id,checked:false});shopping.add(id);count++;
      }
      if(count)write();
      return count;
    }
    function check(id,value=true){
      const row=activeRef().shopping.find(r=>r.id===id);if(!row)return false;
      row.checked=value===true;write();return true;
    }
    function transferChecked(){
      const fridge=activeRef();
      fridge.ingredients=uniqueIds([...fridge.ingredients,...fridge.shopping.filter(r=>r.checked).map(r=>r.id)]);
      fridge.shopping=fridge.shopping.filter(r=>!r.checked);write();
      return [...fridge.ingredients];
    }
    function clearPurchased(){
      const fridge=activeRef();const count=fridge.shopping.filter(r=>r.checked).length;
      if(count){fridge.shopping=fridge.shopping.filter(r=>!r.checked);write();}
      return count;
    }

    return Object.freeze({init,active,list,saveActive,switchTo,create,rename,remove,
      addMissing,check,setChecked:check,uncheck:id=>check(id,false),transferChecked,clearPurchased});
  }

  function displayName(fridge,t){return fridge?.name||t('fridgeDefault');}
  const getName=(ctx,fridge)=>displayName(fridge,ctx.t);
  function element(ctx,tag,text,className){return ctx.el(tag,text,className);}
  function setFocus(node){if(typeof node?.focus==='function')node.focus({preventScroll:true});}
  function focusActive(page){
    const node=page.querySelector('[data-active-fridge="true"]');
    if(node)setFocus(node);
  }
  function accessible(context,key,name){
    const label=(context.accessibleText||context.t)(key);
    return name?label+': '+name:label;
  }
  function createNameForm(ctx,{title,initial='',actionLabel,onSubmit,onCancel}){
    const form=element(ctx,'form',undefined,'fridge-stores-form');
    const label=element(ctx,'label',undefined,'fridge-stores-field');
    label.append(element(ctx,'span',ctx.t('fridgeName')));
    const input=element(ctx,'input',undefined,'fridge-stores-input');
    input.type='text';input.name='fridge-name';input.maxLength=60;input.required=true;
    input.value=initial;input.autocomplete='off';
    input.setAttribute('aria-label',ctx.t('fridgeName'));label.append(input);
    const heading=element(ctx,'h3',title,'fridge-stores-heading');
    const actions=element(ctx,'div',undefined,'fridge-stores-actions');
    // Native submit button gives Enter-key behavior without dismissing the dialog.
    const submit=element(ctx,'button',actionLabel,'primary');
    submit.type='submit';submit.disabled=!input.value.trim();
    const cancel=ctx.button(ctx.t('cancelAction'),'hero-action',onCancel);
    actions.append(submit,cancel);
    form.append(heading,label,actions);
    input.addEventListener('input',()=>{submit.disabled=!input.value.trim();});
    form.addEventListener('submit',event=>{
      event.preventDefault();const name=cleanName(input.value);
      if(name)onSubmit(name);
    });
    return {form,input};
  }

  function makeUI(api){
    function openFridges(ctx){
      const body=ctx.navigate(ctx.t('fridges'));
      const page=element(ctx,'div',undefined,'fridge-stores-page');
      page.dataset.fridgeManager='true';body.append(page);
      function updatePantry(){ctx.onPantryChange(api.active().ingredients);}
      function render({focus=false}={}){
        page.replaceChildren();
        const current=api.active(),fridges=api.list();
        const list=element(ctx,'div',undefined,'preference-group fridge-store-list');
        list.setAttribute('role','list');list.setAttribute('aria-label',ctx.t('fridges'));
        for(const fridge of fridges){
          const row=element(ctx,'div',undefined,'fridge-store-row');
          row.setAttribute('role','listitem');
          const name=getName(ctx,fridge),isActive=fridge.id===current.id;
          const pick=ctx.button('','fridge-store-pick',()=>{
            if(api.switchTo(fridge.id)){updatePantry();render({focus:true});}
          });
          pick.dataset.fridgeId=fridge.id;pick.dataset.activeFridge=String(isActive);
          pick.setAttribute('aria-label',accessible(ctx,'switchFridge',name));
          pick.setAttribute('aria-pressed',String(isActive));
          const label=element(ctx,'div',undefined,'fridge-store-copy');
          label.append(element(ctx,'span',name,'fridge-store-name'),element(ctx,'span',ctx.t('items',{n:fridge.ingredients.length}),'fridge-store-meta'));
          pick.append(label);
          if(isActive){const mark=element(ctx,'span','✓','fridge-store-mark');mark.setAttribute('aria-hidden','true');pick.append(mark);}
          const actions=element(ctx,'div',undefined,'fridge-store-row-actions');
          const renameButton=ctx.button(ctx.t('renameFridge'),'hero-action',()=>{
            const entry=createNameForm(ctx,{
              title:ctx.t('renameFridge'),initial:name,actionLabel:ctx.t('renameFridge'),
              onSubmit:newName=>{if(api.rename(fridge.id,newName)){if(isActive)updatePantry();render({focus:true});}},
              onCancel:()=>render({focus:true})
            });
            page.replaceChildren(entry.form);setFocus(entry.input);
          });
          renameButton.setAttribute('aria-label',accessible(ctx,'renameFridge',name));actions.append(renameButton);
          if(fridges.length>1){
            const removeButton=ctx.button(ctx.t('deleteFridge'),'hero-action fridge-store-danger',()=>{
              const confirm=element(ctx,'div',undefined,'fridge-stores-form');
              const title=element(ctx,'h3',name,'fridge-stores-heading');
              const note=element(ctx,'p',ctx.t('deleteConfirm'),'fridge-store-meta');
              const confirmActions=element(ctx,'div',undefined,'fridge-stores-actions');
              confirmActions.append(
                ctx.button(ctx.t('cancelAction'),'hero-action',()=>render({focus:true})),
                ctx.button(ctx.t('deleteFridge'),'hero-action fridge-store-danger',()=>{
                  if(api.remove(fridge.id)){updatePantry();render({focus:true});}
                })
              );confirm.append(title,note,confirmActions);page.replaceChildren(confirm);
              setFocus(confirmActions.firstElementChild);
            });
            removeButton.setAttribute('aria-label',accessible(ctx,'deleteFridge',name));actions.append(removeButton);
          }
          row.append(pick,actions);list.append(row);
        }
        page.append(list,ctx.button(ctx.t('newFridge'),'primary',()=>{
          const entry=createNameForm(ctx,{
            title:ctx.t('newFridge'),actionLabel:ctx.t('createFridge'),
            onSubmit:name=>{if(api.create(name)){updatePantry();render({focus:true});}},
            onCancel:()=>render({focus:true})
          });
          page.replaceChildren(entry.form);setFocus(entry.input);
        }));
        if(focus)focusActive(page);
      }
      render();return body;
    }

    function openShopping(ctx){
      const body=ctx.navigate(ctx.t('shoppingList'));
      const page=element(ctx,'div',undefined,'fridge-stores-page');
      page.dataset.shoppingList='true';page.tabIndex=-1;body.append(page);
      function render({focus=false}={}){
        const current=api.active();
        page.replaceChildren(element(ctx,'p',getName(ctx,current),'fridge-store-current'));
        if(!current.shopping.length){
          page.append(element(ctx,'p',ctx.t('shoppingEmpty'),'fridge-stores-empty'));if(focus)setFocus(page);return;
        }
        const list=element(ctx,'div',undefined,'preference-group fridge-shopping-list');
        list.setAttribute('role','group');list.setAttribute('aria-label',ctx.t('shoppingList'));
        const actions=element(ctx,'div',undefined,'fridge-stores-actions');
        const transfer=ctx.button(ctx.t('movePurchased'),'primary',()=>{
          const ids=api.transferChecked();ctx.onPantryChange(ids);render({focus:true});
        });
        transfer.dataset.transferPurchased='true';
        const clear=ctx.button(ctx.t('clearPurchased'),'hero-action',()=>{
          api.clearPurchased();render({focus:true});
        });
        clear.dataset.clearPurchased='true';
        function updateActions(){
          const any=api.active().shopping.some(row=>row.checked);
          transfer.disabled=!any;clear.disabled=!any;
        }
        for(const item of current.shopping){
          const label=element(ctx,'label',undefined,'fridge-shopping-row');
          label.dataset.shoppingId=item.id;
          const box=element(ctx,'input',undefined,'fridge-shopping-check');
          box.type='checkbox';box.checked=item.checked;
          const name=String(ctx.ingredientName(item.id)||item.id);
          box.setAttribute('aria-label',accessible(ctx,'purchased',name));
          const title=element(ctx,'span',name,'fridge-shopping-name');
          box.addEventListener('change',()=>{api.check(item.id,box.checked);label.classList.toggle('is-checked',box.checked);updateActions();});
          label.classList.toggle('is-checked',item.checked);
          label.append(box,title);list.append(label);
        }
        actions.append(transfer,clear);page.append(list,actions);updateActions();
        if(focus)setFocus(list.querySelector('input')||page);
      }
      render();return body;
    }
    return {openFridges,openShopping};
  }

  function localStorageOrNull(){try{return root.localStorage;}catch{return null;}}
  const core=createStore(localStorageOrNull());
  const api=Object.freeze({...core,...makeUI(core),displayName,STORAGE_KEY,DEFAULT_ID});
  if(typeof module==='object'&&module.exports){
    module.exports={...api,createStore,makeUI,displayName,STORAGE_KEY,DEFAULT_ID,LEGACY_KEY};
  }
  root.FridgeStores=api;
})(globalThis);
