'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=__dirname, apply=process.argv.includes('--apply');
if(process.argv.slice(2).some(x=>x!=='--apply')){console.error('Usage: node duetto-step03-alt.cjs [--apply]');process.exit(1)}
if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(path.join(root,'IMG'))){console.error('Save in DUETTO root beside index.html and IMG.');process.exit(1)}
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||/^(node_modules|backup|backups|dist|build)$/i.test(e.name)?[]:e.isDirectory()?walk(path.join(d,e.name)):e.isFile()&&/\.html?$/i.test(e.name)?[path.join(d,e.name)]:[]);
const attr=(tag,key)=>new RegExp('\\s+'+key+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i').exec(tag);
const val=m=>m?(m[1]??m[2]??m[3]):'';
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const types={tshirt:'Áo thun',hoodie:'Áo hoodie',sweater:'Áo sweater',longsleeve:'Áo thun dài tay'};
function describe(src){
 let n;try{n=decodeURIComponent(src.split(/[?#]/)[0].split('/').pop()).replace(/\.[a-z0-9]+$/i,'').toLowerCase()}catch{return null}
 const p=n.match(/^(tshirt|hoodie|sweater|longsleeve)(?:[-_](\d+))?$/);
 if(p)return types[p[1]]+' DUETTO'+(p[2]?' – mẫu '+p[2]:'');
 const l=n.match(/^look[-_](tshirt|hoodie|sweater|longsleeve)$/);
 if(l)return 'Bộ sưu tập '+types[l[1]].toLowerCase()+' DUETTO';
 if(n==='look-main')return 'Lookbook thời trang đôi DUETTO';
 if(n==='story')return 'Hình ảnh câu chuyện thương hiệu DUETTO';
 if(/^(?:duetto[-_])?logo(?:[-_](?:white|black|dark|light))?$/.test(n))return 'DUETTO';
 if(n==='size-guide'||n==='size-chart')return 'Hướng dẫn chọn kích cỡ áo DUETTO';
 return null;
}
const changes=[],rows=[],unknown=[];let scanned=0,withAlt=0,empty=0,missing=0,added=0;
const pattern=/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>|<img(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const files=walk(root);
for(const file of files){
 const before=fs.readFileSync(file,'utf8'),rel=path.relative(root,file);
 const after=before.replace(pattern,tag=>{
  if(!/^<img(?=[\s/>])/i.test(tag))return tag;
  scanned++;
  const existing=attr(tag,'alt');if(existing){if(val(existing).trim())withAlt++;else empty++;return tag;}
  missing++;
  const src=val(attr(tag,'src'))||val(attr(tag,'data-src'));
  const alt=describe(src);
  if(!alt){unknown.push(rel+' | '+(src||'[no src]'));return tag;}
  added++;rows.push(rel+' | '+src+' | '+alt);
  return tag.replace(/\s*\/?\s*>$/,end=>' alt="'+esc(alt)+'"'+(end.includes('/')?' />':'>'));
 });
 if(before!==after)changes.push({file,before,after});
}
const report=['DUETTO STEP 03 - IMAGE ALT','Mode: '+(apply?'APPLY':'PREVIEW'),'HTML pages scanned: '+files.length,'Image tags scanned: '+scanned,'Existing non-empty ALT: '+withAlt,'Existing empty ALT (preserved): '+empty,'Missing ALT before: '+missing,'ALT added/proposed: '+added,'Missing ALT needing manual review: '+unknown.length,'Files changed/proposed: '+changes.length,'','CHANGES',...rows,'','MANUAL REVIEW (unknown image names)',...unknown];
if(apply&&changes.length){
 const backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP03_BACKUP_'));
 for(const c of changes){const dst=path.join(backup,path.relative(root,c.file));fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,c.before,'utf8');}
 try{for(const c of changes)fs.writeFileSync(c.file,c.after,'utf8');}catch(e){for(const c of changes)fs.writeFileSync(c.file,c.before,'utf8');throw e}
 report.push('','Backup: '+backup);
}
const out=path.join(path.dirname(root),'DUETTO_STEP03_ALT_REPORT.txt');fs.writeFileSync(out,report.join('\n'),'utf8');
console.log(report.slice(0,10).join('\n'));console.log('Report: '+out);
if(unknown.length)console.log('Manual review examples:\n'+unknown.slice(0,20).join('\n'));
if(!apply)console.log('Preview only. Run node duetto-step03-alt.cjs --apply after reviewing.');
