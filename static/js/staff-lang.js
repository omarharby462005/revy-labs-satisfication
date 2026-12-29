const STAFF_LANG_KEY='staff-lang'
let staffLang=localStorage.getItem(STAFF_LANG_KEY)==='ar'?'ar':'en'
const st=(ar,en)=>staffLang==='ar'?ar:en

function applyStaffLang(lang){
 staffLang=lang==='ar'?'ar':'en'
 try{localStorage.setItem(STAFF_LANG_KEY,staffLang)}catch{}
 document.documentElement.lang=staffLang
 document.documentElement.dir=staffLang==='ar'?'rtl':'ltr'
 const title=document.querySelector('title')
 if(title?.dataset[staffLang])document.title=title.dataset[staffLang]
 const brand=document.querySelector('header strong span')
 if(brand?.dataset[staffLang])brand.textContent=brand.dataset[staffLang]
 document.querySelectorAll('[data-ar][data-en]').forEach(el=>{
  if(el===title||el===brand)return
  el.textContent=el.dataset[staffLang]
 })
 document.querySelectorAll('[data-aria-ar][data-aria-en]').forEach(el=>{
  el.setAttribute('aria-label',el.dataset[staffLang==='ar'?'ariaAr':'ariaEn'])
 })
 document.querySelectorAll('header nav button').forEach(b=>{
  b.setAttribute('aria-pressed',b.lang===staffLang)
  b.onclick=()=>{
   applyStaffLang(b.lang)
   if(typeof window.onStaffLangChange==='function')window.onStaffLangChange()
  }
 })
}

document.addEventListener('DOMContentLoaded',()=>applyStaffLang(staffLang))
