import { env, pipeline } from "./transformers-local.mjs";
env.allowLocalModels = false;
env.useBrowserCache = true;
const wasm = env.backends.onnx.wasm;
wasm.numThreads = 1;
wasm.proxy = false;
wasm.wasmPaths = {mjs: new URL("./ort-wasm-simd-threaded.mjs", import.meta.url).href};
const model = "onnx-community/whisper-tiny";
const revision = "ff4177021cc41f7db950912b73ea4fdf7d01d8e7";
const runtimeURL = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0-dev.20250409-89f8206ba4/dist/ort-wasm-simd-threaded.wasm";
const runtimeHash = "f061472c6e77d6d50d079aacdc0ff9b63fee287ddd2cbf46cf62438d3891de2b";
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2,"0")).join("");
async function verifiedRuntime(){
  let cache;
  try { cache = await caches.open("goose-local-dictation-v1"); } catch {}
  const cached = await cache?.match(runtimeURL);
  if(cached){
    const bytes = await cached.arrayBuffer();
    if(await digest(bytes)===runtimeHash)return bytes;
    await cache.delete(runtimeURL).catch(()=>{});
  }
  const response = await fetch(runtimeURL, { credentials:"omit", referrerPolicy:"no-referrer" });
  if(!response.ok)throw Error("WASM download failed");
  const bytes = await response.arrayBuffer();
  if(await digest(bytes)!==runtimeHash)throw Error("WASM integrity check failed");
  await cache?.put(runtimeURL,new Response(bytes)).catch(()=>{});
  return bytes;
}
self.onmessage=async ({data})=>{
 try{
  const audio=data?.audio;
  if(!(audio instanceof Float32Array)||audio.length<4000||audio.length>400000)throw Error("audio length");
  self.postMessage({type:"loading"});
  wasm.wasmBinary = await verifiedRuntime();
  const transcribe = await pipeline("automatic-speech-recognition", model, {revision,device:"wasm",dtype:"q8"});
  self.postMessage({type:"working"});
  const result = await transcribe(audio,{language:"zh",task:"transcribe",return_timestamps:false,max_new_tokens:256});
  self.postMessage({type:"success",text:result.text});
 }catch{
  self.postMessage({type:"failure"});
 }
};
