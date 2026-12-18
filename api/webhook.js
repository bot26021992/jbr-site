const VERIFY="jbr-verify-2026";
async function loadBot(igId,blobToken){
 const list=await fetch("https://blob.vercel-storage.com?prefix=bots/"+igId+".json",{headers:{authorization:"Bearer "+blobToken,"x-api-version":"7"}});
 const lj=await list.json().catch(()=>({}));
 const b=(lj.blobs||[]).find(x=>x.pathname==="bots/"+igId+".json");
 if(!b)return null;
 return await (await fetch(b.url)).json();
}
async function send(bot,to,message){
 await fetch("https://graph.facebook.com/v21.0/"+bot.igId+"/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recipient:{id:to},message,access_token:bot.token})});
}
export default async function handler(req,res){
 if(req.method==="GET"){
   if(req.query["hub.mode"]==="subscribe"&&req.query["hub.verify_token"]===VERIFY)return res.status(200).send(req.query["hub.challenge"]);
   return res.status(403).send("forbidden");
 }
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 try{
  for(const entry of (req.body&&req.body.entry)||[]){
   const bot=await loadBot(entry.id,blobToken);
   if(!bot||!bot.token)continue;
   for(const ev of entry.messaging||[]){
     if(!ev.message||ev.message.is_echo||!ev.sender)continue;
     const text=String(ev.message.text||"").trim();
     const products=(bot.products||[]).filter(p=>p.name);
     const hit=products.find(p=>text.includes(p.name));
     const wantsProducts=/منتوج|منتج|عندك|عندكم|products|price|ثمن|سعر/.test(text);
     if(hit||wantsProducts){
       const list=hit?[hit]:products;
       if(!list.length){await send(bot,ev.sender.id,{text:bot.autoReply||bot.welcome||"مرحباً بك."});continue}
       await send(bot,ev.sender.id,{text:list.map(p=>p.name+(p.price?" — "+p.price+" ر.ق":"")).join("\n")});
       for(const p of list.slice(0,5))if(p.photo&&String(p.photo).startsWith("http"))await send(bot,ev.sender.id,{attachment:{type:"image",payload:{url:p.photo}}});
       continue;
     }
     const faq=bot.faq||{};
     let answer="";
     if(/توصيل|delivery/.test(text))answer=faq.delivery;
     else if(/دفع|payment/.test(text))answer=faq.payment;
     else if(/طلب|order/.test(text))answer=faq.ordering;
     else if(/عنوان|موقع|location/.test(text))answer=faq.location;
     else if(/عرض|offer/.test(text))answer=faq.offers;
     await send(bot,ev.sender.id,{text:answer||bot.autoReply||bot.welcome||"مرحباً بك، كيف يمكنني مساعدتك؟"});
   }
   for(const ch of entry.changes||[]){
     if(ch.field!=="comments"||!ch.value)continue;
     const text=String(ch.value.text||"");
     const words=bot.blockedWords||[];
     if(words.some(w=>w&&text.includes(w))&&ch.value.id){
       await fetch("https://graph.facebook.com/v21.0/"+ch.value.id+"?hide=true&access_token="+encodeURIComponent(bot.token),{method:"POST"});
     }
   }
  }
 }catch(e){}
 return res.status(200).json({ok:true});
}
