import {test} from "node:test";
import assert from "node:assert/strict";
import {verifyAuditReceipt} from "../lib/audit-verification.mjs";
const hash="0x"+"a".repeat(64),blockHash="0x"+"b".repeat(64);
const receipt={hash,blockHash,blockNumber:17,status:1};
const mock=(overrides={})=>({getTransactionReceipt:async()=>receipt,getBlock:async()=>({hash:blockHash}),getNetwork:async()=>({chainId:1337n}),...overrides});
test("verified local receipt never links to public explorer",async()=>{
 const result=await verifyAuditReceipt(mock(),hash);
 assert.equal(result.status,"confirmed");assert.equal(result.explorer,null);
});
test("confirmed Sepolia receipt includes matching explorer link",async()=>{
 const result=await verifyAuditReceipt(mock({getNetwork:async()=>({chainId:11155111n})}),hash);
 assert.equal(result.explorer,"https://sepolia.etherscan.io/tx/"+hash);
});
test("missing, mismatched, reorganized or unavailable receipts remain unknown",async()=>{
 for(const provider of [mock({getTransactionReceipt:async()=>null}),mock({getTransactionReceipt:async()=>({...receipt,hash:blockHash})}),mock({getBlock:async()=>({hash})}),mock({getTransactionReceipt:async()=>{throw Error("offline")}})])assert.deepEqual(await verifyAuditReceipt(provider,hash),{status:"unknown"});
});
test("reverted transaction and malformed hash are not successful",async()=>{
 assert.equal((await verifyAuditReceipt(mock({getTransactionReceipt:async()=>({...receipt,status:0})}),hash)).status,"reverted");
 assert.deepEqual(await verifyAuditReceipt(mock(),"bad"),{status:"unknown"});
});
