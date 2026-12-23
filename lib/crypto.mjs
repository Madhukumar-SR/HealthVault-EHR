import {randomBytes,createCipheriv,createDecipheriv,createHash,timingSafeEqual} from 'node:crypto';
import {CID} from 'multiformats/cid';import * as raw from 'multiformats/codecs/raw';import {sha256} from 'multiformats/hashes/sha2';
export const digest=b=>'0x'+createHash('sha256').update(b).digest('hex');
export async function cidOf(b){return CID.createV1(raw.code,await sha256.digest(b)).toString()}
export function encrypt(text){const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);const data=Buffer.concat([cipher.update(text,'utf8'),cipher.final(),cipher.getAuthTag()]);return{key,blob:Buffer.concat([iv,data])}}
export function decrypt(key,blob){if(key.length!==32||blob.length<28)throw Error('Invalid encrypted envelope');const decipher=createDecipheriv('aes-256-gcm',key,blob.subarray(0,12));decipher.setAuthTag(blob.subarray(-16));return Buffer.concat([decipher.update(blob.subarray(12,-16)),decipher.final()]).toString('utf8')}
export const fixtures=[
{title:'Viral fever consultation',type:'Clinical summary',text:'SYNTHETIC RECORD: Aarav Demo, HV-001. Fictional consultation with Dr. Mira Demo. Example diagnosis: viral fever. No actual examination or treatment instructions.'},
{title:'Blood test report',type:'Lab report',text:'SYNTHETIC RECORD: Aarav Demo, HV-001. Example laboratory report for a fever visit. No actual laboratory measurements. Not for clinical use.'},
{title:'Type 2 diabetes history',type:'Medical history',text:'SYNTHETIC RECORD: Aarav Demo, HV-001. Fictional history of type 2 diabetes. Example clinician: Dr. Nisha Demo. No actual diagnosis or treatment.'},
{title:'Medical bill HV-B001',type:'Medical bill',text:'SAMPLE BILL - NOT PAYABLE. Patient: Aarav Demo (HV-001). Clinician: Dr. Mira Demo. Consultation: INR 500. Sample lab service: INR 350. Total: INR 850. Fictional charges only. No actual payment due.'},
{title:'Medical consultation letter',type:'Medical letter',text:'SAMPLE LETTER - NOT A VALID CERTIFICATE. Patient: Aarav Demo (HV-001). Clinician: Dr. Rohan Demo. This example documents a fictional fever consultation for an academic EHR demonstration. Not signed, not valid for leave, insurance or medical purposes.'},
{title:'Prescription template',type:'Prescription',text:'SYNTHETIC RECORD: Aarav Demo, HV-001. Fictional prescription template. No medication or dosage specified.'},
{title:'Allergy and emergency summary',type:'Emergency summary',text:'SYNTHETIC RECORD: Aarav Demo, HV-001. Example blood group O+ and fictional penicillin allergy. Not valid for clinical decisions.'}];
