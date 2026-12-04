/* Book-cover screenshot processing helpers; OCR itself runs in the user's browser. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.TaiCover=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function normalize(s){return String(s||'').normalize('NFC').trim().replace(/\s+/g,' ');}
 function extractISBN(text){
   const matches=String(text||'').match(/(?:97[89][\s-]?)?(?:\d[\s-]?){8,13}[\dXx]/g)||[];
   const L=typeof globalThis!=='undefined'?globalThis.TaiLogic:null;
   for(const m of matches){const digits=m.replace(/[^0-9Xx]/g,'').toUpperCase();if(L?.validISBN(digits))return digits;}
   return '';
 }
 function queries(text){
   const lines=String(text||'').split(/[\n\r]+/).map(s=>normalize(s.replace(/[\|•_*~=]+/g,' ')))
     .filter(s=>s.length>=3&&s.length<=95&&/[a-zA-ZıİğĞşŞöÖçÇüÜ]/.test(s))
     .filter(s=>!/(yayınevi|yayınları|kitap[çc]ı|baskı|isbn|www\.|http|editör|çevirmen|romanı|hikâye|hikaye|slogan|edition|press)/i.test(s.toLocaleLowerCase('tr-TR')));
   const parts=lines.filter(s=>!/^\d+$/.test(s));
   const results=[];
   // Try prominent short combinations before searching as one long OCR fragment.
   for(let n=1;n<=3;n++)for(let i=0;i<=Math.min(parts.length-n,3);i++){
     const candidate=parts.slice(i,i+n).join(' ').replace(/[^\p{L}\p{N}\s\-’':]/gu,'').trim();
     if(candidate.length>=4&&candidate.length<=110&&!results.includes(candidate))results.push(candidate);
   }
   return results.slice(0,9);
 }
 function score(record,ocrText,query){
   const norm=(typeof globalThis!=='undefined'&&globalThis.TaiLogic?.norm)||((v)=>String(v||'').toLowerCase());
   const o=norm(ocrText),q=norm(query),t=norm(record.title),a=norm(record.author_name?.[0]||record.author||'');
   const tWords=t.split(' ').filter(x=>x.length>=3),hits=tWords.filter(w=>o.includes(w)).length;
   const titleMatch=tWords.length?hits/tWords.length:0;
   const qMatch=q===t?1:(q.includes(t)&&t.length>=5?.8:(t.includes(q)&&q.length>=5?.7:0));
   const aWords=a.split(' ').filter(x=>x.length>=3),authHits=aWords.filter(w=>o.includes(w)).length;
   return Math.min(1,titleMatch*.62+qMatch*.25+(aWords.length?authHits/aWords.length*.13:0));
 }
 function selectCandidates(docs,ocr,query){return (docs||[]).filter(b=>b.title).map(b=>({...b,confidence:score(b,ocr,query)}))
   .sort((a,b)=>b.confidence-a.confidence).slice(0,5);}
 return {extractISBN,queries,score,selectCandidates};
});
