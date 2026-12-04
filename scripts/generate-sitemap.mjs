import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join,relative } from 'node:path';
const root=".",origin="https://rapidcareservices.ca",extension=".html";
const excluded=new Set(['assets','scripts','src','docs','tests','node_modules','admin','api','client','manager','functions','dist','build','sitemap']);
const excludedFiles=/^(404|500|thanks|thank-you|donation-thanks|admin|client|manager|login|setup)\.html$/i;
const output=join(root,'sitemap.xml'),redirects=await readFile(join(root,'_redirects'),'utf8').catch(()=> '');
const redirectsFrom=new Set(redirects.split('\n').map(l=>l.trim().split(/\s+/)).filter(x=>x.length>=3&&/^30[1278]$/.test(x[2])).map(x=>x[0]));
const previous=await readFile(output,'utf8').catch(()=> '');
const images=new Map();
for(const m of previous.matchAll(/<url>([\s\S]*?)<\/url>/g)){const u=m[1].match(/<loc>(.*?)<\/loc>/)?.[1];if(u)images.set(u,[...m[1].matchAll(/<image:image>[\s\S]*?<\/image:image>/g)].map(x=>x[0]));}
const urls=new Set();
const attr=(tag,key)=>tag.match(new RegExp('\\b'+key+'\\s*=\\s*(["\\x27])(.*?)\\1','i'))?.[2];
async function walk(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
  if(e.name.startsWith('.')||excluded.has(e.name))continue;
  const p=join(dir,e.name);
  if(e.isDirectory()){await walk(p);continue;}
  if(!e.isFile()||!/\.html$/i.test(e.name)||excludedFiles.test(e.name))continue;
  const html=await readFile(p,'utf8'),head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';
  if((head.match(/<meta\b[^>]*>/gi)||[]).some(t=>/^(robots|googlebot)$/i.test(attr(t,'name')||'')&&/\b(noindex|none)\b/i.test(attr(t,'content')||'')))continue;
  const tag=(head.match(/<link\b[^>]*>/gi)||[]).find(t=>/\bcanonical\b/i.test(attr(t,'rel')||''));
  const path='/'+relative(root,p).replace(/\\/g,'/').replace(/(^|\/)index\.html$/,'$1').replace(/\.html$/,extension);
  let url;try{url=new URL(tag?attr(tag,'href'):path,origin);}catch{continue;}
  if(url.origin===origin&&!url.search&&!url.hash&&!redirectsFrom.has(url.pathname))urls.add(url.href);
 }
}
await walk(root);
if(!urls.has(origin+'/'))throw new Error('Missing indexable homepage');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+[...urls].sort().map(u=>'  <url><loc>'+esc(u)+'</loc>'+ (images.get(esc(u))||[]).join('')+'</url>').join('\n')+'\n</urlset>\n';
await writeFile(output,xml);
console.log('Sitemap generated:',urls.size);
