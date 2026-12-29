const main=document.querySelector('main'), nav=document.querySelector('nav')
const config=JSON.parse(main.dataset.config)
const questions=[
 ['إيه رأيك في تجربتك معانا النهارده بشكل عام؟','How was your overall experience today?','pulse'],
 ['إيه رأيك في تعامل موظفي الاستقبال معاك؟','How did our reception team treat you?','user'],
 ['إيه رأيك في وقت الانتظار؟','How was the waiting time?','clock'],
 ['إيه رأيك في تجربة سحب العينة؟','How was your sample collection experience?','tube'],
 ['إيه رأيك في مستوى النظافة في المعمل؟','How clean was the lab?','shine']
]
let en, ratings, submission, timer, locked, active
const restart=document.createElement('button')
restart.id='restart'
nav.after(restart)
restart.onclick=()=>welcome()
const t=(ar,english)=>en?english:ar
const number=n=>n.toLocaleString(en?'en':'ar-EG')
const button=label=>`<button class="primary">${label} ${icon('arrow')}</button>`
function show(html){
 main.className=''
 main.innerHTML='<section>'+html+'</section>'
}
function welcome(lang=config.language){
 checkpoint(true)
 restart.hidden=true
 clearExtras()
 clearTimeout(timer)
 active=false
 ratings=[]
 submission=null
 en=lang==='en'
 document.documentElement.lang=t('ar','en')
 document.title=document.querySelector('title').dataset[document.documentElement.lang]
 const brand=document.querySelector('header strong span')
 if(brand)brand.textContent=brand.dataset[document.documentElement.lang]
 document.documentElement.dir=t('rtl','ltr')
 nav.hidden=false
 for(const b of nav.children){
   b.setAttribute('aria-pressed',b.lang===document.documentElement.lang)
   b.onclick=()=>welcome(b.lang)
 }
 document.querySelector('footer').innerHTML=icon('shield')+t('رأيك سرّي ومش بنطلب أي بيانات شخصية','Your feedback is anonymous.')
 show(`<div class="hero"><img src="/static/images/heart.svg" alt="">
 <i>${icon('tube')}</i><i>${icon('pulse')}</i><i>${icon('plus')}</i><i>${icon('shine')}</i></div>
 <h1>${t('رأيك يهمنا','Your feedback matters')} <span>♥</span></h1>
 <h2>${t('كانت تجربتك معانا إزاي؟','How was your visit?')}</h2>
 <p>${t('ساعدنا نطوّر خدماتنا ونقدّم لك تجربة أفضل.','Help us make your next visit even better.')}</p>
 ${button(t('قيّم تجربتك','Rate your visit'))}
 <small>${icon('clock')}${t('٥ أسئلة بسيطة — مش هتاخد أكتر من ٢٠ ثانية','5 quick questions — just 20 seconds')}</small>`)
 main.querySelector('button').onclick=()=>{
   nav.hidden=true
   restart.hidden=false
   restart.innerHTML=icon('restart')+t('بدء تقييم جديد','Start New Evaluation')
   submission=crypto.randomUUID()
   question()
 }
 if(lang!==config.language) timer=setTimeout(()=>welcome(),config.idle*1000)
}
function resetIdle(){
 clearTimeout(timer)
 timer=setTimeout(()=>welcome(),config.idle*1000)
}
document.addEventListener('pointerdown',()=>{if(active) resetIdle()})
function question(){
 active=true
 resetIdle()
 const i=ratings.length, q=questions[i]
 const labels=t(['سيئ جداً','سيئ','مقبول','جيد','ممتاز'],['Very poor','Poor','Neutral','Good','Excellent'])
 show(`<b>${t('السؤال','Question')} ${number(i+1)} ${t('من','of')} ${number(5)}</b>
 <div class="track"><div style="--from:${i/5};--to:${(i+1)/5}"></div></div>
 <div class="badge">${icon(q[2])}</div>
 <h2 class="ask">${t(q[0],q[1])}</h2>
 <div class="choices">${labels.map((label,k)=>`<button style="--tone:${colors[k]};--delay:-${k*.42}s">${face(k+1)}${label}</button>`).join('')}</div>
 <p>${t('اختار الوش اللي يعبّر عن رأيك عشان نكمّل','Tap a face to continue')}</p>`)
 locked=true
 const key=submission
 setTimeout(()=>{if(key===submission)locked=false},240)
 main.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
   if(locked)return
   locked=true
   active=false
   clearTimeout(timer)
   ratings.push(k+1)
   checkpoint()
   b.className='chosen'
   setTimeout(()=>{
     if(key!==submission)return
     main.className='exit'
     setTimeout(()=>{
       if(key===submission)ratings.length===5?extras():question()
     },160)
   },340)
 })
}
async function save(){
 const key=submission
 restart.hidden=true
 active=false
 clearTimeout(timer)
 show(`<h2>${t('بنسجّل رأيك…','Saving your feedback…')}</h2>`)
 try{
   const data=JSON.stringify({submission,ratings,language:t('ar','en'),message:note})
   const body=new FormData()
   body.append('data',data)
   if(clip)body.append('voice',clip,'voice')
   const response=await fetch('/api/feedback',{method:'POST',
     headers:clip?{'X-Kiosk':'1'}:{'Content-Type':'application/json'},
     body:clip?body:data,signal:AbortSignal.timeout(30000)})
   if(key!==submission)return
   if([413,415,422].includes(response.status)){
     restart.hidden=false
     extras(t('التسجيل مش واضح. جرّب تسجّل تاني أو امسحه.','Recording could not be read. Record again or remove it.'))
     return
   }
   if(!response.ok || !(await response.json()).id)throw Error()
 }catch{
   if(key!==submission)return
   restart.hidden=false
   show(`<h2>${t('مقدرناش نتأكد إن رأيك اتسجّل','We couldn’t confirm your feedback was saved.')}</h2>${button(t('حاول تاني','Try again'))}`)
   main.querySelector('button').onclick=save
   resetIdle()
   return
 }
 if(key!==submission)return
 remember(key,null)
 restart.hidden=false
 clearExtras()
 submission=null
 ratings=[]
 show(`<div class="badge success">${icon('check')}${colors.concat(colors).map((c,i)=>`<i style="--angle:${36*i}deg;background:${c}"></i>`).join('')}</div>
 <h1>${t('شكراً ليك!','Thank you!')} <span>♥</span></h1><h2>${t('رأيك بيفرق معانا','Your feedback makes a difference')}</h2>
 <p>${t('شكراً على وقتك ومشاركتك لينا رأيك.<br>نتمنى لك دايماً الصحة والعافية.','Thanks for sharing your experience.<br>Wishing you good health.')}</p>
 ${button(t('إنهاء','Finish'))}`)
 main.querySelector('button').onclick=()=>welcome()
 timer=setTimeout(()=>{main.className='exit';timer=setTimeout(()=>welcome(),180)},config.thanks*1000-180)
}
welcome()
