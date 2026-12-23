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
 if(data.op==="inbox_list"){return res.status(200).json({messages:Array.isArray(old.inbox)?old.inbox:[]})}
 if(data.op==="inbox_reply"){
   const inbox=Array.isArray(old.inbox)?old.inbox:[];const m=inbox.find(x=>String(x.id)===String(data.id));
   if(!m)return res.status(404).json({error:"not found"});
   const tok=token||old.token;
   if(tok&&igId!=="default")await fetch("https://graph.facebook.com/v21.0/"+igId+"/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recipient:{id:m.sender},message:{text:String(data.reply||"")},access_token:tok})});
   m.reply=String(data.reply||"");m.status="replied";old.inbox=inbox;
   await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data:old}])});
   return res.status(200).json({ok:true});
 }
 if(data.op==="posts_list"||data.op==="post_delete"){
   let rows=[];try{const r=await fetch(url+"/rest/v1/jbr_bots?select=ig_id,data",{headers:H});rows=await r.json().catch(()=>[])}catch(e){}
   if(!Array.isArray(rows))rows=[];
   let mine=rows.find(x=>String(x.ig_id)===String(igId));
   if(data.op==="posts_list"){
     const seen=new Set(),sch=[],pub=[];
     for(const x of rows){const d=x.data||{};
       for(const p of (Array.isArray(d.scheduledPosts)?d.scheduledPosts:[]))if(!seen.has("s"+p.id)){seen.add("s"+p.id);sch.push(p)}
       for(const p of (Array.isArray(d.publishedPosts)?d.publishedPosts:[]))if(!seen.has("p"+p.id)){seen.add("p"+p.id);pub.push(p)}}
     return res.status(200).json({scheduled:sch,published:pub});
   }
   for(const row of rows){const d=row.data||{};const before=JSON.stringify([d.scheduledPosts||[],d.publishedPosts||[]]);
     d.scheduledPosts=(Array.isArray(d.scheduledPosts)?d.scheduledPosts:[]).filter(x=>String(x.id)!==String(data.id));
     d.publishedPosts=(Array.isArray(d.publishedPosts)?d.publishedPosts:[]).filter(x=>String(x.id)!==String(data.id));
     if(JSON.stringify([d.scheduledPosts,d.publishedPosts])!==before)
       await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:row.ig_id,data:d}])});
   }
   return res.status(200).json({ok:true});
 }
 if(data.op==="disconnect"){
   let rows=[];try{const r=await fetch(url+"/rest/v1/jbr_bots?select=ig_id,data",{headers:H});rows=await r.json().catch(()=>[])}catch(e){}
   for(const row of (Array.isArray(rows)?rows:[])){const d=row.data||{};if(d.token||d.connected!==false){d.token="";d.connected=false;
     await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:row.ig_id,data:Object.assign({},d)}])});

   }}
   res.setHeader("Set-Cookie",["jbr_ig_token=; Path=/; Max-Age=0; SameSite=Lax","jbr_ig_id=; Path=/; Max-Age=0; SameSite=Lax"]);
   return res.status(200).json({ok:true});
 }
 const removeWord=data.removeBlockedWord;delete data.removeBlockedWord;
 const strip=d=>removeWord?{...d,blockedWords:(d.blockedWords||[]).filter(w=>w!==removeWord)}:d;
 const merged=strip({...old,...data,igId,token:token||old.token||""});
 if(merged.faq){delete merged.faq.products;delete merged.faq.prices}
 const payload=[{ig_id:igId,data:merged}];
 const r=await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify(payload)});
 if(!r.ok)return res.status(500).json({error:"Could not save: "+r.status+" "+(await r.text()).slice(0,180)});
 return res.status(200).json({ok:true});
}
