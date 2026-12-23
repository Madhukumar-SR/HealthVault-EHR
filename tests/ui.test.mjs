import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {createServer} from 'vite';
test('React renders landing, patient, doctor, admin and privacy views without a blank screen', {timeout:30000}, async()=>{
 const vite=await createServer({server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {App}=await vite.ssrLoadModule('/src/main.jsx');
  const render=(props={})=>renderToString(React.createElement(App,props));
  assert.match(render(),/Continue with MetaMask/);assert.doesNotMatch(render(),/Explore instant demo/);
  const patient={id:'HV-001',name:'Aarav Demo',age:29,bloodGroup:'O+',conditions:['Viral fever'],allergies:['Sample allergy'],emergencyNote:'Fictional'};
  const doctors=[{id:'d1',name:'Dr. Mira Demo',specialty:'General medicine'}];
  const state={role:'patient',identity:null,patient,doctors,doctorId:'d1',addresses:{patient:'0x12345678901234567890',doctor:'0x22345678901234567890',admin:'0x32345678901234567890'},contract:'0x42345678901234567890',consent:true,consentExpiresAt:Date.now()+300000,permissions:[{...doctors[0],expiresAt:Date.now()+300000}],requests:[],card:null,records:[{id:0,title:'Medical bill',type:'Medical bill',time:new Date().toISOString(),cid:'bafksampleidentifier'}],recordCount:1,activity:[],alerts:[],views:0,blocks:7};
  assert.match(render({initialState:state}),/Time-limited doctor access/);
  assert.match(render({initialState:state}),/Medical bill/);assert.doesNotMatch(render({initialState:state}),/DEMO ROLE SWITCH/);
  assert.match(render({initialState:state,initialPage:'privacy'}),/Generate patient QR/);
  assert.match(render({initialState:{...state,role:'doctor'}}),/Care provider identity/);
  assert.match(render({initialState:{...state,role:'admin'}}),/Recent anomaly alerts/);
  assert.match(render({initialState:state,initialPage:'activity'}),/Access history/);
 }finally{await vite.close()}
});
