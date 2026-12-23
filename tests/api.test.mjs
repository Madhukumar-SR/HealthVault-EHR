import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {Wallet} from 'ethers';

test('HTTP wallet challenge, replay rejection, consent and protected routes', {timeout:90000}, async()=>{
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',NODE_ENV:'test'},stdio:['ignore','pipe','pipe']});
 let output='',errors='';
 child.stderr.on('data',b=>errors+=b);
 try{
  const port=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Server startup timed out: '+errors)),25000);
   child.on('error',e=>{clearTimeout(timer);reject(e)});
   child.on('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+errors))});
   child.stdout.on('data',b=>{output+=b;const m=output.match(/listening on (\d+)/);if(m){clearTimeout(timer);resolve(Number(m[1]))}});
  });
  let cookie='';
  async function api(path,data){
   const res=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-HealthVault':'demo',Cookie:cookie},...(data===undefined?{}:{body:JSON.stringify(data)})});
   const sc=res.headers.get('set-cookie');if(sc)cookie=sc.split(';')[0];
   return {status:res.status,body:res.headers.get('content-type')?.includes('application/pdf')?Buffer.from(await res.arrayBuffer()):await res.json()};
  }
  assert.equal((await api('state')).status,401);
  assert.equal((await api('session',{})).status,200);
  const wallet=Wallet.createRandom();
  const ch=await api('challenge',{role:'patient',address:wallet.address});
  assert.equal(ch.status,200);
  const sig=await wallet.signMessage(ch.body.message);
  assert.equal((await api('verify',{signature:sig})).status,200);
  assert.equal((await api('verify',{signature:sig})).status,401);
  const state=await api('state');assert.equal(state.status,200);assert.equal(state.body.identity,wallet.address);
  assert.equal(state.body.records.length,5);
  const bad=await api('challenge',{role:'patient',address:wallet.address});
  const wrong=await Wallet.createRandom().signMessage(bad.body.message);
  assert.equal((await api('verify',{signature:wrong})).status,401);
  const patient=state.body.addresses.patient;
  assert.equal((await api('role',{role:'doctor'})).status,200);
  assert.equal((await api('search',{address:patient})).status,403);
  assert.equal((await api('role',{role:'patient'})).status,200);
  assert.equal((await api('consent',{doctorId:'d1',minutes:7})).status,400);
  const grant=await api('consent',{doctorId:'d1',minutes:5});assert.equal(grant.status,200);assert.ok(grant.body.expiresAt>Date.now());
  const bill=await api('download',{id:3});assert.equal(bill.status,200);assert.match(bill.body.toString(),/^%PDF-1.4/);
  const card=await api('emergency',{minutes:5});assert.equal(card.status,200);const cardPath=new URL(card.body.url).pathname;assert.equal((await fetch('http://127.0.0.1:'+port+cardPath)).status,200);assert.equal((await api('emergency/revoke',{})).status,200);assert.equal((await fetch('http://127.0.0.1:'+port+cardPath)).status,410);
  assert.equal((await api('role',{role:'doctor',doctorId:'d2'})).status,200);assert.equal((await api('search',{address:patient})).status,403);assert.equal((await api('download',{id:3})).status,403);assert.equal((await api('request-access',{minutes:10})).status,200);
  assert.equal((await api('role',{role:'doctor',doctorId:'d1'})).status,200);
  assert.equal((await api('search',{address:patient})).status,200);assert.equal((await api('download',{id:4})).status,200);
  assert.equal((await api('view',{id:0})).body.verified,true);
  assert.equal((await api('role',{role:'patient'})).status,200);
  assert.equal((await api('consent',{doctorId:'d1',minutes:0})).status,200);
  assert.equal((await api('role',{role:'doctor'})).status,200);
  assert.equal((await api('view',{id:0})).status,403);assert.equal((await api('download',{id:3})).status,403);
  assert.equal((await api('signout',{})).status,200);
  assert.equal((await api('state')).body.identity,null);
 } finally {if(child.exitCode===null){child.kill();await once(child,'exit')}}
});
