'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=__dirname, apply=process.argv.includes('--apply');
if(process.argv.slice(2).some(x=>x!=='--apply'))throw Error('Usage: node duetto-step08-final-seo.cjs [--apply]');
const home=path.join(root,'index.html');
if(!fs.existsSync(home)||!fs.existsSync(path.join(root,'IMG')))throw Error('Place script next to index.html and IMG.');
const base='https://duettostore.github.io/duetto/';
const attr=(s,k)=>new RegExp('\\s'+k+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i').exec(s);
const val=m=>m?(m[1]??m[2]??m[3]):'';
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const protectedRx=/<!--[\s\S]*?-->|<(script|style|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const mask=s=>s.replace(protectedRx,m=>' '.repeat(m.length));
const tagRx=/<img(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const headings=/<h([1-6])(?=[\s>])((?:[^"'<>]|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/h\1\s*>/gi;
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const marker='duetto-original-h4';
const changes=new Map(), log=[], warnings=[];
let altCount=0,decorative=0,headingCount=0,schemaCount=0;
const types={tshirt:'Áo thun',hoodie:'Áo hoodie',sweater:'Áo sweater',longsleeve:'Áo thun dài tay'};
function describe(src){
 let n;try{n=decodeURIComponent(src.split(/[?#]/)[0].split('/').pop()).replace(/\.[^.]+$/,'').toLowerCase()}catch{return ''}
 let m=n.match(/^(?:(cat|look)[-_])?(tshirt|hoodie|sweater|longsleeve)(?:[-_](\d+))?$/);
 if(m)return (m[1]?'Bộ sưu tập ':'')+types[m[2]]+' DUETTO'+(m[3]?' – mẫu '+m[3]:'');
 if(/^hero[-_]\d+$/.test(n))return 'Thời trang đôi DUETTO – ảnh bộ sưu tập '+n.match(/\d+$/)[0];
 if(/^ig[-_]\d+$/.test(n))return 'Lookbook DUETTO – ảnh phong cách '+n.match(/\d+$/)[0];
 if(n==='look-main')return 'Lookbook thời trang đôi DUETTO';
 if(n==='story')return 'Hình ảnh câu chuyện thương hiệu DUETTO';
 if(/^(?:duetto[-_])?logo(?:[-_](?:white|black|dark|light))?$/.test(n))return 'DUETTO';
 return '';
}
function stage(file,before,after){if(before!==after)changes.set(file,{before,after});}
function cssAdapt(s){
 // Only edit selector preludes, not CSS declaration values.
 return s.replace(/(^|[{}])([^{}]+)(?=\{)/g,(all,sep,sel)=>{
  if(/^\s*@/.test(sel)||sel.includes('/*')||sel.includes('"')||sel.includes("'"))return all;
  return sep+sel.replace(/(^|[\s>+~,(])h4(?=$|[\s.#:[>+~,)])/gi,'$1:is(h4,h3:where(.'+marker+'))');
 });
}
const pages=['index.html','collection.html'].filter(n=>fs.existsSync(path.join(root,n)));
for(const name of pages){
 const file=path.join(root,name), before=fs.readFileSync(file,'utf8');
 let s=before, edits=[];
 for(const m of mask(s).matchAll(tagRx)){
  const tag=s.slice(m.index,m.index+m[0].length), a=attr(tag,'alt');
  if(val(a).trim())continue;
  const src=val(attr(tag,'src'))||val(attr(tag,'data-src'));
  if(/^(true)$/i.test(val(attr(tag,'aria-hidden')))||/^(presentation|none)$/i.test(val(attr(tag,'role')))){decorative++;continue;}
  const desc=describe(src);
  if(!desc){warnings.push(name+' | ALT review: '+(src||'[no src]'));continue;}
  // Explicitly decorative markup is preserved; known editorial/product filenames get descriptions.
  const next=a?tag.replace(a[0],' alt="'+esc(desc)+'"'):tag.replace(/\s*\/?\s*>$/,end=>' alt="'+esc(desc)+'"'+(end.includes('/')?' />':'>'));
  edits.push([m.index,m[0].length,next]);altCount++;log.push(name+' | ALT '+src+' => '+desc);
 }
 for(const [i,len,v] of edits.reverse())s=s.slice(0,i)+v+s.slice(i+len);
 const hs=[...mask(s).matchAll(headings)];
 let level=0;edits=[];
 for(const m of hs){
  const n=Number(m[1]);
  const convert=n===4&&(level===2||level===3&&hs.filter(x=>Number(x[1])===3).length===0);
  if(convert){
   let tag=s.slice(m.index,m.index+m[0].length);
   tag=tag.replace(/^<h4\b([^>]*)>/i,(all,attrs)=>{
    const c=attr(attrs,'class');return '<h3'+(c?attrs.replace(c[0],' class="'+val(c)+' '+marker+'"'):attrs+' class="'+marker+'"')+'>';
   }).replace(/<\/h4\s*>$/i,'</h3>');
   edits.push([m.index,m[0].length,tag]);headingCount++;log.push(name+' | H4 -> H3 | '+plain(m[3]));level=3;
  }else{if(level&&n>level+1)warnings.push(name+' | Heading jump H'+level+' -> H'+n+' | '+plain(m[3]));level=n;}
 }
 for(const [i,len,v] of edits.reverse())s=s.slice(0,i)+v+s.slice(i+len);
 if(edits.length){
  s=s.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,(_,open,css,close)=>open+cssAdapt(css)+close);
  // Approximate native H4 defaults for migrated headings, let existing author CSS override.
  const style='<style id="duetto-heading-compat">@layer duetto-heading-defaults { h3:where(.'+marker+') { font-size: 1em; margin-block: 1.33em; font-weight: bold; } }</style>';
  if(!s.includes('id="duetto-heading-compat"'))s=s.replace(/<\/head>/i,style+'\n</head>');
 }
 if(name==='index.html'){
  const existing=[...s.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const typesFound=new Set();let invalid=false;
  function collect(o){if(!o||typeof o!=='object')return;for(const t of [].concat(o['@type']||[]))typesFound.add(t);for(const v of Object.values(o))collect(v);}
  for(const m of existing){try{collect(JSON.parse(m[1]))}catch{invalid=true;warnings.push('index.html | Existing invalid JSON-LD; review before adding schema')}}
  if(!invalid){
   const graph=[];
   if(!typesFound.has('Organization'))graph.push({'@type':'Organization','@id':base+'#organization',name:'DUETTO',url:base,sameAs:['https://www.facebook.com/profile.php?id=61597407865484&locale=vi_VN']});
   if(!typesFound.has('WebSite'))graph.push({'@type':'WebSite','@id':base+'#website',name:'DUETTO',url:base,inLanguage:'vi',...(graph.some(x=>x['@type']==='Organization')?{publisher:{'@id':base+'#organization'}}:{})});
   if(graph.length){if(!/<\/head>/i.test(s))throw Error('Missing head on index.html');s=s.replace(/<\/head>/i,()=>'<script type="application/ld+json" id="duetto-final-schema">\n'+JSON.stringify({'@context':'https://schema.org','@graph':graph},null,2).replace(/</g,'\\u003c')+'\n</script>\n</head>');schemaCount=graph.length;}
  }
 }
 stage(file,before,s);
}
if(headingCount){
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||e.name==='node_modules'?[]:e.isDirectory()?walk(path.join(d,e.name)):e.isFile()&&/\.css$/i.test(e.name)?[path.join(d,e.name)]:[]);
 const css=path.join(root,'CSS');
 if(fs.existsSync(css))for(const f of walk(css)){const s=fs.readFileSync(f,'utf8');stage(f,s,cssAdapt(s));}
 warnings.push('Visual review: confirm migrated H3 styling, especially CSS selectors and JS targeting H4.');
}
const report=['DUETTO FINAL SEO','Mode: '+(apply?'APPLY':'PREVIEW'),'Pages: '+pages.join(', '),'ALT added/proposed: '+altCount,'Explicit decorative ALT preserved: '+decorative,'Heading H4 -> H3: '+headingCount,'Schema types added/proposed: '+schemaCount,'Files changed/proposed: '+changes.size,...[...changes.keys()].map(f=>path.relative(root,f)),'','DETAILS',...log,'','REVIEW',...warnings];
if(apply&&changes.size){
 const backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_FINAL_SEO_BACKUP_'));
 for(const [f,c] of changes){const dst=path.join(backup,path.relative(root,f));fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,c.before,'utf8');}
 try{for(const [f,c] of changes)fs.writeFileSync(f,c.after,'utf8')}catch(e){for(const [f,c] of changes)fs.writeFileSync(f,c.before,'utf8');throw e}
 report.push('Backup: '+backup);
}
const out=path.join(path.dirname(root),'DUETTO_FINAL_SEO_REPORT.txt');fs.writeFileSync(out,report.join('\n'),'utf8');
console.log(report.join('\n'));console.log('Report: '+out);
if(!apply)console.log('Preview only. Review report before --apply.');
