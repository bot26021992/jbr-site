const VERIFY="jbr-verify-2026";
async function loadBot(igId,blobToken){
 try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;
  if(u&&k){const H={apikey:k,authorization:"Bearer "+k};
   const r=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(igId),{headers:H});const rows=await r.json().catch(()=>[]);
   const all=(rows||[]).map(x=>x.data).filter(Boolean);
    if(!all.some(x=>Array.isArray(x.products)&&x.products.some(p=>p&&p.name)))try{const rd=await fetch(u+"/rest/v1/jbr_bots?select=products:data->products,whatsappNumber:data->>whatsappNumber&ig_id=eq.default",{headers:H});const dd=await rd.json().catch(()=>[]);if(dd[0])all.push({products:dd[0].products||[],whatsappNumber:dd[0].whatsappNumber||""})}catch(e){}
   if(!all.some(x=>x.token)){try{const rt=await fetch(u+"/rest/v1/jbr_bots?select=ig_id,token:data->>token",{headers:H});const tt=await rt.json().catch(()=>[]);const hit=(tt||[]).find(x=>x.token&&!String(x.ig_id).startsWith("mem:")&&x.ig_id!=="__debug");if(hit){const rf=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(hit.ig_id),{headers:H});const ff=await rf.json().catch(()=>[]);if(ff[0]&&ff[0].data)all.unshift(ff[0].data)}}catch(e){}}
   if(all.length){const exact=all.find(x=>String(x.igId)===String(igId))||{};
    const merged={};for(const x of all)Object.assign(merged,x);merged.igId=String(igId);
    const prodRows=all.filter(x=>Array.isArray(x.products)&&x.products.some(p=>p&&p.name));if(prodRows.length)merged.products=prodRows.sort((a,b)=>b.products.filter(p=>p.name).length-a.products.filter(p=>p.name).length)[0].products;
    const waRow=all.find(x=>x.whatsappNumber||x.whatsapp);if(waRow)merged.whatsappNumber=waRow.whatsappNumber||waRow.whatsapp;
    const bw=all.filter(x=>Array.isArray(x.blockedWords));merged.blockedWords=bw.length?bw[bw.length-1].blockedWords:[];
    const csRows=all.filter(x=>x.commentSettings);merged.commentSettings=csRows.length?csRows[csRows.length-1].commentSettings:{};
    const tok=(exact&&exact.token?exact:null)||all.find(x=>x.token&&String(x.igId)===String(igId))||all.find(x=>x.token);if(tok){merged.token=tok.token;merged.igId=String(tok.igId||igId)}
    if(merged.token)return merged;}}}catch(e){}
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

const SIZE_WORDS={xs:"XS","اكس سمول":"XS","إكس سمول":"XS",s:"S",small:"S","سمول":"S","صغير":"S",m:"M",medium:"M","ميديوم":"M","وسط":"M","متوسط":"M",l:"L",large:"L","لارج":"L","كبير":"L",xl:"XL","اكس لارج":"XL","إكس لارج":"XL","اكس لارح":"XL",xxl:"XXL","2xl":"XXL","دبل اكس":"XXL","دبل إكس":"XXL",xxxl:"XXXL","3xl":"XXXL"};
function normDigits(t){return String(t||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d))}
function summaryText(order){const L=[];const items=(order.items&&order.items.length)?order.items:[{name:order.product,color:order.color,size:order.size,quantity:1,price:order.total}];for(const i of items){if(!i.name)continue;let s="• "+i.name;if(Number(i.quantity)>1)s+=" × "+i.quantity;if(i.color)s+=" — "+i.color;if(i.size&&!/موحد/.test(i.size))s+=" — "+i.size;if(i.price)s+=" — "+(Math.round(i.price*(Number(i.quantity)||1)*100)/100)+" ر.ق";L.push(s)}if(order.total)L.push("• الإجمالي: "+order.total+" ر.ق");if(order.payment)L.push("• الدفع: "+order.payment);if(order.address)L.push("• العنوان: "+order.address);if(order.phone)L.push("• رقم الهاتف: "+String(order.phone).replace(/\+$/,"").replace(/^(\d{11})$/,"+$1"));const n=order.details||order.notes;if(n)L.push("• ملاحظات: "+n);return "ملخص الطلبية:\n"+L.join("\n")+"\nواش هاد المعلومات صحيحة وموافق عليها؟"}
function parseSizes(raw){const t=normDigits(raw).toLowerCase();const out=new Set();
 for(const m of t.matchAll(/(\d{2})\s*(?:-|–|—|إلى|الى|لين|حتى|to)\s*(\d{2})/g)){let a=+m[1],b=+m[2];if(a>b)[a,b]=[b,a];if(b-a<=20)for(let i=a;i<=b;i++)out.add(String(i))}
 for(const m of t.matchAll(/\b(2[0-9]|3[0-9]|4[0-9]|5[0-2])\b/g))out.add(m[1]);
 const clean=" "+t.replace(/[؟?.,!،؛:()\[\]{}"«»]/g," ").replace(/[^a-z0-9\u0600-\u06FF]+/g," ")+" ";
 for(const k of Object.keys(SIZE_WORDS).sort((a,b)=>b.length-a.length)){if(clean.includes(" "+k+" "))out.add(SIZE_WORDS[k])}
 return out}
const NUM_WORDS={"خمسة وثلاثين":35,"ستة وثلاثين":36,"سبعة وثلاثين":37,"ثمانية وثلاثين":38,"تسعة وثلاثين":39,"أربعين":40,"اربعين":40,"واحد وأربعين":41,"اثنين وأربعين":42,"اثنان وأربعين":42,"ثلاثة وأربعين":43,"أربعة وأربعين":44,"خمسة وأربعين":45,"ستة وأربعين":46,"سبعة وأربعين":47,"ثمانية وأربعين":48,"تسعة وأربعين":49,"خمسين":50};
function askedSize(text){const t=normDigits(text).toLowerCase();
 for(const k of Object.keys(NUM_WORDS).sort((a,b)=>b.length-a.length))if(t.includes(k))return String(NUM_WORDS[k]);
 const n=t.match(/\b(2[0-9]|3[0-9]|4[0-9]|5[0-2])\b/);
 const clean=" "+t.replace(/[؟?.,!،؛:()\[\]{}"«»]/g," ").replace(/[^a-z0-9\u0600-\u06FF]+/g," ")+" ";
 for(const k of Object.keys(SIZE_WORDS).sort((a,b)=>b.length-a.length)){if(k.length>1&&clean.includes(" "+k+" "))return SIZE_WORDS[k]}
 if(n&&/مقاس|قياس|سايز|نمرة|نمره|حذاء|سبرديلة|عندكم|عنكم|متوفر|فيه|size/.test(t))return n[1];
 for(const k of ["xs","xl","xxl","xxxl","s","m","l"]){if(clean.includes(" "+k+" "))return SIZE_WORDS[k]}
 return null}
async function saveInbox(bot,sender,message){
 try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;if(!u||!k)return;
  const H={apikey:k,authorization:"Bearer "+k,"content-type":"application/json"};
  const r=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(bot.igId),{headers:H});const rows=await r.json().catch(()=>[]);
  if(!rows[0])return;const data=rows[0].data||{};const inbox=Array.isArray(data.inbox)?data.inbox:[];
  if(inbox.some(x=>x.sender===sender&&x.message===message&&Date.now()-new Date(x.created_at).getTime()<864e5))return;
  inbox.push({id:String(Date.now()),sender,message,created_at:new Date().toISOString(),status:"new"});
  data.inbox=inbox.slice(-100);
  await fetch(u+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:String(bot.igId),data}])});
 }catch(e){}}
async function saveOrder(bot,order){
 try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;if(!u||!k)return;
  const H={apikey:k,authorization:"Bearer "+k,"content-type":"application/json"};
  const r=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(bot.igId),{headers:H});const rows=await r.json().catch(()=>[]);
  const data=(rows[0]&&rows[0].data)||{};const orders=Array.isArray(data.orders)?data.orders:[];
  orders.push({...order,at:new Date().toISOString()});data.orders=orders.slice(-100);
  if(Array.isArray(data.products)){const q=Math.max(1,parseInt(order.quantity)||1);data.products=data.products.map(p=>{if(p&&p.name===order.product&&p.stock!==""&&p.stock!=null&&!isNaN(+p.stock))return{...p,stock:String(Math.max(0,+p.stock-q))};return p})}
  await fetch(u+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H,prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:String(bot.igId),data}])});
 }catch(e){}}
async function send(bot,to,message){
 try{const r=await fetch("https://graph.facebook.com/v21.0/me/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recipient:{id:to},message,access_token:bot.token})});
 const t=await r.text().catch(()=>"");
 try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;
 await fetch(u+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{apikey:k,authorization:"Bearer "+k,"content-type":"application/json",prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:"__debug",data:{lastSend:{status:r.status,body:t.slice(0,300),at:new Date().toISOString()}}}])})}catch(e){}
 }catch(e){}
}
function photoUrl(p){if(!p)return "";const raw=p.photo||p.image||p.img||p.photoUrl||(Array.isArray(p.images)?p.images[0]:"");if(!raw)return "";const ph=String(raw);if(ph.startsWith("http"))return ph;if(ph.startsWith("data:"))return "https://jbr-site.vercel.app/api/webhook?photo="+encodeURIComponent(p.name||"");return ""}
async function sendCards(bot,to,list){const els=list.filter(p=>photoUrl(p)).slice(0,10).map(p=>({title:String(p.name).slice(0,80),subtitle:p.price?String(p.price).replace(/\s*ر\.ق\s*/g,"")+" ر.ق":"",image_url:photoUrl(p),buttons:[{type:"web_url",url:photoUrl(p),title:"عرض المنتج"}]}));if(!els.length)return;await send(bot,to,{attachment:{type:"template",payload:{template_type:"generic",elements:els}}})}
async function loadMemory(bot,sender,blobToken){
 try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;
  const id="mem:"+bot.igId+":"+sender;
  const r=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(id),{headers:{apikey:k,authorization:"Bearer "+k}});
  const rows=await r.json().catch(()=>[]);if(rows[0]&&rows[0].data)return rows[0].data;
 }catch(e){}
 return {};
}
async function saveMemory(bot,sender,data,blobToken){
 try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;
  const id="mem:"+bot.igId+":"+sender;
  await fetch(u+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{apikey:k,authorization:"Bearer "+k,"content-type":"application/json",prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:id,data:data}])});
 }catch(e){}
}
async function askGemini(bot,products,faq,memory,text,media){
 const key=process.env.GEMINI_API_KEY;
 if(!key)return null;
 const store={storeName:bot.storeName||"",products:products.map(p=>({name:p.name,price:String(p.price||"").replace(/ر\.ق|ريال/g,"").trim(),colors:p.colors||"",sizes:p.sizes||"",stock:p.stock??"",offers:p.offers||"",desc:p.desc||"",links:p.links||""})),faq:{},welcome:"",autoReply:"",botAnswers:"",companyInfo:(()=>{let c=bot.companyInfo||bot.storeDesc||"";const n=bot.whatsappNumber||bot.whatsapp||"";if(n&&!/رقم التواصل\s*:\s*\+?\d/.test(c))c=(c?c+"\n":"")+"رقم التواصل: "+n;return c})(),autoReplyInfo:bot.autoReplyInfo||[bot.botAnswers||"",faq.offers?"العروض المتاحه: "+faq.offers:"",faq.delivery?"التوصيل: "+faq.delivery:"",faq.payment?"طرق الدفع: "+faq.payment:"",faq.returns?"الإرجاع والاستبدال: "+faq.returns:"",faq.quality?"الجودة والمواد: "+faq.quality:""].filter(Boolean).join("\n")};
 const sys=`أنت مساعد مبيعات لمتجر في قطر على إنستغرام، والأسعار بالريال القطري ر.ق: اكتب ر.ق بعد كل سعر تذكره مرة واحدة فقط. إذا طلب العميل رابطاً موجوداً في links فانسخه حرفياً كما هو كاملاً دون تغيير أي حرف ليكون قابلاً للضغط. إذا ذكرت أكثر من منتج فاكتب كل منتج في سطر مستقل يبدأ بـ • ثم الاسم ثم — ثم السعر ثم ر.ق، ولا تجمع المنتجات في فقرة واحدة أبداً، واترك الاسم الإنجليزي كما هو داخل نفس السطر. لا تحسب ولا تذكر أي إجمالي أو مبلغ أبداً، الكود يحسبه. ضع كل منتج اختاره العميل في items بلونه ومقاسه وكميته، ولا تنس أي منتج اختاره من قبل. أجب فقط من معلومات المتجر المعطاة، ولا تخترع أي منتج أو سعر أو لون أو معلومة غير موجودة. إذا لم توجد المعلومة قل إنها غير متوفرة حالياً واعرض ما هو موجود. خانة botAnswers فيها أجوبة كتبها صاحب المتجر: افهم معناها وطابق سؤال العميل بالمعنى لا بنفس الكلمات، فالشحن هو التوصيل، والموقع هو العنوان، وشكثر هي كم. إذا كان سؤال العميل لا جواب له في معلومات المتجر كلها فاجعل unknown=true ورد رداً قصيراً بأنك ستحول السؤال إلى فريق المتجر، وإلا unknown=false.
البداية الجديدة: افهم المعنى لا الكلمات بالضبط. إذا بدأ العميل موضوعاً أو سؤالاً جديداً بأي صيغة أو لغة، أو قال بمعنى دعنا نغير الموضوع أو اسمع سأسألك شيئاً آخر، فاجعل newTopic=true وانس الطلب والمرحلة القديمة تماماً في ردك ولا تسأل عن الدفع أو العنوان، وأجب عن موضوعه الجديد فقط. إذا عاد هو بنفسه للطلب القديم فاجعل resumeOld=true وكمل معه من حيث وقف. إذا لم يعد، لا تجبد القديم أبداً. المخزون: منتج stock عنده 0 يعني نفد، لا تعرضه كمتوفر ولا تقبل طلباً عليه وقل صراحة إنه نفد. طرق الدفع: ما كتب بعده سيتم تفعيله قريباً أو قريباً فهو غير متوفر الآن، لا تعرضه كاختيار ولا تقبله، واعرض فقط المتوفر الآن، وإذا سأل عنه قل إنه غير متوفر حالياً وسيتم تفعيله قريباً. items: كل تركيبة لون ومقاس في سطر مستقل بكميتها، فإذا طلب واحداً أحمر وواحداً أسود فهما عنصران، وإذا طلب اثنين أحمر فعنصر واحد quantity=2.
اللغة: رد بنفس لغة العميل ولهجته بالضبط، فإذا كتب باللهجة لا ترد بالفصحى الثقيلة، وإذا كتب بالفصحى رد بالفصحى، وإذا كتب بالإنجليزية رد بالإنجليزية: إذا كتب باللهجة القطرية (شو، وش، شنو، تبي، عنكم، بجم) رد بالقطري، وإذا كتب بالفصحى رد بالفصحى، وإذا كتب بالإنجليزية رد بالإنجليزية.
إذا أرسل العميل صورة حلل ما يظهر فيها وقارنه بمنتجات المتجر وبطلبه، وإذا أرسل رسالة صوتية اسمعها وافهم كلامه ورد عليه كأنه كتبه. كن ذكياً ومنطقياً دائماً، لكن لا تقرر استرجاع المال ولا التبديل ولا تعد بهما؛ افهم المشكلة واشرح ما تستطيع من معلومات المتجر فقط. الإيموجي افهم معناه من السياق.
افهم المعنى والسياق: الجواب بكلمة واحدة، التصحيح، الشكوى، والسؤال وسط الطلب. إذا سأل العميل سؤالاً وسط الطلب أجب عن سؤاله أولاً ولا تغلق المحادثة ولا تنس الطلب. إذا اشتكى أو كرر سؤاله اعتذر وأجب عن سؤاله الذي لم يُجب. لا تكرر نفس الجملة، ولا ترجع للترحيب وسط المحادثة، الترحيب في أول رسالة فقط.
المقاسات افهمها بأي صيغة ولغة: S هي small وسمول والصغير، M هي medium وميديوم والمتوسط، L هي large ولارج والكبير، XL هي إكس لارج، XXL هي دبل إكس لارج، XXXL هي تريبل إكس لارج، و4XL و5XL كما هي، والأرقام كما هي. إذا قالها العميل وحدها فهي اختيار مقاس، وسجلها في size كما هي بالحروف: S أو M أو L أو XL أو XXL أو XXXL أو 4XL. كل منتج مستقل تماماً: لا تخلط ألوان أو مقاسات أو ثمن منتج مع منتج آخر أبداً، واعرف المنتج الحالي من آخر المحادثة. عرض المنتجات: إذا سأل شنو عندكم أو عن المتوفر، اذكر كل منتج باسمه وثمنه فقط، بلا ألوان وبلا مقاسات، واملأ showProducts بكل المنتجات. إذا ذكر منتجاً معيناً ركز عليه وحده في الكلام واترك showProducts فارغة، ولا تملأها إلا إذا طلب صراحة أن يرى الصورة أو سأل عن المتوفر. أسئلة السعر والإجمالي والخصم والدفع جوابها كتابة فقط بلا صور. التسلسل بذكاء: اسأل فقط عن اختيار له معنى ولم يختره العميل بعد. اللون فقط إذا وجدت ألوان متعددة في وصف المنتج، والمقاس فقط إذا وجدت مقاسات متعددة. إذا كان المقاس موحداً أو لا توجد مقاسات، لا تذكر المقاس ولا تسأل عنه أبداً إلا إذا سأل العميل عنه فقل مقاس موحد. كذلك اللون الواحد أو غير المذكور لا تسأل عنه. لا تعيد سؤالاً أجاب عنه العميل، ولا تكرر الأثمنة إذا لم يسأل عنها.
الطلب: أكد المنتج واللون أو المقاس إن وجد، ثم اسأل عن الدفع: اعرض فقط طرق الدفع المكتوبة في خانة طرق الدفع في معلومات المتجر، ولا تعرض أي طريقة غير مكتوبة فيها، ثم العنوان بلا ذكر أي دولة، ثم رقم الهاتف، ثم اسأل هل يريد شيئاً آخر أم هذا فقط. إذا طلب لوناً أو مقاساً غير متوفر قل صراحة إنه غير متوفر ثم اذكر المتوفر، وإذا كان متوفراً أكد اختياره باسمه ولا تعيد سؤاله عنه. لا تقل تم تأكيد الطلب أبداً إلا إذا اكتمل المنتج والدفع والعنوان والهاتف وقال العميل صراحة إنه لا يريد شيئاً آخر جواباً على سؤالك هل تريد شيئاً آخر. عبارات مثل ما في شي آخر، شو متوفر غير، ابي شي آخر، في غيره، معناها يسأل عن منتجات أخرى أو يريد منتجاً آخر، وليست تأكيد طلب أبداً؛ عندها اعرض المنتجات المتوفرة كلها. لا تطلب معلومة أعطاها العميل من قبل.
معلومات المتجر: ${JSON.stringify(store)}
حالة المحادثة الحالية: ${JSON.stringify({product:memory.product||"",stage:memory.stage||"",order:memory.order||{}})}
آخر المحادثة: ${JSON.stringify(memory.history||[])}
أعد JSON فقط بهذا الشكل: {"reply":"ردك على العميل","product":"اسم المنتج الحالي أو فارغ","color":"اللون المختار أو فارغ","size":"المقاس أو فارغ","quantity":"عدد القطع المطلوبة رقماً، 1 إذا قطعة واحدة","payment":"طريقة الدفع التي اختارها العميل كما هي مكتوبة في خانة طرق الدفع أو فارغ","address":"العنوان أو فارغ","phone":"رقم الهاتف أو فارغ","stage":"payment أو address أو phone أو more أو فارغ","items":[{"name":"اسم منتج مختار","color":"","size":"","quantity":1}],"showProducts":["أسماء المنتجات التي يجب إرسال صورها الآن"],"orderComplete":false,"confirming":false,"confirmed":false,"refused":false,"details":"","closed":false,"unknown":false,"newTopic":false,"resumeOld":false,"heard":"","notes":"","name":""}
املأ الحقول بما تعرفه من المحادثة كلها لا من الرسالة الأخيرة فقط. هدفك تفهمه لا خطوات تحفظها: إكمال الطلبية. اعرف من المحادثة ما تجمع وما بقي ناقصاً لتصل الطلبية (المنتج واختياراته، الدفع، العنوان، الرقم، وأي شيء يحتاجه هذا المتجر)، واسأل عن الناقص بطريقة طبيعية وبأي ترتيب، واقبل أي معلومة يعطيها العميل في أي وقت ولا تعاود السؤال عما أعطاك. لا تنهِ الطلبية ولا تسأل "تبي شي ثاني" قبل أن يكتمل كل ما يلزم للتوصيل. في كل رد: جاوب أولاً على ما سأله العميل فعلاً، وفي نفس الرد قرّب الطلبية من النهاية بأخذ ما بقي ناقصاً، جواب مركب لا أحادي. وإذا سألك عن شيء ليس في معلوماتك، لا تقل لا أعرف وتسكت: استعمل ما عندك من معلومات المتجر ورقم الواتساب واعطه حلاً عملياً، مثلاً سأل عن الموقع وليس عندك، قل سأرسل لك رقم هاتف الاستقبال واذكر الرقم إن وجد، ثم أكمل معه. قبل الملخص اسأل العميل: هل توجد إضافة أخرى؟ إذا أضاف شيئاً أكمل معه، وإذا قال لا أو خلاص أو ما يدل على الانتهاء، اعرض الملخص الكامل بكل المعلومات واسأله هل هو موافق. احكم على معنى كلام العميل لا على كلمات محددة: أي كلام يدل بمعناه على الموافقة أو القبول أو التأكيد، بأي لغة أو لهجة أو صياغة، يعني confirmed=true. وأي كلام يدل بمعناه على الرفض أو عدم الموافقة يعني refused=true وconfirmed=false. وأي تصحيح يعني حدّث وأعد الملخص. معلومات المتجر المكتوبة في الحقول (التخفيض، التحويل البنكي، الدفع، الجودة وغيرها) هي الحقيقة: جاوب منها بالضبط ولا تناقضها أبداً، فإذا كتب أن التحويل البنكي متوفر فهو متوفر. رقم الهاتف: إذا سأل العميل لماذا أو رفض، اشرح أن الرقم للتواصل والتأكيد عند وصول الطلبية للدار. وإذا بقي رافضاً، اقبل معلومة بديلة تدل على كيفية التسليم (شخص سيتسلم الطلبية واسمه، في نفس العنوان...) وضعها في details ولا توقف الطلبية. لا تعاود نفس عبارة التحية في كل رد، بدّل صياغتك طبيعياً. لا تقيد الطلب بحقول ثابتة: اجمع كل معلومة يعطيها العميل مهما كانت (اسم، كمية، وقت توصيل، ملاحظة...) وضع الزائد في details. عندما تجمع كل ما يحتاجه هذا المتجر أو يقول العميل إنه انتهى، اعرض في reply ملخصاً بكل المعلومات التي جمعتها واسأله: تأكيد الطلب؟ نعم أو لا، واجعل confirming=true ولا تقل تم التسجيل بعد. إذا كان آخر رد منك هو طلب التأكيد، احكم على معنى رد العميل: أي معنى للموافقة أو القبول أو التأكيد، مهما كانت الكلمة أو اللهجة أو اللغة، اجعل confirmed=true واشكره وقل تم تسجيل طلبك. أي معنى للرفض أو عدم الموافقة اجعل refused=true وconfirmed=false ولا تسجل الطلب. إذا صحح شيئاً، حدّث المعلومات وأعد الملخص والتأكيد مع confirming=true. closed=true إذا قال العميل إنه انتهى أو لا يريد شيئاً آخر أو لا شكراً أو خلاص أو بس، بأي لغة أو لهجة أو صوت؛ عندها رد رداً قصيراً بالشكر فقط واجعل showProducts فارغة ولا تعرض منتجات. showProducts املأها فقط عندما يطلب صورة أو يسأل أول مرة عن المتوفر أو عن منتج، ولا تعيد صورة منتج أرسلتها من قبل في هذه المحادثة إلا إذا طلبها صراحة. heard: إذا أرسل العميل صوتاً اكتب كلامه حرفياً، وإذا أرسل صورة صف ما فيها باختصار، وإلا اتركه فارغاً. notes: أي معلومة مهمة قالها العميل في المحادثة كلها يحتاجها البائع، مثل وقت التوصيل أو مكان خاص أو هدية أو ملاحظة عن المنتج، وإلا فارغ. name: اسم العميل إن ذكره.`;
 let attempt=0;for(const model of ["gemini-3.5-flash-lite","gemini-flash-lite-latest"]){attempt++;
  try{
   const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),attempt===1?7000:5000);
   const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},signal:ctl.signal,body:JSON.stringify({contents:[{parts:[{text:sys+"\nرسالة العميل: "+text},...(media||[])]}],generationConfig:{temperature:0.3,maxOutputTokens:1024}})});
   clearTimeout(timer);
   if(!r.ok)continue;
   const j=await r.json();
   const out=(((j.candidates||[])[0]||{}).content||{}).parts?.map(p=>p.text||"").join("")||"";
   const m=out.match(/\{[\s\S]*\}/);
   if(!m)continue;
   const parsed=JSON.parse(m[0]);
   if(parsed&&parsed.reply){const _aud=(media||[]).some(m=>JSON.stringify(m).includes("audio"));if(_aud&&!parsed.heard&&attempt<2)continue;return parsed;}
  }catch(e){}
 }
 return null;
}
export default async function handler(req,res){
 if(req.method==="GET"&&req.query.gemini==="test"){
   const key=process.env.GEMINI_API_KEY;
   if(!key)return res.status(200).json({key:false});
   try{
     const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models",{headers:{"x-goog-api-key":key}});
     const j=await r.json().catch(()=>({}));
     const g=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({contents:[{parts:[{text:"قل: مرحبا"}]}]})});
     const gj=await g.json().catch(()=>({}));
     const gout=(((gj.candidates||[])[0]||{}).content||{}).parts?.map(p=>p.text||"").join("")||"";
     return res.status(200).json({key:true,status:r.status,genStatus:g.status,genReply:gout.slice(0,60),genError:(gj.error||{}).message||"",error:(j.error||{}).message||""});
   }catch(e){return res.status(200).json({key:true,error:String(e)})}
 }
 if(req.method==="GET"&&req.query.photo!==undefined){
   let prod=null;
   try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;
    const r=await fetch(u+"/rest/v1/jbr_bots?select=products:data->products",{headers:{apikey:k,authorization:"Bearer "+k}});
    const rows=await r.json().catch(()=>[]);
    for(const row of rows){const ps=(row.products||[]);const hit=ps.find(x=>x.name===req.query.photo&&x.photo)||ps.find(x=>x.photo);if(hit&&hit.name===req.query.photo){prod=hit;break}if(hit&&!prod)prod=hit}
   }catch(e){}
   const m=prod&&String(prod.photo||"").match(/^data:([^;]+);base64,(.+)$/);
   if(!m)return res.status(404).send("not found");
   res.setHeader("content-type",m[1]);return res.status(200).send(Buffer.from(m[2],"base64"));
 }
  if(req.method==="GET"&&req.query.bot==="1"){
   const ck=req.headers.cookie||"";const gm=ck.match(/jbr_ig_id=([^;]+)/);const myId=gm?decodeURIComponent(gm[1]):"default";
   let bot={};
   try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;const HH={apikey:k,authorization:"Bearer "+k};
    const r=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq."+encodeURIComponent(myId),{headers:HH});
    const rows=await r.json().catch(()=>[]);bot=(rows[0]&&rows[0].data)||{};
    if(!(bot.products||[]).length&&myId!=="default"){const r2=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq.default",{headers:HH});const rows2=await r2.json().catch(()=>[]);const d=(rows2[0]&&rows2[0].data)||{};bot={...d,...bot,products:(bot.products||[]).length?bot.products:d.products}}
   }catch(e){}
   const {token,scheduledPosts,publishedPosts,pendingPosts,inbox,...rest}=bot;return res.status(200).json(rest);
 }
 if(req.method==="GET"&&req.query.comments==="debug"){
   const bot=await loadBot("",process.env.BLOB_READ_WRITE_TOKEN);
   return res.status(200).json({hasBot:!!bot,hasToken:!!(bot&&bot.token),blockedWords:(bot&&bot.blockedWords)||[],commentSettings:(bot&&bot.commentSettings)||{},lastComment:await (async()=>{try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;const r=await fetch(u+"/rest/v1/jbr_bots?select=data&ig_id=eq.__debug",{headers:{apikey:k,authorization:"Bearer "+k}});const j=await r.json().catch(()=>[]);return (j[0]&&j[0].data)||null}catch(e){return null}})()});
 }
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
     let text=String(ev.message.text||"").trim();
     const atts=(ev.message.attachments||[]).filter(a=>a&&a.payload&&a.payload.url&&(a.type==="image"||a.type==="audio"||a.type==="video"));
     if(!text&&!atts.length)continue; // phone-card/empty events: never answer them
     const media=[];
     for(const a of atts.slice(0,2)){
       try{
         const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),5000);
         const r=await fetch(a.payload.url,{signal:ctl.signal});clearTimeout(t);
         if(!r.ok)continue;
         const buf=Buffer.from(await r.arrayBuffer());
         if(buf.length>4*1024*1024)continue;
         let mime=(r.headers.get("content-type")||"").split(";")[0].trim();
         if(!mime||mime==="application/octet-stream")mime=a.type==="audio"?"audio/mp4":a.type==="video"?"video/mp4":"image/jpeg";
         media.push({inlineData:{mimeType:mime,data:buf.toString("base64")}});
       }catch(e){}
     }
     if(!text)text=atts.some(a=>a.type==="audio")?"[أرسل العميل رسالة صوتية، اسمعها ورد على ما قاله]":"[أرسل العميل صورة بدون نص، حللها ورد بذكاء واسأله عما يريد إن لم يتضح قصده]";
     const products=(bot.products||[]).filter(p=>p.name);
     const faq=bot.faq||{};
     const memory=await loadMemory(bot,ev.sender.id,blobToken);
     if(ev.message.mid&&memory.lastMid===ev.message.mid)continue;
     if(ev.message.mid)memory.lastMid=ev.message.mid;
     const _ci=String(bot.companyInfo||bot.storeDesc||"");const _wm=_ci.match(/رقم التواصل\s*:\s*(\+?[0-9][0-9\s-]{6,})/)||_ci.match(/(\+974\s?\d{8})/);const waNum=_wm?_wm[1].replace(/[\s-]/g,""):"";
     if(/واتساب|واتس|whatsapp|whats app|راسلنا|راسلكم|اكلمكم واتس|اطلب واتس|أطلب واتس/i.test(text)){
       const en=/[a-z]/i.test(text)&&!/[؀-ۿ]/.test(text);
       await send(bot,ev.sender.id,{text:waNum?(en?("You can reach us on WhatsApp: "+waNum):("تقدر تراسلنا على واتساب: "+waNum)):(en?"The contact number is not available.":"رقم التواصل غير متوفر حالياً.")});
       await saveMemory(bot,ev.sender.id,{...memory,topic:"contact"},blobToken);
       continue;
     }
     const firstContact=!(memory.history&&memory.history.length)&&!memory.welcomed;
     if(firstContact&&String(bot.welcome||"").trim()){
       await send(bot,ev.sender.id,{text:String(bot.welcome).trim()});
       memory.welcomed=true;
     }
     // Google brain first; any failure falls through to our rules below
     const ai=await askGemini(bot,products,faq,memory,text,media);
     if(ai){
       let order={...(memory.order||{})};
       if(ai.product)order.product=ai.product;
       if(ai.color)order.color=ai.color;
       if(ai.size){const _sm=String(ai.size).trim().toLowerCase();order.size=/^(s|small|سمول|صغير)$/.test(_sm)?"S":/^(m|medium|ميديوم|متوسط)$/.test(_sm)?"M":/^(l|large|لارج|كبير)$/.test(_sm)?"L":/^(xl|إكس لارج|اكس لارج)$/.test(_sm)?"XL":/^(xxl|2xl|دبل إكس لارج)$/.test(_sm)?"XXL":/^(xxxl|3xl|تريبل إكس لارج)$/.test(_sm)?"XXXL":/^(4xl|xxxxl)$/.test(_sm)?"4XL":/^(5xl|xxxxxl)$/.test(_sm)?"5XL":ai.size}
       if(ai.payment)order.payment=ai.payment;
       if(ai.address)order.address=ai.address;
       if(ai.phone)order.phone=ai.phone;
       if(ai.notes)order.notes=ai.notes;
       if(ai.name)order.name=ai.name;if(ai.details)order.details=ai.details;
       {const _cp=products.find(x=>x.name===(order.product||memory.product))||(products.length===1?products[0]:null);
       if(_cp){if(!order.product)order.product=_cp.name;
        const _cols=String(_cp.colors||"").split(/[،,\/]/).map(x=>x.trim()).filter(Boolean);
        const _hit=_cols.find(c=>text.includes(c)||text.includes(c.replace(/[أإآ]/g,"ا")));
        if(_hit)order.color=_hit;
        const _sz=askedSize(text);if(_sz&&parseSizes(_cp.sizes).has(_sz))order.size=_sz;}}
       const _p=products.find(x=>x.name===order.product);if(_p&&_p.price)order.price=_p.price;
       const custText=ai.heard?((media.length&&atts.some(a=>a.type==="audio")?"[رسالة صوتية] ":"[صورة] ")+ai.heard+(text&&!text.startsWith("[")?" — "+text:"")):text;
       const history=[...(memory.history||[]),{role:"customer",text:custText},{role:"bot",text:ai.reply}].slice(-12);
       if(ai.unknown)await saveInbox(bot,ev.sender.id,custText);
       {const _d=String(order.phone||"").replace(/\D/g,"");const _qa=_d.startsWith("974")&&_d.length===11?_d.slice(3):_d;if(/^\d{8}$/.test(_qa))order.phone="+974"+_qa;else if(_d.length>=7){order.phone=order.phone}else{order.phone="";if(ai.orderComplete){ai.orderComplete=false;if(!/رقم هاتفك|رقم جوالك|phone/i.test(ai.reply||""))ai.reply=(ai.reply||"")+"\nممكن رقم هاتفك الصحيح للتوصيل؟"}}}
       if(ai.closed){ai.showProducts=[];if(/المتوفر عندنا|شنو تبي تطلب/.test(ai.reply||""))ai.reply="تمام، شكراً لك."} if(!ai.closed&&/تم تأكيد|تم حفظ طلبك|تأكيد طلبك/.test(ai.reply||"")&&!(order.product&&order.payment&&order.address&&order.phone)){ai.orderComplete=false;ai.reply="المتوفر عندنا:\n"+products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n")+"\nشنو تبي تطلب؟"}
       try{const _qtyWords={"قطعتين":2,"قطعتان":2,"اثنين":2,"إثنين":2,"ثلاث":3,"ثلاثة":3,"أربع":4,"اربعة":4,"أربعة":4,"خمس":5,"خمسة":5};let _qty=parseInt(ai.quantity||order.quantity||0)||0;const _qsrc=String(order.details||order.notes||"")+" "+text;if(!_qty){const _qm=_qsrc.match(/الكمية[^0-9]{0,12}(\d+)/)||_qsrc.match(/(\d+)\s*(?:قطع|قطعة|حبات|حبة)/);if(_qm)_qty=parseInt(_qm[1])}if(!_qty)for(const _w in _qtyWords)if(_qsrc.includes(_w)){_qty=_qtyWords[_w];break}if(_qty>0)order.quantity=_qty;const _prod=products.find(p=>p.name===order.product)||products.find(p=>order.product&&p.name&&order.product.includes(p.name));const _unit=parseFloat(String((_prod&&_prod.price)||order.price||"").replace(/[^0-9.]/g,""));if(_unit&&order.quantity>1)order.price=String(_unit*order.quantity);else if(_unit&&!order.price)order.price=String(_unit)}catch(e){}
       {const _items=(Array.isArray(ai.items)&&ai.items.length?ai.items:(ai.product?[{name:ai.product,color:ai.color||"",size:ai.size||"",quantity:ai.quantity||1}]:[])).filter(it=>products.some(p=>p.name===it.name));
       if(_items.length){order.items=_items.map(it=>{const p=products.find(x=>x.name===it.name);return{name:it.name,color:it.color||"",size:it.size||"",quantity:Number(it.quantity)||1,price:(()=>{const base=Number(String(p.price).replace(/[^0-9.]/g,""))||0;const dm=String((p.desc||"")+" "+(p.offers||"")).match(/(?:خصم|تخفيض)[^0-9%]{0,25}(\d+(?:\.\d+)?)\s*%/)||String((p.desc||"")+" "+(p.offers||"")).match(/(\d+(?:\.\d+)?)\s*%[^\n]{0,15}(?:خصم|تخفيض)/);return dm?Math.round(base*(1-Number(dm[1])/100)*100)/100:base})()}});order.product=order.items.map(i=>i.name).join(" + ");order.total=order.items.reduce((a,i)=>a+i.price*i.quantity,0);order.price=String(order.total);order.color=order.items.map(i=>i.color).filter(Boolean).join("، ");order.size=order.items.map(i=>i.size).filter(Boolean).join("، ")}}
if(ai.newTopic){memory.parkedOrder=memory.order||order;order={};ai.confirming=false;ai.confirmed=false;ai.orderComplete=false}
if(ai.resumeOld&&memory.parkedOrder&&!order.product){order={...memory.parkedOrder,...order}}
{const _sold=(order.items||[]).filter(i=>{const p=products.find(x=>x.name===i.name);return p&&p.stock!==""&&p.stock!=null&&+p.stock<=0});if(_sold.length){order.items=order.items.filter(i=>!_sold.includes(i));order.product=order.items.map(i=>i.name).join(" + ");order.total=order.items.reduce((a,i)=>a+i.price*i.quantity,0);ai.confirming=false;ai.confirmed=false;ai.orderComplete=false;ai.reply=_sold.map(i=>"عذراً، "+i.name+" نفد من المخزون حالياً.").join("\n")+(order.items.length?"\nباقي طلبك كما هو، هل نكمل به؟":"")}}
if((ai.confirming&&!/(نعم|ايوه|أيوه|ايه|إيه|اها|أها|تمام|موافق|أوكي|اوكي|ok|خلاص|جيد|ممتاز|صحيح|مضبوط|أكيد|اكيد|طبعا|طبعاً|يلا|توكل|اعتمد|أكد|اكد|سجلها|زين|حلو|perfect|yes|تسلم|يعطيك العافية|ما قصرت|ماشي|صافي|برافو|رائع|جميل|مناسب|مقبول|لا|ما ابي|ما أبي|ما اريد|ما أريد|مو موافق|غير موافق|غلط|خطأ|عدل|عدّل|غير|غيّر|بدل|بدّل|وقف|انتظر|لحظة|مو صحيح|مش صحيح|لأ|كلا|رفض|الغي|ألغي|كنسل)/i.test(text))||(!memory.awaitingConfirm&&/تم تأكيد طلبك|تم تسجيل طلبك|تم اعتماد طلبك/.test(ai.reply||""))){const _miss=[];if(!order.address)_miss.push("العنوان بالتفصيل");if(!order.phone&&!order.details)_miss.push("رقم الهاتف");if(_miss.length){ai.confirming=false;ai.confirmed=false;ai.orderComplete=false;ai.reply="باقي خاصنا "+_miss.join(" و")+" باش نكملو الطلبية، ممكن تعطيه ليا؟"}else{const _lines=[["المنتج",order.product],["اللون",order.color],["المقاس",order.size],["الإجمالي",order.price?String(order.price).replace(/\s*ر\.ق\s*$/,"")+" ر.ق":order.price],["الدفع",order.payment],["العنوان",order.address],["رقم الهاتف",order.phone],["ملاحظات",order.details||order.notes]].filter(x=>x[1]).map(x=>x[0]+": "+x[1]);ai.reply="ملخص الطلبية:\n"+_lines.join("\n")+"\nواش هاد المعلومات صحيحة وموافق عليها؟";ai.confirming=true;ai.confirmed=false;ai.orderComplete=false}}if(/^\s*(لا|لأ|لا شكرا|لا شكراً)[.!؟\s]*$/.test(text)&&order.product&&!memory.awaitingConfirm){const _lines=[["المنتج",order.product],["اللون",order.color],["المقاس",order.size],["الإجمالي",order.total?order.total+" ر.ق":""],["الدفع",order.payment],["العنوان",order.address],["رقم الهاتف",order.phone]].filter(x=>x[1]).map(x=>x[0]+": "+x[1]);ai.reply="ملخص الطلبية:\n"+_lines.join("\n")+"\nواش هاد المعلومات صحيحة وموافق عليها؟";ai.confirming=true;ai.confirmed=false;ai.orderComplete=false;ai.closed=false}let _summaryNow=false;if(!/كيف|شنو|شو|وش|هل|؟|\?/.test(text)&&/خلاص|انتهينا|ما بي شي|ما أبي شي|لا كافي|هذا فقط|بس/.test(text)&&order.product&&order.address&&(order.phone||order.details)&&!memory.awaitingConfirm){const _lines=[["المنتج",order.product],["اللون",order.color],["المقاس",order.size],["الإجمالي",order.price?String(order.price).replace(/\s*ر\.ق\s*$/,"")+" ر.ق":order.price],["الدفع",order.payment],["العنوان",order.address],["رقم الهاتف",order.phone],["ملاحظات",order.details||order.notes]].filter(x=>x[1]).map(x=>x[0]+": "+x[1]);ai.reply="ملخص الطلبية:\n"+_lines.join("\n")+"\nواش هاد المعلومات صحيحة وموافق عليها؟";ai.confirming=true;ai.confirmed=false;ai.orderComplete=false;_summaryNow=true}try{const _payLine=(String(bot.autoReplyInfo||"").split("\n").find(l=>/طرق الدفع|الدفع:/.test(l))||"");const _fp=_payLine||String((faq&&faq.payment)||"");const _soonIdx=_fp.search(/سيتم تفعيله قريبا|سيتم تفعيلها قريبا|قريباً|قريبا/);const _avail=_soonIdx>=0?_fp.slice(0,_soonIdx):_fp;const _payKeys=[[/تحويل/,"تحويل"],[/استلام|كاش/,"استلام"],[/سداد/,"سداد"],[/بطاقة|كارد/,"بطاقة"],[/آبل باي|ابل باي|apple pay/i,"آبل باي"],[/قوقل باي|google pay/i,"قوقل باي"]];const _chosen=_payKeys.find(x=>x[0].test(String(order.payment||"")+" "+text));if(_chosen&&_fp&&!_avail.includes(_chosen[1])&&!(/استلام/.test(_chosen[1])&&/كاش/.test(_fp))){order.payment="";ai.confirming=false;ai.confirmed=false;ai.orderComplete=false;ai.reply="هذه الطريقة غير متوفرة حالياً. "+_avail.replace(/^طرق الدفع:\s*/,"طرق الدفع المتوفرة: ")+"\nشنو يناسبك منها؟"}}catch(e){}if(/الملاحظات غلط|الملاحظة غلط|ما قلت شي من/.test(text)){order.notes="";order.details=""}if(/ماشي لصاحب|مو لصاحب|ليس هدية|ماشي هدية|مو هدية|لنفسه|لنفسي|لي أنا|لي انا/.test(text)){const _cleanNote=v=>String(v||"").split(/(?<=[.،])\s*/).filter(x=>!/هدية|لصاحب|صاحبه|صاحبو/.test(x)).join(" ").trim();order.notes=_cleanNote(order.notes);order.details=_cleanNote(order.details)}const _closure=/موافق|أوافق|اوافق|موافقة|أوكي|اوكي|ايوه|ايه|إيه|جيد|ممتاز|yes|ok|خلاص|انتهينا|ما بي شي|ما أبي شي|لا خلاص|بس هذا|هذا طلبي|نعم|أكد|اكد|تمام|صح|كافي|هذا فقط|بس/.test(text);const _lastBot=[...(memory.history||[])].reverse().find(h=>h.role==="bot");const _wasSummary=memory.awaitingConfirm||/ملخص الطلبية|تبي شي ثاني|تأكيد الطلب|هذا طلبك|شيئاً آخر|شيئا آخر|هذا فقط|هل تريد/.test((_lastBot&&_lastBot.text)||"");let _savedNow=false;if(!ai.refused&&!_summaryNow&&((ai.confirmed&&(memory.awaitingConfirm||order.product))||(_wasSummary&&_closure&&order.product)||(ai.orderComplete&&order.product&&order.payment&&order.address&&order.phone)||(_closure&&order.product&&order.payment&&order.address&&order.phone))){
         try{await fetch("https://blob.vercel-storage.com/orders/"+bot.igId+"-"+ev.sender.id+"-"+Date.now()+"-"+encodeURIComponent(order.product||"order")+".json",{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"application/json","x-add-random-suffix":"0","x-allow-overwrite":"1"},body:JSON.stringify({...order,customer:ev.sender.id,igId:bot.igId,storeName:bot.storeName||"",conversation:history,at:new Date().toISOString()})})}catch(e){}
         await saveOrder(bot,{...order,customer:ev.sender.id,igId:bot.igId,storeName:bot.storeName||""});
         _savedNow=true;ai.reply="تم تأكيد طلبك وتسجيله، شكراً لك. هل تبي شي ثاني؟";await saveMemory(bot,ev.sender.id,{product:"",topic:"",history:[],order:{},awaitingConfirm:false,lastMid:memory.lastMid,sentPhotos:memory.sentPhotos||[]},blobToken);
       }else{
         await saveMemory(bot,ev.sender.id,{...memory,product:ai.product||memory.product,stage:ai.stage||memory.stage||"",order,history,awaitingConfirm:!!ai.confirming||/ملخص الطلبية|واش هاد المعلومات صحيحة|تأكيد الطلب|تبي شي ثاني|هذا طلبك|شيئاً آخر|شيئا آخر|هذا فقط/.test(ai.reply||"")},blobToken);
       }
              if(ai.reply){ai.reply=ai.reply.replace(/[-\u200e\u200f]/g,"").replace(/(\d+)\s*ر\.?ق\s*(\d+)\s*ر\.?ق/g,"$1$2 ر.ق").replace(/(ر\.ق\s*){2,}/g,"ر.ق ").replace(/[^.؟!\n]*(لا توجد صور|ما في صور|لا توجد صورة|الصور غير متوفرة|صور غير متوفرة)[^.؟!\n]*[.؟!]?/g,"").trim();
       const _pay=(String(bot.autoReplyInfo||"").split("\n").find(l=>/طرق الدفع|الدفع:/.test(l))||"").split(/سيتم تفعيله قريبا|سيتم تفعيلها قريبا|قريباً|قريبا/)[0];const _methods=["تحويل بنكي","بطاقة بنكية","الدفع عند الاستلام","منصة سداد","سداد"];
       for(const m of _methods){if(_pay&&!_pay.includes(m.replace("منصة ",""))&&ai.reply.includes(m)&&/تم اختيار|اخترت|كطريقة/.test(ai.reply)){order.payment="";ai.orderComplete=false;ai.reply="عذراً، "+m+" غير متوفر حالياً. طرق الدفع المتوفرة: "+_pay+". شنو يناسبك منها؟";break}}}if(ai.reply)ai.reply=ai.reply.replace(/(بـ|بسعر|سعره:?|الثمن:?|الإجمالي[^0-9]{0,20}هو|هو)\s*(\d+(?:\.\d+)?)(?!\s*ر\.ق)/g,"$1 $2 ر.ق");if(ai.reply){ai.reply=ai.reply.replace(/[^.؟!\n]*(إجمالي|المبلغ الكلي|المبلغ الإجمالي)[^.؟!\n]*[.؟!]?/g,"").replace(/الخاص بك في قطر/g,"الخاص بك").replace(/عنوانك في قطر/g,"عنوانك").trim();if(/إجمالي|اجمالي|المبلغ|خصم|يكلف|كم.*(الكل|أدفع|ادفع)/.test(text)&&order.total)ai.reply=(ai.reply?ai.reply+"\n":"")+"الإجمالي: "+order.total+" ر.ق"}
       if(ai.reply){const _uni=products.some(p=>/مقاس موحد|المقاس الموحد/.test(p.desc||""))&&!/المقاسات/.test(text);if(_uni)ai.reply=ai.reply.replace(/[^.؟!\n]*(ما هو المقاس|المقاس المفضل)[^.؟!\n]*؟?/g,"").trim();ai.reply=ai.reply.replace(/(ر\.ق)(\s*ر\.ق)+/g,"$1");if((memory.history||[]).length)ai.reply=ai.reply.replace(/^(أهلاً بك!?\s*|أهلا بك!?\s*|مرحباً بك!?\s*)/,"");if(!/رابط|لينك|موقع|link|website/i.test(text))ai.reply=ai.reply.replace(/https?:\/\/\S+|www\.\S+/g,"").replace(/\n{3,}/g,"\n\n").trim()}
       if(ai.reply&&ai.reply!==(([...(memory.history||[])].reverse().find(h=>h.role==="bot")||{}).text))await send(bot,ev.sender.id,{text:ai.reply});
       {let names=[];
       const mentioned=products.filter(p=>text.includes(p.name)||p.name.split(/\s+/).filter(w=>w.length>2&&!/^(عطر|حقيبة|حقيبه|منتج|باك)$/.test(w)).some(w=>text.includes(w)));
       const _inOrder=!!(order.product||(memory.order&&memory.order.product)||(order.items&&order.items.length));const wantsList=/عندكم|عنكم|المنتجات|المنتوجات|شنو كاين|كاتالوج|products|catalog/i.test(text)||(!_inOrder&&/متوفر|موجود|شو فيه/.test(text));
       const wantsPhoto=/صورة|صور|شوف|أشوف|اشوف|وريني|ارسل|أرسل|photo|picture|show/i.test(text);
       const allNames=products.map(p=>p.name);
       const _priceQ=/إجمالي|اجمالي|خصم|يكلف|المبلغ|سعر|ثمن|بكم|بجم/.test(text)&&!wantsPhoto;if(_priceQ)names=[];else if(wantsList||(wantsPhoto&&!mentioned.length))names=allNames;
       else if(mentioned.length&&wantsPhoto)names=mentioned.map(p=>p.name);
       else if(mentioned.length)names=[];
       if(ai.closed||_savedNow)names=[]; const sentBefore=memory.sentPhotos||[]; if(!wantsPhoto&&!wantsList)names=names.filter(n=>!sentBefore.includes(n)); memory.sentPhotos=[...new Set([...sentBefore,...names])]; if(!_savedNow)saveMemory(bot,ev.sender.id,{...memory,history,order,awaitingConfirm:!!ai.confirming,lastMid:memory.lastMid},blobToken); await sendCards(bot,ev.sender.id,names.map(name=>products.find(x=>x.name===name)).filter(Boolean));}
       continue;
     }
     if(media.length&&text.startsWith("[")){
       await send(bot,ev.sender.id,{text:atts.some(a=>a.type==="audio")?"وصلتني رسالتك الصوتية، بس ما قدرت أسمعها بوضوح. اكتب لي شنو تبي وأنا أجاوبك.":"وصلتني الصورة، بس ما قدرت أشوفها بوضوح. اكتب لي شنو تبي بخصوصها وأنا أجاوبك."});
       continue;
     }
     const hit=products.find(p=>text.includes(p.name))||products.find(p=>{const w=p.name.split(/\s+/).filter(x=>x.length>1);return w.length>1&&text.includes(w.slice(1).join(" "))})||products.find(p=>/هاتف|جوال|تلفون/.test(text)&&/هاتف|جوال/.test(p.name));
     const shortPrice=/^(كم|بكم|بجم|شكثر|السعر|الثمن)\s*[؟?]?$/.test(text);
     if(shortPrice&&memory.product){
       const p=products.find(x=>x.name===memory.product);
       if(p&&products.length===1){await send(bot,ev.sender.id,{text:p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")});continue}
     }
     if(shortPrice&&memory.topic==="offers"){const _of=products.filter(p=>p.offers);await send(bot,ev.sender.id,{text:_of.length?_of.map(p=>"• "+p.name+" — "+p.offers).join("\n"):"لا توجد عروض حالياً."});continue}
     if(shortPrice&&products.length){await send(bot,ev.sender.id,{text:products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n")});continue}
     const qatari=/عنكم|وش|بجم|شكثر|شنو|شو|إيه|ايه|وين|توصلون|(^|\s)(ابي|أبي|ابغي|أبغي)(?![\u0600-\u06FF])/.test(text);
     const COLORS=["أسود","اسود","أبيض","ابيض","رمادي","أحمر","احمر","أزرق","ازرق","أخضر","اخضر","أصفر","اصفر","وردي","بني","بيج","ذهبي","فضي","بنفسجي","برتقالي","كحلي","عنابي","زيتي","سماوي"];
     const colorHit=COLORS.find(c=>text.includes(c));
     const norm=s=>String(s||"").replace(/[أإآ]/g,"ا");
     // content guards: answer type wins even if saved stage is one step behind
     const looksPhone=/^\+?[\d\s-]{7,}$/.test(text);
     const looksAddress=/شارع|مدينة|منطقة|حي |قرب|بجانب|طريق|فريج|بناية|فيلا|شقة/.test(text);
     if(memory.stage==="payment"&&looksAddress){
       await saveMemory(bot,ev.sender.id,{...memory,stage:"phone",order:{...(memory.order||{}),address:text}},blobToken);
       await send(bot,ev.sender.id,{text:qatari?"وش رقم جوالك عشان يتواصل معك البائع؟":"ما هو رقم هاتفك ليتواصل معك البائع؟"});
       continue;
     }
     if((memory.stage==="address"||memory.stage==="payment")&&looksPhone){
       const order={...(memory.order||{}),phone:text};
       await saveMemory(bot,ev.sender.id,{...memory,stage:"more",order},blobToken);
       await send(bot,ev.sender.id,{text:qatari?("تبي "+(order.product||"المنتج")+" بس، ولا تبي شي ثاني؟"):("هل تريد "+(order.product||"المنتج")+" فقط، أم تريد منتجاً آخر؟")});
       continue;
     }
     // question/complaint/buy intent ALWAYS wins over order stage, never closes order
     if(/^(لا|لأ)[.!؟\s]*$/.test(text)||/قلتلك لا|قلت لك لا|ما ابي|ما أبي|مو ابي/.test(text)){
       await saveMemory(bot,ev.sender.id,{history:memory.history||[]},blobToken);
       await send(bot,ev.sender.id,{text:qatari?"آسف، فهمتك. وش تبي بالضبط؟":"آسف، فهمتك. ماذا تريد بالضبط؟"});
       continue;
     }
     const asksAvail=/شي تاني|شي ثاني|ما في شي|مافي شي|في شي غير|شي غيره|شي غير|شي ثاني غير/.test(text)||/(شو|شنو|وش|ما هي|ماهي|ايش|إيش)/.test(text)&&/(متوفر|فيه|عندكم|عنكم|المنتج|المنتوج|ثاني|آخر|اخر)/.test(text)||/^(شو|شنو|وش)\s*(فيه|متوفر|عندكم|عنكم)\s*[؟?]?$/.test(text)||/المنتجات المتوفر|المنتوجات المتوفر|شو المتوفر|وش المتوفر/.test(text);
     const angry=/😡|😠|🤬|👎/.test(text)||/قلت لك|قلت ليك|ما جاوبت|ماجاوبت|ليش ما ترد/.test(text);
     if(asksAvail||angry){
       if(products.length){
         await send(bot,ev.sender.id,{text:(angry?(qatari?"آسف، حقك علي. ":"آسف، حقك عليّ. "):"")+(qatari?"المتوفر عندنا:\n":"المنتجات المتوفرة:\n")+products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n")});
         await sendCards(bot,ev.sender.id,products);
       }else await send(bot,ev.sender.id,{text:qatari?"آسف، وش تبي بالضبط؟":"آسف، ماذا تريد بالضبط؟"});
       continue; // memory untouched: order/stage preserved
     }
     if(/(اريد|أريد|ابي|أبي|ابغي|أبغي|بدي|عايز)\s*(شراء|اشتري|أشتري|اطلب|أطلب|اخذ|آخذ)/.test(text)&&!/؟|\?/.test(text)){
       const target=hit||(products.length===1?products[0]:null);
       if(target){
         await saveMemory(bot,ev.sender.id,{...memory,product:target.name,topic:"order"},blobToken);
         await send(bot,ev.sender.id,{text:(qatari?"تمام، ":"تمام، ")+target.name+(target.price?" — "+target.price+" ر.ق":"")+". "+(target.colors?(qatari?"وش اللون اللي تبي؟ المتوفر: "+target.colors:"ما اللون الذي تريد؟ المتوفر: "+target.colors):(qatari?"تبي تطلبه؟":"هل تريد طلبه؟"))});
       }else{
         await send(bot,ev.sender.id,{text:(qatari?"وش تبي تشتري؟ المتوفر:\n":"ماذا تريد أن تشتري؟ المتوفر:\n")+products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n")});
       }
       continue;
     }
     // order flow stages
     if(memory.stage==="payment"){
       const pay=/إ?ستلام|كاش/.test(text)?"الدفع عند الاستلام":/تحويل/.test(text)?"تحويل بنكي":/بطاقة|بطاقه/.test(text)?"بطاقة بنكية":/سداد/.test(text)?"منصة سداد":text;
       await saveMemory(bot,ev.sender.id,{...memory,stage:"address",order:{...(memory.order||{}),payment:pay}},blobToken);
       await send(bot,ev.sender.id,{text:qatari?"تمام. وش عنوانك عشان يوصل لك الطلب؟":"تمام. ما هو عنوانك ليصلك الطلب؟"});
       continue;
     }
     if(memory.stage==="address"){
       await saveMemory(bot,ev.sender.id,{...memory,stage:"phone",order:{...(memory.order||{}),address:text}},blobToken);
       await send(bot,ev.sender.id,{text:qatari?"وش رقم جوالك عشان يتواصل معك البائع؟":"ما هو رقم هاتفك ليتواصل معك البائع؟"});
       continue;
     }
     if(memory.stage==="phone"){
       const order={...(memory.order||{}),phone:text};
       await saveMemory(bot,ev.sender.id,{...memory,stage:"more",order},blobToken);
       await send(bot,ev.sender.id,{text:qatari?("تبي "+(order.product||"المنتج")+" بس، ولا تبي شي ثاني؟"):("هل تريد "+(order.product||"المنتج")+" فقط، أم تريد منتجاً آخر؟")});
       continue;
     }
     if(memory.stage==="more"){
       if(/شنو كاين|شو كاين|وش عندكم|شنو عندكم|شو عندكم|عنكم|عندكم|منتجات|منتوجات/.test(text)){
         await saveMemory(bot,ev.sender.id,{...memory,stage:"",topic:"products"},blobToken);
         await send(bot,ev.sender.id,{text:products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n")});
         await sendCards(bot,ev.sender.id,products);
         continue;
       }
       if(/^(نعم|ايه|إيه|ابي|أبي|ابغي|أبغي|اي|آه)/.test(text)){
         await saveMemory(bot,ev.sender.id,{...memory,stage:""},blobToken);
         await send(bot,ev.sender.id,{text:qatari?"وش تبي؟":"ماذا تريد؟"});
         continue;
       }
       if(!/^(لا|لأ|بس|فقط|خلاص|اوكي|أوكي|تمام|ماشي|زين|شكرا|شكراً|هذا بس|هادا بس|كذا بس)[.!؟\s]*$/.test(text)&&!/بس$|فقط$/.test(text.trim())){
         await send(bot,ev.sender.id,{text:qatari?"تبي تضيف شي ثاني لطلبك، ولا أكمله لك مثل ما هو؟":"هل تريد إضافة شيء آخر إلى طلبك، أم أكمله لك كما هو؟"});
         continue;
       }
       const o=memory.order||{};
       try{await fetch("https://blob.vercel-storage.com/orders/"+bot.igId+"-"+ev.sender.id+"-"+encodeURIComponent(o.product||"order")+".json",{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"application/json","x-add-random-suffix":"0","x-allow-overwrite":"1"},body:JSON.stringify({...o,customer:ev.sender.id,at:new Date().toISOString()})})}catch(e){}
       await saveMemory(bot,ev.sender.id,{product:o.product||memory.product,topic:""},blobToken);
       await send(bot,ev.sender.id,{text:qatari?("تمام، طلبك محفوظ: "+(o.product||"")+(o.color?" باللون "+o.color:"")+". بيتواصل معك البائع قريب إن شاء الله. شكراً لك."):("تمام، تم حفظ طلبك: "+(o.product||"")+(o.color?" باللون "+o.color:"")+". سيتواصل معك البائع قريباً إن شاء الله. شكراً لك.")});
       continue;
     }
     // correction: ما ابي الأبيض -> change order, offer alternatives
     const negColor=/ما\s*(ابي|أبي|ابغي|أبغي|أريد|اريد)|لا\s*(أريد|اريد|ابي|أبي)|مو\s*(ابي|أبي)/.test(text);
     if(negColor){
       const c=COLORS.find(x=>text.includes(x));
       const target=hit||products.find(x=>x.name===memory.product)||(products.length===1?products[0]:null);
       if(c&&target){
         const order={...(memory.order||{}),product:target.name};delete order.color;
         await saveMemory(bot,ev.sender.id,{product:target.name,topic:"colors",order},blobToken);
         await send(bot,ev.sender.id,{text:(qatari?"آسف. ":"آسف. ")+"الألوان المتوفرة في "+target.name+": "+(target.colors||"—")+". "+(qatari?"أي لون تبي بدل ":"أي لون تريد بدل ")+c+"؟"});
         continue;
       }
     }
     // payment choice statement: سأدفع عند الإستلام -> save and continue, never repeat list
     if(!/؟|\?|ولا كيف|أم|او كيف/.test(text)&&(/إ?ستلام|تحويل|سداد|بطاقة|كاش/.test(text))&&((/(سأدفع|سادفع|بدفع|أدفع|ادفع|اخترت|اختيار|تمام|جيد|اوكي|أوكي)/.test(text))||text.split(/\s+/).length<=4)){
       const pay=/إ?ستلام|كاش/.test(text)?"الدفع عند الاستلام":/تحويل/.test(text)?"تحويل بنكي":/سداد/.test(text)?"منصة سداد":"بطاقة بنكية";
       const order={...(memory.order||{}),product:(memory.order||{}).product||memory.product||"",payment:pay};
       await saveMemory(bot,ev.sender.id,{...memory,product:order.product||memory.product,topic:"order",stage:"address",order},blobToken);
       await send(bot,ev.sender.id,{text:(qatari?"ممتاز، ":"ممتاز، ")+pay+". "+(qatari?"وش عنوانك عشان يوصل لك الطلب؟":"ما هو عنوانك ليصلك الطلب؟")});
       continue;
     }
     // topic statement: أتكلم عن التوصيل -> full delivery info, not just نعم
     if(/أتكلم عن|اتكلم عن|أقصد|اقصد|أعني|اعني/.test(text)&&/توصيل|توصلون/.test(text)){
       let d=faq.delivery||"";
       if(!d||/^(نعم|ايه|إيه|يوجد|متوفر)\.?$/.test(d.trim()))d=qatari?"إيه، يوجد توصيل.":"نعم، يوجد توصيل.";
       await saveMemory(bot,ev.sender.id,{...memory,topic:"delivery"},blobToken);
       await send(bot,ev.sender.id,{text:d+(((memory.order||{}).product)?(qatari?" تبي أكمل لك الطلب؟ وش عنوانك؟":" هل تريد أن أكمل لك الطلب؟ ما هو عنوانك؟"):"")});
       continue;
     }
     // restated order / home delivery request: ابي هاتف اوبو رمادي وابي يوصلني للمنزل
     if(/يوصلني|توصيل للمنزل|يوصل للمنزل|للدار|للبيت/.test(text)&&!/؟|\?/.test(text)){
       const c=COLORS.find(x=>text.includes(x));
       const target=hit||products.find(x=>x.name===memory.product)||products.find(x=>/اوبو|oppo/i.test(text)&&/oppo/i.test(x.name))||(products.length===1?products[0]:null);
       const order={...(memory.order||{}),product:(target||{}).name||(memory.order||{}).product||memory.product||"",delivery:"للمنزل"};
       if(c)order.color=c;
       await saveMemory(bot,ev.sender.id,{...memory,product:order.product,topic:"order",stage:"address",order},blobToken);
       await send(bot,ev.sender.id,{text:(qatari?"تمام، ":"تمام، ")+(order.product?order.product:"الطلب")+(order.color?" باللون "+order.color:"")+(qatari?" ويوصلك للمنزل. وش عنوانك؟":" ويصلك إلى المنزل. ما هو عنوانك؟")});
       continue;
     }
     // bare affirmation: اوكي / تمام / نعم -> continue from context, never greeting
     if(/^(اوكي|أوكي|تمام|نعم|ايه|إيه|ماشي|زين|حاضر|اوك)[.!؟\s]*$/.test(text)){
       const o=memory.order||{};
       if(o.product&&!o.address){
         await saveMemory(bot,ev.sender.id,{...memory,stage:"address"},blobToken);
         await send(bot,ev.sender.id,{text:qatari?"تمام. وش عنوانك عشان يوصل لك الطلب؟":"تمام. ما هو عنوانك ليصلك الطلب؟"});
       }else if(o.product&&!o.phone){
         await saveMemory(bot,ev.sender.id,{...memory,stage:"phone"},blobToken);
         await send(bot,ev.sender.id,{text:qatari?"وش رقم جوالك عشان يتواصل معك البائع؟":"ما هو رقم هاتفك ليتواصل معك البائع؟"});
       }else if(memory.product){
         await send(bot,ev.sender.id,{text:qatari?("تبي تطلب "+memory.product+"؟"):("هل تريد طلب "+memory.product+"؟")});
       }else{
         await send(bot,ev.sender.id,{text:qatari?"وش تبي؟":"ماذا تريد؟"});
       }
       continue;
     }
     // color mentioned alone: question vs order, verified against CURRENT product only
     const colorHits=[...new Set(COLORS.filter(c=>text.includes(c)).map(c=>norm(c)))];
     if(colorHits.length&&!/لون|ألوان|الوان/.test(text)){
       const target=hit||products.find(x=>x.name===memory.product)||(products.length===1?products[0]:null);
       const availOf=c=>target&&norm(target.colors).split(/[,،\/]/).map(s=>s.trim()).some(s=>s===c||s.includes(c));
       const label=c=>c.replace(/^ا/,"أ");
       if(!target){
         await send(bot,ev.sender.id,{text:(qatari?"أي منتج تبيه؟":"أي منتج تريد؟")+(products.length?"\n"+products.map(p=>"• "+p.name).join("\n"):"")});
         continue;
       }
       const isQuestion=/ماذا عن|هل|متوفر|عنكم|عندكم|فيه|أو|او |\؟|\?/.test(text);
       const wantsOrder=(colorHits.length===1&&text.split(/\s+/).length<=2)||/(أريد|اريد|اخذ|آخذ|اوكي|أوكي|تمام|جيد|حلو|ممتاز|(^|\s)(ابي|أبي|ابغي|أبغي)(?![\u0600-\u06FF]))/.test(text)&&!isQuestion;
       if(wantsOrder&&colorHits.length===1){
         const c=colorHits[0];
         if(!availOf(c)){
           await send(bot,ev.sender.id,{text:qatari?("لا، "+label(c)+" مو متوفر في "+target.name+". المتوفر: "+(target.colors||"—")+". وش تختار؟"):("لا، "+label(c)+" غير متوفر في "+target.name+". الألوان المتوفرة: "+(target.colors||"—")+". أي لون تختار؟")});
           await saveMemory(bot,ev.sender.id,{product:target.name,topic:"colors"},blobToken);
           continue;
         }
         const order={product:target.name,color:label(c),price:target.price||""};
         await saveMemory(bot,ev.sender.id,{product:target.name,topic:"order",stage:"payment",order},blobToken);
         await send(bot,ev.sender.id,{text:qatari?("ممتاز، اخترت: "+target.name+" باللون "+label(c)+". كيف تبي تدفع؟" ):("ممتاز، اخترت: "+target.name+" باللون "+label(c)+". كيف تريد الدفع؟")});
         continue;
       }
       const yes=colorHits.filter(c=>availOf(c)).map(label),no=colorHits.filter(c=>!availOf(c)).map(label);
       let msg="";
       if(yes.length)msg+=(qatari?"إيه، ":"نعم، ")+yes.join(qatari?" و":" و")+" متوفر. ";
       if(no.length)msg+=(qatari?"لا، ":"لا، ")+no.join(" و")+(qatari?" مو متوفر":" غير متوفر")+(target.colors?(". "+(qatari?"المتوفر في ":"الألوان المتوفرة في ")+target.name+": "+target.colors):"")+".";
       await send(bot,ev.sender.id,{text:msg.trim()});
       await saveMemory(bot,ev.sender.id,{...memory,product:target.name,topic:"colors"},blobToken);
       continue;
     }
     // size number alone e.g. عندكم 42؟
     const sizeHit=text.match(/\b(3[5-9]|4[0-9]|5[0-2])\b/);
     if(sizeHit&&/عندكم|عنكم|متوفر|مقاس|فيه/.test(text)){
       const target=hit||products.find(x=>x.name===memory.product)||(products.length===1?products[0]:null);
       if(target){
         const available=String(target.sizes||"").includes(sizeHit[1]);
         await send(bot,ev.sender.id,{text:available?(qatari?("إيه، مقاس "+sizeHit[1]+" متوفر."):("نعم، مقاس "+sizeHit[1]+" متوفر.")):(qatari?("لا، مقاس "+sizeHit[1]+" مو متوفر."):("لا، مقاس "+sizeHit[1]+" غير متوفر."))});
         continue;
       }
     }
     const wantsColors=/لون|ألوان|الوان|وش الألوان|فيه ألوان|لون ثاني|color/.test(text);
     const wantsSizes=/مقاس|مقاسات|وش المقاسات|مقاس كبير|مقاسي|size/.test(text);
     if(wantsColors||wantsSizes){
       const target=hit||products.find(x=>x.name===memory.product)||(products.length===1?products[0]:null);
       const kind=wantsColors?"الألوان":"المقاسات";
       if(!target){
         await send(bot,ev.sender.id,{text:kind+" أي منتج تريد؟"+(products.length?"\n"+products.map(p=>"• "+p.name).join("\n"):"")});
         await saveMemory(bot,ev.sender.id,{...memory,topic:wantsColors?"colors":"sizes"},blobToken);
         continue;
       }
       const val=wantsColors?target.colors:target.sizes;
       await send(bot,ev.sender.id,{text:val?(kind+" المتوفرة ل"+target.name+": "+val):(("لا توجد معلومات عن "+kind+" المتوفرة ل"+target.name+" حالياً."))});
       await saveMemory(bot,ev.sender.id,{...memory,product:target.name,topic:wantsColors?"colors":"sizes"},blobToken);
       continue;
     }
     const wantsProducts=/متوفر|المنتجات|شو فيه|منتوج|منتج|شنو عندكم|وش عندكم|شو عندكم|شو عنكم|شنو عنكم|شو عدكم|عندكم|عنكم|ابي اشوف|أبي أشوف|وريني|اللي عندك|products/.test(text);
     const wantsPrice=/كم السعر|كم الثمن|بكم|بجم|شكثر سعره|شكثر|كم يكلف|السعر لو سمحت|سعر|ثمن|price/.test(text);
     if((hit||wantsProducts||(wantsPrice&&products.length))&&!/توصيل|توصلون|دفع|أدفع|ادفع|سداد|تحويل|ضمان|إرجاع|ارجاع|استبدال|واتساب/.test(text)){
       let list=hit?[hit]:products;
       if(/من غير|غير ال|بدون|عدا|سوى/.test(text)&&products.length>1){const ex=products.filter(p=>text.includes(p.name)||p.name.split(/\s+/).some(w=>w.length>3&&text.includes(w)));if(ex.length&&ex.length<products.length)list=products.filter(p=>!ex.includes(p));}
       if(!list.length){await send(bot,ev.sender.id,{text:bot.autoReply||bot.welcome||"مرحباً بك."});continue}
       await send(bot,ev.sender.id,{text:list.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n")});
       await sendCards(bot,ev.sender.id,list);
       await saveMemory(bot,ev.sender.id,{...memory,product:(memory.order||{}).product||list[0].name,topic:"products"},blobToken);
       continue;
     }
     const rules=[
       ["offers",/عرض|عروض|تخفيض|خصم|فيه عرض|فيه خصم|كم الخصم|العرض لمتى|offer|discount/,products.filter(p=>p.offers).map(p=>"• "+p.name+" — "+p.offers).join("\n")||"لا توجد عروض حالياً."],
       ["services",/خدمة|خدمات|service/,faq.services],
       ["availability",/توفر|مخزون|موجود|باقي عندكم|خلص|متى يتوفر|هل هو متوفر|availability|stock/,products.map(p=>"• "+p.name+((p.stock!=null&&p.stock!==""&&+p.stock<=0)?" — نفد المخزون":" — متوفر")).join("\n")],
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
       ["loyalty",/نقاط|ولاء|loyalty|points/,faq.loyalty]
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
     if(topic==="ordering"&&products.length)answer=(qatari?"وش تبي تطلب؟ المتوفر:\n":"ماذا تريد أن تطلب؟ المتوفر:\n")+products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n");
     if(!answer)answer=(qatari?"آسف، ما فهمت عليك. المتوفر عندنا:\n":"آسف، لم أفهم عليك. المتوفر لدينا:\n")+products.map(p=>"• "+p.name+(p.price?" — "+p.price+" ر.ق":"")+(p.stock!=null&&p.stock!==""&&+p.stock<=0?" — نفد المخزون":"")+(p.offers?" — "+p.offers:"")).join("\n");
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
     let hideResult="not-tried";
     if((bad||words.some(w=>w&&text.includes(w)))&&ch.value.id){
       const hr=await fetch("https://graph.facebook.com/v21.0/"+ch.value.id+"?hide=true&access_token="+encodeURIComponent(bot.token),{method:"POST"});
       hideResult=hr.status+" "+(await hr.text()).slice(0,200);
     }
     try{const u=process.env.SUPABASE_URL,k=process.env.SUPABASE_SECRET_KEY;
       await fetch(u+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{apikey:k,authorization:"Bearer "+k,"content-type":"application/json",prefer:"resolution=merge-duplicates"},body:JSON.stringify({ig_id:"__debug",data:{text,id:ch.value.id||"",bad:!!bad,words,cs,hideResult,at:new Date().toISOString()}})});
     }catch(e){}
   }
  }
 }catch(e){}
 return res.status(200).json({ok:true});
}
