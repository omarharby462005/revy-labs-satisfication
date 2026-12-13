// Retain only unacknowledged rating snapshots. Never cache text or recordings.
const pending=new Map()
const prefix='lab-pending:'
function remember(key,value){
 if(value)pending.set(key,value)
 else pending.delete(key)
 try{
   if(value)localStorage.setItem(prefix+key,value)
   else localStorage.removeItem(prefix+key)
 }catch{} // Private browsing can disable local storage.
}
async function deliver(key,body,delay=1000){
 if(pending.get(key)!==body)return
 try{
   const result=await fetch('/api/progress',{method:'POST',keepalive:true,
     headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(8000)})
   if(!result.ok)throw Error()
   if(pending.get(key)===body)remember(key,null)
 }catch{
   setTimeout(()=>deliver(key,body,Math.min(delay*2,30000)),delay)
 }
}
function checkpoint(ended=false){
 if(!submission || !ratings.length)return
 const body=JSON.stringify({submission,language:t('ar','en'),ratings,ended})
 remember(submission,body)
 deliver(submission,body)
}
try{
 for(const name of Object.keys(localStorage)){
   if(!name.startsWith(prefix))continue
   const snapshot=JSON.parse(localStorage.getItem(name))
   snapshot.ended=true
   const body=JSON.stringify(snapshot)
   remember(snapshot.submission,body)
   deliver(snapshot.submission,body)
 }
}catch{}
