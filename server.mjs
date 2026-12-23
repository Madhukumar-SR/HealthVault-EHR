import express from 'express';
import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
import {BrowserProvider,ContractFactory,verifyMessage,isAddress,getAddress} from 'ethers';
import ganache from 'ganache';
import QRCode from 'qrcode';
import {encrypt,decrypt,digest,cidOf,fixtures} from './lib/crypto.mjs';
const app=express();app.disable('x-powered-by');
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','no-referrer');res.set('X-Frame-Options','DENY');if(req.path.startsWith('/api'))res.set('Cache-Control','no-store');next()});
app.use(express.json({limit:'16kb'}));
const artifact=JSON.parse(fs.readFileSync(new URL('./build/contract.json',import.meta.url),'utf8'));
const chain=ganache.provider({logging:{quiet:true},chain:{chainId:1337,hardfork:'shanghai'},wallet:{totalAccounts:3},miner:{instamine:'eager'}});
const provider=new BrowserProvider(chain,undefined,{pollingInterval:100});const actors={patient:await provider.getSigner(0),doctor:await provider.getSigner(1),admin:await provider.getSigner(2)};const addresses=Object.fromEntries(await Promise.all(Object.entries(actors).map(async ([k,v])=>[k,await v.getAddress()])));
const sessions=new Map();let totalCreated=0,serial=Promise.resolve();const now=()=>new Date().toISOString();const random=()=>randomBytes(24).toString('hex');
const run=fn=>{const p=serial.then(fn);serial=p.catch(()=>{});return p};
const fail=(status,message)=>Object.assign(Error(message),{status});
const roles=['patient','doctor','admin'];
function audit(s,kind,detail,tx=null){s.activity.unshift({kind,detail,role:s.role,time:now(),tx});s.activity=s.activity.slice(0,100)}
function alert(s,level,title,detail){s.alerts.unshift({level,title,detail,time:now()});s.alerts=s.alerts.slice(0,30)}
function charge(s){if(++s.ops>150)throw fail(429,'Sandbox operation limit reached. Try a fresh session later.')}
async function addRecord(s,index,envelope,role){
 const f=fixtures[index];if(!f)throw fail(400,'Choose an available synthetic sample.');
 if(s.records.length>=16)throw fail(429,'Demo record limit reached.');
 const {key,blob}=envelope;let plain;try{plain=decrypt(key,blob)}catch{throw fail(400,'Invalid encryption envelope.')}
 if(plain!==f.text)throw fail(400,'Only the built-in synthetic samples are accepted.');
 const hash=digest(blob),cid=await cidOf(blob);const receipt=await (await s.contract.connect(actors[role]).upload(hash,cid)).wait();
 const id=s.records.length;s.records.push({id,title:f.title,type:f.type,time:now(),cid,hash,tx:receipt.hash,key,blob});audit(s,'Record uploaded',f.title,receipt.hash);return id
}
async function createSession(){
 for(const [id,s] of sessions)if(Date.now()-s.last>60*60*1000)sessions.delete(id);
 if(sessions.size>=24||totalCreated>=120)throw fail(503,'The demo is at capacity. Please return later.');
 totalCreated++;const id=random();const contract=await new ContractFactory(artifact.abi,artifact.bytecode,actors.patient).deploy(addresses.patient,addresses.doctor,addresses.admin);await contract.waitForDeployment();
 const s={id,contract,role:'patient',records:[],activity:[],alerts:[],views:[],last:Date.now(),ops:0,identity:null,challenge:null};
 await addRecord(s,0,encrypt(fixtures[0].text),'patient');await addRecord(s,1,encrypt(fixtures[1].text),'patient');sessions.set(id,s);return s
}
function getSession(req){const token=(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('hv='))?.slice(3);const s=sessions.get(token);if(!s||Date.now()-s.last>3600000)throw fail(401,'Open a demo workspace to continue.');s.last=Date.now();return s}
const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res,next)).catch(next);
app.get('/health',(req,res)=>res.json({status:'ok',chain:'local EVM',mode:'synthetic demo'}));
app.get('/api/fixtures',(req,res)=>res.json(fixtures));
app.post('/api/session',wrap(async(req,res)=>{if(req.headers['x-healthvault']!=='demo')throw fail(403,'Invalid request origin.');let s;try{s=getSession(req)}catch{ s=await run(createSession);res.cookie('hv',s.id,{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',maxAge:3600000})}res.json({ready:true})}));
app.use('/api',wrap(async(req,res,next)=>{if(req.method!=='GET'&&req.headers['x-healthvault']!=='demo')throw fail(403,'Invalid request origin.');req.s=getSession(req);next()}));
app.post('/api/role',wrap(async(req,res)=>run(async()=>{const s=req.s,role=req.body.role;if(!roles.includes(role))throw fail(400,'Invalid role.');s.role=role;audit(s,'Workspace opened',role+' demo role');res.json({role})})));
app.post('/api/challenge',wrap(async(req,res)=>{const s=req.s;if(!isAddress(req.body.address??'')||!roles.includes(req.body.role))throw fail(400,'Invalid wallet or role.');const address=getAddress(req.body.address);const nonce=random();const message=['Welcome to HealthVault!','Academic demo — wallet ownership verification only.', 'Origin: '+(req.get('host')??'local'),'Role: '+req.body.role,'Wallet: '+address,'Timestamp: '+now(),'Nonce: '+nonce,'No transaction or payment is requested.'].join('\n');s.challenge={message,address,role:req.body.role,expires:Date.now()+180000};res.json({message})}));
app.post('/api/verify',wrap(async(req,res)=>{const s=req.s,c=s.challenge;s.challenge=null;if(!c||c.expires<Date.now())throw fail(401,'Challenge expired.');let signer;try{signer=verifyMessage(c.message,req.body.signature)}catch{throw fail(401,'Invalid signature.')}if(signer!==c.address)throw fail(401,'Wallet signature mismatch.');s.identity=signer;s.role=c.role;audit(s,'Wallet verified','Signed a one-time login challenge');res.json({verified:true})}));
app.post('/api/signout',wrap(async(req,res)=>{req.s.identity=null;req.s.challenge=null;res.json({ok:true})}));
const publicRecord=r=>({id:r.id,title:r.title,type:r.type,time:r.time,cid:r.cid,hash:r.hash,tx:r.tx});
app.get('/api/state',wrap(async(req,res)=>run(async()=>{const s=req.s;const consent=await s.contract.consent();const records=s.role==='patient'?s.records.map(publicRecord):[];res.json({role:s.role,identity:s.identity,addresses,contract:await s.contract.getAddress(),consent,records,recordCount:s.records.length,activity:s.activity,alerts:s.alerts,views:s.views.length,chainId:1337,blocks:Number(await chain.request({method:'eth_blockNumber',params:[]}))})})));
app.post('/api/consent',wrap(async(req,res)=>run(async()=>{const s=req.s;charge(s);if(s.role!=='patient')throw fail(403,'Only the patient controls consent.');if(typeof req.body.allowed!=='boolean')throw fail(400,'Expected a boolean.');const receipt=await(await s.contract.connect(actors.patient).setConsent(req.body.allowed)).wait();audit(s,req.body.allowed?'Access granted':'Access revoked','Demo care provider',receipt.hash);res.json({ok:true,tx:receipt.hash})})));
app.post('/api/upload',wrap(async(req,res)=>run(async()=>{const s=req.s;charge(s);if(s.role==='admin'||!(await s.contract.canAccess(addresses[s.role])))throw fail(403,'Patient consent required.');const {index,key,blob}=req.body;if(typeof key!=='string'||typeof blob!=='string')throw fail(400,'Missing encrypted sample.');const id=await addRecord(s,index,{key:Buffer.from(key,'base64'),blob:Buffer.from(blob,'base64')},s.role);res.json({id})})));
app.post('/api/search',wrap(async(req,res)=>run(async()=>{const s=req.s;charge(s);if(s.role!=='doctor')throw fail(403,'Care provider workspace required.');if(!isAddress(req.body.address??'')||getAddress(req.body.address)!==addresses.patient)throw fail(404,'No matching demo patient.');if(!(await s.contract.canAccess(addresses.doctor))){audit(s,'Access denied','Care provider searched without consent');throw fail(403,'Access denied: patient consent has not been granted.')}return res.json({records:s.records.map(publicRecord)})})));
app.post('/api/view',wrap(async(req,res)=>run(async()=>{const s=req.s;charge(s);if(s.role==='admin'||!(await s.contract.canAccess(addresses[s.role]))){audit(s,'Access denied','Record retrieval refused');throw fail(403,'Access denied: patient consent is required.');}const r=s.records[req.body.id];if(!r)throw fail(404,'Record not found.');const [hash,cid]=await s.contract.connect(actors[s.role]).anchor(r.id);if(hash!==digest(r.blob)||cid!==await cidOf(r.blob))throw fail(409,'Integrity verification failed.');const text=decrypt(r.key,r.blob);const receipt=await(await s.contract.connect(actors[s.role]).logView(r.id)).wait();audit(s,'Record viewed',r.title,receipt.hash);if(s.role==='doctor'){s.views.push(Date.now());if(s.views.filter(x=>Date.now()-x<300000).length===5)alert(s,'High','Rapid record access','Five care-provider views within five minutes.')}res.json({text,title:r.title,verified:true,tx:receipt.hash})})));
app.post('/api/simulate-country',wrap(async(req,res)=>run(async()=>{const s=req.s;charge(s);if(s.role!=='admin')throw fail(403,'Administrator workspace required.');alert(s,'Medium','New-country login (simulation)','Synthetic event: unfamiliar country login. No IP location was collected.');res.json({ok:true})})));
app.get('/api/emergency',wrap(async(req,res)=>{if(req.s.role!=='patient')throw fail(403,'Patient workspace required.');const text='HealthVault DEMO | Fictional patient HV-001 | Emergency card example only | No actual clinical data | Not valid for medical use';res.json({text,qr:await QRCode.toDataURL(text,{width:240,margin:2,color:{dark:'#102b35',light:'#ffffff'}})})}));
app.use('/api',(req,res)=>res.status(404).json({error:'Unknown API route'}));
app.use(express.static('dist'));app.get('*',(req,res)=>res.sendFile(new URL('./dist/index.html',import.meta.url).pathname));
app.use((err,req,res,next)=>{if(!err.status)console.error(err.message);res.status(err.status??500).json({error:err.status?err.message:'Demo service error. Please retry.'})});
const server=app.listen(Number(process.env.PORT??10000),'0.0.0.0',()=>console.log('HealthVault demo listening on '+server.address().port));
