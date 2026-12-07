'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=__dirname,base=new URL('https://duettostore.github.io/duetto/'),apply=process.argv.includes('--apply');
if(process.argv.slice(2).some(a=>a!=='--apply'))throw Error('Usage: node duetto-step04-social-meta.cjs [--apply]');
if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(path.join(root,'IMG')))throw Error('Save beside index.html and IMG.');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||/^(node_modules|backup|backups|dist|build)$/i.test(e.name)?[]:e.isDirectory()?walk(path.join(d,e.name)):e.isFile()&&/\.html?$/i.test(e.name)?[path.join(d,e.name)]:[]);
const relative=f=>path.relative(root,f).split(path.sep).join('/');
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const unesc=s=>s.replace(/&(amp|quot|apos|lt|gt|#39|#x27|#\d+|#x[0-9a-f]+);/gi,(m,n)=>{const v={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>', '#39':"'",'#x27':"'"}[n.toLowerCase()];if(v!==undefined)return v;const code=n[1].toLowerCase()==='x'?parseInt(n.slice(2),16):parseInt(n.slice(1),10);return code>0&&code<=0x10ffff?String.fromCodePoint(code):m;});
function attr(tag,k){const m=new RegExp('\\s+'+k+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i').exec(tag);return m?unesc(m[1]??m[2]??m[3]):'';}
const tokens=/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>|<meta\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const clean=s=>unesc(s).replace(/\s+/g,' ').trim();
function localImage(s,page){
 try{
  const u=new URL(s,page);
  if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;
  const p=path.resolve(root,decodeURIComponent(u.pathname.slice(base.pathname.length)));
  if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()||! /\.(jpe?g|png|webp|gif)$/i.test(p))return null;
  return u.href;
 }catch{return null}
}
const fallback=['IMG/look-main.jpg','IMG/look-main.webp','IMG/story.jpg','IMG/story.webp','IMG/tshirt-01.jpg'].map(s=>localImage(s,base)).find(Boolean);
if(!fallback)throw Error('No existing fallback social image found in IMG. No files changed.');
const changes=[],warnings=[],rows=[];let scanned=0,skipped=0,added=0,updated=0,duplicates=0;
for(const f of walk(root)){
 const rel=relative(f);scanned++;
 if(/^google[\w-]+\.html$/i.test(rel)){skipped++;continue;}
 const before=fs.readFileSync(f,'utf8');
 const h=/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i.exec(before);
 if(!h){warnings.push(rel+' | no head');continue;}
 const head=h[1],meta=[...head.matchAll(tokens)].map(m=>m[0]).filter(t=>/^<meta\b/i.test(t));
 const get=k=>meta.find(t=>[attr(t,'name').toLowerCase(),attr(t,'property').toLowerCase()].includes(k));
 const content=k=>attr(get(k)||'','content');
 if(/\bnoindex\b/i.test(content('robots'))){skipped++;continue;}
 const title=clean((/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(head)||[])[1]||'');
 const desc=clean(content('description'));
 if(!title||!desc){warnings.push(rel+' | missing title or description; skipped');continue;}
 const page=new URL(rel==='index.html'?'':rel.split('/').map(encodeURIComponent).join('/'),base);
 const product=/^products\/(.+)\.html$/i.exec(rel);
 const cover=(product&&['jpg','webp','png'].map(ext=>localImage('IMG/'+product[1]+'.'+ext,base)).find(Boolean))||localImage(content('og:image')||content('twitter:image'),page)||fallback;
 // Empty image attribute must not resolve to page; localImage validates file extension.
 const values={'og:title':title,'og:description':desc,'og:type':rel.startsWith('blog/')?'article':'website','og:url':page.href,'og:image':cover,'og:site_name':'DUETTO','twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':cover};
 const seen=new Set();let a=0,u=0,d=0;
 const make=k=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+esc(values[k])+'">';
 let next=head.replace(tokens,t=>{
  if(!/^<meta\b/i.test(t))return t;
  const k=(attr(t,'property')||attr(t,'name')).toLowerCase();
  if(!Object.hasOwn(values,k))return t;
  if(seen.has(k)){d++;return '';}
  seen.add(k);
  if(attr(t,'content')===values[k]&&attr(t,k.startsWith('og:')?'property':'name').toLowerCase()===k)return t;
  u++;return make(k);
 });
 const missing=Object.keys(values).filter(k=>!seen.has(k));a=missing.length;
 if(a)next=next.replace(/\s*$/,'\n  '+missing.map(make).join('\n  ')+'\n');
 const after=before.slice(0,h.index)+h[0].replace(head,()=>next)+before.slice(h.index+h[0].length);
 if(after!==before){changes.push({f,before,after});rows.push(rel+' | added '+a+' | updated '+u+' | duplicates removed '+d+' | image '+cover);}
 added+=a;updated+=u;duplicates+=d;
}
const report=['DUETTO STEP 04 - SOCIAL META','Mode: '+(apply?'APPLY':'PREVIEW'),'HTML scanned: '+scanned,'Pages skipped: '+skipped,'Files changed/proposed: '+changes.length,'Tags added/proposed: '+added,'Tags updated/proposed: '+updated,'Duplicate tags removed/proposed: '+duplicates,'Manual review: '+warnings.length,'','CHANGES',...rows,'','WARNINGS',...warnings];
if(apply&&changes.length){
 const b=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP04_BACKUP_'));
 for(const c of changes){const dest=path.join(b,relative(c.f));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,c.before);}
 try{for(const c of changes)fs.writeFileSync(c.f,c.after);}catch(e){for(const c of changes)fs.writeFileSync(c.f,c.before);throw e;}
 report.push('','Backup: '+b);
}
const out=path.join(path.dirname(root),'DUETTO_STEP04_SOCIAL_META_REPORT.txt');fs.writeFileSync(out,report.join('\n'));
console.log(report.slice(0,9).join('\n'));if(warnings.length)console.log(warnings.slice(0,20).join('\n'));console.log('Report: '+out);if(!apply)console.log('Preview only. Run with --apply after review.');
