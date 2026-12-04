/* GitHub Pages için bağımlılıksız Supabase REST/Auth istemcisi. Güvenlik RLS tarafından sağlanır. */
(function(root,factory){ const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api; root.TaiCloud=api; })(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const cfg=typeof window!=='undefined'?(window.TAI_CLOUD_CONFIG||{}):{};
  const url=String(cfg.url||'').trim().replace(/\/+$/,'');
  const key=String(cfg.anonKey||'').trim();
  const enabled=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && !!key && !/PASTE|YOUR|PLACEHOLDER/i.test(key);
  const storageKey='tai-soft-auth-v2:'+url;
  let session=null, refreshPromise=null;
  if(enabled){try{ const parsed=JSON.parse(localStorage.getItem(storageKey)||'null'); if(parsed?.refresh_token)session=parsed;}catch(_){} }
  function isEnabled(){return enabled;}
  function hasStoredSession(){return Boolean(session?.refresh_token);}
  function isLegacyJWT(s){return /^eyJ[A-Za-z0-9_-]+\./.test(s||'');}
  function anonHeaders(){const h={'apikey':key}; if(isLegacyJWT(key))h.Authorization='Bearer '+key;return h;}
  function persist(value){session=value;try{ if(value)localStorage.setItem(storageKey,JSON.stringify(value));else localStorage.removeItem(storageKey);}catch(_){} }
  function errorMessage(data,status){return String(data?.msg||data?.error_description||data?.message||data?.error||`HTTP ${status}`).slice(0,250);}
  async function rawFetch(path,opts={}){
    if(!enabled)throw new Error('Bulut bağlantısı henüz yapılandırılmadı.');
    const headers={...anonHeaders(),...(opts.headers||{})};
    const res=await fetch(url+path,{...opts,headers,cache:'no-store'});
    const contentType=res.headers.get('content-type')||'';
    const data=contentType.includes('json')?await res.json():await res.text();
    if(!res.ok)throw new Error(errorMessage(data,res.status));
    return data;
  }
  async function refresh(){
    if(!session?.refresh_token)throw new Error('Yönetici oturumu açmanız gerekiyor.');
    if(refreshPromise)return refreshPromise;
    refreshPromise=(async()=>{
      try{
        const result=await rawFetch('/auth/v1/token?grant_type=refresh_token',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})
        });
        if(!result.access_token)throw new Error('Oturum yenileme başarısız.');
        persist({...result,expires_at:Math.floor(Date.now()/1000)+Number(result.expires_in||3600)});
        return session.access_token;
      }catch(e){persist(null);throw e;}
      finally{refreshPromise=null;}
    })();return refreshPromise;
  }
  async function accessToken(){
    if(!session?.access_token)return refresh();
    if(Number(session.expires_at||0)<Math.floor(Date.now()/1000)+80)return refresh();
    return session.access_token;
  }
  async function authedRequest(path,opts={}){
    const token=await accessToken();
    return rawFetch(path,{...opts,headers:{...(opts.headers||{}),Authorization:'Bearer '+token}});
  }
  async function isAdmin(){
    if(!hasStoredSession())return false;
    try{
      const token=await accessToken();
      const me=await rawFetch('/auth/v1/user',{headers:{Authorization:'Bearer '+token}});
      const rows=await authedRequest('/rest/v1/admin_users?select=user_id&user_id=eq.'+encodeURIComponent(me.id)+'&limit=1');
      return Array.isArray(rows)&&rows.length===1;
    }catch(e){return false;}
  }
  async function signIn(email,password){
    if(!email||!password)throw new Error('E-posta ve parola gerekli.');
    const data=await rawFetch('/auth/v1/token?grant_type=password',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})
    });
    if(!data.access_token)throw new Error('Oturum açılamadı.');
    persist({...data,expires_at:Math.floor(Date.now()/1000)+Number(data.expires_in||3600)});
    if(!await isAdmin()){await signOut();throw new Error('Bu hesapta yönetici yetkisi tanımlı değil.');}
    return data.user;
  }
  async function signOut(){
    if(session?.access_token){try{await authedRequest('/auth/v1/logout',{method:'POST'});}catch(_){} }
    persist(null);
  }
  async function fetchBooks(){
    const output=[];
    for(let offset=0;offset<20000;offset+=500){
      // Okuma işlemi her zaman anonim anahtarla yapılır: ziyaretçiyle aynı görünümü doğrular.
      const rows=await rawFetch('/rest/v1/books?select=id,data&order=updated_at.desc&limit=500&offset='+offset);
      if(!Array.isArray(rows))throw new Error('Beklenmeyen kitaplık yanıtı.');
      output.push(...rows.map(row=>({...row.data,id:row.id})));
      if(rows.length<500)return output;
    }
    throw new Error('20.000 kitap sınırına ulaşıldı.');
  }
  async function addBook(book){
    const rows=await authedRequest('/rest/v1/books',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({id:book.id,data:book})});
    if(!Array.isArray(rows)||rows.length!==1)throw new Error('Kitap eklenemedi (yetki veya bağlantı hatası).');
  }
  async function updateBook(book){
    const rows=await authedRequest('/rest/v1/books?id=eq.'+encodeURIComponent(book.id),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({data:book})});
    if(!Array.isArray(rows)||rows.length!==1)throw new Error('Düzenleme yetkisi yok veya kitap bulunamadı.');
  }
  async function deleteBook(id){
    const rows=await authedRequest('/rest/v1/books?id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=representation'}});
    if(!Array.isArray(rows)||rows.length!==1)throw new Error('Silme yetkisi yok veya kitap bulunamadı.');
  }
  async function addMany(bookArray){
    let added=0;
    for(let i=0;i<bookArray.length;i+=100){
      const part=bookArray.slice(i,i+100).map(book=>({id:book.id,data:book}));
      const rows=await authedRequest('/rest/v1/books',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(part)});
      if(!Array.isArray(rows)||rows.length!==part.length)throw new Error(`${added} kayıt sonrası aktarım durdu. Bulut kataloğunu yenileyin.`);
      added+=rows.length;
    }
    return added;
  }
  async function uploadCover(webp){
    if(!webp||webp.type!=='image/jpeg'||webp.size>1024*1024)throw new Error('Kapak en fazla 1 MB JPEG olmalıdır.');
    const random=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2);
    const path='cover-'+random+'.jpg';
    await authedRequest('/storage/v1/object/kitap-kapaklari/'+encodeURIComponent(path),{
      method:'POST',headers:{'Content-Type':'image/jpeg','x-upsert':'false'},body:webp
    });
    return url+'/storage/v1/object/public/kitap-kapaklari/'+path;
  }
  return {isEnabled,hasStoredSession,isAdmin,signIn,signOut,fetchBooks,addBook,updateBook,deleteBook,addMany,uploadCover};
});
