// Minimal single-page PDF generator for ASCII demo records only.
const safe=s=>String(s).replace(/[^\x20-\x7e]/g,'-').replace(/[\\()]/g,'\\$&');
const wrap=(s,n=76)=>{const out=[];let line='';for(const word of String(s).split(/\s+/)){if(line&&line.length+word.length+1>n){out.push(line);line=''}line+=(line?' ':'')+word}if(line)out.push(line);return out};
export function recordPDF({title,body,id,hash}){
 const lines=['HEALTHVAULT / ACADEMIC SAMPLE',title,'Patient: Aarav Demo  |  ID: HV-001','Record ID: '+id,'','FICTIONAL - NOT FOR CLINICAL, LEGAL OR PAYMENT USE','',...wrap(body),'','SHA-256 of encrypted record:',...wrap(hash,72),'','Generated for demonstration. Not a signed medical document.'];
 const stream='BT /F1 12 Tf 48 790 Td 17 TL\n'+lines.map((s,i)=>(i?'T* ':'')+'('+safe(s)+') Tj').join('\n')+'\nET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
 let doc='%PDF-1.4\n',offsets=[0];for(let i=0;i<objs.length;i++){offsets.push(Buffer.byteLength(doc));doc+=(i+1)+' 0 obj\n'+objs[i]+'\nendobj\n'}const x=Buffer.byteLength(doc);doc+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n';return Buffer.from(doc)
}
