import {MAX_MEDIA_FILES,MAX_MEDIA_BYTES,media,photo} from "./catalog.mjs";
const types=new Set(["image/jpeg","image/png","image/webp"]);
export function validateFiles(files){
 if(files.length>MAX_MEDIA_FILES)throw Error("Choose up to four images.");
 for(const f of files){if(!types.has(f.type))throw Error("Choose JPG, PNG or WebP images only.");if(!f.size||f.size>MAX_MEDIA_BYTES)throw Error("Each image must be between 1 byte and 5 MB.");}
}
export async function prepareImages(files){
 validateFiles(files);const result=[];
 for(const file of files){
  let bitmap;try{bitmap=await createImageBitmap(file);}catch{throw Error("Could not read an image. Choose a valid JPG, PNG or WebP file.");}
  try{
   if(bitmap.width*bitmap.height>40000000)throw Error("Image dimensions are too large. Use a smaller image.");
   const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)), canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image processing is unavailable in this browser.");ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.85));
   if(!blob||blob.type!=="image/webp"||blob.size>MAX_MEDIA_BYTES)throw Error("Could not optimize this image. Try a smaller photo.");result.push(blob);
  }finally{bitmap.close();}
 }return result;
}
let urls=[];let existingMarkup="";let existingContainer;
export function clearPreviews(){for(const url of urls)URL.revokeObjectURL(url);urls=[];existingMarkup="";existingContainer=undefined;}
export function previewMedia(input){
 const form=input.closest("#edit");if(!form)return;
 if(input.name==="image"){form.querySelector("#stock-preview").innerHTML=photo(Object.hasOwn(media,input.value)?input.value:"campus","Stock cover preview");return;}
 const target=form.querySelector("#media-preview"),fileInput=form.querySelector("#opportunity-images"),status=form.querySelector("#media-status"),remove=form.querySelector('[name="remove_media"]');
 if(!target||!fileInput||!status)return;
 if(existingContainer!==target){clearPreviews();existingContainer=target;existingMarkup=target.innerHTML;}
 for(const url of urls)URL.revokeObjectURL(url);urls=[];
 if(input===remove&&remove.checked)fileInput.value="";
 if(input===fileInput&&fileInput.files.length&&remove)remove.checked=false;
 const files=Array.from(fileInput.files);fileInput.setCustomValidity("");status.textContent="";
 try{validateFiles(files);}catch(error){fileInput.setCustomValidity(error.message);status.textContent=error.message;fileInput.reportValidity();target.innerHTML=existingMarkup;return;}
 if(!files.length){target.innerHTML=remove?.checked?"":existingMarkup;return;}
 target.replaceChildren();files.forEach((file,i)=>{const figure=document.createElement("figure"),img=document.createElement("img"),caption=document.createElement("figcaption"),url=URL.createObjectURL(file);urls.push(url);img.src=url;img.alt=i?"Gallery preview":"Cover preview";caption.textContent=(i?"Gallery "+i:"Cover")+" · "+file.name;figure.append(img,caption);target.append(figure);});
 status.textContent=`${files.length} image(s) selected. Uploads start when you save or publish.`;
}
export function installImageFallback(doc){doc.addEventListener("error",e=>{const img=e.target;if(img?.tagName==="IMG"&&img.dataset.photoFallback){const fallback=img.dataset.photoFallback;delete img.dataset.photoFallback;img.src=fallback;}},true);}
