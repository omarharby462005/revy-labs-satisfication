const find=s=>document.querySelector(s)
const filters=find('#filters'), statusText=find('output')
const topics=['Overall experience','Reception','Waiting time','Sample collection','Cleanliness']
const score=n=>n==null?'---':face(n)+' '+n
const answered=row=>row.ratings.filter(n=>n!=null).length
const badge=row=>`<span class="state ${row.status}">${row.status.replace('_',' ')}</span>`
const detailIcon=(key,label)=>`<button data-part="${key}" aria-label="${label}" title="${label}">${icon(key)}</button>`
function indicators(row){
 return (row.message?detailIcon('message','Written feedback'):'')+
        (row.audio?detailIcon('mic','Voice message'):'') || '—'
}
const dialog=find('dialog')
dialog.onclose=()=>{find('article').replaceChildren()}
const average=row=>answered(row)?(row.ratings.reduce((a,b)=>a+b,0)/answered(row)).toFixed(1):'---'
let page=1, version=0

function chart(title, items, max){
 return `<div class="card"><h3>${title}</h3>${items.map(([label,value],i)=>
 `<div class="bar">${label}<b>${value??'---'}</b><div><div style="width:${max?100*value/max:0}%;background:${title.startsWith('Overall')?colors[i]:'#227be9'}"></div></div></div>`).join('')}</div>`
}
function render(data){
 const {scores,distribution:d,total,trend,rows,pages}=data
 page=data.page
 const overall=d.reduce((a,b)=>a+b,0)
 const pct=n=>overall?(100*n/overall).toFixed(1)+'%':'---'
 const stats=[total,data.today,data.counts.completed||0,data.counts.incomplete||0,data.counts.in_progress||0,scores[0]?.toFixed(2)??'---',pct(d[3]+d[4]),pct(d[0]+d[1])]
 find('#stats').innerHTML=['Responses','Today','Completed','Incomplete','In progress','Overall / 5','Positive','Negative'].map((s,i)=>
   `<div class="card">${s}<strong>${stats[i]}</strong></div>`).join('')
 find('#charts').innerHTML=!total?'No responses match these filters.':
   chart('Average ratings',scores.map((v,i)=>[topics[i],v?.toFixed(2)??null]),5)+
   chart('Overall distribution',d.map((v,i)=>[score(i+1),v]),Math.max(...d))+
   `<div class="card"><h3>Responses by day</h3>Last 14 active days<div class="trend">${trend.map(([day,n])=>
   `<div title="${day} · ${n}" style="height:${80*n/Math.max(...trend.map(pair=>pair[1]))}%">${n}</div>`).join('')}</div>${trend[0][0]} – ${trend.at(-1)[0]}</div>`
 find('tbody').innerHTML=rows.map(r=>`<tr><td><button>#${r.id}</button></td><td>${r.date}</td><td>${r.time}</td>${r.ratings.map(n=>'<td>'+score(n)+'</td>').join('')}<td>${answered(r)}/5</td><td>${badge(r)}</td><td><b>${average(r)}</b></td><td>${indicators(r)}</td></tr>`).join('')
 document.querySelectorAll('tbody tr').forEach((tr,i)=>tr.onclick=event=>{
   const r=rows[i]
   find('article').innerHTML=`<h2>Response #${r.id}</h2>${r.date} · ${r.time} Cairo · ${r.language.toUpperCase()}
    <p>${badge(r)} · ${answered(r)}/5 answered</p>
    <div class="answers">${topics.map((s,k)=>`<p>${s}<b>${score(r.ratings[k])}</b></p>`).join('')}</div>
    <strong>Average · ${average(r)} / 5</strong>
    <div class="detail" id="message">${icon('message')} Written feedback<div dir="auto">---</div></div>
    <div class="detail" id="mic">${icon('mic')} Voice message${r.audio?`<audio controls controlslist="nodownload" preload="metadata" src="/api/voice/${r.id}"></audio>`:'<div>---</div>'}</div>`
   if(r.message)find('#message div').textContent=r.message
   dialog.showModal()
   dialog.scrollTop=0
   const part=event.target.closest('button')?.dataset.part
   if(part)find('#'+part).scrollIntoView({block:'nearest'})
 })
 find('#pager span').textContent='Page '+page+' of '+pages
 document.querySelectorAll('#pager button').forEach((b,i)=>{
   b.disabled=i?page===pages:page===1
   b.onclick=()=>{page+=i?1:-1;refresh()}
 })
}
async function refresh(){
 const current=++version
 const custom=filters.period.value==='custom'
 find('#filters span').hidden=!custom
 if(custom && (!filters.start.value||!filters.end.value||filters.start.value>filters.end.value)){
   statusText.textContent='Choose a valid range to update results'
   return
 }
 try{
   const res=await fetch('/api/dashboard?page='+page+'&'+new URLSearchParams(new FormData(filters)))
   if(res.status===401)return location.replace('/login')
   const data=await res.json()
   if(current!==version)return
   render(data)
   statusText.textContent='Updated '+new Date().toLocaleTimeString('en-GB',{timeZone:'Africa/Cairo'})
 }catch{statusText.textContent='Update failed · retrying automatically'}
}
filters.onchange=()=>{page=1;refresh()}
refresh()
setInterval(refresh,30000)
