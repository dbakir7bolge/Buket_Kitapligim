/* Tai_Soft Kitaplığım v3 — GitHub REST API; no external database, no embedded secrets.
   Public data is PUBLIC in a GitHub Pages repo. A fine-grained PAT is held in memory only.
   The only authorization boundary is GitHub's repository Contents:write permission. */
(function(root){
  'use strict';
  const L=root.TaiLogic;
  function inferConfig(config,loc=root.location){
    let owner=String(config?.githubOwner||'').trim();
    let repo=String(config?.githubRepo||'').trim();
    const branch=String(config?.githubBranch||'main').trim();
    const host=(loc?.hostname||'').toLowerCase();
    if(!owner && /^[a-z0-9-]+\.github\.io$/.test(host)) owner=host.split('.')[0];
    if(!repo && owner && host.endsWith('.github.io')){
      const part=(loc?.pathname||'/').split('/').filter(Boolean)[0];
      repo=part||owner+'.github.io';
    }
    const admin=String(config?.githubAdminLogin||owner).trim();
    const valid=/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(owner) && /^[a-z\d_.-]{1,100}$/i.test(repo)
      && /^[a-z\d_.\/-]{1,180}$/i.test(branch) && /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(admin)
      && !branch.includes('..') && !branch.startsWith('/');
    return {owner,repo,branch,admin,configured:valid};
  }
  // No private details, wishlist or free-form notes are ever written to the public repository.
  function publicBook(raw){
    const b=L.sanitizeBook(raw);
    if(!b||b.status==='wishlist')return null;
    return {...b,notes:'',shelf:''};
  }
  function publicList(value){
    const records=Array.isArray(value)?value:Array.isArray(value?.books)?value.books:[];
    return records.slice(0,10000).map(publicBook).filter(Boolean);
  }
  function encodeUTF8(s){
    const bytes=new TextEncoder().encode(s);let raw='';
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(raw);
  }
  function encodeBinary(bytes){
    let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(raw);
  }
  function decodeUTF8(value){
    const decoded=atob(String(value||'').replace(/\s/g,''));
    return new TextDecoder().decode(Uint8Array.from(decoded,c=>c.charCodeAt(0)));
  }
  function make(config){
    const settings=inferConfig(config);
    if(!settings.configured)return {configured:false,error:'GitHub deposu tanımlanamadı. assets/config.js dosyasında githubOwner ve githubRepo değerlerini ayarlayın.'};
    const {owner,repo,branch,admin}=settings;
    const base=`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const dataPath='data/books.json';
    let token='',login='';
    const privateKey=`taisoft_v3_private_${owner.toLowerCase()}/${repo.toLowerCase()}`;
    function getVault(){
      try{
        const value=JSON.parse(localStorage.getItem(privateKey)||'{}');
        return {wish:Array.isArray(value.wish)?value.wish.map(L.sanitizeBook).filter(b=>b?.status==='wishlist'):[],extras:value.extras&&typeof value.extras==='object'&&!Array.isArray(value.extras)?value.extras:{}};
      }catch(e){return {wish:[],extras:{}};}
    }
    function saveVault(v){try{localStorage.setItem(privateKey,JSON.stringify(v));}catch(e){throw Error('Yerel özel kayıtlar saklanamadı; tarayıcı depolama iznini kontrol edin.');}}
    function combine(publicItems){
      const v=getVault();
      const full=publicItems.map(b=>({...b,notes:String(v.extras[b.id]?.notes||''),shelf:String(v.extras[b.id]?.shelf||'')}));
      return [...full,...v.wish.filter(b=>!publicItems.some(p=>p.id===b.id))];
    }
    function contentPath(path){return base+'/contents/'+path.split('/').map(encodeURIComponent).join('/');}
    async function api(path,{method='GET',body,auth=true}={}){
      if(auth&&!token)throw Error('Yönetici oturumu açık değil.');
      const headers={'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
      if(auth) headers.Authorization='Bearer '+token;
      if(body!==undefined)headers['Content-Type']='application/json';
      let r;
      try{r=await fetch(path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});}catch(e){throw Error('GitHub bağlantısı kurulamadı. İnternet erişimini kontrol edin.');}
      if(!r.ok){
        if(r.status===401)throw Error('Erişim anahtarı geçersiz veya süresi dolmuş (401).');
        if(r.status===403)throw Error('GitHub işlemi reddetti (403). Depo iznini veya API limitini kontrol edin.');
        if(r.status===404)throw Error('GitHub deposu veya katalog dosyası bulunamadı (404).');
        if(r.status===409||r.status===422){const err=Error('GitHub sürüm çakışması ('+r.status+').');err.status=r.status;throw err;}
        throw Error('GitHub isteği başarısız ('+r.status+').');
      }
      return r.status===204?{}:await r.json();
    }
    async function getDocument(){
      const info=await api(contentPath(dataPath)+'?ref='+encodeURIComponent(branch));
      if(info.type!=='file'||typeof info.sha!=='string'||!info.content)throw Error('Katalog GitHub API ile okunamadı.');
      const parsed=JSON.parse(decodeUTF8(info.content));
      return {sha:info.sha,books:publicList(parsed)};
    }
    async function saveDocument(books,sha,message){
      const normalized=publicList(books);
      const content=encodeUTF8(JSON.stringify({app:'TaiSoft Kitaplığım',version:3,updatedAt:new Date().toISOString(),books:normalized},null,2)+'\n');
      return api(contentPath(dataPath),{method:'PUT',body:{message,content,sha,branch}});
    }
    async function mutate(transform,message){
      if(!token)throw Error('Yönetici yetkisi gerekiyor.');
      for(let attempt=0;attempt<3;attempt++){
        const snap=await getDocument();
        const result=transform(snap.books);
        if(result===null)return;
        try{await saveDocument(result,snap.sha,message);return;}
        catch(e){if(e.status!==409&&e.status!==422)throw e;if(attempt===2)throw Error('Eşzamanlı düzenleme nedeniyle kaydedilemedi. Yenileyip yeniden deneyin.');}
      }
    }
    async function loginWithToken(input){
      const candidate=String(input||'').trim();
      if(candidate.length<15||candidate.length>512)throw Error('Geçerli bir GitHub fine-grained erişim anahtarı girin.');
      token=candidate;login='';
      try{
        const u=await api('https://api.github.com/user');
        if(String(u.login||'').toLowerCase()!==admin.toLowerCase())throw Error('Bu GitHub hesabı yönetici olarak tanımlanmamış. Beklenen kullanıcı: '+admin);
        await getDocument(); // The real permission check happens at each GitHub commit.
        login=u.login;return {login};
      }catch(e){token='';login='';throw e;}
    }
    function logout(){token='';login='';}
    function isAdmin(){return Boolean(token&&login);}
    async function read(adminMode){
      if(adminMode){if(!isAdmin())throw Error('Yetkisiz okuma.');return combine((await getDocument()).books);}
      // Pages content may update after GitHub Actions deploys, so fetch with no-store.
      const res=await fetch('./data/books.json?ts='+Date.now(),{cache:'no-store'});
      if(!res.ok)throw Error('Yayınlanmış katalog henüz yüklenemiyor ('+res.status+').');
      const data=await res.json();return publicList(data);
    }
    async function upsert(book){
      const b=L.sanitizeBook(book);if(!b)throw Error('Geçersiz kitap kaydı.');
      if(!isAdmin())throw Error('Yönetici yetkisi gerekiyor.');
      const v=getVault();
      if(b.status==='wishlist'){
        // A previously published owned book becomes private wishlist only after GitHub removal.
        await mutate(items=>items.filter(x=>x.id!==b.id),'Kitaplığı güncelle: '+b.title);
        v.wish=v.wish.filter(x=>x.id!==b.id).concat(b);delete v.extras[b.id];saveVault(v);return;
      }
      await mutate(items=>{
        const at=items.findIndex(x=>x.id===b.id);
        const next=[...items];if(at>=0)next[at]=publicBook(b);else next.push(publicBook(b));return next;
      },'Kitap ekle/düzenle: '+b.title);
      v.wish=v.wish.filter(x=>x.id!==b.id);
      if(b.notes||b.shelf)v.extras[b.id]={notes:b.notes,shelf:b.shelf};else delete v.extras[b.id];
      saveVault(v);
    }
    async function remove(id){
      if(!isAdmin())throw Error('Yönetici yetkisi gerekiyor.');
      const v=getVault();
      if(v.wish.some(x=>x.id===id)){
        v.wish=v.wish.filter(x=>x.id!==id);saveVault(v);return;
      }
      await mutate(items=>items.filter(x=>x.id!==id),'Kitap kaydını sil');
      delete v.extras[id];saveVault(v);
    }
    async function batchInsert(list){
      if(!isAdmin())throw Error('Yönetici yetkisi gerekiyor.');
      const validated=Array.isArray(list)?list.map(L.sanitizeBook).filter(Boolean):[];
      if(!validated.length)return;
      const owned=validated.filter(b=>b.status!=='wishlist');
      if(owned.length)await mutate(items=>L.mergeBooks(items,owned).books,'Kitapları içe aktar');
      const v=getVault();
      v.wish=L.mergeBooks(v.wish,validated.filter(b=>b.status==='wishlist')).books;
      for(const b of owned)if(b.notes||b.shelf)v.extras[b.id]={notes:b.notes,shelf:b.shelf};
      saveVault(v);
    }
    async function replaceAll(list){
      if(!isAdmin())throw Error('Yönetici yetkisi gerekiyor.');
      const incoming=Array.isArray(list)?list.map(L.sanitizeBook).filter(Boolean):[];
      await mutate(()=>publicList(incoming),'Kitaplık başlangıç kataloğunu geri yükle');
      saveVault({wish:incoming.filter(b=>b.status==='wishlist'),extras:{}});
    }
    async function uploadCover(blob){
      if(!isAdmin())throw Error('Yönetici yetkisi gerekiyor.');
      if(!blob||blob.size>950000)throw Error('Kapak için en fazla 950 KB dosya kabul edilir.');
      const ext=blob.type==='image/png'?'png':'webp';
      const uid= root.crypto?.randomUUID?.()||('r'+Date.now().toString(36)+Math.random().toString(36).slice(2));
      const path='assets/covers/upload-'+uid+'.'+ext;
      await api(contentPath(path),{method:'PUT',body:{message:'Kitap kapağı ekle',content:encodeBinary(new Uint8Array(await blob.arrayBuffer())),branch}});
      return path;
    }
    return {configured:true,owner,repo,branch,admin,loginWithToken,logout,isAdmin,read,upsert,batchInsert,remove,replaceAll,uploadCover};
  }
  root.TaiCloud={make,inferConfig,publicBook,publicList,encodeUTF8,decodeUTF8};
})(window);
