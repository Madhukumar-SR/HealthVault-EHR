// Optional Cloudflare Pages same-origin proxy to the existing authorized Render backend.
// Do not deploy unless backend is independently healthy. No credentials in browser.
export async function onRequest({request,env,next}){
 const u=new URL(request.url);
 if(!(/^\/api(?:\/|$)/.test(u.pathname)||/^\/emergency\//.test(u.pathname)||u.pathname==="/health"))return next();
 const origin="https://healthvault-ehr.onrender.com";
 const target=new URL(u.pathname+u.search,origin);
 if(target.origin!==origin)return new Response("Invalid path",{status:400});
 if(!["GET","HEAD","POST"].includes(request.method))return new Response("Method not allowed",{status:405});
 const headers=new Headers(request.headers);headers.delete("host");headers.delete("authorization");headers.delete("cf-access-jwt-assertion");
 if(request.method==="POST"&&headers.get("origin")!==u.origin)return new Response("Forbidden",{status:403});
 return fetch(target,{method:request.method,headers,body:["GET","HEAD"].includes(request.method)?undefined:request.body,redirect:"manual"});
}
