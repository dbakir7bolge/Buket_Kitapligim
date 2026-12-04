/* On-device cover OCR (Turkish and English) with optional public catalog lookup.
 * No image is sent to an AI server. Open Library only receives proposed search text / ISBN.
 */
(function (root, factory) {
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TaiCoverOCR=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const CDN='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
  let loading=null;
  function loadTesseract(){
    if(typeof Tesseract!=='undefined')return Promise.resolve(Tesseract);
    if(loading)return loading;
    if(typeof document==='undefined')return Promise.reject(Error('OCR yalnızca tarayıcıda kullanılabilir.'));
    loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=CDN;script.crossOrigin='anonymous';script.onload=()=>typeof Tesseract!=='undefined'?resolve(Tesseract):reject(Error('OCR kütüphanesi yüklenmedi.'));
      script.onerror=()=>reject(Error('OCR kütüphanesi indirilemedi. İnternet bağlantısını kontrol edin.'));
      document.head.append(script);
    }).catch(e=>{loading=null;throw e;});return loading;
  }
  function lines(text){return String(text||'').split(/[\n\r]+/).map(l=>l.replace(/\s+/g,' ').trim()).filter(l=>l.length>=2&&l.length<=120);}
  function findISBN(text,logic){
    const candidates=String(text||'').match(/(?:97[89][\s-]*)?\d[\d\s-]{8,22}[\dXx]/g)||[];
    for(const s of candidates){const compact=logic.cleanISBN(s);if(logic.validISBN(compact))return compact;}
    return '';
  }
  function detectSeries(title){
    const m=String(title||'').match(/^(.{3,80}?)\s+(?:cilt\s+)?([1-9]|10)(?=\s*(?:[-–—:]|$))/iu);
    return m?{series:m[1].trim(),volume:m[2]}:{series:'',volume:''};
  }
  function chooseText(text,knownBooks=[],logic){
    const rows=lines(text);
    const isbn=findISBN(text,logic);let matched=null,score=0;
    const rawNorm=logic.norm(text);const normalizedLines=rows.map(logic.norm);
    for(const b of knownBooks){
      const t=logic.norm(b.title);if(t.length<3)continue;
      if(rawNorm.includes(t) || normalizedLines.some(l=>{const series=detectSeries(l);return l.includes(t) || (l.length>=10 && l.split(' ').length>=2 && t.startsWith(l+' ')) || (series.volume && b.volume && String(b.volume)===String(series.volume) && logic.norm(b.series)===logic.norm(series.series));})){
        const s=Math.min(100,t.length);if(s>score){score=s;matched=b;}
      }
    }
    if(matched)return {title:matched.title,author:matched.author||'',isbn:isbn||matched.isbn||'',publisher:matched.publisher||'',series:matched.series||'',volume:matched.volume||'',matchedId:matched.id,lines:rows,confidence:'known'};
    const remove=/^(isbn|www\.|http|roman$|yayınevi|yayınları|baskı|kitap|çeviri|editör|best seller|çok satan|new york times|polisiye|yayıncılık|©|tel:|fiyat|202\d$)/i;
    const words=rows.filter(x=>!remove.test(x)&&!/^\d[\d\s\-xX]{7,}$/.test(x)&&/[\p{L}]/u.test(x));
    // Prefer center-like prominent title rows; never claim exactness for a photographed cover.
    const titleCandidate=words.find(x=>x.length>=4&&x.length<=65&&x.replace(/[^\p{L}]/gu,'').length>=4&&x===x.toLocaleUpperCase('tr-TR'))||words.find(x=>x.length>=5&&x.length<=75)||words[0]||'';
    const titleIndex=words.indexOf(titleCandidate);
    let author=words.slice(0,Math.max(titleIndex,0)).reverse().find(x=>/^([\p{L}.]+[\s]+){1,3}[\p{L}.]+$/u.test(x)&&x.length<45)||'';
    if(!author)author=words.slice(titleIndex+1).find(x=>/^([\p{L}.]+[\s]+){1,3}[\p{L}.]+$/u.test(x)&&x.length<45)||'';
    return {title:titleCandidate,author,isbn,publisher:'',...detectSeries(titleCandidate),matchedId:null,lines:rows,confidence:'guess'};
  }
  async function recognize(file,onProgress=()=>{}){
    if(!file||!file.type.startsWith('image/')||file.size>12*1024*1024)throw Error('12 MB altında bir JPG, PNG veya WebP kapak görüntüsü seçin.');
    const T=await loadTesseract();const worker=await T.createWorker(['tur','eng'],1,{logger:m=>{if(m.status==='recognizing text')onProgress(Math.round((m.progress||0)*100));}});
    try{const res=await worker.recognize(file);return String(res.data?.text||'');}finally{await worker.terminate();}
  }
  async function searchCatalog(text,known,logic){
    const guess=chooseText(text,known,logic);
    if(guess.matchedId||!guess.title)return null;
    const params=new URLSearchParams({title:guess.title,limit:'5',fields:'title,author_name,isbn,publisher,first_publish_year'});
    if(guess.isbn){params.delete('title');params.set('isbn',guess.isbn);}
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),6500);
    try{
      const res=await fetch(`https://openlibrary.org/search.json?${params}`,{signal:controller.signal});if(!res.ok)return null;
      const data=await res.json();const candidates=Array.isArray(data.docs)?data.docs:[];
      const best=candidates.map(b=>({b,score:guess.isbn?1:logic.titleSimilarity(b.title,guess.title)})).sort((a,b)=>b.score-a.score)[0];
      if(!best||best.score<.72)return null;
      const b=best.b;return {title:b.title||'',author:b.author_name?.[0]||'',publisher:b.publisher?.[0]||'',isbn:guess.isbn||'',...detectSeries(b.title),confidence:'catalog'};
    }catch(e){return null;}finally{clearTimeout(timer);}
  }
  return {lines,findISBN,detectSeries,chooseText,recognize,searchCatalog,CDN};
});
