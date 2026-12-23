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
   return {status:res.status,body:await res.json()};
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
  assert.equal(state.body.records.length,2);
  const bad=await api('challenge',{role:'patient',address:wallet.address});
  const wrong=await Wallet.createRandom().signMessage(bad.body.message);
  assert.equal((await api('verify',{signature:wrong})).status,401);
  const patient=state.body.addresses.patient;
  assert.equal((await api('role',{role:'doctor'})).status,200);
  assert.equal((await api('search',{address:patient})).status,403);
  assert.equal((await api('role',{role:'patient'})).status,200);
  assert.equal((await api('consent',{allowed:true})).status,200);
  assert.equal((await api('role',{role:'doctor'})).status,200);
  assert.equal((await api('search',{address:patient})).status,200);
  assert.equal((await api('view',{id:0})).body.verified,true);
  assert.equal((await api('role',{role:'patient'})).status,200);
  assert.equal((await api('consent',{allowed:false})).status,200);
  assert.equal((await api('role',{role:'doctor'})).status,200);
  assert.equal((await api('view',{id:0})).status,403);
  assert.equal((await api('signout',{})).status,200);
  assert.equal((await api('state')).body.identity,null);
 } finally {if(child.exitCode===null){child.kill();await once(child,'exit')}}
});
