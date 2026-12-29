import {test} from "node:test";
import assert from "node:assert/strict";
import worker from "../cloud/worker.mjs";
import {createHash} from "node:crypto";
const token="synthetic-test-only";
const url="https://example.invalid";
const headers={Authorization:"Bearer "+token};
const base={HV_STORAGE_TOKEN:token};
test("worker rejects unauthorized access",async()=>{
 assert.equal((await worker.fetch(new Request(url+"/health"),base)).status,401);
 assert.equal((await worker.fetch(new Request(url+"/health",{headers}),{})).status,401);
});
test("worker rejects unconfigured storage and oversized writes",async()=>{
 const path=url+"/proof/"+"a".repeat(64);
 const req=()=>new Request(path,{method:"PUT",headers:{...headers,"Content-Length":"4097"},body:new Uint8Array(4097)});
 assert.equal((await worker.fetch(req(),base)).status,503);
 assert.equal((await worker.fetch(req(),{...base,PINATA_JWT:"mock"})).status,400);
});
test("worker rejects digest mismatch and unknown routes",async()=>{
 const bytes=new Uint8Array(32);
 const req=new Request(url+"/proof/"+"a".repeat(64),{method:"PUT",headers:{...headers,"Content-Length":"32"},body:bytes});
 assert.equal((await worker.fetch(req,{...base,PINATA_JWT:"mock"})).status,400);
 assert.equal((await worker.fetch(new Request(url+"/unknown",{headers}),base)).status,404);
});
test("worker retrieves an existing encrypted synthetic proof with mock D1 and R2",async()=>{
 const bytes=new Uint8Array(32).fill(7);
 const id=createHash("sha256").update(bytes).digest("hex");
 const env={...base,DB:{prepare:()=>({bind:()=>({first:async()=>({cid:"bafake"})})})},DOCUMENTS:{get:async()=>({body:bytes})}};
 const res=await worker.fetch(new Request(url+"/proof/"+id,{headers}),env);
 assert.equal(res.status,200);
 assert.deepEqual(new Uint8Array(await res.arrayBuffer()),bytes);
 assert.equal(res.headers.get("Cache-Control"),"no-store");
});
