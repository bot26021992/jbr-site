export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return res.status(500).json({error:"Storage is not enabled yet."});
 const cookie=req.headers.cookie||"";
 const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
 let token=get("jbr_ig_token"),igId=get("jbr_ig_id")||"default";
 const H={apikey:key,authorization:"Bearer "+key,"content-type":"application/json"};
 let old={};
 try{const r=await fetch(url+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(igId),{headers:H});const j=await r.json().catch(()=>[]);if(j[0])old=j[0].data||{}}catch(e){}
 if(!token&&old.token)token=old.token;
 const data=req.body||{};
 const removeWord=data.removeBlockedWord;delete data.removeBlockedWord;
 const strip=d=>removeWord?{...d,blockedWords:(d.blockedWords||[]).filter(w=>w!==removeWord)}:d;
 const merged=strip({...old,...data,igId,token:token||old.token||""});
 let rows=[];try{const rr=await fetch(url+"/rest/v1/jbr_bots?select=ig_id,data",{headers:H});rows=await rr.json().catch(()=>[])}catch(e){}
 const payload=(rows&&rows.length?rows:[{ig_id:igId,data:old}]).map(row=>({ig_id:row.ig_id,data:strip({...(row.data||{}),...data})}));
 if(!payload.some(x=>String(x.ig_id)===String(igId)))payload.push({ig_id:igId,data:merged});
 const r=await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify(payload)});
 if(!r.ok)return res.status(500).json({error:"Could not save: "+r.status+" "+(await r.text()).slice(0,180)});
 return res.status(200).json({ok:true});
}
