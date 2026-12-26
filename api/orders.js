import crypto from "crypto";
function verify(t){try{const KEY=process.env.SUPABASE_SECRET_KEY;const[body,sig]=String(t||"").split(".");if(crypto.createHmac("sha256",KEY).update(body).digest("base64url")!==sig)return null;const j=JSON.parse(Buffer.from(body,"base64url"));return j.exp>Date.now()?j.email:null}catch{return null}}
export default async function handler(req,res){
 if(req.method==="POST"){const me2=verify((req.headers.authorization||"").replace("Bearer ",""));if(!me2)return res.status(401).json({error:"auth"});
  try{const KEY=process.env.SUPABASE_SECRET_KEY,H={apikey:KEY,authorization:"Bearer "+KEY,"content-type":"application/json"};
   const key=String((req.body&&req.body.at)||"")+"|"+String((req.body&&req.body.phone)||"");
   const rd=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?ig_id=eq.__deleted_orders&select=data",{headers:H});const dd=await rd.json().catch(()=>[]);
   const keys=((dd[0]&&dd[0].data&&dd[0].data.keys)||[]);if(!keys.includes(key))keys.push(key);
   await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:"__deleted_orders",data:{keys:keys.slice(-500)}}])});
   const ra=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?select=ig_id,data",{headers:H});const aa=await ra.json().catch(()=>[]);
   for(const row of aa||[]){if(!row.data||!Array.isArray(row.data.orders))continue;const before=row.data.orders.length;row.data.orders=row.data.orders.filter(x=>String(x.at||"")+"|"+String(x.phone||"")!==key);if(row.data.orders.length!==before)await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:row.ig_id,data:row.data}])})}
  }catch(e){}
  return res.status(200).json({ok:true})}
 if(req.method!=="GET")return res.status(405).json({error:"method"});
 const me=verify((req.headers.authorization||"").replace("Bearer ",""));
 if(!me)return res.status(401).json({error:"auth",orders:[]});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 try{
  let igId="";
  try{const KEY=process.env.SUPABASE_SECRET_KEY;const r=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_accounts?email=eq."+encodeURIComponent(me)+"&select=ig_id",{headers:{apikey:KEY}});const rows=await r.json().catch(()=>[]);igId=(rows&&rows[0]&&rows[0].ig_id)||""}catch(e){}
  const list=await fetch("https://blob.vercel-storage.com?prefix=orders/&v="+Date.now(),{cache:"no-store",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","cache-control":"no-cache"}});
  const lj=await list.json().catch(()=>({}));
  const blobs=(lj.blobs||[]).filter(x=>x.pathname.endsWith(".json"));
  const out=[];
  for(const b of blobs){try{const o=await (await fetch(b.url+(b.url.includes("?")?"&":"?")+"v="+Date.now(),{cache:"no-store"})).json();out.push(o)}catch(e){}}
  if(!igId){try{const KEY=process.env.SUPABASE_SECRET_KEY;const rb=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?select=ig_id,token:data->>token",{headers:{apikey:KEY}});const bb=await rb.json().catch(()=>[]);const hits=(bb||[]).filter(x=>x.token&&!String(x.ig_id).startsWith("mem:")&&x.ig_id!=="__debug");if(hits.length===1)igId=hits[0].ig_id}catch(e){}}
  let filtered=igId?out.filter(o=>String(o.igId||"")===String(igId)):out;
  try{const KEY=process.env.SUPABASE_SECRET_KEY;const r=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?ig_id=eq."+encodeURIComponent(igId)+"&select=data",{headers:{apikey:KEY}});const rows=await r.json().catch(()=>[]);const so=(rows&&rows[0]&&rows[0].data&&rows[0].data.orders)||[];for(const x of so)if(!filtered.some(y=>y.at===x.at&&y.phone===x.phone))filtered.push(x)}catch(e){}
  try{const KEY=process.env.SUPABASE_SECRET_KEY;const ra=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?select=ig_id,data",{headers:{apikey:KEY}});const aa=await ra.json().catch(()=>[]);const allO=[];for(const row of aa||[]){if(String(row.ig_id).startsWith("mem:"))continue;for(const x of (row.data&&row.data.orders)||[])allO.push(x)}const mine=allO.filter(x=>String(x.igId||"")===String(igId));const use=mine.length?mine:allO;for(const x of use)if(!filtered.some(y=>y.at===x.at&&y.phone===x.phone))filtered.push(x)}catch(e){} if(!filtered.length)filtered=out;
  try{const KEY=process.env.SUPABASE_SECRET_KEY;const rd=await fetch(process.env.SUPABASE_URL+"/rest/v1/jbr_bots?ig_id=eq.__deleted_orders&select=data",{headers:{apikey:KEY}});const dd=await rd.json().catch(()=>[]);const keys=((dd[0]&&dd[0].data&&dd[0].data.keys)||[]);filtered=filtered.filter(x=>!keys.includes(String(x.at||"")+"|"+String(x.phone||"")))}catch(e){} filtered.sort((a,b)=>String(b.at||"").localeCompare(String(a.at||"")));
  return res.status(200).json({orders:filtered.slice(0,100)});
 }catch(e){return res.status(200).json({orders:[]})}
}
