import jpeg from "jpeg-js"
import { getStore } from "@netlify/blobs"
import { createHash, createHmac, randomUUID } from "node:crypto"
const games = ["beyond","inside","raids","village","nebula-kush","godotpoch","ideas"]
const categories = ["Bug","Suggestion","Balance","Other"]
const reply = (message,status=200) => Response.json({message},{status,headers:{"Cache-Control":"no-store"}})
const hash = s => createHash("sha256").update(s).digest("hex")
const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
const adminHash = "e96d8c60745413d0bd5e3c67771b5991d22fa13b671d57592755c6e8e597f66f"

export async function handle(req,ctx,store) {
  if(req.method!=="POST") return reply("POST required",405)
  if(Number(req.headers.get("content-length"))>975000) return reply("Too large",413)
  const type=req.headers.get("content-type")||""
  if(type.startsWith("application/x-www-form-urlencoded")){
    const form=new URLSearchParams(await req.text())
    if(hash(form.get("key")||"")!==adminHash) return reply("Access denied",403)
    const game=form.get("game")
    if(!games.includes(game)) return reply("Unknown game",400)
    const prefix="messages/"+game+"/"
    const {blobs}=await store.list({prefix})
    const page=Math.max(0,Number.parseInt(form.get("page"))||0)
    const items=blobs.sort((a,b)=>b.key.localeCompare(a.key)).slice(page*4,page*4+4)
    const entries=await Promise.all(items.map(b=>store.get(b.key,{type:"json"})))
    const rows=entries.filter(Boolean).map(m=>`<article><strong>${escape(m.category)}</strong> · ${escape(m.time)}<p>${escape(m.text)}</p>${m.photo?'<img style="max-width:100%" alt="Submission photo" src="data:image/jpeg;base64,'+m.photo+'">':""}</article>`).join("")
    return new Response(`<!doctype html><meta charset=utf-8><title>Studio feedback</title><style>body{max-width:820px;margin:4em auto;background:#111719;color:white;font:17px system-ui}article{padding:1em;border-top:1px solid #456}p{white-space:pre-wrap;overflow-wrap:anywhere}strong{color:#c0fc72}</style><h1>${game} · ${blobs.length} submissions</h1>Page ${page+1} · Newest first${rows||"<p>No feedback on this page.</p>"}`,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'"}})
  }
  if(!type.startsWith("application/json") || !ctx.ip) return reply("Invalid request",400)
  const data=await req.json().catch(()=>null)
  if(!data || !games.includes(data.game)||(data.game!=="ideas" && !categories.includes(data.category))||typeof data.text!=="string"||data.website) return reply("Invalid submission",400)
  const idea=data.game==="ideas"
  const title=typeof data.title==="string"?data.title.trim():""
  if(idea && (!title || title.length>80 || /https?:|www\./i.test(title))) return reply("Enter a title without links.",400)
  const text=data.text.trim()
  if(text.length<8||text.length>1200||/https?:|www\./i.test(text)) return reply("Use 8–1200 characters without links.",400)
  let salt=await store.get("salt")
  if(!salt){
    await store.set("salt",randomUUID(),{onlyIfNew:true})
    salt=await store.get("salt")
  }
  const ip=createHmac("sha256",salt).update(ctx.ip).digest("hex")
  const key="limits/"+data.game+"/"+ip
  const last=await store.getWithMetadata(key)
  const now=Date.now()
  const remaining=last ? Number(last.data)+300000-now : 0
  if(remaining>0) return reply("Please wait "+Math.ceil(remaining/1000)+" seconds before sending more feedback for this game.",429)
  let photo=""
  if(data.photo){
    if(typeof data.photo!=="string" || data.photo.length>950000) return reply("Invalid image size.",413)
    try {
      const pixels=jpeg.decode(Buffer.from(data.photo,"base64"),{maxResolutionInMP:1.65,maxMemoryUsageInMB:64,tolerantDecoding:false})
      if(pixels.width>1280 || pixels.height>1280) throw Error()
      const {width,height,data:rgba}=pixels
      photo=jpeg.encode({width,height,data:rgba},72).data.toString("base64")
      if(photo.length>1000000) return reply("Choose a smaller image.",413)
    } catch {return reply("Invalid photo. Choose another image.",400)}
  }
  const lock=await store.set(key,String(now),last?{onlyIfMatch:last.etag}:{onlyIfNew:true})
  if(!lock.modified) return reply("Please wait five minutes.",429)
  await store.setJSON("messages/"+data.game+"/"+now+"-"+randomUUID(),{category:idea?title:data.category,text,photo,time:new Date(now).toISOString()})
  return reply(idea?"Thanks! Your game idea has been sent.":"Thanks! Your feedback has been sent.")
}
export default async (req,ctx)=>{
  try { return await handle(req,ctx,getStore({name:"studio-feedback",consistency:"strong"})) }
  catch { return reply("Feedback unavailable. Please try again later.",503) }
}
