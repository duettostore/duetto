'use strict';
// Step 02: inspect heading structure; normalize extra H1s on selected pages.
const fs=require('node:fs'), path=require('node:path');
const root=__dirname, args=process.argv.slice(2), apply=args.includes('--apply');
const selected=args.filter(a=>a.startsWith('--file=')).map(a=>a.slice(7).replace(/\\/g,'/'));
if(args.some(a=>a!=='--apply'&&!a.startsWith('--file='))){console.error('Usage: node duetto-step02-heading.cjs [--file=index.html] [--apply]');process.exit(1);}
if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(path.join(root,'blog'))||!fs.existsSync(path.join(root,'products'))){console.error('Place this file beside index.html in DUETTO root.');process.exit(1);}
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name.startsWith('.')||/^(node_modules|backup|backups|dist|build)$/i.test(e.name)?[]:e.isDirectory()?walk(path.join(d,e.name)):e.isFile()&&/\.html?$/i.test(e.name)?[path.join(d,e.name)]:[]);
const rel=f=>path.relative(root,f).split(path.sep).join('/');
const strip=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const protectedPattern=/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const headingPattern=/<h([1-6])(?=[\s>])((?:[^"'<>]|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/h\1\s*>/gi;
const files=walk(root), report=[], changes=[]; let multi=0,zero=0,single=0,skipped=0;
for(const file of files){
  const before=fs.readFileSync(file,'utf8'), name=rel(file);
  if(/^google[\w-]+\.html$/i.test(name)){skipped++;continue;}
  // Mask non-rendered blocks without changing offsets.
  const masked=before.replace(protectedPattern,m=>' '.repeat(m.length));
  const headings=[...masked.matchAll(headingPattern)];
  const ones=headings.filter(m=>m[1]==='1');
  const counts=Array.from({length:6},(_,i)=>headings.filter(m=>Number(m[1])===i+1).length);
  if(ones.length===0){zero++;report.push(name+' | NO H1 (manual review)');continue;}
  if(ones.length===1){single++;continue;}
  multi++;
  report.push(name+' | '+counts.map((n,i)=>'H'+(i+1)+'='+n).join(' '));
  ones.forEach((m,i)=>report.push('  '+(i+1)+' '+(i===0?'KEEP':'PROPOSE H2')+' | '+(strip(m[3])||'[empty or image-only heading]')));
  // Avoid guessing when the first heading lacks a readable title.
  if(!strip(ones[0][3])){report.push('  SKIP: first H1 has no readable text.');continue;}
  if(selected.length&&!selected.includes(name))continue;
  let after=before;
  for(const m of ones.slice(1).reverse()){
    const old=before.slice(m.index,m.index+m[0].length);
    const replacement=old.replace(/^<h1(?=[\s>])/i,'<h2').replace(/<\/h1\s*>$/i,'</h2>');
    after=after.slice(0,m.index)+replacement+after.slice(m.index+m[0].length);
  }
  if(after!==before)changes.push({file,before,after,number:ones.length-1});
}
const lines=['DUETTO STEP 02 - HEADING AUDIT','Mode: '+(apply?'APPLY':'PREVIEW'),'HTML scanned: '+files.length,'Verification pages skipped: '+skipped,'Pages with exactly one H1: '+single,'Pages with multiple H1: '+multi,'Pages missing H1: '+zero,'Files changed/proposed: '+changes.length,'Additional H1 converted/proposed: '+changes.reduce((n,c)=>n+c.number,0),'Scope: '+(selected.length?selected.join(', '):'all eligible HTML pages'),'','HEADING DETAILS',...report];
if(apply&&changes.length){
  const backup=fs.mkdtempSync(path.join(path.dirname(root),'DUETTO_STEP02_BACKUP_'));
  for(const c of changes){const dest=path.join(backup,rel(c.file));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,c.before,'utf8');}
  try{for(const c of changes)fs.writeFileSync(c.file,c.after,'utf8');}
  catch(e){for(const c of changes)fs.writeFileSync(c.file,c.before,'utf8');throw e;}
  lines.push('','Backup: '+backup);
}
lines.push('','Review heading order and Live Server appearance. CSS selectors targeting h1 specifically or JavaScript may need adjustment. Missing H1 is audit-only.');
const out=path.join(path.dirname(root),'DUETTO_STEP02_HEADING_REPORT.txt');fs.writeFileSync(out,lines.join('\n'),'utf8');console.log(lines.join('\n'));console.log('Report: '+out);
if(!apply)console.log('Preview only. Review the KEEP heading before applying.');
