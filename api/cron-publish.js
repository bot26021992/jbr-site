export default async function handler(req,res){
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 if(!blobToken)return res.status(500).json({error:"no blob token"});
 const list=await fetch("https://blob.vercel-storage.com?prefix=scheduled/",{headers:{authorization:"Bearer "+blobToken,"x-api-version":"7"}});
 const lj=await list.json().catch(()=>({}));
 const blobs=lj.blobs||[]; const now=Date.now(); let done=0;
 for(const b of blobs){
   let job; try{job=await (await fetch(b.url)).json()}catch(e){continue}
   if(!job.when||Date.parse(job.when)>now)continue;
   const c1=await fetch("https://graph.facebook.com/v21.0/"+job.igId+"/media",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image_url:job.imageUrl,caption:job.caption||"",access_token:job.token})});
   const c1j=await c1.json().catch(()=>({}));
   if(!c1j.id)continue;
   const c2=await fetch("https://graph.facebook.com/v21.0/"+job.igId+"/media_publish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({creation_id:c1j.id,access_token:job.token})});
   const c2j=await c2.json().catch(()=>({}));
   if(c2j.id){done++;await fetch("https://blob.vercel-storage.com/delete",{method:"POST",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","content-type":"application/json"},body:JSON.stringify({urls:[b.url]})});}
 }
 return res.status(200).json({ok:true,published:done,waiting:blobs.length-done});
}
