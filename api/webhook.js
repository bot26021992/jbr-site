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
 if(exact&&withProducts)return {...withProducts,...exact,products:withProducts.products,storeName:exact.storeName||withProducts.storeName,blockedWords:exact.blockedWords||withProducts.blockedWords,faq:exact.faq||withProducts.faq,welcome:exact.welcome||withProducts.welcome,autoReply:exact.autoReply||withProducts.autoReply,botAnswers:exact.botAnswers||withProducts.botAnswers,commentSettings:exact.commentSettings||withProducts.commentSettings};
 return exact||withProducts||all.find(x=>x.token)||null;
}
async function send(bot,to,message){
 await fetch("https://graph.facebook.com/v21.0/"+bot.igId+"/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recipient:{id:to},message,access_token:bot.token})});
}
async function loadMemory(bot,sender,blobToken){
 try{
  const name="memory/"+bot.igId+"-"+sender+".json";
  const list=await fetch("https://blob.vercel-storage.com?prefix="+name,{headers:{authorization:"Bearer "+blobToken,"x-api-version":"7"}});
  const lj=await list.json().catch(()=>({}));
  const b=(lj.blobs||[]).find(x=>x.pathname===name);
  if(b)return await (await fetch(b.url)).json();
 }catch(e){}
 return {};
}
async function saveMemory(bot,sender,data,blobToken){
 try{
  await fetch("https://blob.vercel-storage.com/memory/"+bot.igId+"-"+sender+".json",{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"application/json","x-add-random-suffix":"0","x-allow-overwrite":"1"},body:JSON.stringify(data)});
 }catch(e){}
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
     const faq=bot.faq||{};
     const memory=await loadMemory(bot,ev.sender.id,blobToken);
     const hit=products.find(p=>text.includes(p.name));
     const shortPrice=/^(كم|بكم|بجم|شكثر|السعر|الثمن)\s*[؟?]?$/.test(text);
     if(shortPrice&&memory.product){
       const p=products.find(x=>x.name===memory.product);
       if(p&&products.length===1){await send(bot,ev.sender.id,{text:p.name+(p.price?" — "+p.price+" ر.ق":"")});continue}
     }
     if(shortPrice&&memory.topic==="offers"&&faq.offers){await send(bot,ev.sender.id,{text:faq.offers});continue}
     if(shortPrice&&products.length){await send(bot,ev.sender.id,{text:products.map(p=>p.name+(p.price?" — "+p.price+" ر.ق":"")).join("\n")});continue}
     const wantsColors=/لون|ألوان|الوان|وش الألوان|فيه ألوان|لون ثاني|color/.test(text);
     const wantsSizes=/مقاس|مقاسات|وش المقاسات|مقاس كبير|مقاسي|size/.test(text);
     if(wantsColors||wantsSizes){
       const target=hit||products.find(x=>x.name===memory.product)||(products.length===1?products[0]:null);
       const kind=wantsColors?"الألوان":"المقاسات";
       if(!target){
         await send(bot,ev.sender.id,{text:kind+" أي منتج تريد؟"+(products.length?"\n"+products.map(p=>p.name).join("\n"):"")});
         await saveMemory(bot,ev.sender.id,{...memory,topic:wantsColors?"colors":"sizes"},blobToken);
         continue;
       }
       const val=wantsColors?target.colors:target.sizes;
       await send(bot,ev.sender.id,{text:val?(kind+" المتوفرة ل"+target.name+": "+val):(faq.products||("لا توجد معلومات عن "+kind+" المتوفرة ل"+target.name+" حالياً."))});
       await saveMemory(bot,ev.sender.id,{product:target.name,topic:wantsColors?"colors":"sizes"},blobToken);
       continue;
     }
     const wantsProducts=/منتوج|منتج|شنو عندكم|وش عندكم|شو عندكم|شو عنكم|شنو عنكم|شو عدكم|عندكم|عنكم|ابي اشوف|أبي أشوف|وريني|اللي عندك|products/.test(text);
     const wantsPrice=/كم السعر|كم الثمن|بكم|بجم|شكثر سعره|شكثر|كم يكلف|السعر لو سمحت|سعر|ثمن|price/.test(text);
     if(hit||wantsProducts||(wantsPrice&&products.length&&!/توصيل/.test(text))){
       const list=hit?[hit]:products;
       if(!list.length){await send(bot,ev.sender.id,{text:faq.prices||bot.autoReply||bot.welcome||"مرحباً بك."});continue}
       await send(bot,ev.sender.id,{text:list.map(p=>p.name+(p.price?" — "+p.price+" ر.ق":"")).join("\n")});
       for(const p of list.slice(0,5))if(p.photo&&String(p.photo).startsWith("http"))await send(bot,ev.sender.id,{attachment:{type:"image",payload:{url:p.photo}}});
       await saveMemory(bot,ev.sender.id,{product:list[0].name,topic:"products"},blobToken);
       continue;
     }
     const rules=[
       ["offers",/عرض|عروض|تخفيض|خصم|فيه عرض|فيه خصم|كم الخصم|العرض لمتى|offer|discount/,faq.offers],
       ["services",/خدمة|خدمات|service/,faq.services],
       ["colors",/لون|ألوان|الوان|وش الألوان|فيه ألوان|لون ثاني|مقاس|مقاسات|وش المقاسات|مقاس كبير|مقاسي|color|size/,faq.products],
       ["availability",/توفر|مخزون|موجود|باقي عندكم|خلص|متى يتوفر|هل هو متوفر|availability|stock/,faq.availability],
       ["ordering",/أريد أن أشتري|اريد ان اشتري|ابي اطلب|أبي أطلب|ابي اشتري|كيف اطلب|ابي واحد|احجز لي|طلب|أطلب|اطلب|order/,faq.ordering],
       ["delivery",/توصيل|توصلون|كم التوصيل|بجم التوصيل|متى يوصل|شحن|delivery|shipping/,faq.delivery],
       ["tracking",/تتبع|أين طلبي|وصل الطلب|tracking/,faq.tracking],
       ["payment",/دفع|أدفع|ادفع|كيف ادفع|تقبلون بطاقة|عندكم كاش|فيه كاش|عند الاستلام|تحويل|سداد|بطاقة|payment|pay/,faq.payment],
       ["returns",/إرجاع|ارجاع|استبدال|استرجاع|اقدر ارجع|فيه استبدال|ما ناسبني|return|exchange/,faq.returns],
       ["warranty",/ضمان|warranty/,faq.warranty],
       ["location",/عنوان|موقع|وين مكانكم|وين المحل|أين موقعكم|أوقات العمل|ساعات العمل|متى تفتح|متى تسكر|location|hours/,faq.location],
       ["contact",/تواصل|اتصال|رقم الهاتف|وش رقمكم|رقمكم|واتساب|ابي اكلمكم|contact|phone/,faq.contact],
       ["special",/جملة|هدية|هدايا|طلب خاص|special|gift/,faq.special],
       ["quality",/جودة|مواد|خامة|وش نوعه|اصلي|أصلي|جودته|quality|material/,faq.quality],
       ["loyalty",/نقاط|ولاء|loyalty|points/,faq.loyalty],
       ["prices",/أسعار|price/,faq.prices]
     ];
     let answer="",topic="";
     for(const [name,re,val] of rules){if(re.test(text)){topic=name;if(val)answer=val;break}}
     if(!answer&&bot.botAnswers){
       const words=text.replace(/[؟?.,!،]/g," ").split(/\s+/).filter(x=>x.length>2);
       let best="",bestScore=0;
       for(const line of String(bot.botAnswers).split(/\n+/)){
         const clean=line.trim(); if(!clean)continue;
         const score=words.filter(x=>clean.includes(x)).length;
         if(score>bestScore){bestScore=score;best=clean}
       }
       if(best&&bestScore>0)answer=best.includes(":")?best.split(":").slice(1).join(":").trim()||best:best;
     }
     if(!answer&&topic==="ordering")answer="ماذا تريد أن تشتري؟";
     await send(bot,ev.sender.id,{text:answer||bot.autoReply||bot.welcome||"مرحباً بك، كيف يمكنني مساعدتك؟"});
     if(topic)await saveMemory(bot,ev.sender.id,{...memory,topic},blobToken);
   }
   for(const ch of entry.changes||[]){
     if(ch.field!=="comments"||!ch.value)continue;
     const text=String(ch.value.text||"");
     const words=bot.blockedWords||[];
     const cs=bot.commentSettings||{};
     const bad=(cs.links&&/(https?:\/\/|www\.|\.com|\.net|\.io)/i.test(text))
       ||(cs.ads&&/(اشترك|تابعني|follow me|اربح|جائزة|مسابقة|رابط في البايو|link in bio|خصم خاص عندي)/i.test(text))
       ||(cs.insults&&/(غبي|حقير|تافه|فاشل|كذاب|نصاب|حرامي|زبالة)/.test(text))
       ||(cs.spam&&/(سيئ|رديء|خايب|ما يستاهل|لا تشتري|احذروا|تجربة سيئة)/.test(text));
     if((bad||words.some(w=>w&&text.includes(w)))&&ch.value.id){
       await fetch("https://graph.facebook.com/v21.0/"+ch.value.id+"?hide=true&access_token="+encodeURIComponent(bot.token),{method:"POST"});
     }
   }
  }
 }catch(e){}
 return res.status(200).json({ok:true});
}
