import crypto from "crypto";
const URL_=process.env.SUPABASE_URL,KEY=process.env.SUPABASE_SECRET_KEY;
async function db(path,opts={}){const r=await fetch(URL_+"/rest/v1/"+path,{...opts,headers:{apikey:KEY,authorization:"Bearer "+KEY,"content-type":"application/json",prefer:"return=representation",...(opts.headers||{})}});const j=await r.json().catch(()=>null);if(!r.ok)throw Error("db "+r.status);return j}
function hash(p,salt){return crypto.scryptSync(p,salt,32).toString("hex")}
function token(email){const exp=Date.now()+30*864e5;const body=Buffer.from(JSON.stringify({email,exp})).toString("base64url");const sig=crypto.createHmac("sha256",KEY).update(body).digest("base64url");return body+"."+sig}
export function verify(t){try{const[body,sig]=String(t||"").split(".");if(crypto.createHmac("sha256",KEY).update(body).digest("base64url")!==sig)return null;const j=JSON.parse(Buffer.from(body,"base64url"));return j.exp>Date.now()?j.email:null}catch{return null}}
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const{op,email,password,name,business,ig_handle,ig_id}=req.body||{};
 const em=String(email||"").trim().toLowerCase();
 try{
  if(op==="register"){
   if(!em||!password)return res.status(400).json({error:"missing"});
   const salt=crypto.randomBytes(16).toString("hex");
   const rows=await db("jbr_accounts",{method:"POST",body:JSON.stringify({email:em,password_hash:salt+":"+hash(password,salt),name:name||"",store:{business:business||""}})});
   return res.status(200).json({ok:true,token:token(em),account:{email:em,name:name||""}});
  }
  if(op==="login"){
   const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(em)+"&select=*");
   const a=rows&&rows[0];if(!a)return res.status(200).json({account:null});
   const[salt,h]=String(a.password_hash).split(":");
   if(hash(password||"",salt)!==h)return res.status(200).json({account:null});
   return res.status(200).json({token:token(em),account:{email:em,name:a.name||"",username:em,ig_handle:a.ig_handle||"",ig_id:a.ig_id||""}});
  }
  if(op==="link"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));if(!me)return res.status(401).json({error:"auth"});
   await db("jbr_accounts?email=eq."+encodeURIComponent(me),{method:"PATCH",body:JSON.stringify({ig_handle:ig_handle||null,ig_id:ig_id||null})});
   return res.status(200).json({ok:true});
  }
  return res.status(400).json({error:"op"});
 }catch(e){return res.status(500).json({error:String(e.message||e)})}
}
