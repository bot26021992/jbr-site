export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return res.status(500).json({error:"Storage is not enabled yet."});
 const cookie=req.headers.cookie||"";
 const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
 let token=get("jbr_ig_token"),igId=get("jbr_ig_id")||"";
 const H={apikey:key,authorization:"Bearer "+key,"content-type":"application/json"};
 
 let old={};
 try{const r=await fetch(url+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(igId),{headers:H});const j=await r.json().catch(()=>[]);if(j[0])old=j[0].data||{}}catch(e){}
try{const crypto=await import("crypto");const t=(req.headers.authorization||"").replace("Bearer ","");const [bd,sg]=t.split(".");const exp=crypto.createHmac("sha256",key).update(bd||"").digest("base64url");if(!bd||sg!==exp)return res.status(401).json({error:"auth"});const me=JSON.parse(Buffer.from(bd,"base64url")).email;const ar=await fetch(url+"/rest/v1/jbr_accounts?email=eq."+encodeURIComponent(me)+"&select=email,ig_id",{headers:H});const acc=(await ar.json().catch(()=>[]))[0];if(!acc)return res.status(401).json({error:"auth"});if(acc.ig_id&&String(acc.ig_id)!==String(igId))return res.status(403).json({error:"not your Instagram"});if(old.ownerEmail&&old.ownerEmail!==me)return res.status(403).json({error:"not your Instagram"});old.ownerEmail=me;}catch(e){if(e&&e.message)return res.status(401).json({error:"auth"})}
 if(!token&&old.token)token=old.token;
 const data=req.body||{};
 if(data.op==="stock_alerts"){
   const low=(Array.isArray(old.products)?old.products:[]).filter(p=>p.name&&p.stock!==""&&p.stock!=null&&!isNaN(+p.stock)&&+p.stock<=5).map(p=>({name:p.name,stock:+p.stock}));
   const sent=old.stockAlertSent||{};let changed=false;
   for(const x of low){if(sent[x.name]!==x.stock){sent[x.name]=x.stock;changed=true;
     const to=old.email||old.ownerEmail||old.accountEmail||"";
     if(to&&process.env.BREVO_API_KEY){try{await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":process.env.BREVO_API_KEY,"content-type":"application/json"},body:JSON.stringify({sender:{name:"JBR Digital",email:process.env.BREVO_SENDER||"no-reply@jbrdigital.com"},to:[{email:to}],subject:"تنبيه مخزون: "+x.name,textContent:(x.stock<=0?"نفد مخزون المنتج: ":"قرب ينفد مخزون المنتج: ")+x.name+" — المتبقي: "+x.stock})})}catch(e){}}
   }}
   if(changed){old.stockAlertSent=sent;await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data:old}])});}
   return res.status(200).json({low});
 }
 if(data.op==="inbox_list"){return res.status(200).json({messages:Array.isArray(old.inbox)?old.inbox:[]})}
 if(data.op==="inbox_reply"){
   const inbox=Array.isArray(old.inbox)?old.inbox:[];const m=inbox.find(x=>String(x.id)===String(data.id));
   if(!m)return res.status(404).json({error:"not found"});
   const tok=token||old.token;
   if(tok&&igId)await fetch("https://graph.facebook.com/v21.0/"+igId+"/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recipient:{id:m.sender},message:{text:String(data.reply||"")},access_token:tok})});
   m.reply=String(data.reply||"");m.status="replied";old.inbox=inbox;
   await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data:old}])});
   return res.status(200).json({ok:true});
 }
 if(data.op==="posts_list"||data.op==="post_delete"){
   const slim=a=>(Array.isArray(a)?a:[]).map(x=>({id:x.id,caption:x.caption||"",imageUrl:x.imageUrl||"",when:x.when||"",error:x.error||""}));
   if(data.op==="posts_list"){const pub=Array.isArray(old.publishedPosts)?old.publishedPosts:[];
     if(pub.some(x=>x.imageData)){old.publishedPosts=pub.map(x=>({...x,imageData:""}));
      fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data:old}])});}
     return res.status(200).json({scheduled:slim(old.scheduledPosts),published:slim(old.publishedPosts)})}
   old.scheduledPosts=(Array.isArray(old.scheduledPosts)?old.scheduledPosts:[]).filter(x=>String(x.id)!==String(data.id));
   old.publishedPosts=(Array.isArray(old.publishedPosts)?old.publishedPosts:[]).filter(x=>String(x.id)!==String(data.id));
   await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data:old}])});
   return res.status(200).json({ok:true});
 }
 if(data.op==="disconnect"){
   if(igId){old.token="";old.connected=false;
     await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data:old}])});}
   res.setHeader("Set-Cookie",["jbr_ig_token=; Path=/; Max-Age=0; SameSite=Lax","jbr_ig_id=; Path=/; Max-Age=0; SameSite=Lax"]);
   return res.status(200).json({ok:true});
 }
 const removeWord=data.removeBlockedWord;delete data.removeBlockedWord;
 const strip=d=>removeWord?{...d,blockedWords:(d.blockedWords||[]).filter(w=>w!==removeWord)}:d;
 const merged=strip({...old,...data,ownerEmail:old.ownerEmail,igId,token:old.token||token||"",connected:old.connected,orders:old.orders||[],inbox:old.inbox||[],scheduledPosts:old.scheduledPosts||data.scheduledPosts,publishedPosts:old.publishedPosts||data.publishedPosts});
 if(merged.faq){delete merged.faq.products;delete merged.faq.prices}
 const slimPost=x=>{const y={...x};delete y.imageData;return y};
 if(Array.isArray(merged.publishedPosts))merged.publishedPosts=merged.publishedPosts.map(slimPost);
 if(Array.isArray(merged.scheduledPosts))merged.scheduledPosts=merged.scheduledPosts.map(slimPost);
 if(Array.isArray(merged.orders))merged.orders=merged.orders.map(x=>{const y={...x};delete y.conversation;return y});
 if(Array.isArray(merged.inbox))merged.inbox=merged.inbox.slice(-50);
 if("companyInfo" in data||"products" in data||"autoReplyInfo" in data){
   const _wa=merged.whatsappNumber||merged.whatsapp||"";
   if(!merged.companyInfo)merged.companyInfo=[merged.storeName?"اسم الشركة: "+merged.storeName:"",merged.storeDesc&&merged.storeDesc!==merged.companyInfo?"وصف نشاط الشركة: "+merged.storeDesc:""].filter(Boolean).join("\n");
   if(_wa&&!/رقم التواصل\s*:\s*\+?\d/.test(merged.companyInfo||""))merged.companyInfo=((merged.companyInfo||"")+"\nرقم التواصل: "+_wa).trim();
   if(!merged.autoReplyInfo&&merged.faq){const f=merged.faq;merged.autoReplyInfo=[merged.botAnswers||"",f.offers?"العروض المتاحه: "+f.offers:"",f.delivery?"التوصيل: "+f.delivery:"",f.payment?"طرق الدفع: "+f.payment:"",f.returns?"الإرجاع والاستبدال: "+f.returns:"",f.quality?"الجودة والمواد: "+f.quality:""].filter(Boolean).join("\n")}
   if(Array.isArray(merged.products))merged.products=merged.products.map(p=>{const y={...p};y.desc=y.desc||[y.colors?"الألوان المتوفرة: "+y.colors:"",y.sizes?"المقاسات المتوفرة: "+y.sizes:"",y.offers?"العروض والتخفيضات: "+y.offers:""].filter(Boolean).join("\n");y.price=String(y.price||"").replace(/ر\.ق|ريال/g,"").trim();delete y.colors;delete y.sizes;delete y.offers;return y});
   delete merged.whatsappNumber;delete merged.whatsapp;delete merged.faq;delete merged.botAnswers;delete merged.welcome;delete merged.autoReply;delete merged.storeDesc;
 }
 const payload=[{ig_id:igId,data:merged}];
 const r=await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify(payload)});
 if(!r.ok)return res.status(500).json({error:"Could not save: "+r.status+" "+(await r.text()).slice(0,180)});
 return res.status(200).json({ok:true});
}
