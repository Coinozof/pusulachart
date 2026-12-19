// Only public assets belong in the webroot. Account records and provider configuration never do.
import {copyFile,mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import {resolve,basename,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {isSiteOrigin} from '../../cloudflare/site-origin.mjs';

export const publicFiles=['index.html','manifest.webmanifest','alert-sw.js','account-workspace.js',
  'avwap3x-panel.js','avwap3x-universe.js'];
export async function stageSite(root,out,origin='') {
  if(origin && !isSiteOrigin(origin,null,origin))throw Error('Provide an exact HTTPS domain origin, with no trailing slash.');
  root=resolve(root);out=resolve(out);
  if(out===root || out===dirname(root) || !basename(out)) throw Error('Use a separate new public directory.');
  const html=await readFile(resolve(root,'index.html'),'utf8');
  if(!/<meta name="pusula-release" content="[0-9]{12}">/.test(html)) throw Error('Release marker missing.');
  for(const name of publicFiles) {
    if(!(await stat(resolve(root,name))).isFile()) throw Error('Missing public asset '+name);
  }
  await mkdir(out,{recursive:false,mode:0o755}); // Never overwrite an older release.
  const hashes={};
  for(const name of publicFiles){
    let data=await readFile(resolve(root,name));
    if(name==='index.html' && origin) {
      if(/<meta\s+name="pusula-host-origin"/.test(html))throw Error('Origin metadata is already present.');
      if(!html.includes('<head>'))throw Error('HTML head missing.');
      data=Buffer.from(html.replace('<head>','<head>\n<meta name="pusula-host-origin" content="'+origin+'">'));
    }
    hashes[name]=createHash('sha256').update(data).digest('hex');
    await writeFile(resolve(out,name),data,{flag:'wx',mode:0o644});
  }
  // These are size variants of the existing PusulaChart icon, not a new logo.
  for(const name of ['icon-192.png','icon-512.png']){
    const from=resolve(root,'ops/vps/icons',name);
    const data=await readFile(from);
    hashes[name]=createHash('sha256').update(data).digest('hex');
    await copyFile(from,resolve(out,name));
  }
  const receipt=out+'.sha256.json';
  await writeFile(receipt,JSON.stringify(hashes,null,2)+'\n',{flag:'wx',mode:0o600});
  return {out,receipt};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    if(!process.argv[2])throw Error('A new public output directory is required.');
    console.log(await stageSite(fileURLToPath(new URL('../../',import.meta.url)),process.argv[2],process.argv[3]||''));
  }catch(error){console.error(error.message);process.exitCode=1;}
}
