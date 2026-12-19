export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).json({error:"method"});
 const blobToken=process.env.BLOB_READ_WRITE_TOKEN;
 try{
  const list=await fetch("https://blob.vercel-storage.com?prefix=orders/&v="+Date.now(),{cache:"no-store",headers:{authorization:"Bearer "+blobToken,"x-api-version":"7","cache-control":"no-cache"}});
  const lj=await list.json().catch(()=>({}));
  const blobs=(lj.blobs||[]).filter(x=>x.pathname.endsWith(".json"));
  const out=[];
  for(const b of blobs){try{const o=await (await fetch(b.url+(b.url.includes("?")?"&":"?")+"v="+Date.now(),{cache:"no-store"})).json();out.push(o)}catch(e){}}
  const ig=req.query.igId;
  const filtered=ig?out.filter(o=>String(o.igId||"")===String(ig)):out;
  filtered.sort((a,b)=>String(b.at||"").localeCompare(String(a.at||"")));
  return res.status(200).json({orders:filtered.slice(0,100)});
 }catch(e){return res.status(200).json({orders:[]})}
}
