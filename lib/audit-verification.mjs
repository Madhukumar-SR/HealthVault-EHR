// Verify only transaction hashes already authorized by the calling session.
export async function verifyAuditReceipt(provider,hash){
 if(typeof hash!=="string"||!/^0x[0-9a-fA-F]{64}$/.test(hash))return {status:"unknown"};
 try{
  const receipt=await provider.getTransactionReceipt(hash);
  if(!receipt||typeof receipt.hash!=="string"||receipt.hash.toLowerCase()!==hash.toLowerCase()||!Number.isSafeInteger(receipt.blockNumber)||!/^0x[0-9a-fA-F]{64}$/.test(receipt.blockHash??""))return {status:"unknown"};
  const block=await provider.getBlock(receipt.blockNumber);
  if(!block||block.hash?.toLowerCase()!==receipt.blockHash.toLowerCase())return {status:"unknown"};
  if(receipt.status!==0&&receipt.status!==1)return {status:"unknown"};
  const chainId=Number((await provider.getNetwork()).chainId);
  return {status:receipt.status===1?"confirmed":"reverted",chainId,hash,blockNumber:receipt.blockNumber,blockHash:receipt.blockHash,explorer:chainId===11155111?"https://sepolia.etherscan.io/tx/"+hash:null};
 }catch{return {status:"unknown"}}
}
