/* Kitap kapağı OCR sonuçlarını temizleme, kaynak eşleşmelerini puanlama */
(function(root,factory){const api=factory(root.TaiLogic||(typeof require==='function'?require('./logic.js'):null));if(typeof module==='object'&&module.exports)module.exports=api;root.TaiCover=api;})(typeof globalThis!=='undefined'?globalThis:this,function(L){
 'use strict';
 function lines(text){return String(text||'').split(/[\r\n]+/).map(s=>s.trim().replace(/\s+/g,' ')).filter(s=>s.length>=3&&s.length<=100&&/\p{L}/u.test(s)).slice(0,20);}
 function isbn(text){
   const normalized=String(text||'').replace(/[–—]/g,'-');
   const matches=normalized.match(/(?:97[89][\s-]?)?(?:[0-9][\s-]?){9}[0-9Xx]/g)||[];
   for(const match of matches){const s=L.cleanISBN(match);if(L.validISBN(s))return s;}
   return '';
 }
 function queries(text){
   const a=lines(text).filter(s=>!/^isbn\b/i.test(s)&&!/^www\./i.test(s));
   const result=[];
   if(a[0]&&a[1])result.push(a[0]+' '+a[1]);
   if(a[0])result.push(a[0]);
   if(a[1])result.push(a[1]);
   if(a[2]&&a[1])result.push(a[1]+' '+a[2]);
   return [...new Set(result.map(x=>x.trim().slice(0,85)))].slice(0,4);
 }
 function score(book,text){
   const hay=' '+L.norm(text)+' ';
   const title=L.norm(book.title||'');
   const words=[...new Set(title.split(' ').filter(x=>x.length>=3))];
   if(!words.length)return 0;
   const found=words.filter(x=>hay.includes(' '+x+' ')).length;
   const titleMatch=hay.includes(' '+title+' ')?1:found/words.length;
   const authorWords=L.norm(book.author||'').split(' ').filter(x=>x.length>=3);
   const authorMatch=authorWords.length?authorWords.filter(x=>hay.includes(' '+x+' ')).length/authorWords.length:0;
   const bookIsbn=book.isbn?L.cleanISBN(book.isbn):'';
   return titleMatch*0.8+authorMatch*0.15+(bookIsbn&&isbn(text)===bookIsbn?0.75:0);
 }
 function select(candidates,text,limit=7){
   const seen=new Set();
   return (candidates||[]).filter(b=>{const k=L.norm(b.title)+'|'+L.norm(b.author);if(!b.title||seen.has(k))return false;seen.add(k);return true;})
     .map(b=>({...b,score:score(b,text)})).sort((a,b)=>b.score-a.score).filter(b=>b.score>=0.22).slice(0,limit);
 }
 return {lines,isbn,queries,score,select};
});
