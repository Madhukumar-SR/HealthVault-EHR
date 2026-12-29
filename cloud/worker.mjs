// Private service-to-service synthetic proof storage. Never expose token to frontend.
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export default {async fetch(request,env){
 if(!env.HV_STORAGE_TOKEN||request.headers.get("Authorization")!=="Bearer "+env.HV_STORAGE_TOKEN)return json({error:"Unauthorized"},401);
 const u=new URL(request.url);
 if(u.pathname==="/health"&&request.method==="GET"){await env.DB.prepare("SELECT 1").first();return json({status:"ok",mode:"synthetic proof"});}
 const m=u.pathname.match(/^\/proof\/([0-9a-f]{64})$/);
 if(!m)return json({error:"Not found"},404);
 const id=m[1];
 if(request.method==="PUT"){
  if(!env.PINATA_JWT)return json({error:"Pinata not configured"},503);
  const len=Number(request.headers.get("content-length"));
  if(!Number.isInteger(len)||len<29||len>4096)return json({error:"Invalid length"},400);
  const reader=request.body?.getReader();if(!reader)return json({error:"Missing body"},400);
  const bytes=new Uint8Array(len);let offset=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>len){await reader.cancel();return json({error:"Invalid length"},400);}bytes.set(value,offset);offset+=value.length;}}finally{reader.releaseLock();}
  if(offset!==len)return json({error:"Invalid length"},400);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
  if(hash!==id)return json({error:"Digest mismatch"},400);
  const old=await env.DB.prepare("SELECT cid FROM proofs WHERE digest=?").bind(id).first();
  if(old&&await env.DOCUMENTS.head(id))return json({digest:id,cid:old.cid});
  const form=new FormData();form.append("file",new Blob([bytes],{type:"application/octet-stream"}),"synthetic-proof.bin");form.append("pinataOptions",JSON.stringify({cidVersion:1}));
  const pin=await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS",{method:"POST",headers:{Authorization:"Bearer "+env.PINATA_JWT},body:form,signal:AbortSignal.timeout(20000)});
  if(!pin.ok)return json({error:"Pinning failed"},502);
  const data=await pin.json();if(typeof data.IpfsHash!=="string"||!/^b[a-z2-7]+$/.test(data.IpfsHash))return json({error:"Invalid CID"},502);
  await env.DOCUMENTS.put(id,bytes,{httpMetadata:{contentType:"application/octet-stream"}});
  await env.DB.prepare("INSERT OR IGNORE INTO proofs(digest,cid,created_at) VALUES(?,?,?)").bind(id,data.IpfsHash,new Date().toISOString()).run();
  return json({digest:id,cid:data.IpfsHash});
 }
 if(request.method==="GET"){
  const row=await env.DB.prepare("SELECT cid FROM proofs WHERE digest=?").bind(id).first();
  const object=await env.DOCUMENTS.get(id);
  if(!row||!object)return json({error:"Not found"},404);
  return new Response(object.body,{headers:{"Content-Type":"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 }
 return json({error:"Method not allowed"},405);
}};
