'use strict';
// DUETTO – Step 01: normalize personal social URLs. Node.js only.
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const apply = process.argv.includes('--apply');
if (process.argv.slice(2).some(a => a !== '--apply')) {
  console.error('Usage: node duetto-step01-social.cjs [--apply]'); process.exit(1);
}
const facebook = 'https://www.facebook.com/profile.php?id=61597407865484&locale=vi_VN';
if (!fs.existsSync(path.join(root, 'index.html')) || !fs.existsSync(path.join(root,'blog')) || !fs.existsSync(path.join(root,'products'))) {
  console.error('ERROR: Save this file in DUETTO root, alongside index.html, blog and products.'); process.exit(1);
}
function walk(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    if(e.name.startsWith('.') || /^(node_modules|backup|backups|dist|build)$/i.test(e.name))return [];
    const p=path.join(dir,e.name);
    return e.isDirectory()?walk(p):e.isFile()&&/\.html?$/i.test(e.name)?[p]:[];
  });
}
function type(value) {
  try {
    const u=new URL(value.replace(/&amp;/gi,'&').replace(/^\/\//,'https://'));
    const host=u.hostname.toLowerCase().replace(/^(www\.|m\.)/,'');
    const p=decodeURIComponent(u.pathname).replace(/\/+$/,'').toLowerCase();
    if(host==='facebook.com'&&p==='/nguyen.son.940')return 'Facebook';
    if(host==='instagram.com'&&p==='/ng.sok31_')return 'Instagram';
    if(host==='tiktok.com'&&p==='/@ng.sok31_')return 'TikTok';
  }catch{}
  return null;
}
const hrefPattern=/\s+href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
const tokenPattern=/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<a(?=[\s>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const changes=[], totals={Facebook:0,Instagram:0,TikTok:0}; const rows=[];
for(const file of walk(root)){
  const before=fs.readFileSync(file,'utf8'); const local={Facebook:0,Instagram:0,TikTok:0};
  const after=before.replace(tokenPattern,tag=>{
    if(!/^<a(?=[\s>])/i.test(tag))return tag;
    const m=hrefPattern.exec(tag); if(!m)return tag;
    const kind=type(m[1]??m[2]??m[3]); if(!kind)return tag;
    totals[kind]++; local[kind]++;
    if(kind==='Facebook')return tag.replace(hrefPattern,' href="'+facebook.replace(/&/g,'&amp;')+'"');
    // Keep existing anchor, icon and CSS classes to preserve appearance.
    // Remove href and target; no invented or personal social destination.
    let t=tag.replace(hrefPattern,'').replace(/\s+(?:target|aria-disabled|tabindex|title)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,'');
    t=t.replace(/>$/,' aria-disabled="true" tabindex="-1" title="Kênh DUETTO chưa được công bố">');
    return t;
  });
  if(after!==before){changes.push({file,before,after});rows.push(path.relative(root,file)+' | FB '+local.Facebook+' | IG '+local.Instagram+' | TT '+local.TikTok);}
}
const report=['DUETTO STEP 01 – SOCIAL LINKS','Mode: '+(apply?'APPLY':'PREVIEW'),'HTML pages scanned: '+walk(root).length,'Files changed/proposed: '+changes.length,'Facebook replaced: '+totals.Facebook,'Instagram disabled: '+totals.Instagram,'TikTok disabled: '+totals.TikTok,'',...rows];
let backup;
if(apply&&changes.length){
  backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP01_BACKUP_'));
  for(const c of changes){const dest=path.join(backup,path.relative(root,c.file));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,c.before,'utf8');}
  try{for(const c of changes)fs.writeFileSync(c.file,c.after,'utf8');}
  catch(e){for(const c of changes)fs.writeFileSync(c.file,c.before,'utf8');throw e;}
  report.push('', 'Backup: '+backup);
}
report.push('', 'Scope: HTML anchors only. JS-generated links and old generator scripts need separate review; do not rerun old builders without checking.');
const reportFile=path.join(path.dirname(root),'DUETTO_STEP01_SOCIAL_REPORT.txt');
fs.writeFileSync(reportFile,report.join('\n'),'utf8');
console.log(report.join('\n'));console.log('Report: '+reportFile);
if(!apply)console.log('Preview only. Run node duetto-step01-social.cjs --apply after reviewing.');
