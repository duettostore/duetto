'use strict';
const fs=require('node:fs'), path=require('node:path');
const root=__dirname, base=new URL('https://duettostore.github.io/duetto/'), apply=process.argv.includes('--apply');
if(process.argv.slice(2).some(x=>x!=='--apply'))throw Error('Usage: node duetto-step05-sitemap.cjs [--apply]');
if(!['index.html','blog','products'].every(p=>fs.existsSync(path.join(root,p))))throw Error('Save in DUETTO root beside index.html, blog, products.');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||/^(node_modules|backups?|dist|build)$/i.test(e.name)?[]:e.isDirectory()?walk(path.join(d,e.name)):e.isFile()&&/\.html?$/i.test(e.name)?[path.join(d,e.name)]:[]);
const rel=f=>path.relative(root,f).split(path.sep).join('/');
const decode=s=>s.replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;/gi,"'");
const xml=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
function attr(t,k){const m=new RegExp('\\s+'+k+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i').exec(t);return m?decode(m[1]??m[2]??m[3]):''}
function urlFor(r){return new URL(r==='index.html'?'':r.split('/').map(encodeURIComponent).join('/'),base).href}
const files=walk(root), urls=new Set(), exclusions=[], warnings=[];
for(const file of files){
 const r=rel(file);
 if(/^(?:google[\w-]+|404|cart|checkout|wishlist)\.html$/i.test(r)){exclusions.push(r+' | utility or verification');continue}
 const raw=fs.readFileSync(file,'utf8'),head=(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i.exec(raw)||[])[1];
 if(!head){warnings.push(r+' | missing head; excluded');continue}
 const clean=head.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const tags=[...clean.matchAll(/<(?:meta|link)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)].map(x=>x[0]);
 if(tags.some(t=>/^<meta/i.test(t)&&/^(robots|googlebot)$/i.test(attr(t,'name'))&&/(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(attr(t,'content')))){exclusions.push(r+' | noindex');continue}
 if(tags.some(t=>/^<meta/i.test(t)&&/^refresh$/i.test(attr(t,'http-equiv')))){exclusions.push(r+' | meta refresh');continue}
 const target=urlFor(r), canon=tags.filter(t=>/^<link/i.test(t)&&attr(t,'rel').toLowerCase().split(/\s+/).includes('canonical'));
 if(canon.length>1){warnings.push(r+' | multiple canonical tags; excluded');continue}
 if(canon.length===1){
  try{const h=new URL(attr(canon[0],'href'),target);if(!attr(canon[0],'href')||h.href!==target){warnings.push(r+' | canonical differs: '+h.href+'; excluded');continue}}
  catch{warnings.push(r+' | invalid canonical; excluded');continue}
 }else warnings.push(r+' | no canonical; included in sitemap');
 urls.add(target);
}
if(!urls.has(base.href)||urls.size<2)throw Error('Homepage or other indexable pages not recognized; no changes.');
const list=[...urls].sort((a,b)=>a===base.href?-1:b===base.href?1:a.localeCompare(b));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+list.map(u=>'  <url><loc>'+xml(u)+'</loc></url>').join('\n')+'\n</urlset>\n';
const changes=[];function plan(name,after){const f=path.join(root,name),before=fs.existsSync(f)?fs.readFileSync(f,'utf8'):null;if(before!==after)changes.push({name,f,before,after})}
const old=path.join(root,'sitemap.xml'),oldLoc=fs.existsSync(old)?[...fs.readFileSync(old,'utf8').matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map(x=>decode(x[1].trim())):[];
plan('sitemap.xml',sitemap);plan('sitemap.txt',list.join('\n')+'\n');
const robot=path.join(root,'robots.txt'),expected='Sitemap: '+new URL('sitemap.xml',base).href;
let robotNote;
if(fs.existsSync(robot)){
 const prior=fs.readFileSync(robot,'utf8');
 if(/^\s*sitemap:\s*https:\/\/duettostore\.github\.io\/duetto\/sitemap\.xml\s*$/im.test(prior))robotNote='Existing project robots.txt already lists sitemap.';
 else {plan('robots.txt',prior.trimEnd()+'\n\n'+expected+'\n');robotNote='Preserve existing rules; append sitemap declaration.';}
 if(/^\s*disallow:\s*\S+/im.test(prior))warnings.push('robots.txt contains Disallow rules; review manually, no rules altered.');
}else{plan('robots.txt','User-agent: *\nAllow: /\n\n'+expected+'\n');robotNote='Create project robots.txt (not host-root robots.txt).';}
const removed=oldLoc.filter(u=>!urls.has(u)),added=list.filter(u=>!oldLoc.includes(u));
const report=['DUETTO STEP 05 - SITEMAP & ROBOTS','Mode: '+(apply?'APPLY':'PREVIEW'),'HTML scanned: '+files.length,'Sitemap URL count: '+list.length,'Excluded utility/noindex/refresh: '+exclusions.length,'New URLs: '+added.length,'Removed old URLs: '+removed.length,'Files changed/proposed: '+changes.length,'Manual review: '+warnings.length,robotNote,'IMPORTANT: /duetto/robots.txt is not authoritative; Google uses https://duettostore.github.io/robots.txt. Submit /duetto/sitemap.xml directly in GSC.','', 'CHANGES',...changes.map(c=>c.name),'','NEW URLS',...added,'','REMOVED URLS',...removed,'','EXCLUSIONS',...exclusions,'','WARNINGS',...warnings,'','SITEMAP URLS',...list];
if(apply&&changes.length){
 const backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP05_BACKUP_'));
 for(const c of changes)if(c.before!==null)fs.writeFileSync(path.join(backup,c.name),c.before);
 fs.writeFileSync(path.join(backup,'manifest.json'),JSON.stringify(changes.map(c=>({file:c.name,existed:c.before!==null})),null,2));
 try{for(const c of changes)fs.writeFileSync(c.f,c.after)}catch(e){for(const c of changes){if(c.before===null){if(fs.existsSync(c.f))fs.unlinkSync(c.f)}else fs.writeFileSync(c.f,c.before)}throw e}
 report.push('','Backup: '+backup);console.log('Backup: '+backup);
}
const out=path.join(path.dirname(root),'DUETTO_STEP05_SITEMAP_REPORT.txt');fs.writeFileSync(out,report.join('\n'));
console.log(report.slice(0,11).join('\n'));console.log('Report: '+out);if(warnings.length)console.log(warnings.slice(0,15).join('\n'));if(!apply)console.log('Preview only. Review report before --apply.');
