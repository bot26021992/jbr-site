const SB=()=>({url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY});
const H=k=>({apikey:k,authorization:"Bearer "+k,"content-type":"application/json"});
async function bots(){const{url,key}=SB();const r=await fetch(url+"/rest/v1/jbr_bots?select=ig_id,data",{headers:H(key)});const j=await r.json().catch(()=>[]);return Array.isArray(j)?j:[]}
async function saveBot(igId,data){const{url,key}=SB();const r=await fetch(url+"/rest/v1/jbr_bots?on_conflict=ig_id",{method:"POST",headers:{...H(key),prefer:"resolution=merge-duplicates"},body:JSON.stringify([{ig_id:igId,data}])});if(!r.ok)throw new Error("save failed "+r.status)}
async function uploadImage(imageData){
 if(!imageData)return "";
 if(/^https?:\/\//.test(imageData))return imageData;
 const m=String(imageData).match(/^data:([^;]+);base64,(.*)$/);if(!m)return "";
 const{url,key}=SB();
 const ext=(m[1].split("/")[1]||"jpg").replace("jpeg","jpg");
 const name=Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
 const buf=Buffer.from(m[2],"base64");
 await fetch(url+"/storage/v1/bucket",{method:"POST",headers:H(key),body:JSON.stringify({id:"jbr-posts",name:"jbr-posts",public:true})}).catch(()=>{});
 let r=await fetch(url+"/storage/v1/object/jbr-posts/"+name,{method:"POST",headers:{apikey:key,authorization:"Bearer "+key,"content-type":m[1],"x-upsert":"true"},body:buf});
 if(r.ok)return url+"/storage/v1/object/public/jbr-posts/"+name;
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 if(blobToken){
  r=await fetch("https://blob.vercel-storage.com/posts/"+name,{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":m[1],"x-add-random-suffix":"0"},body:buf});
  const j=await r.json().catch(()=>({}));if(r.ok&&j.url)return j.url;
 }
 throw new Error("Could not upload the image.");
}
async function publishToInstagram(igId,token,imageUrl,caption){
 token=String(token||"").trim().replace(/^"|"$/g,"");
 try{token=decodeURIComponent(token)}catch(e){}
 const host=token.startsWith("IG")?"https://graph.instagram.com":"https://graph.facebook.com";
 const base=host+"/v21.0/"+igId;
 let r=await fetch(base+"/media",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({image_url:imageUrl,caption:caption||"",access_token:token})});
 let j=await r.json().catch(()=>({}));
 if(!r.ok||!j.id)throw new Error((j.error&&j.error.message)||"Instagram refused the post.");
 const creationId=j.id;
 for(let i=0;i<10;i++){
  const s=await (await fetch(host+"/v21.0/"+creationId+"?fields=status_code&access_token="+encodeURIComponent(token))).json().catch(()=>({}));
  if(s.status_code==="FINISHED")break;
  if(s.status_code==="ERROR")throw new Error("Instagram could not process the image.");
  await new Promise(x=>setTimeout(x,2000));
 }
 r=await fetch(base+"/media_publish",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({creation_id:creationId,access_token:token})});
 j=await r.json().catch(()=>({}));
 if(!r.ok||!j.id)throw new Error((j.error&&j.error.message)||"Instagram refused to publish.");
 return j.id;
}
export default async function handler(req,res){
 const{url,key}=SB();if(!url||!key)return res.status(500).json({error:"Storage is not enabled yet."});
 try{
  if(req.method==="GET"){
   let done=0;const now=Date.now();const errors=[];let waiting=0;const posts=[];
   for(const row of await bots()){
    const data=row.data||{};let list=Array.isArray(data.scheduledPosts)?data.scheduledPosts:[];const before=list.length;list=list.filter(p=>!/aspect ratio/i.test(p.error||"")&&!(/request limit/i.test(p.error||"")&&new Date(p.when).getTime()<Date.now()-3600000));if(list.length!==before)await saveBot(row.ig_id,{...data,scheduledPosts:list});
    const due=list.filter(p=>new Date(p.when).getTime()<=now&&(!p.nextTry||new Date(p.nextTry).getTime()<=now));waiting+=list.length-due.length;for(const p of list)posts.push({when:p.when,nextTry:p.nextTry||null,error:p.error||null});
    if(!due.length||!data.token)continue;
    const keep=list.filter(p=>!(new Date(p.when).getTime()<=now&&(!p.nextTry||new Date(p.nextTry).getTime()<=now)));
    await saveBot(row.ig_id,{...data,scheduledPosts:keep});
    const retry=[];
    for(const p of due){try{await publishToInstagram(row.ig_id,data.token,p.imageUrl,p.caption);done++}catch(e){errors.push(String(e.message||e));if(!/aspect ratio/i.test(String(e.message||e)))retry.push({...p,error:String(e.message||e),nextTry:new Date(now+15*60000).toISOString()})}}
    if(retry.length)await saveBot(row.ig_id,{...data,scheduledPosts:[...keep,...retry]});
   }
   return res.status(200).json({ok:true,published:done,waiting,errors,now:new Date(now).toISOString(),posts});
  }
  if(req.method!=="POST")return res.status(405).json({error:"method"});
  const{caption,imageData,when}=req.body||{};
  if(!imageData)return res.status(400).json({error:"Choose a photo first."});
  const cookie=req.headers.cookie||"";
  const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
  let igId=get("jbr_ig_id"),token=get("jbr_ig_token");
  const rows=await bots();
  let row=rows.find(x=>String(x.ig_id)===String(igId))||rows.find(x=>x.data&&x.data.token);
  if(row){igId=row.ig_id;if(!token)token=row.data.token}
  if(!igId||!token)return res.status(400).json({error:"Connect Instagram first."});
  const imageUrl=await uploadImage(imageData);
  if(when&&new Date(when).getTime()>Date.now()+10000){
   const data=(row&&row.data)||{};
   const list=Array.isArray(data.scheduledPosts)?data.scheduledPosts:[];
   list.push({id:Date.now()+"",caption:caption||"",imageUrl,when});
   await saveBot(igId,{...data,igId,token,scheduledPosts:list});
   return res.status(200).json({ok:true,scheduled:true});
  }
  const id=await publishToInstagram(igId,token,imageUrl,caption);
  return res.status(200).json({ok:true,id});
 }catch(e){return res.status(500).json({error:String(e.message||e)})}
}
