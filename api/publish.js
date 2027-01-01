const SB=()=>({url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY});
const H=k=>({apikey:k,authorization:"Bearer "+k,"content-type":"application/json"});
async function bots(){const{url,key}=SB();const r=await fetch(url+"/rest/v1/jbr_bots?select=ig_id,data",{headers:H(key)});const j=await r.json().catch(()=>[]);return Array.isArray(j)?j:[]}
async function botsLight(){const{url,key}=SB();const r=await fetch(url+"/rest/v1/jbr_bots?select=ig_id,nextDue:data->>nextDue",{headers:H(key)});const j=await r.json().catch(()=>[]);return Array.isArray(j)?j:[]}
function cleanTok(t){t=String(t||"").trim();try{t=decodeURIComponent(t)}catch(e){}const m=t.match(/(IG[A-Za-z0-9._-]{20,}|EAA[A-Za-z0-9._-]{20,})/);return m?m[1]:t.replace(/^["']|["']$/g,"").trim()}
async function saveBot(igId,data){const{url,key}=SB();await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H(key),prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data}])})}
async function uploadImage(imageData){
 if(!imageData)return "";
 if(/^https?:\/\//.test(imageData))return imageData;
 const m=String(imageData).match(/^data:([^;]+);base64,(.*)$/);if(!m)return "";
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;if(!blobToken)throw new Error("Image storage is not enabled yet.");
 const ext=(m[1].split("/")[1]||"jpg").replace("jpeg","jpg");
 const name="posts/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
 const r=await fetch("https://blob.vercel-storage.com/"+name,{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":m[1],"x-add-random-suffix":"0"},body:Buffer.from(m[2],"base64")});
 const j=await r.json().catch(()=>({}));if(!r.ok||!j.url)return "";
 return j.url;
}
function userTags(tags,caption){const src=String(tags||"")+" "+String(caption||"");const names=[...new Set((src.match(/@([A-Za-z0-9._]{1,30})/g)||[]).map(x=>x.slice(1)))];return names.map((username,i)=>({username,x:Math.min(.9,.2+i*.2),y:.5}))}
async function publishToInstagram(igId,token,imageUrl,caption,tags,mediaType){const ut=mediaType==="reels"?[]:userTags(tags,caption);
 const base="https://graph.facebook.com/v21.0/"+igId;
 let r=await fetch(base+"/media",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(mediaType==="reels"?{media_type:"REELS",video_url:imageUrl,caption:caption||"",share_to_feed:true,access_token:token}:{image_url:imageUrl,caption:caption||"",...(ut.length?{user_tags:ut}:{}),access_token:token})});
 let j=await r.json().catch(()=>({}));
 if(!r.ok||!j.id)throw new Error((j.error&&j.error.message)||"Instagram refused the post.");
 const creationId=j.id;
 for(let i=0;i<(mediaType==="reels"?40:10);i++){
  const s=await (await fetch("https://graph.facebook.com/v21.0/"+creationId+"?fields=status_code&access_token="+encodeURIComponent(token))).json().catch(()=>({}));
  if(s.status_code==="FINISHED")break;
  if(s.status_code==="ERROR")throw new Error("Instagram could not process the image.");
  await new Promise(x=>setTimeout(x,mediaType==="reels"?3000:2000));
 }
 r=await fetch(base+"/media_publish",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({creation_id:creationId,access_token:token})});
 j=await r.json().catch(()=>({}));
 if(!r.ok||!j.id)throw new Error((j.error&&j.error.message)||"Instagram refused to publish.");
 return j.id;
}
export default async function handler(req,res){
 const{url,key}=SB();if(!url||!key)return res.status(500).json({error:"Storage is not enabled yet."});
 try{
  if(req.method==="GET"&&req.query&&req.query.img){
   const parts=String(req.query.img).split(":");const row=(await bots()).find(x=>String(x.ig_id)===parts[0]);
   const all=[...((row&&row.data&&row.data.scheduledPosts)||[]),...((row&&row.data&&row.data.publishedPosts)||[]),...((row&&row.data&&row.data.pendingPosts)||[])];
   const post=all.find(x=>String(x.id)===parts[1]);
   const m=post&&String(post.imageData||"").match(/^data:([^;]+);base64,(.*)$/);
   if(!m)return res.status(404).send("not found");
   res.setHeader("content-type",m[1]);return res.status(200).send(Buffer.from(m[2],"base64"));
  }
  if(req.method==="GET"){
   if(!req.query.img&&process.env.CRON_SECRET&&(req.headers["x-cron-secret"]||"")!==process.env.CRON_SECRET)return res.status(401).json({error:"auth"});
   let done=0;const now=Date.now();
   const light=await botsLight();const anyDue=light.some(row=>row.nextDue&&new Date(row.nextDue).getTime()<=now);
   if(!anyDue)return res.status(200).json({ok:true,published:0});
   const allRows=await bots();for(const row of allRows){
    const data=row.data||{};const uname=String((data.username||data.igUsername||"")).toLowerCase();const bestTok=allRows.filter(x=>String(x.ig_id)===String(row.ig_id)||String((x.data||{}).igId)===String(row.ig_id)||(uname&&String(((x.data||{}).username||(x.data||{}).igUsername||"")).toLowerCase()===uname)).map(x=>cleanTok((x.data||{}).token)).sort((a,b)=>b.length-a.length)[0];if(bestTok)data.token=bestTok;if(cleanTok(data.token).length<50){const anyTok=allRows.map(x=>cleanTok((x.data||{}).token)).filter(t=>t.length>=50).sort((a,b)=>b.length-a.length)[0];if(anyTok)data.token=anyTok}const list=Array.isArray(data.scheduledPosts)?data.scheduledPosts:[];
    const due=list.filter(p=>new Date(p.when).getTime()<=now);
    if(!due.length)continue;if(cleanTok(data.token).length<50){for(const p of due)p.error="Instagram not connected";await saveBot(row.ig_id,{...data,scheduledPosts:list});continue}
    const keep=list.filter(p=>new Date(p.when).getTime()>now);
    const pub=Array.isArray(data.publishedPosts)?data.publishedPosts:[];for(const p of due){try{await publishToInstagram(row.ig_id,data.token,p.imageUrl||("https://"+(req.headers.host||"jbr-site.vercel.app")+"/api/publish?img="+encodeURIComponent(row.ig_id)+":"+encodeURIComponent(p.id)),p.caption,p.tags,p.mediaType);done++;pub.unshift({id:p.id||Date.now()+"",caption:p.caption||"",imageUrl:p.imageUrl||"",imageData:"",when:new Date().toISOString()})}catch(e){const em=String(e.message||e);keep.push({...p,error:em})}}
    await saveBot(row.ig_id,{...data,scheduledPosts:keep,publishedPosts:pub.slice(0,30),nextDue:keep.length?keep.map(x=>x.when).sort()[0]:""});
   }
   return res.status(200).json({ok:true,published:done});
  }
  if(req.method!=="POST")return res.status(405).json({error:"method"});
  const{caption,tags,imageData,when,mediaType,tz,tzLabel}=req.body||{};
  if(!imageData&&!(req.body&&req.body.op))return res.status(400).json({error:mediaType==="reels"?"Choose a video first.":"Choose a photo first."});
  const cookie=req.headers.cookie||"";
  const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
  let igId=get("jbr_ig_id"),token=get("jbr_ig_token");
  const rows=await bots();
  let row=rows.find(x=>String(x.ig_id)===String(igId));
  if(row){igId=row.ig_id;if(row.data&&cleanTok(row.data.token).length>=50)token=row.data.token}
  try{const crypto=await import("crypto");const t=(req.headers.authorization||"").replace("Bearer ","");const [bd,sg]=t.split(".");if(!bd||sg!==crypto.createHmac("sha256",key).update(bd).digest("base64url"))return res.status(401).json({error:"auth"});const me=JSON.parse(Buffer.from(bd,"base64url")).email;const ar=await fetch(url+"/rest/v1/jbr_accounts?email=eq."+encodeURIComponent(me)+"&select=email,ig_id",{headers:H(key)});const acc=(await ar.json().catch(()=>[]))[0];if(!acc)return res.status(401).json({error:"auth"});if(acc.ig_id&&String(acc.ig_id)!==String(igId))return res.status(403).json({error:"not your Instagram"});if(row&&row.data&&row.data.ownerEmail&&row.data.ownerEmail!==me)return res.status(403).json({error:"not your Instagram"});}catch(e){return res.status(401).json({error:"auth"})}
  if((row&&row.data&&row.data.connected===false)||!igId||igId==="default"||cleanTok(token).length<50)return res.status(400).json({error:"Connect Instagram first."});
  const b64=x=>Buffer.from(String(x)).toString("base64");
  if(req.body&&req.body.op==="reel_init"){
   await fetch(url+"/storage/v1/bucket",{method:"POST",headers:H(key),body:JSON.stringify({id:"jbr-media",name:"jbr-media",public:true})}).catch(()=>{});
   const name="reels/"+Date.now()+"-"+Math.random().toString(36).slice(2)+".mp4";
   const r=await fetch(url+"/storage/v1/upload/resumable",{method:"POST",headers:{authorization:"Bearer "+key,apikey:key,"tus-resumable":"1.0.0","upload-length":String(req.body.size||0),"x-upsert":"true","upload-metadata":"bucketName "+b64("jbr-media")+",objectName "+b64(name)+",contentType "+b64(req.body.type||"video/mp4")+",cacheControl "+b64("3600")}});
   const loc=r.headers.get("location");if(!r.ok||!loc)return res.status(500).json({error:"Video upload could not start."});
   return res.status(200).json({ok:true,uploadUrl:loc.startsWith("http")?loc:url+loc,publicUrl:url+"/storage/v1/object/public/jbr-media/"+name});
  }
  if(req.body&&req.body.op==="reel_chunk"){
   const buf=Buffer.from(String(req.body.data||""),"base64");
   const r=await fetch(req.body.uploadUrl,{method:"PATCH",headers:{authorization:"Bearer "+key,apikey:key,"tus-resumable":"1.0.0","upload-offset":String(req.body.offset||0),"content-type":"application/offset+octet-stream"},body:buf});
   if(!r.ok)return res.status(500).json({error:"Video upload failed at "+(req.body.offset||0)});
   return res.status(200).json({ok:true,offset:Number(r.headers.get("upload-offset")||(Number(req.body.offset||0)+buf.length))});
  }
  const imageUrl=process.env.BLOB_READ_WRITE_TOKEN?await uploadImage(imageData).catch(()=>""):"";
  if(when&&new Date(when).getTime()>Date.now()+60000){
   const data=(row&&row.data)||{};
   const list=Array.isArray(data.scheduledPosts)?data.scheduledPosts:[];
   list.push({id:Date.now()+"",caption:caption||"",tags:tags||"",mediaType:mediaType==="reels"?"reels":"post",tz:tz||"",tzLabel:tzLabel||"",imageUrl,imageData:imageUrl?"":imageData,when});
   await saveBot(igId,{...data,igId,token:cleanTok(data.token).length>=cleanTok(token).length?data.token:token,scheduledPosts:list,nextDue:list.map(x=>x.when).sort()[0]||""});
   return res.status(200).json({ok:true,scheduled:true});
  }
  let finalUrl=imageUrl,pendId="";
  if(!finalUrl){pendId=Date.now()+"";const d1=(row&&row.data)||{};await saveBot(igId,{...d1,igId,token,pendingPosts:[{id:pendId,imageData}]});finalUrl="https://"+(req.headers.host||"jbr-site.vercel.app")+"/api/publish?img="+encodeURIComponent(igId)+":"+encodeURIComponent(pendId)}
  const id=await publishToInstagram(igId,token,finalUrl,caption,tags,mediaType);
  try{const d0=(row&&row.data)||{};const pub=Array.isArray(d0.publishedPosts)?d0.publishedPosts:[];pub.unshift({id:String(id),caption:caption||"",imageUrl:finalUrl,imageData:"",when:new Date().toISOString()});await saveBot(igId,{...d0,igId,token,pendingPosts:[],publishedPosts:pub.slice(0,30)})}catch(e){}
  return res.status(200).json({ok:true,id});
 }catch(e){return res.status(500).json({error:String(e.message||e)})}
}
