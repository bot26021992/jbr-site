export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 if(!blobToken)return res.status(500).json({error:"Storage not configured"});
 const data=req.body||{};
 const allowed=["storeName","storeDesc","products","faq","welcome","autoReply","botAnswers","blockedWords","commentSettings","whatsapp"];
 const patch={};for(const k of allowed)if(data[k]!==undefined)patch[k]=data[k];
 if(!Object.keys(patch).length)return res.status(400).json({error:"Nothing to save"});
 try{
  const list=await fetch("https://blob.vercel-storage.com?prefix=bots/",{headers:{authorization:"Bearer "+blobToken,"x-api-version":"7"}});
  const lj=await list.json().catch(()=>({}));
  const blobs=(lj.blobs||[]).filter(x=>x.pathname.endsWith(".json"));
  let target=null,bot=null;
  for(const b of blobs){try{const j=await (await fetch(b.url)).json();if(j.token){target=b;bot=j;break}if(!target){target=b;bot=j}}catch(e){}}
  if(!target)return res.status(400).json({error:"Connect Instagram first"});
  const merged={...bot,...patch};
  const put=await fetch("https://blob.vercel-storage.com/"+target.pathname,{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"application/json","x-add-random-suffix":"0","x-allow-overwrite":"1","x-cache-control-max-age":"0"},body:JSON.stringify(merged)});
  if(!put.ok)return res.status(500).json({error:"Could not save"});
  return res.status(200).json({ok:true});
 }catch(e){return res.status(500).json({error:"Could not save"})}
}
