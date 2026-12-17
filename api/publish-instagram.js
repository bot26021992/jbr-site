export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const cookie=req.headers.cookie||"";
 const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
 const token=get("jbr_ig_token"),igId=get("jbr_ig_id");
 if(!token||!igId)return res.status(401).json({error:"Instagram not connected. Connect Instagram again."});
 const {caption,imageData}=req.body||{};
 if(!imageData)return res.status(400).json({error:"Choose a photo first."});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 if(!blobToken)return res.status(500).json({error:"Photo storage is not enabled yet (BLOB_READ_WRITE_TOKEN)."});
 const base64=String(imageData).split(",")[1]||"";
 const buf=Buffer.from(base64,"base64");
 const name="posts/"+Date.now()+".jpg";
 const up=await fetch("https://blob.vercel-storage.com/"+name,{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"image/jpeg"},body:buf});
 const upj=await up.json().catch(()=>({}));
 if(!up.ok||!upj.url)return res.status(500).json({error:"Photo upload failed."});
 const c1=await fetch("https://graph.facebook.com/v21.0/"+igId+"/media",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image_url:upj.url,caption:caption||"",access_token:token})});
 const c1j=await c1.json();
 if(!c1j.id)return res.status(400).json({error:(c1j.error&&c1j.error.message)||"Instagram rejected the post."});
 const c2=await fetch("https://graph.facebook.com/v21.0/"+igId+"/media_publish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({creation_id:c1j.id,access_token:token})});
 const c2j=await c2.json();
 if(!c2j.id)return res.status(400).json({error:(c2j.error&&c2j.error.message)||"Publish failed."});
 return res.status(200).json({ok:true,id:c2j.id});
}
