import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {campusImages} from '../src/catalog.mjs';
// Fixed, reviewed CC BY-SA 4.0 sources. No arbitrary URL fetches.
const validJpeg=b=>b.length>100&&b.length<=12*1024*1024&&b[0]===255&&b[1]===216&&b[b.length-2]===255&&b[b.length-1]===217;
export async function fetchLocationPhotos(folder,{fetcher=fetch,skip=false}={}){
 await mkdir(folder,{recursive:true});
 return Promise.all(Object.entries(campusImages).map(async ([key,item])=>{
  const target=new URL(`location-${key}.jpg`,folder);
  try{if(validJpeg(await readFile(target)))return {key,status:'local'};}catch{/* A local photo may not exist before the first successful download. */}
  if(skip)return {key,status:'skipped'};
  try{
   const response=await fetcher(item.url,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{'User-Agent':'AppliKadoAcademicProject/1.0 (https://github.com/cinaed-k/AppliKado)','Accept':'image/jpeg'}});
   if(!response.ok||!/^image\/jpeg\b/i.test(response.headers.get('content-type')||''))throw Error('Unexpected image response');
   if(Number(response.headers.get('content-length'))>12*1024*1024)throw Error('Image too large');
   const reader=response.body.getReader(),chunks=[];let size=0;
   try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12*1024*1024)throw Error('Image too large');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
   const bytes=Buffer.concat(chunks);if(!validJpeg(bytes))throw Error('Invalid JPEG');await writeFile(target,bytes);return {key,status:'downloaded'};
  }catch(error){console.warn(`Location image ${key} unavailable: ${error.message}. Local/remote fallback remains available.`);return {key,status:'unavailable'};}
 }));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const results=await fetchLocationPhotos(new URL('../src/media/',import.meta.url));console.log(results);if(results.some(r=>r.status==='unavailable'))process.exitCode=1;}
