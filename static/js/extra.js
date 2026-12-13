let note='', clip=null, previewURL, stream, recorder, tick, cutoff, generation=0
const get=selector=>main.querySelector(selector)
const privacy=()=>t('من فضلك بلاش تذكر بيانات شخصية أو معلومات طبية حساسة.','Please leave out personal details and sensitive medical information.')
const back=()=>t('رجوع','Back')
const removeLabel=()=>t('مسح','Remove')

function release(){
 clearInterval(tick)
 clearTimeout(cutoff)
 if(recorder?.state==='recording')recorder.stop()
 recorder=null
 stream?.getTracks().forEach(track=>track.stop())
 stream=null
 if(previewURL)URL.revokeObjectURL(previewURL)
 previewURL=null
}
function clearExtras(){
 generation++
 release()
 note=''
 clip=null
}
window.addEventListener('pagehide',()=>{if(submission)welcome()})

function panel(html){
 generation++
 release()
 active=true
 resetIdle()
 show(`<div class="extra">${html}</div>`)
}
function extras(error=''){
 note=''
 clip=null
 const option=(key,title)=>`<button id="${key}" class="option">
   <i>${icon(key)}</i><span>${title}<small>${t('اختياري','Optional')}</small></span>
   ${icon('plus')}</button>`
 panel(`<h2>${t('حابب تقولنا حاجة تانية؟','Anything else to share?')}</h2>
  <p>${t('أي اقتراح أو ملاحظة منك هتساعدنا نطوّر خدماتنا.','Your suggestions help us improve our services.')}</p>
  ${option('message',t('اكتب ملاحظاتك','Write a message'),note)}
  ${option('mic',t('سجّل رسالة صوتية','Record a voice message'),clip)}
  <p role="alert">${error}</p>
  ${button(t('تخطّي وإنهاء التقييم','Skip and finish'))}`)
 get('#message').onclick=writeNote
 get('#mic').onclick=()=>voicePanel(clip)
 get('.primary').onclick=save
}
function writeNote(){
 panel(`<h2>${icon('message')} ${t('اكتب ملاحظاتك','Write a message')}</h2>
   <p>${privacy()}</p>
   <textarea maxlength="1000" autocomplete="off" spellcheck="false" aria-label="${t('ملاحظاتك','Your message')}"></textarea>
   <small dir="ltr" id="count"></small>
   <div class="actions"><button id="back">${back()}</button>
   <button id="remove">${removeLabel()}</button>
   <button class="primary">${icon('check')}${t('إرسال التقييم','Submit feedback')}</button></div>`)
 const field=get('textarea')
 field.value=note
 field.oninput=()=>{
   get('.primary').disabled=!field.value.trim()
   resetIdle()
   get('#count').textContent=number(field.value.length)+' / '+number(1000)
 }
 field.oninput()
 get('#back').onclick=()=>extras()
 get('#remove').onclick=()=>{note='';extras()}
 get('.primary').onclick=()=>{note=field.value.trim();clip=null;save()}
 field.focus()
}

function voicePanel(draft,error=''){
 panel(`<h2>${t('رسالة صوتية','Voice message')}</h2>
   <p>${privacy()}</p>
   <div class="sound">
    <button id="record" aria-label="${t('تسجيل','Record')}">${icon('mic')}</button>
    <div class="wave">${Array.from({length:25},(_,i)=>`<i style="--n:${i};height:${20+Math.abs(Math.sin(i*.8))*78}%"></i>`).join('')}</div>
    <b id="time" dir="ltr">00:00 / 01:00</b>
    <p id="hint">${draft?t('سجّل من جديد','Record again'):t('اضغط على الميكروفون وابدأ الكلام','Tap the microphone to start')}</p>
   </div>
   <p role="alert">${error}</p>
   ${draft?'<audio controls controlslist="nodownload"></audio>':''}
   <div class="actions"><button id="back">${back()}</button>
   ${draft?`<button id="remove">${removeLabel()}</button><button class="primary">${icon('check')}${t('إرسال التقييم','Submit feedback')}</button>`:''}</div>`)
 if(draft){
   const player=get('audio')
   previewURL=URL.createObjectURL(draft)
   player.src=previewURL
   player.ontimeupdate=()=>{if(active && player.isConnected)resetIdle()}
   get('#time').hidden=true
   get('#remove').onclick=()=>{clip=null;voicePanel(null)}
   get('.primary').onclick=()=>{player.pause();release();note='';clip=draft;save()}
 }
 get('#back').onclick=()=>extras()
 get('#record').onclick=()=>startRecording(draft)
}

async function startRecording(previous){
 const token=generation
 const control=get('#record')
 control.disabled=true
 get('audio')?.pause()
 get('#hint').textContent=t('اسمح باستخدام الميكروفون','Allow microphone access')
 const failed=()=>{
   if(token===generation)voicePanel(previous,t('مش قادرين نستخدم الميكروفون. اتأكد من التوصيل والإذن، أو ارجع وكمّل من غير تسجيل.','Microphone unavailable. Check the connection and permission or go back to continue without audio.'))
 }
 try{
   const mimeType=['audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type))
   if(!mimeType)throw Error()
   const input=await navigator.mediaDevices.getUserMedia({audio:true})
   if(token!==generation){
     input.getTracks().forEach(track=>track.stop())
     return
   }
   stream=input
   recorder=new MediaRecorder(input,{mimeType,audioBitsPerSecond:64000})
   const chunks=[]
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   recorder.onerror=failed
   recorder.onstop=()=>{
     if(token!==generation)return
     if(!chunks.length)return failed()
     voicePanel(new Blob(chunks,{type:mimeType}))
   }
   recorder.start()
   active=false
   clearTimeout(timer)
   get('.actions').hidden=true
   if(get('audio'))get('audio').hidden=true
   get('[role=alert]').textContent=''
   get('.sound').classList.add('live')
   get('#time').hidden=false
   get('#hint').textContent=t('اضغط لإيقاف التسجيل','Tap to stop recording')
   control.innerHTML=icon('stop')
   control.setAttribute('aria-label',t('إيقاف','Stop'))
   control.disabled=false
   const start=performance.now()
   tick=setInterval(()=>{
     const sec=Math.min(60,Math.floor((performance.now()-start)/1000))
     get('#time').textContent=(sec===60?'01:00':'00:'+String(sec).padStart(2,'0'))+' / 01:00'
   },200)
   control.onclick=()=>{
     control.disabled=true
     release()
   }
   cutoff=setTimeout(control.onclick,59900)
 }catch{failed()}
}
