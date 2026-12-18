async function putBlob(name,body,type,token){
 const r=await fetch("https://blob.vercel-storage.com/"+name,{method:"PUT",headers:{authorization:"Bearer "+token,"x-api-version":"7","x-content-type":type,"x-add-random-suffix":"0","x-allow-overwrite":"1"},body});
 const j=await r.json().catch(()=>({})); if(!r.ok||!j.url)throw new Error("blob"); return j.url;
}
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"method"});
 const cookie=req.headers.cookie||"";
 const get=n=>{const m=cookie.match(new RegExp(n+"=([^;]+)"));return m?decodeURIComponent(m[1]):""};
 const token=get("jbr_ig_token"),igId=get("jbr_ig_id");
 if(!token||!igId)return res.status(401).json({error:"Instagram not connected. Connect Instagram again."});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 if(!blobToken)return res.status(500).json({error:"Storage is not enabled yet."});
 const data=req.body||{};
 if(Array.isArray(data.products)){
   for(const p of data.products){
     if(p.photo&&String(p.photo).startsWith("data:")){
       const buf=Buffer.from(String(p.photo).split(",")[1]||"","base64");
       p.photo=await putBlob("products/"+igId+"-"+Date.now()+"-"+Math.random().toString(36).slice(2)+".jpg",buf,"image/jpeg",blobToken);
     }
   }
 }
 let old={};
 try{
   const list=await fetch("https://blob.vercel-storage.com?prefix=bots/"+igId+".json",{headers:{authorization:"Bearer "+blobToken,"x-api-version":"7"}});
   const lj=await list.json().catch(()=>({}));
   const b=(lj.blobs||[]).find(x=>x.pathname==="bots/"+igId+".json");
   if(b)old=await (await fetch(b.url)).json();
 }catch(e){}
 const merged={...old,...data,igId,token};
 await putBlob("bots/"+igId+".json",JSON.stringify(merged),"application/json",blobToken);
 return res.status(200).json({ok:true});
}
