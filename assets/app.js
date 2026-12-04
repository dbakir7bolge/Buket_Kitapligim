(() => {
  'use strict';
  const L=window.TaiLogic, SEED=window.TAI_SEED_BOOKS || [], KEY='taisoft_kitapligim_v1';
  const q=(s,parent=document)=>parent.querySelector(s);
  const qa=(s,parent=document)=>[...parent.querySelectorAll(s)];
  const STATUS={owned:'Kitaplığımda',reading:'Okuyorum',finished:'Okudum',loaned:'Ödünç verdim',wishlist:'Alacaklarım'};
  const el={stats:q('#stats'),featured:q('#featuredBooks'),books:q('#libraryBooks'),wish:q('#wishlistBooks'),quick:q('#quickResults'),full:q('#fullResults')};
  let books=[],page='home',editingId=null,defaultAddStatus='owned',installEvent=null,stream=null,scanActive=false,scanRequest=0;

  function escapeHTML(value) {return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function toast(message,bad=false){
    const d=document.createElement('div');d.className='toast'+(bad?' bad':'');d.textContent=message;q('#toastRegion').append(d);
    setTimeout(()=>d.remove(),4800);
  }
  function initialBooks(){return SEED.map(x=>L.sanitizeBook(x)).filter(Boolean);}
  function loadBooks(){
    try{
      const value=localStorage.getItem(KEY);
      if(value===null)return initialBooks();
      const parsed=JSON.parse(value);
      if(!Array.isArray(parsed))throw Error('Geçersiz kayıt yapısı');
      return parsed.map(L.sanitizeBook).filter(Boolean);
    }catch(e){setTimeout(()=>toast('Kaydedilmiş veriler okunamadı; başlangıç kitapları açıldı. Eski verileri silmeden önce yedeğinizi kontrol edin.',true),200);return initialBooks();}
  }
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(books));return true;}
    catch(e){toast('Kayıt depolama alanına yazılamadı. JSON yedeği alın.',true);return false;}
  }
  function countOwned(){return books.filter(L.isOwned).length;}
  function setPage(next){
    page=next;
    qa('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+next));
    qa('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===next));
    const name={home:'Genel Bakış',library:'Kitaplığım',wishlist:'Alacaklarım',check:'Satın Alma Kontrolü'};
    q('#breadcrumb').textContent=name[next]||'Kitaplığım';q('#sidebar').classList.remove('open');
    if(next==='library')renderLibrary(); if(next==='wishlist')renderWishlist();
    if(next==='check'){q('#checkInput').value=q('#quickInput').value;renderCheck(q('#checkInput').value,q('#authorCheckInput').value,el.full);}
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function statusPill(b){return `<span class="status-pill ${escapeHTML(b.status)}">${STATUS[b.status]||'Kitaplığımda'}</span>`;}
  const styles=['linear-gradient(130deg,#182d4c,#4c86a2)','linear-gradient(145deg,#80485b,#cd7a70)','linear-gradient(150deg,#285c5f,#8aafa5)','linear-gradient(160deg,#584d83,#9d97d8)','linear-gradient(130deg,#92714d,#e4ba75)'];
  function bookCard(b){
    const idx=Number((b.id||'').replace(/\D/g,''))||b.title.length;
    const image=b.cover ? `<img loading="lazy" src="./${escapeHTML(b.cover)}" alt="${escapeHTML(b.title)} kitap kapağı">` : `<div class="cover-placeholder">${escapeHTML(b.title)}</div>`;
    return `<article class="book-card">
      <div class="book-cover" style="background:${styles[idx%styles.length]}">${image}${b.copies>1?`<span class="book-badge">${b.copies} adet</span>`:''}</div>
      <h3 title="${escapeHTML(b.title)}">${escapeHTML(b.title)}</h3>
      <div class="author" title="${escapeHTML(b.author)}">${escapeHTML(b.author||'Yazar belirtilmedi')}</div>
      <div class="book-meta">${statusPill(b)}<div class="card-actions"><button class="small-icon" data-edit="${escapeHTML(b.id)}" aria-label="${escapeHTML(b.title)} düzenle" title="Düzenle">✎</button><button class="small-icon" data-remove="${escapeHTML(b.id)}" aria-label="${escapeHTML(b.title)} sil" title="Sil">×</button></div></div>
    </article>`;
  }
  function renderStats(){
    const stats=[['▤',countOwned(),'Kitaplığımda',''],['◇',books.filter(b=>b.status==='reading').length,'Okuyorum','blue'],['♡',books.filter(b=>b.status==='wishlist').length,'Alacaklarım','gold'],['✓',books.filter(b=>b.status==='finished').length,'Okudum','pink']];
    el.stats.innerHTML=stats.map(([icon,num,title,color])=>`<div class="stat-card"><div class="stat-icon ${color}">${icon}</div><div><strong>${num}</strong><span>${title}</span></div></div>`).join('');
  }
  function renderFeatured(){
    const selection=books.filter(L.isOwned).slice(0,12);el.featured.innerHTML=selection.map(bookCard).join('');
    if(!selection.length)el.featured.innerHTML='<p>Henüz kitap eklenmedi.</p>';
  }
  function matchTerm(b,search){const s=L.norm(search);return !s || [b.title,b.author,b.isbn,b.series,b.shelf,b.publisher].some(x=>L.norm(x).includes(s));}
  function renderLibrary(){
    const query=q('#librarySearch').value,filter=q('#libraryFilter').value,sort=q('#librarySort').value;
    let list=books.filter(b=>matchTerm(b,query) && (filter==='all'||filter===b.status));
    list.sort((a,b)=>sort==='newest' ? String(b.addedAt).localeCompare(String(a.addedAt)) : L.norm(a[sort==='author'?'author':'title']).localeCompare(L.norm(b[sort==='author'?'author':'title']),'tr'));
    q('#resultCount').textContent=`${list.length} kitap görüntüleniyor · toplam ${books.length} kayıt`;
    el.books.innerHTML=list.map(bookCard).join('');q('#libraryEmpty').hidden=!!list.length;
  }
  function renderWishlist(){
    const list=books.filter(b=>b.status==='wishlist');el.wish.innerHTML=list.map(bookCard).join('');q('#wishlistEmpty').hidden=!!list.length;
  }
  function renderAll(){renderStats();renderFeatured();renderLibrary();renderWishlist();renderCheck(q('#quickInput').value,'',el.quick);renderCheck(q('#checkInput').value,q('#authorCheckInput').value,el.full);}
  function openDialog(id){const d=q('#'+id);if(d&&!d.open)d.showModal();}
  function closeDialog(id){const d=q('#'+id);if(d&&d.open)d.close();if(id==='scanDialog')stopScan();}

  function shopLinks(qText){
    const query=encodeURIComponent(qText);
    return `<a href="https://www.google.com/search?q=${encodeURIComponent('site:kitapyurdu.com '+qText)}" target="_blank" rel="noopener noreferrer">Kitapyurdu'nda ara ↗</a><a href="https://www.google.com/search?q=${encodeURIComponent('site:dr.com.tr '+qText)}" target="_blank" rel="noopener noreferrer">D&R'da ara ↗</a>`;
  }
  function renderCheck(value,author,target){
    if(!target)return;
    const query=String(value||'').trim();
    if(!query||query.length<2){target.innerHTML=target===el.quick?'<div class="empty-check">Kitap adını veya ISBN numarasını yaz. Sahip olduğun kitaplar ve benzer başlıklar burada gösterilir.</div>':'';return;}
    const hits=L.matchBooks(books,query,author);
    const first=hits[0]; const foundOwned=hits.find(x=>['isbn','exact'].includes(x.match)&&L.isOwned(x.book));
    let title,details,kind,icon;
    if(foundOwned){
      kind='';icon='✓';title='BU KİTAP ZATEN KİTAPLIĞINDA!';
      details=`<b>${escapeHTML(foundOwned.book.title)}</b>${foundOwned.book.author?' · '+escapeHTML(foundOwned.book.author):''} — ${foundOwned.book.copies} adet. Tekrar satın almadan önce kontrol et.`;
    } else if(first && ['isbn','exact'].includes(first.match)){
      kind='warn';icon='♡';title='BU KİTAP ALACAKLARIM LİSTENDE';details=`${escapeHTML(first.book.title)} · Henüz sahip olduğun bir kitap olarak işaretlenmemiş.`;
    } else if(hits.length){
      kind='warn';icon='!';title='BENZER KİTAP / SERİ TESPİT EDİLDİ';details='Tam eşleşme bulunmadı. Aşağıdaki benzer kitapların farklı seri ciltleri veya baskılar olabileceğini kontrol et.';
    } else {
      kind='unknown';icon='?';title='MEVCUT KAYITLARDA BULUNAMADI';details='Bu cihazdaki listende eşleşme yok. Bu sonuç, kitabın kesinlikle sende olmadığı anlamına gelmez.';
    }
    const content=`<div class="match-alert ${kind}"><div class="match-icon">${icon}</div><div><strong>${title}</strong><p>${details}</p>${hits.length?`<p>${hits.slice(0,4).map(h=>`<span style="display:inline-block;margin:4px 7px 0 0">${h.match==='series'?'Seri: ':h.match==='similar'?'Benzer: ':''}${escapeHTML(h.book.title)} (${STATUS[h.book.status]||'Kayıtlı'})</span>`).join('')}</p>`:''}</div></div>`;
    target.innerHTML=content;
    if(target===el.full) {
      const actions=q('#fullResults');
      const links=document.createElement('p');links.className='muted';links.style.marginTop='13px';links.style.fontSize='11px';
      links.innerHTML=`Çevrimiçi arama: ${shopLinks(`${query} ${author||''}`)}`;
      links.querySelectorAll('a').forEach(a=>{a.style.marginRight='18px';a.style.color='#159f8b';a.style.fontWeight='800';});
      actions.append(links);
    }
  }
  function openBook(b=null,wish=false){
    editingId=b?.id||null;defaultAddStatus=wish?'wishlist':'owned';q('#bookDialogTitle').textContent=b?'Kitabı Düzenle':(wish?'Alacaklarıma Ekle':'Yeni Kitap Ekle');
    q('#bookForm').reset();const values=b||{status:defaultAddStatus,copies:1,format:'basılı'};
    for(const key of ['title','author','isbn','series','volume','status','copies','format','shelf','publisher','notes']) {
      const field=q('#bookForm').elements.namedItem(key);
      if(field)field.value=values[key]??'';
    }
    q('#formDuplicate').innerHTML='';q('#isbnTip').textContent='';openDialog('bookDialog');q('#titleField').focus();
  }
  function readForm(){
    const elements=q('#bookForm').elements;
    const obj={};for(const key of ['title','author','isbn','series','volume','status','copies','format','shelf','publisher','notes'])obj[key]=elements.namedItem(key).value.trim();
    return obj;
  }
  function candidateMatches(title,isbn,author,excludeId){
    const hits=[...(isbn?L.matchBooks(books,isbn,author,excludeId):[]),...(title?L.matchBooks(books,title,author,excludeId):[])];
    const seen=new Set();return hits.filter(x=>{if(seen.has(x.book.id))return false;seen.add(x.book.id);return true;});
  }
  function duplicateHint(){
    const info=readForm(),isbn=info.isbn;
    q('#isbnTip').textContent=isbn? (L.validISBN(isbn)?'✓ Geçerli ISBN':'⚠ ISBN-10 veya ISBN-13 kontrol basamağı geçersiz'):'';
    const hits=candidateMatches(info.title,info.isbn,info.author,editingId);
    const exact=hits.find(h=>['isbn','exact'].includes(h.match));
    const partial=hits.find(h=>h.match==='similar'||h.match==='series');
    const hint=q('#formDuplicate');
    if(exact)hint.innerHTML=`<div class="form-alert ${L.isOwned(exact.book)?'owned':''}">⚠ <b>Benzer kayıt zaten var:</b> ${escapeHTML(exact.book.title)} (${STATUS[exact.book.status]}). Satın almadan önce kontrol et.</div>`;
    else if(partial)hint.innerHTML=`<div class="form-alert">Seri/benzer kitap tespit edildi: ${escapeHTML(partial.book.title)}. Cilt numarasını kontrol et.</div>`;
    else hint.innerHTML='';
  }
  function saveBook(e){
    e.preventDefault();const raw=readForm();
    if(!raw.title){toast('Kitap adı zorunludur.',true);q('#titleField').focus();return;}
    if(raw.isbn && !L.validISBN(raw.isbn)){toast('ISBN kontrol basamağı geçersiz. Kontrol edin.',true);q('#isbnField').focus();return;}
    const data=L.sanitizeBook({...raw,id:editingId||L.uniqueId(),addedAt:editingId?(books.find(b=>b.id===editingId)?.addedAt||new Date().toISOString()):new Date().toISOString()});
    if(!data){toast('Geçersiz kitap bilgisi.',true);return;}
    const exact=candidateMatches(data.title,data.isbn,data.author,editingId).find(m=>['exact','isbn'].includes(m.match));
    if(exact && !confirm('Bu kitap zaten kayıtlı: '+exact.book.title+'\nYine de ayrı bir kayıt oluşturmak istiyor musunuz?'))return;
    if(editingId){const idx=books.findIndex(b=>b.id===editingId);if(idx<0)return;
      data.cover=books[idx].cover;data.source=books[idx].source;books[idx]=data;
    }else books.unshift(data);
    save();closeDialog('bookDialog');renderAll();toast(editingId?'Kitap güncellendi.':'Kitap eklendi.');
  }
  function removeBook(id){const b=books.find(x=>x.id===id);if(!b)return;
    if(!confirm(`"${b.title}" kaydını silmek istiyor musunuz?`))return;
    books=books.filter(x=>x.id!==id);save();renderAll();toast('Kitap kaydı silindi.');
  }
  function downloadFile(filename,type,contents){
    const blob=new Blob([contents],{type}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  function stamp(){return new Date().toISOString().slice(0,10);}
  function exportJSON(){downloadFile(`TaiSoft_Kitapligim_${stamp()}.json`,'application/json;charset=utf-8',JSON.stringify({app:'TaiSoft Kitaplığım',version:1,exportedAt:new Date().toISOString(),books},null,2));toast('JSON yedeği indirildi.');}
  function exportCSV(){downloadFile(`TaiSoft_Kitapligim_${stamp()}.csv`,'text/csv;charset=utf-8',L.toCSV(books));toast('Excel uyumlu CSV oluşturuldu.');}
  async function importFile(file){
    if(!file)return;
    try {
      if(file.size>12*1024*1024)throw new Error('En fazla 12 MB dosya içe aktarılabilir.');
      const text=await file.text();
      let incoming;
      if(file.name.toLowerCase().endsWith('.csv')) incoming=L.parseCSV(text);
      else {const parsed=JSON.parse(text);incoming=Array.isArray(parsed)?parsed:parsed.books;}
      if(!Array.isArray(incoming))throw new Error('Dosyada bir kitap listesi bulunamadı.');
      if(incoming.length>20000)throw new Error('Bir seferde en fazla 20.000 kayıt alınabilir.');
      const result=L.mergeBooks(books,incoming);
      if(!result.added){toast(`Yeni kayıt yok. ${result.skipped} tekrar/geçersiz satır atlandı.`);return;}
      books=result.books;save();renderAll();closeDialog('dataDialog');toast(`${result.added} kitap eklendi, ${result.skipped} satır atlandı.`);
    }catch(e){toast('İçe aktarma hatası: '+e.message,true);}
  }
  async function isbnLookup(){
    const isbn=L.cleanISBN(q('#isbnField').value);
    if(!L.validISBN(isbn)){toast('Önce geçerli bir ISBN girin.',true);return;}
    const btn=q('#isbnLookupBtn');btn.disabled=true;btn.textContent='Kitap bilgileri getiriliyor...';
    try{
      const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8500);
      let r;try{r=await fetch('https://openlibrary.org/search.json?isbn='+encodeURIComponent(isbn)+'&limit=1&fields=title,author_name,isbn,publisher,first_publish_year',{signal:controller.signal});}finally{clearTimeout(timer);}
      if(!r.ok)throw Error('Katalog isteği başarısız ('+r.status+').');
      const data=await r.json();const b=data.docs?.[0];if(!b){toast('ISBN için katalog kaydı bulunamadı. Elle giriş yapabilirsiniz.');return;}
      if(!q('#titleField').value)q('#titleField').value=b.title||'';
      if(!q('#authorField').value)q('#authorField').value=b.author_name?.[0]||'';
      if(!q('#publisherField').value)q('#publisherField').value=b.publisher?.[0]||'';
      duplicateHint();toast('Kitap bilgileri Open Library kaynağından getirildi.');
    }catch(e){toast('Bilgi getirilemedi. İnternet bağlantısını kontrol edin; elle giriş kullanılabilir.',true);}
    finally{btn.disabled=false;btn.textContent='↗ ISBN\'den Kitap Bilgilerini Getir (çevrimiçi)';}
  }
  function stopScan(){scanActive=false;scanRequest++;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}q('#scanVideo').srcObject=null;}
  async function startScan(){
    openDialog('scanDialog');q('#scanMessage').textContent='Kamera başlatılıyor...';
    if(!('BarcodeDetector' in window)){q('#scanMessage').textContent='Bu tarayıcı barkod algılamayı desteklemiyor. ISBN numarasını klavyeden girebilirsiniz.';return;}
    if(!navigator.mediaDevices?.getUserMedia){q('#scanMessage').textContent='Kamera erişimi desteklenmiyor. GitHub Pages HTTPS adresini açın veya numarayı elle yazın.';return;}
    try{
      const formats=await BarcodeDetector.getSupportedFormats();
      const supported=['ean_13','ean_8','upc_a'].filter(x=>formats.includes(x));
      if(!supported.length)throw Error('Barkod biçimi desteklenmiyor');
      const detector=new BarcodeDetector({formats:supported});
      stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});
      if(!q('#scanDialog').open){stopScan();return;}
      q('#scanVideo').srcObject=stream;await q('#scanVideo').play();
      q('#scanMessage').textContent='ISBN barkodunu kameraya gösterin.';scanActive=true;const thisRequest=++scanRequest;
      let last=0;
      const loop=async(ts)=>{
        if(!scanActive||scanRequest!==thisRequest)return;
        if(ts-last>220){last=ts;try{
          const codes=await detector.detect(q('#scanVideo'));
          for(const c of codes){const val=L.cleanISBN(c.rawValue);
            if(L.validISBN(val)){
              const active=page==='check'?q('#checkInput'):q('#quickInput');active.value=val;
              closeDialog('scanDialog');renderCheck(val,'',page==='check'?el.full:el.quick);
              toast('ISBN barkod okundu.');return;
            }
          }
        }catch(e){} }
        requestAnimationFrame(loop);
      };requestAnimationFrame(loop);
    }catch(e){q('#scanMessage').textContent='Kamera açılamadı. Kamera iznini kontrol edin veya ISBN numarasını elle girin.';stopScan();}
  }
  async function install(){
    if(installEvent){try{await installEvent.prompt();const result=await installEvent.userChoice;installEvent=null;if(result.outcome==='accepted')closeDialog('installDialog');}catch(e){toast('Yükleme istemi açılamadı; tarayıcı menüsünü kullanın.',true);}}
    else openDialog('installDialog');
  }
  function bind(){
    qa('[data-page]').forEach(btn=>btn.addEventListener('click',()=>setPage(btn.dataset.page)));
    qa('[data-go]').forEach(btn=>btn.addEventListener('click',()=>setPage(btn.dataset.go)));
    qa('[data-open-add]').forEach(btn=>btn.addEventListener('click',()=>openBook()));
    qa('[data-close]').forEach(btn=>btn.addEventListener('click',()=>closeDialog(btn.dataset.close)));
    qa('.dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
    q('#scanDialog').addEventListener('close',stopScan);
    q('#menuBtn').addEventListener('click',()=>q('#sidebar').classList.toggle('open'));
    q('#backupNav').addEventListener('click',()=>openDialog('dataDialog'));
    q('#installNav').addEventListener('click',install);
    q('#installPromptBtn').addEventListener('click',install);
    q('#wishAddBtn').addEventListener('click',()=>openBook(null,true));
    q('#librarySearch').addEventListener('input',renderLibrary);
    q('#libraryFilter').addEventListener('change',renderLibrary);
    q('#librarySort').addEventListener('change',renderLibrary);
    q('#quickInput').addEventListener('input',e=>renderCheck(e.target.value,'',el.quick));
    q('#quickInput').addEventListener('keydown',e=>{if(e.key==='Enter'){setPage('check');q('#checkInput').focus();}});
    q('#quickCheckBtn').addEventListener('click',()=>setPage('check'));
    q('#checkInput').addEventListener('input',()=>renderCheck(q('#checkInput').value,q('#authorCheckInput').value,el.full));
    q('#authorCheckInput').addEventListener('input',()=>renderCheck(q('#checkInput').value,q('#authorCheckInput').value,el.full));
    q('#fullCheckBtn').addEventListener('click',()=>renderCheck(q('#checkInput').value,q('#authorCheckInput').value,el.full));
    q('#bookForm').addEventListener('submit',saveBook);
    ['titleField','authorField','isbnField','seriesField','volumeField'].forEach(id=>q('#'+id).addEventListener('input',duplicateHint));
    document.addEventListener('click',e=>{
      const edit=e.target.closest('[data-edit]');if(edit){const b=books.find(b=>b.id===edit.dataset.edit);if(b)openBook(b);return;}
      const remove=e.target.closest('[data-remove]');if(remove)removeBook(remove.dataset.remove);
    });
    q('#isbnLookupBtn').addEventListener('click',isbnLookup);
    q('#exportJsonBtn').addEventListener('click',exportJSON);
    q('#exportCsvBtn').addEventListener('click',exportCSV);
    q('#importBtn').addEventListener('click',()=>q('#importFile').click());
    q('#importFile').addEventListener('change',async e=>{await importFile(e.target.files[0]);e.target.value='';});
    q('#resetBtn').addEventListener('click',()=>{
      if(!confirm('UYARI: Mevcut listeniz silinip görselden çıkarılan 57 kitap tekrar yüklenecek. Önce JSON yedeği alın. Devam edilsin mi?'))return;
      books=initialBooks();save();renderAll();closeDialog('dataDialog');toast('Başlangıç kataloğu yeniden yüklendi.');
    });
    q('#scanBtn').addEventListener('click',startScan);q('#stopScanBtn').addEventListener('click',()=>closeDialog('scanDialog'));
    q('#themeBtn').addEventListener('click',()=>{document.body.classList.toggle('dark');try{localStorage.setItem(KEY+'_theme',document.body.classList.contains('dark')?'dark':'light');}catch(e){}});
    window.addEventListener('online',updateConnection);window.addEventListener('offline',updateConnection);
    window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
    window.addEventListener('appinstalled',()=>{installEvent=null;toast('Uygulama cihaza yüklendi.');});
  }
  function updateConnection(){const node=q('#connection');node.innerHTML=navigator.onLine?'<span class="dot"></span> Çevrimiçi':'<span class="dot" style="background:#e4b46a"></span> Çevrimdışı';}
  function registerSW(){
    if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost' || location.hostname==='127.0.0.1')){
      window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(e=>console.warn('Service worker etkinleştirilemedi:',e)));
    }
  }
  books=loadBooks();
  try{if(localStorage.getItem(KEY+'_theme')==='dark')document.body.classList.add('dark');}catch(e){}
  bind();updateConnection();renderAll();registerSW();
})();
