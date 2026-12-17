export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const cookie=req.headers.cookie||"";
 const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
 const token=get("jbr_ig_token"),igId=get("jbr_ig_id");
 if(!token||!igId)return res.status(401).json({error:"Instagram not connected. Connect Instagram again."});
 const {caption,imageData,when}=req.body||{};
 if(!imageData)return res.status(400).json({error:"Choose a photo first."});
 if(!when||isNaN(Date.parse(when)))return res.status(400).json({error:"Choose date and time."});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 if(!blobToken)return res.status(500).json({error:"Photo storage is not enabled yet."});
 const buf=Buffer.from(String(imageData).split(",")[1]||"","base64");
 const name="posts/"+Date.now()+".jpg";
 const up=await fetch("https://blob.vercel-storage.com/"+name,{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"image/jpeg"},body:buf});
 const upj=await up.json().catch(()=>({}));
 if(!up.ok||!upj.url)return res.status(500).json({error:"Photo upload failed."});
 const job={caption:caption||"",imageUrl:upj.url,when:new Date(when).toISOString(),token,igId};
 const jname="scheduled/"+Date.parse(when)+"-"+Date.now()+".json";
 const ju=await fetch("https://blob.vercel-storage.com/"+jname,{method:"PUT",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","x-content-type":"application/json"},body:JSON.stringify(job)});
 if(!ju.ok)return res.status(500).json({error:"Could not save the scheduled post."});
 return res.status(200).json({ok:true,when:job.when});
}
