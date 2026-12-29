import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createCloudStorage} from "../lib/cloud-storage.mjs";
const env={HV_CLOUD_STORAGE_MODE:"synthetic",HV_STORAGE_URL:"https://worker.example",HV_STORAGE_TOKEN:"x".repeat(40)};
const bytes=Buffer.alloc(48,7),hash="0x"+createHash("sha256").update(bytes).digest("hex");
const cid="b"+"a".repeat(58);
test("local mode is unchanged and cloud configuration fails closed",()=>{
 assert.equal(createCloudStorage({}),null);
 assert.throws(()=>createCloudStorage({...env,HV_STORAGE_URL:"http://worker.example"}));
 assert.throws(()=>createCloudStorage({...env,HV_STORAGE_TOKEN:""}));
});
test("encrypted storage round trip uses authenticated Worker and validates digest",async()=>{
 let stored;
 const client=createCloudStorage(env,async(url,req)=>{
  assert.equal(url.href,"https://worker.example/proof/"+hash.slice(2));
  assert.equal(req.headers.Authorization,"Bearer "+env.HV_STORAGE_TOKEN);
  assert.equal(req.redirect,"error");
  if(req.method==="PUT"){stored=Buffer.from(req.body);return Response.json({digest:hash.slice(2),cid});}
  return new Response(stored);
 });
 assert.equal(await client.put(hash,bytes),cid);
 assert.deepEqual(await client.get(hash),bytes);
});
test("tampered bytes, wrong CID metadata and network errors are refused",async()=>{
 const bad=createCloudStorage(env,async()=>new Response(Buffer.alloc(48,9)));
 await assert.rejects(bad.get(hash),{status:502});
 const wrong=createCloudStorage(env,async()=>Response.json({digest:"wrong",cid}));
 await assert.rejects(wrong.put(hash,bytes),{status:502});
 await assert.rejects(wrong.put(hash,Buffer.alloc(48)),{status:502});
 const down=createCloudStorage(env,async()=>{throw Error("offline")});
 await assert.rejects(down.get(hash),{status:502});
});
