// db.js - IndexedDB wrapper simples
(function(){
  const DB_NAME = 'fleet_mgmt_db_v1';
  const DB_VERSION = 1;
  let db;

  function open(){
    return new Promise((res,rej)=>{
      const rq = indexedDB.open(DB_NAME,DB_VERSION);
      rq.onupgradeneeded = (e)=>{
        db = e.target.result;
        if(!db.objectStoreNames.contains('users')){
          const s = db.createObjectStore('users',{keyPath:'id',autoIncrement:true});
          s.createIndex('username','username',{unique:true});
        }
        if(!db.objectStoreNames.contains('vehicles')){
          const s = db.createObjectStore('vehicles',{keyPath:'id',autoIncrement:true});
          s.createIndex('plate','plate',{unique:false});
        }
        if(!db.objectStoreNames.contains('checklists')){
          db.createObjectStore('checklists',{keyPath:'id',autoIncrement:true});
        }
        if(!db.objectStoreNames.contains('logs')){
          db.createObjectStore('logs',{keyPath:'id',autoIncrement:true});
        }
      };
      rq.onsuccess = (e)=>{ db = e.target.result; seedAdmin().then(()=>res(db)); };
      rq.onerror = (e)=> rej(e.target.error);
    });
  }

  async function seedAdmin(){
    const has = await getByIndex('users','username','admin');
    if(has){return}
    await add('users',{username:'admin',password:'12345',role:'admin',name:'Administrador'});
  }

  function tx(storeNames,mode='readonly'){
    return db.transaction(storeNames,mode);
  }

  function add(storeName,obj){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readwrite');
      const s = t.objectStore(storeName);
      const rq = s.add(obj);
      rq.onsuccess = ()=>res(rq.result);
      rq.onerror = ()=>rej(rq.error);
    });
  }

  function put(storeName,obj){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readwrite');
      const s = t.objectStore(storeName);
      const rq = s.put(obj);
      rq.onsuccess = ()=>res(rq.result);
      rq.onerror = ()=>rej(rq.error);
    });
  }

  function getAll(storeName){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readonly');
      const s = t.objectStore(storeName);
      const rq = s.getAll();
      rq.onsuccess = ()=>res(rq.result);
      rq.onerror = ()=>rej(rq.error);
    });
  }

  function get(storeName,id){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readonly');
      const s = t.objectStore(storeName);
      const rq = s.get(id);
      rq.onsuccess = ()=>res(rq.result);
      rq.onerror = ()=>rej(rq.error);
    });
  }

  function remove(storeName,id){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readwrite');
      const s = t.objectStore(storeName);
      const rq = s.delete(id);
      rq.onsuccess = ()=>res(true);
      rq.onerror = ()=>rej(rq.error);
    });
  }

  function getByIndex(storeName,indexName,value){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readonly');
      const s = t.objectStore(storeName);
      try{
        const idx = s.index(indexName);
        const rq = idx.get(value);
        rq.onsuccess = ()=>res(rq.result);
        rq.onerror = ()=>rej(rq.error);
      }catch(err){res(null)}
    });
  }

  function query(storeName,predicate){
    return new Promise((res,rej)=>{
      const t = tx([storeName],'readonly');
      const s = t.objectStore(storeName);
      const rq = s.openCursor();
      const out = [];
      rq.onsuccess = (e)=>{
        const c = e.target.result;
        if(!c){res(out);return}
        const val = c.value;
        try{ if(predicate(val)) out.push(val); }catch(e){}
        c.continue();
      };
      rq.onerror = ()=>rej(rq.error);
    });
  }

  window.FleetDB = {
    open, add, put, getAll, get, getByIndex, query
  };

  // open on load
  open().catch(e=>console.error('DB open failed',e));
})();
