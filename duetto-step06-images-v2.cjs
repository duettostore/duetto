'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname,apply=process.argv.includes('--apply');
if(process.argv.slice(2).some(a=>a!=='--apply'))throw Error('Usage: node duetto-step06-images-v2.cjs [--apply]');
if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(path.join(root,'IMG')))throw Error('Save beside index.html and IMG.');
let sharp;
try{sharp=require(path.join(path.dirname(root),'DUETTO_TOOLS','node_modules','sharp'));}
catch{try{sharp=require('sharp')}catch{console.error('Missing sharp. Run npm.cmd install --prefix "..\\DUETTO_TOOLS" sharp');process.exit(1)}}
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifestPath=path.join(path.dirname(root),'DUETTO_STEP06_IMAGE_STATE.json');
let manifest={};if(fs.existsSync(manifestPath)){try{manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))}catch{throw Error('Invalid image state file. No changes made.')}}
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')?[]:e.isDirectory()?walk(path.join(d,e.name)):e.isFile()&&/\.(jpe?g|png|webp)$/i.test(e.name)?[path.join(d,e.name)]:[]);
const rel=f=>path.relative(root,f).split(path.sep).join('/');
const mb=n=>(n/1024/1024).toFixed(2)+' MB';
async function main(){
 const files=walk(path.join(root,'IMG')), changes=[],warnings=[],rows=[];
 let total=0,saved=0,skipped=0;
 for(const f of files){
  const name=rel(f),before=fs.readFileSync(f);total+=before.length;
  
  try{
   const meta=await sharp(before).metadata();
   const ext=path.extname(f).toLowerCase(),expected=ext==='.jpg'||ext==='.jpeg'?'jpeg':ext.slice(1);
   const mismatch=meta.format!==expected;
   if(!['jpeg','png','webp'].includes(meta.format)){warnings.push(name+' | unsupported input format '+meta.format);continue}
   if(!mismatch&&(before.length<120*1024||manifest[name]===hash(before))){skipped++;continue}
   if(expected==='jpeg'&&meta.hasAlpha){const stats=await sharp(before).stats();if(!stats.isOpaque){warnings.push(name+' | actual transparency; JPEG cannot preserve it; unchanged');continue}}
   if((meta.pages||1)>1||(meta.orientation&&meta.orientation!==1)){warnings.push(name+' | animated or EXIF orientation; unchanged');continue}
   // Keep exact pixel dimensions and file format; only re-encode.
   let pipeline=sharp(before).keepMetadata();
   if(expected==='jpeg')pipeline=pipeline.jpeg({quality:85,mozjpeg:true});
   else if(expected==='webp')pipeline=pipeline.webp({quality:85,effort:5});
   else pipeline=pipeline.png({compressionLevel:9,adaptiveFiltering:true,palette:false});
   const after=await pipeline.toBuffer();
   const check=await sharp(after).metadata();
   if(check.width!==meta.width||check.height!==meta.height||check.format!==expected||(expected!=='jpeg'&&meta.hasAlpha&&!check.hasAlpha)){warnings.push(name+' | output validation failed; unchanged');continue}
   const delta=before.length-after.length;
   if(!mismatch&&(delta<10240||delta/before.length<.08)){skipped++;continue}
   changes.push({f,name,before,after});saved+=delta;
   rows.push(name+' | '+meta.format+' -> '+expected+' | '+meta.width+'x'+meta.height+' | '+Math.round(before.length/1024)+' KB -> '+Math.round(after.length/1024)+' KB | saved '+(delta/before.length*100).toFixed(1)+'%');
  }catch(e){warnings.push(name+' | '+e.message)}
 }
 const report=['DUETTO STEP 06 V2 - IMAGE FORMAT & OPTIMIZATION','Mode: '+(apply?'APPLY':'PREVIEW'),'Image files scanned: '+files.length,'Images changed/proposed: '+changes.length,'Skipped (small/already optimized/minimal gain): '+skipped,'Manual review: '+warnings.length,'Total before: '+mb(total),'Total after (estimated in preview): '+mb(total-saved),'Savings: '+mb(saved)+' ('+(total?saved/total*100:0).toFixed(1)+'%)','No HTML, CSS, JS, filenames or image dimensions changed. Formats normalized to filename extension. JPEG/WebP quality 85 (lossy); PNG lossless. Transparent images incompatible with JPEG are skipped.','',...rows,'','WARNINGS',...warnings];
 if(apply&&changes.length){
  const backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP06_BACKUP_'));
  for(const c of changes){const dst=path.join(backup,c.name);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,c.before)}
  const oldState=fs.existsSync(manifestPath)?fs.readFileSync(manifestPath):null;
  try{for(const c of changes){fs.writeFileSync(c.f,c.after);manifest[c.name]=hash(c.after)}fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2))}
  catch(e){for(const c of changes)fs.writeFileSync(c.f,c.before);if(oldState)fs.writeFileSync(manifestPath,oldState);else if(fs.existsSync(manifestPath))fs.unlinkSync(manifestPath);throw e}
  report.push('','Backup: '+backup);console.log('Backup: '+backup);
 }
 const out=path.join(path.dirname(root),'DUETTO_STEP06_IMAGE_REPORT.txt');fs.writeFileSync(out,report.join('\n'));console.log(report.slice(0,10).join('\n'));console.log('Report: '+out);if(warnings.length)console.log(warnings.slice(0,15).join('\n'));if(!apply)console.log('Preview only. Run with --apply after reviewing.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
