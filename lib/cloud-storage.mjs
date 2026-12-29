import {createHash} from "node:crypto";
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const invalid=()=>Object.assign(new Error("Encrypted storage verification failed"),{status:502});
export function createCloudStorage(env=process.env,fetcher=fetch){
 if(!env.HV_CLOUD_STORAGE_MODE||env.HV_CLOUD_STORAGE_MODE==="local")return null;
 if(env.HV_CLOUD_STORAGE_MODE!=="synthetic")throw Error("Unknown storage mode");
 const base=new URL(env.HV_STORAGE_URL??"");
 if(base.protocol!=="https:"||base.username||base.password||base.search||base.hash||!env.HV_STORAGE_TOKEN||env.HV_STORAGE_TOKEN.length<32)throw Error("Invalid cloud storage configuration");
 const headers={Authorization:"Bearer "+env.HV_STORAGE_TOKEN};
 const route=hash=>{if(!/^0x[0-9a-f]{64}$/.test(hash))throw invalid();return new URL("/proof/"+hash.slice(2),base.origin)};
 async function call(hash,init){
  try{const result=await fetcher(route(hash),{...init,headers:{...headers,...init.headers},redirect:"error",signal:AbortSignal.timeout(45000)});if(!result.ok)throw invalid();return result;}catch{throw invalid()}
 }
 return {
  async put(hash,blob){
   if(blob.length<29||blob.length>4096||"0x"+sha(blob)!==hash)throw invalid();
   const result=await call(hash,{method:"PUT",headers:{"Content-Type":"application/octet-stream"},body:blob});
   let data;try{data=await result.json()}catch{throw invalid()}
   if(data.digest!==hash.slice(2)||typeof data.cid!=="string"||!/^b[a-z2-7]{20,120}$/.test(data.cid))throw invalid();
   return data.cid;
  },
  async get(hash){
   const result=await call(hash,{method:"GET"});
   const reader=result.body?.getReader();if(!reader)throw invalid();
   const chunks=[];let len=0;
   try{for(;;){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>4096){await reader.cancel();throw invalid()}chunks.push(Buffer.from(value));}}finally{reader.releaseLock()}
   const bytes=Buffer.concat(chunks);
   if(bytes.length<29||"0x"+sha(bytes)!==hash)throw invalid();
   return bytes;
  }
 };
}
