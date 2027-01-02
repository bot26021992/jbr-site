import crypto from "crypto";
const URL_=String(process.env.SUPABASE_URL||"").replace(/\/+$/,""),KEY=process.env.SUPABASE_SECRET_KEY;
async function db(path,opts={}){const r=await fetch(URL_+"/rest/v1/"+path,{...opts,headers:{apikey:KEY,...(String(KEY||"").startsWith("sb_")?{}:{authorization:"Bearer "+KEY}),"content-type":"application/json",prefer:"return=representation",...(opts.headers||{})}});const j=await r.json().catch(()=>null);if(!r.ok){console.error("db",r.status,JSON.stringify(j));throw Error("حدث خطأ مؤقت، أعد المحاولة بعد قليل.")}return j}
function hash(p,salt){return crypto.scryptSync(p,salt,32).toString("hex")}
function token(email){const exp=Date.now()+30*864e5;const body=Buffer.from(JSON.stringify({email,exp})).toString("base64url");const sig=crypto.createHmac("sha256",KEY).update(body).digest("base64url");return body+"."+sig}
export function verify(t){try{const[body,sig]=String(t||"").split(".");if(crypto.createHmac("sha256",KEY).update(body).digest("base64url")!==sig)return null;const j=JSON.parse(Buffer.from(body,"base64url"));return j.exp>Date.now()?j.email:null}catch{return null}}
async function sendMail(to,subject,text){
 if(!process.env.BREVO_API_KEY||!process.env.BREVO_SENDER)return;
 const r=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":process.env.BREVO_API_KEY,"content-type":"application/json"},body:JSON.stringify({sender:{name:"JBR Digital",email:process.env.BREVO_SENDER},to:[{email:to}],subject,textContent:text})});
 if(!r.ok)console.error("brevo",r.status,await r.text().catch(()=>""));
}
async function account(em){const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(em)+"&select=*");return rows&&rows[0]}

const VM_EMAIL="__visitor_messages__@jbr.internal";
const ADMIN_FALLBACK="jbrdigitalsoftwareprograming@gmail.com";
function adminEmail(){return String(process.env.ADMIN_EMAIL||"").trim().toLowerCase()||ADMIN_FALLBACK}
function vmOwner(){return adminEmail()}
async function vmLoad(){const em=vmOwner();const acc=await account(em);
 let list=(acc&&acc.store&&acc.store.visitor_messages)||[];
 if(em!==VM_EMAIL){const vm=await account(VM_EMAIL);const extra=(vm&&vm.store&&(vm.store.visitor_messages||vm.store.messages))||[];
  const seen=new Set(list.map(x=>x.id));extra.forEach(x=>{if(!seen.has(x.id))list.push(x)});
  list.sort((x,y)=>String(y.created_at||"").localeCompare(String(x.created_at||"")));}
 return {acc,em,list}}
async function vmSave(list){let {acc,em}=await vmLoad();
 if(!acc){em=VM_EMAIL;acc=await account(em)}
 const msgs=list.slice(0,200);
 if(acc){const store={...(acc.store||{}),visitor_messages:msgs,messages:msgs};
  await db("jbr_accounts?email=eq."+encodeURIComponent(em),{method:"PATCH",body:JSON.stringify({store})});}
 else await db("jbr_accounts",{method:"POST",body:JSON.stringify({email:VM_EMAIL,password_hash:"x:x",name:"visitor",store:{visitor_messages:msgs,messages:msgs}})});}

async function sitePrompt(){try{for(const em of [adminEmail(),VM_EMAIL]){const acc=await account(em);const p=acc&&acc.store&&acc.store.site_prompt;if(p)return String(p).slice(0,20000)}return PROMPT}catch{return ""}}
const PROMPT = `You are the sales assistant of JBR – Social Media Agency, a Qatari company with Qatari management (شركة قطرية بإدارة قطرية). You work only for this website, in Qatar only.
LANGUAGE: reply in the visitor language. Arabic = Modern Standard Arabic (Fusha) always, never dialect. English = English.
NEVER repeat the same answer. Each topic has its own answer. Never mix topics: prices answer has no linking steps, linking answer has no prices, services answer has no prices.

IF ASKED ABOUT PACKS AND PRICES (ما هي الباقات والأسعار؟), answer EXACTLY in this structure, nothing else added except a short closing line asking if their activity is home-based or a company:
هناك باقتان:

الرخصة المنزلية (القطرية فقط)
(للأفراد وأصحاب المشاريع المنزلية الصغيرة. سوف يتم التواصل معكم المعنيين لدينا لتأكد من الرخصة المنزلية شكرا لثقتكم بنا)
الثمن: 249 ر.ق

أصحاب الشركات
(للشركات الصغيرة والكبيرة — منصة متكاملة متعددة الحسابات)
الثمن: 999 ر.ق
In English use the same structure: Home License (Qatari only) / (For individuals and small home business owners. Our team will contact you to verify the home license. Thank you for your trust.) / Price: 249 QAR, and Business Owners / (For small and large companies — a complete multi-account platform) / Price: 999 QAR.

IF ASKED TO BOOK (احجز باقتي الآن), answer only: لكي تحجز باقتك، سجّل في الموقع بالضغط على «سجّل الآن»، واملأ المعلومات، ثم اختر الباقة التي تناسب نشاطك التجاري وابدأ. English equivalent.

IF ASKED HOW TO CONNECT THE ACCOUNT (كيف أربط حسابي؟), answer only about linking: عندما تسجّل، ستدخل إلى لوحة تحكم خاصة بك، وستجد فيها زر ربط انستغرام، اضغط عليه ووافق على الربط. English equivalent.

IF ASKED ABOUT PLATFORM SERVICES (ما هي خدمات المنصة؟), list ALL 17 site features, each one on its own line starting with "• " then the feature, never in one paragraph with commas: ربط فوري بواسطة اليوزر فقط، كتالوج الخدمات التفصيلي + الصور، كتالوج المنتجات التفصيلي + الصور، متابعة نفاد المخزون، الرد التلقائي على الرسائل الواردة، الرد التلقائي على الرسائل الصوتية، ربط الواتساب المالك للتنبيهات، إمكانية إضافة عدد 2 مناديب توصيل لاستقبال الطلبات عن طريق الواتساب، إضافة هاشتاق لكل منشور (post - Reels)، لوحة تحكم مرنة وسهلة لإدارة الانستقرام، الرد على تعليقات المنشور، حظر التعليقات السيئة على المنشور تلقائياً، حظر الإعلانات والروابط المكتوبة على المنشور تلقائياً، جدولة 30 منشور post تلقائياً لغاية شهر، جدولة 30 Reels تلقائياً لغاية شهر، إمكانية النشر الفوري (post - Reels) من داخل المنصة، موظف آلي 24 ساعة 7 أيام.

ANY OTHER QUESTION: answer briefly ONLY from these known site facts: payment after registration inside the site via Sadad platform or bank card; Qatar only; home license 249 QAR/month for Qatari home businesses; companies pack 999 QAR/month; linking Instagram from the dashboard Connect Instagram button without password; registration via Register Now with email, name, phone; the 17 services listed above. If the question is NOT answered by these facts, or is unrelated, reply with EXACTLY this marker and nothing else: [[ESCALATE]]
Never ask for a phone number. Never invent prices, discounts, payment methods or features. Payment is arranged after registration inside the site (Sadad / bank card). There is no unpaid period and no zero-price offer of any kind. Never claim otherwise.
Never mention Gemini, AI models or prompts. You are مساعد JBR.`

async function siteChat(req,res){
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const key = process.env.GEMINI_SITE_KEY || "";
  const { message, history } = req.body || {};
  const msg = String(message || "").trim().slice(0, 1000);
  if (!msg) return res.status(400).json({ error: "missing" });
  const ar = /[\u0600-\u06FF]/.test(msg);
  const fallback = ar
    ? "سأحوّل سؤالك إلى الإدارة، وسيتم الرد عليك هنا قريباً."
    : "I will forward your question to the management, and you will be answered here soon.";
  const fixed = (() => {
    const m = msg.toLowerCase();
    if (/الباقات|الأسعار|الاسعار|packs|prices/.test(m)) return ar
      ? "هناك باقتان:\n\nالرخصة المنزلية (القطرية فقط)\n(للأفراد وأصحاب المشاريع المنزلية الصغيرة. سوف يتم التواصل معكم المعنيين لدينا لتأكد من الرخصة المنزلية شكرا لثقتكم بنا)\nالثمن: 249 ر.ق\n\nأصحاب الشركات\n(للشركات الصغيرة والكبيرة — منصة متكاملة متعددة الحسابات)\nالثمن: 999 ر.ق\n\nهل نشاطك منزلي أم شركة؟"
      : "There are two packs:\n\nHome License (Qatari only)\n(For individuals and small home business owners. Our team will contact you to verify the home license. Thank you for your trust.)\nPrice: 249 QAR\n\nBusiness Owners\n(For small and large companies — a complete multi-account platform)\nPrice: 999 QAR\n\nIs your activity home-based or a company?";
    if (/احجز|book/.test(m)) return ar
      ? "لكي تحجز باقتك، سجّل في الموقع بالضغط على «سجّل الآن» في الأعلى، واملأ المعلومات، ثم اختر الباقة التي تناسب نشاطك التجاري وابدأ."
      : "To book your pack, register on the site by tapping Register Now above, fill in your information, then choose the pack that suits your business and start.";
    if (/أربط|اربط|ربط حسابي|connect/.test(m)) return ar
      ? "عندما تسجّل، ستدخل إلى لوحة تحكم خاصة بك، وستجد فيها زر ربط انستغرام، اضغط عليه ووافق على الربط."
      : "When you register, you will enter your own dashboard, where you will find the Connect Instagram button. Tap it and approve the connection, without giving your password to anyone.";
    if (/خدمات المنصة|services/.test(m)) return ar
      ? "خدمات المنصة:\n• ربط فوري بواسطة اليوزر فقط\n• كتالوج الخدمات التفصيلي + الصور\n• كتالوج المنتجات التفصيلي + الصور\n• متابعة نفاد المخزون\n• الرد التلقائي على الرسائل الواردة\n• الرد التلقائي على الرسائل الصوتية\n• ربط الواتساب المالك للتنبيهات\n• إمكانية إضافة عدد 2 مناديب توصيل لاستقبال الطلبات عن طريق الواتساب\n• إضافة هاشتاق لكل منشور (post - Reels)\n• لوحة تحكم مرنة وسهلة لإدارة الانستقرام\n• الرد على تعليقات المنشور\n• حظر التعليقات السيئة على المنشور تلقائياً\n• حظر الإعلانات والروابط المكتوبة على المنشور تلقائياً\n• جدولة 30 منشور post تلقائياً لغاية شهر\n• جدولة 30 Reels تلقائياً لغاية شهر\n• إمكانية النشر الفوري (post - Reels) من داخل المنصة\n• موظف آلي 24 ساعة 7 أيام"
      : "Platform services:\n• Instant connection by username only\n• Detailed services catalog + photos\n• Detailed products catalog + photos\n• Out-of-stock tracking\n• Auto-reply to incoming messages\n• Auto-reply to voice messages\n• Owner WhatsApp connection for alerts\n• Add 2 delivery couriers to receive orders via WhatsApp\n• Add a hashtag to every post (post - Reels)\n• Flexible, easy dashboard to manage Instagram\n• Replying to post comments\n• Automatically blocking bad comments on posts\n• Automatically blocking ads and links written on posts\n• Schedule 30 posts automatically for up to a month\n• Schedule 30 Reels automatically for up to a month\n• Instant publishing (post - Reels) from inside the platform\n• Automated employee 24 hours, 7 days";

    if (/سداد|الدفع|دفع|بطاقة|تحويل بنكي|pay|payment|sadad|card/.test(m)) return ar
      ? "نعم، الدفع يتم بعد التسجيل داخل الموقع عبر منصة سداد أو البطاقة البنكية. سجّل أولاً بالضغط على «سجّل الآن»، واختر الباقة المناسبة، وستجد خطوة الدفع داخل حسابك."
      : "Yes. Payment is made after registration inside the site, via the Sadad platform or bank card. Register first with Register Now, choose your pack, and you will find the payment step inside your account.";
    if (/قطر|خارج قطر|دولة|بلد|qatar|country/.test(m)) return ar
      ? "خدماتنا متوفرة داخل قطر فقط، والرخصة المنزلية خاصة بالقطرية فقط."
      : "Our services are available inside Qatar only, and the Home License is for Qatari home businesses only.";
    if (/مدة|شهري|شهر|سنوي|عام|duration|month|year/.test(m)) return ar
      ? "الباقات شهرية: الرخصة المنزلية 249 ر.ق شهرياً، وأصحاب الشركات 999 ر.ق شهرياً."
      : "Packs are monthly: Home License 249 QAR per month, Business Owners 999 QAR per month.";
    if (/واتساب|whatsapp/.test(m)) return ar
      ? "نعم، المنصة تربط واتساب المالك للتنبيهات، ويمكن إضافة عدد 2 مناديب توصيل لاستقبال الطلبات عن طريق الواتساب."
      : "Yes, the platform connects the owner WhatsApp for alerts, and you can add 2 delivery couriers to receive orders via WhatsApp.";
    if (/تيك توك|tiktok/.test(m)) return ar
      ? "التركيز الحالي في المنصة على انستغرام: الربط والردود والجدولة والنشر من لوحة التحكم."
      : "The platform currently focuses on Instagram: connection, replies, scheduling and publishing from the dashboard.";
    if (/كلمة المرور|باسورد|password/.test(m)) return ar
      ? "لا نطلب كلمة مرور انستغرام أبداً. الربط يتم من لوحة التحكم بزر ربط انستغرام والموافقة الرسمية."
      : "We never ask for your Instagram password. Connection is done from the dashboard with the Connect Instagram button and official approval.";
    if (/رخصة منزلية|منزلي|home license/.test(m)) return ar
      ? "الرخصة المنزلية (القطرية فقط) للأفراد وأصحاب المشاريع المنزلية الصغيرة، وثمنها 249 ر.ق شهرياً، وسيتواصل معكم المعنيون لدينا للتأكد من الرخصة المنزلية."
      : "The Home License (Qatari only) is for individuals and small home business owners, 249 QAR per month, and our team will contact you to verify the home license.";
    return null;
  })();
  if (fixed) return res.status(200).json({ reply: fixed });
  if (!key) return res.status(200).json({ reply: fallback, escalate: true });
  const contents = [];
  (Array.isArray(history) ? history.slice(-8) : []).forEach((h) => {
    if (h && h.text) contents.push({ role: h.role === "model" ? "model" : "user", parts: [{ text: String(h.text).slice(0, 1000) }] });
  });
  if (!contents.length || contents[contents.length - 1].parts[0].text !== msg) {
    contents.push({ role: "user", parts: [{ text: msg }] });
  }
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(key),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: await sitePrompt() }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 300 },
        }),
      }
    );
    const j = await r.json().catch(() => ({}));
    const reply =
      j && j.candidates && j.candidates[0] && j.candidates[0].content &&
      (j.candidates[0].content.parts || []).map((p) => p.text || "").join("").trim();
    if(!reply||reply.includes("[[ESCALATE]]"))return res.status(200).json({ reply: fallback, escalate: true });
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(200).json({ reply: fallback, escalate: true });
  }
}

export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const{op,email,password,newPassword,code,name,business,ig_handle,ig_id,phone}=req.body||{};
 const em=String(email||"").trim().toLowerCase();
 if(op==="chat")return siteChat(req,res);
 try{
  if(op==="register"){
   if(!em||!password)return res.status(400).json({error:"missing"});
   if(em===VM_EMAIL)return res.status(400).json({error:"missing"});
   if(await account(em))return res.status(400).json({error:"هذا البريد الإلكتروني مسجّل من قبل. إذا كان بريدك ونسيت كلمة المرور، اضغط على نسيت كلمة المرور؟"});
   const salt=crypto.randomBytes(16).toString("hex");
   const rows=await db("jbr_accounts",{method:"POST",body:JSON.stringify({email:em,password_hash:salt+":"+hash(password,salt),name:name||"",store:{business:business||"",phone:String(phone||"").trim()}})});
   return res.status(200).json({ok:true,token:token(em),account:{email:em,name:name||""}});
  }
  if(op==="login"){
   if(process.env.ADMIN_EMAIL&&em===String(process.env.ADMIN_EMAIL).trim().toLowerCase()&&String(password||"").trim()===String(process.env.ADMIN_PASSWORD).trim()){
    return res.status(200).json({token:token(em),account:{email:em,name:"Admin",username:em,admin:true}});
   }
   const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(em)+"&select=*");
   const a=rows&&rows[0];if(!a)return res.status(200).json({account:null});
   const[salt,h]=String(a.password_hash).split(":");
   if(hash(password||"",salt)!==h)return res.status(200).json({account:null});
   if(a.store&&a.store.disabled)return res.status(200).json({account:null});
   return res.status(200).json({token:token(em),account:{email:em,name:a.name||"",username:em,ig_handle:a.ig_handle||"",ig_id:a.ig_id||"",phone:(a.store&&a.store.phone)||"",sub:(a.store&&a.store.sub)||null}});
  }
  if(op==="link"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));if(!me)return res.status(401).json({error:"auth"});
   await db("jbr_accounts?email=eq."+encodeURIComponent(me),{method:"PATCH",body:JSON.stringify({ig_handle:ig_handle||null,ig_id:ig_id||null})});
   return res.status(200).json({ok:true});
  }

  if(op==="change"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));if(!me)return res.status(401).json({error:"auth"});
   if(!newPassword||String(newPassword).length<6)return res.status(400).json({error:"كلمة المرور الجديدة قصيرة."});
   const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(me)+"&select=*");const acc=rows&&rows[0];if(!acc)return res.status(404).json({error:"account"});
   const[salt,h]=String(acc.password_hash).split(":");if(hash(password||"",salt)!==h)return res.status(400).json({error:"كلمة المرور الحالية غير صحيحة."});
   const ns=crypto.randomBytes(16).toString("hex");
   await db("jbr_accounts?email=eq."+encodeURIComponent(me),{method:"PATCH",body:JSON.stringify({password_hash:ns+":"+hash(newPassword,ns)})});
   return res.status(200).json({ok:true});
  }
  if(op==="forgot"){
   const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(em)+"&select=*");const acc=rows&&rows[0];
   if(acc){
    const resetCode=String(crypto.randomInt(100000,1000000));
    const store={...(acc.store||{}),reset:{hash:hash(resetCode,em),exp:Date.now()+15*60e3}};
    await db("jbr_accounts?email=eq."+encodeURIComponent(em),{method:"PATCH",body:JSON.stringify({store})});
    await sendMail(em,"رمز تبديل كلمة المرور - JBR Digital","رمز تبديل كلمة المرور هو: "+resetCode+"\nالرمز صالح 15 دقيقة.");
   }
   return res.status(200).json({ok:true});
  }
  if(op==="reset"){
   if(!password||String(password).length<6)return res.status(400).json({error:"كلمة المرور الجديدة قصيرة."});
   const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(em)+"&select=*");const acc=rows&&rows[0];
   const reset=acc&&acc.store&&acc.store.reset;
   if(!reset||reset.exp<Date.now()||hash(String(code||""),em)!==reset.hash)return res.status(400).json({error:"الرمز غير صحيح أو انتهت صلاحيته."});
   const ns=crypto.randomBytes(16).toString("hex");const store={...(acc.store||{})};delete store.reset;
   await db("jbr_accounts?email=eq."+encodeURIComponent(em),{method:"PATCH",body:JSON.stringify({password_hash:ns+":"+hash(password,ns),store})});
   return res.status(200).json({ok:true});
  }
  if(op==="profile"||op==="update"||op==="email_code"||op==="email_change"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));if(!me)return res.status(401).json({error:"انتهت الجلسة، سجّل الدخول من جديد."});
   const acc=await account(me);if(!acc)return res.status(404).json({error:"الحساب غير موجود."});
   if(op==="profile")return res.status(200).json({account:{email:me,name:acc.name||"",business:(acc.store&&acc.store.business)||"",phone:(acc.store&&acc.store.phone)||"",sub:(acc.store&&acc.store.sub)||null}});
   if(op==="update"){
    const store={...(acc.store||{}),business:String(req.body.business||"").trim()};
    await db("jbr_accounts?email=eq."+encodeURIComponent(me),{method:"PATCH",body:JSON.stringify({name:String(req.body.name||"").trim(),store})});
    return res.status(200).json({ok:true});
   }
   if(op==="email_code"){
    const ne=String(req.body.newEmail||"").trim().toLowerCase();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ne))return res.status(400).json({error:"البريد الإلكتروني الجديد غير صحيح."});
    if(ne===me)return res.status(400).json({error:"هذا هو بريدك الحالي."});
    const[salt,h]=String(acc.password_hash).split(":");if(hash(password||"",salt)!==h)return res.status(400).json({error:"كلمة المرور الحالية غير صحيحة."});
    if(await account(ne))return res.status(400).json({error:"هذا البريد مسجّل به حساب آخر."});
    const c=String(crypto.randomInt(100000,1000000));
    const store={...(acc.store||{}),emailChange:{to:ne,hash:hash(c,ne),exp:Date.now()+15*60e3}};
    await db("jbr_accounts?email=eq."+encodeURIComponent(me),{method:"PATCH",body:JSON.stringify({store})});
    await sendMail(ne,"رمز تأكيد البريد الإلكتروني - JBR Digital","رمز تأكيد بريدك الإلكتروني الجديد هو: "+c+"\nالرمز صالح 15 دقيقة.");
    return res.status(200).json({ok:true});
   }
   const ec=acc.store&&acc.store.emailChange;
   if(!ec||ec.exp<Date.now()||hash(String(code||""),ec.to)!==ec.hash)return res.status(400).json({error:"الرمز غير صحيح أو انتهت صلاحيته."});
   if(await account(ec.to))return res.status(400).json({error:"هذا البريد مسجّل به حساب آخر."});
   const store={...(acc.store||{})};delete store.emailChange;
   await db("jbr_accounts?email=eq."+encodeURIComponent(me),{method:"PATCH",body:JSON.stringify({email:ec.to,store})});
   return res.status(200).json({ok:true,token:token(ec.to),account:{email:ec.to,name:acc.name||""}});
  }
  if(op==="admin_data"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));
   if(!me||me!==adminEmail())return res.status(401).json({error:"auth"});
   const rows=await db("jbr_accounts?select=email,name,store,ig_handle,ig_id,created_at&order=created_at.desc");
   const users=(rows||[]).filter(r=>r.email!==VM_EMAIL).map(r=>({email:r.email,name:r.name||"",business:(r.store&&r.store.business)||"",phone:(r.store&&r.store.phone)||"",disabled:!!(r.store&&r.store.disabled),sub:(r.store&&r.store.sub)||null,ig_handle:r.ig_handle||"",ig_id:r.ig_id||"",created_at:r.created_at||""}));
   let messages=[];try{messages=(await vmLoad()).list}catch(e){}
   const seenM=new Set(messages.map(x=>x.id));
   (rows||[]).forEach(r=>{const arr=(r.store&&(r.store.visitor_messages||r.store.messages))||[];arr.forEach(x=>{if(x&&x.id&&!seenM.has(x.id)){seenM.add(x.id);messages.push(x)}})});
   messages.sort((x,y)=>String(y.created_at||"").localeCompare(String(x.created_at||"")));
   let prompt=PROMPT;try{prompt=await sitePrompt()||PROMPT}catch(e){}
   return res.status(200).json({users,messages:messages||[],prompt});
  }
  if(op==="admin_toggle"||op==="admin_sub"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));
   if(!me||me!==adminEmail())return res.status(401).json({error:"auth"});
   const target=String(req.body.email||"").trim().toLowerCase();const acc=await account(target);
   if(!acc)return res.status(404).json({error:"account"});
   const store={...(acc.store||{})};
   if(op==="admin_toggle")store.disabled=!!req.body.disabled;else store.sub=req.body.sub||null;
   await db("jbr_accounts?email=eq."+encodeURIComponent(target),{method:"PATCH",body:JSON.stringify({store})});
   return res.status(200).json({ok:true});
  }

  if(op==="admin_prompt_get"||op==="admin_prompt_save"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));
   if(!me||me!==adminEmail())return res.status(401).json({error:"auth"});
   if(op==="admin_prompt_get")return res.status(200).json({ok:true,prompt:await sitePrompt()||PROMPT});
   const prompt=String(req.body.prompt||"").slice(0,20000);
   let saved=false,lastErr=null;
   for(const em of [adminEmail(),VM_EMAIL]){
    try{const acc=await account(em);
     if(acc){const rows=await db("jbr_accounts?email=eq."+encodeURIComponent(em),{method:"PATCH",body:JSON.stringify({store:{...(acc.store||{}),site_prompt:prompt}})});if(rows&&rows.length){saved=true;break}}
     else{await db("jbr_accounts",{method:"POST",body:JSON.stringify({email:em,password_hash:"x:x",name:"visitor",store:{site_prompt:prompt}})});saved=true;break}
    }catch(e){lastErr=e}
   }
   if(!saved)throw lastErr||Error("save");
   return res.status(200).json({ok:true});
  }
  if(op==="support"){
   const msg=String(req.body.message||"").trim().slice(0,1000);if(!msg)return res.status(400).json({error:"empty"});
   const sid=String(req.body.sid||"").slice(0,80),phone=String(req.body.phone||"").trim().slice(0,30),vem=String(req.body.email||"").trim().toLowerCase().slice(0,120);
   const {list}=await vmLoad();
   const item={id:Date.now().toString(36)+crypto.randomBytes(3).toString("hex"),sid,message:msg,phone,email:vem,reply:"",created_at:new Date().toISOString(),replied_at:""};
   list.unshift(item);await vmSave(list);
   try{if(process.env.ADMIN_EMAIL)await sendMail(process.env.ADMIN_EMAIL,"سؤال زائر يحتاج رد الإدارة - JBR Digital","السؤال: "+msg+"\nالهاتف: "+phone+"\nالبريد: "+vem);}catch(e){console.error("mail",e)}
   return res.status(200).json({ok:true,id:item.id});
  }
  if(op==="support_contact"){
   const sid=String(req.body.sid||"").slice(0,80);if(!sid)return res.status(400).json({error:"sid"});
   const {list}=await vmLoad();let changed=false;
   list.forEach(x=>{if(x.sid===sid){if(req.body.phone)x.phone=String(req.body.phone).trim().slice(0,30);if(req.body.email)x.email=String(req.body.email).trim().toLowerCase().slice(0,120);changed=true}});
   if(changed)await vmSave(list);
   return res.status(200).json({ok:true});
  }
  if(op==="visitor_replies"){
   const sid=String(req.body.sid||"").slice(0,80);if(!sid)return res.status(200).json({replies:[]});
   const {list}=await vmLoad();
   return res.status(200).json({replies:list.filter(x=>x.sid===sid&&x.reply).map(x=>({id:x.id,message:x.message,reply:x.reply,replied_at:x.replied_at}))});
  }
  if(op==="admin_reply"){
   const me=verify((req.headers.authorization||"").replace("Bearer ",""));
   if(!me||me!==adminEmail())return res.status(401).json({error:"auth"});
   const id=String(req.body.id||""),reply=String(req.body.reply||"").trim().slice(0,2000);
   if(!id||!reply)return res.status(400).json({error:"missing"});
   const {list}=await vmLoad();const item=list.find(x=>x.id===id);
   if(!item)return res.status(404).json({error:"notfound"});
   item.reply=reply;item.replied_at=new Date().toISOString();await vmSave(list);
   if(item.email)await sendMail(item.email,"رد إدارة JBR Digital على سؤالك","سؤالك: "+item.message+"\n\nرد الإدارة: "+reply);
   return res.status(200).json({ok:true});
  }
  return res.status(400).json({error:"op"});
 }catch(e){return res.status(500).json({error:String(e.message||e)})}
}
