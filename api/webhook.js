const VERIFY="jbr-verify-2026";
async function loadBot(igId,blobToken){
 const list=await fetch("https://blob.vercel-storage.com?prefix=bots/",{headers:{authorization:"Bearer "+blobToken,"x-api-version":"7"}});
 const lj=await list.json().catch(()=>({}));
 const blobs=(lj.blobs||[]).filter(x=>x.pathname.endsWith(".json"));
 if(!blobs.length)return null;
 const all=[];
 for(const b of blobs){try{all.push(await (await fetch(b.url)).json())}catch(e){}}
 const exact=all.find(x=>String(x.igId)===String(igId));
 const withProducts=all.find(x=>x.token&&(x.products||[]).some(p=>p.name));
 if(exact&&(exact.products||[]).some(p=>p.name))return exact;
 if(exact&&withProducts)return {...withProducts,...exact,products:withProducts.products,storeName:exact.storeName||withProducts.storeName,blockedWords:exact.blockedWords||withProducts.blockedWords,faq:exact.faq||withProducts.faq,welcome:exact.welcome||withProducts.welcome,autoReply:exact.autoReply||withProducts.autoReply};
 return exact||withProducts||all.find(x=>x.token)||null;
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
     const wantsProducts=/منتوج|منتج|متوفر|عندك|عندكم|products|price|ثمن|سعر|كم سعر|بكم/.test(text);
     if(hit||wantsProducts){
       const list=hit?[hit]:products;
       if(!list.length){await send(bot,ev.sender.id,{text:bot.autoReply||bot.welcome||"مرحباً بك."});continue}
       await send(bot,ev.sender.id,{text:list.map(p=>p.name+(p.price?" — "+p.price+" ر.ق":"")).join("\n")});
       for(const p of list.slice(0,5))if(p.photo&&String(p.photo).startsWith("http"))await send(bot,ev.sender.id,{attachment:{type:"image",payload:{url:p.photo}}});
       continue;
     }
     const faq=bot.faq||{};
     const rules=[
       [/عرض|عروض|تخفيض|خصم|offer|discount/,faq.offers],
       [/خدمة|خدمات|service/,faq.services],
       [/لون|ألوان|مقاس|مقاسات|color|size/,faq.products],
       [/توفر|متوفرة في المخزون|مخزون|موجود|availability|stock/,faq.availability],
       [/طلب|أطلب|اطلب|order/,faq.ordering],
       [/توصيل|شحن|delivery|shipping/,faq.delivery],
       [/تتبع|أين طلبي|وصل الطلب|tracking/,faq.tracking],
       [/دفع|أدفع|ادفع|payment|pay/,faq.payment],
       [/إرجاع|ارجاع|استبدال|استرجاع|return|exchange/,faq.returns],
       [/ضمان|warranty/,faq.warranty],
       [/عنوان|موقع|أوقات العمل|ساعات العمل|متى تفتح|location|hours/,faq.location],
       [/تواصل|اتصال|رقم الهاتف|واتساب|contact|phone/,faq.contact],
       [/جملة|هدية|هدايا|طلب خاص|special|gift/,faq.special],
       [/جودة|مواد|خامة|quality|material/,faq.quality],
       [/نقاط|ولاء|loyalty|points/,faq.loyalty],
       [/سعر|أسعار|ثمن|بكم|price/,faq.prices]
     ];
     let answer="";
     for(const [re,val] of rules){if(re.test(text)&&val){answer=val;break}}
     if(!answer&&bot.botAnswers)answer="";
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
