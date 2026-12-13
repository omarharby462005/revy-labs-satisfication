const paths = {
 restart:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
 message:'M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 1-2M8 9h9m-9 4h6',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
 stop:'M6 6h12v12H6z',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 user:'M5 21v-3q0-4 7-4t7 4v3M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 clock:'M12 6v6l4 2M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
 tube:'M10 3l11 11M12 5L3 14a5 5 0 0 0 7 7l9-9M7 10l10 4',
 shine:'M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4M19 2v6m-3-3h6',
 shield:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 12l3 3 5-6',
 arrow:'M21 12H3m8-8-8 8 8 8',
 check:'M4 12l5 5L20 6',
 plus:'M12 4v16M4 12h16'
}
function icon(key){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
}
const colors=['#ff625e','#ff9951','#ffd044','#9ed955','#32cd98']
function face(n){
 const ink='#392736'
 const eyes=[
 'M25 32l13 6m24 0 13-6M32 45v4m36-4v4',
 'M24 39l12-6m28 0 12 6M32 45v4m36-4v4',
 'M32 39v6m36-6v6',
 'M23 43q8-15 16 0m22 0q8-15 16 0'
 ]
 const mouth=['M34 71Q50 50 66 71','M37 69Q50 56 63 69','M38 65h24','M32 59Q50 83 68 59']
 return `<svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="51" r="47" fill="${colors[n-1]}"/>
 <ellipse cx="41" cy="19" rx="22" ry="7" fill="white" opacity=".25" transform="rotate(-14 41 19)"/>
 <path fill="#ff5473" opacity=".55" stroke="#ff5473" stroke-width="9" stroke-linecap="round" d="M18 57h6m52 0h6"/>
 ${n===5?`<path fill="#e31750" d="M30 34c-11-16-27 2 0 18 27-16 11-34 0-18M70 34c-11-16-27 2 0 18 27-16 11-34 0-18"/><path fill="${ink}" d="M29 59Q50 63 71 59C67 88 33 88 29 59"/><path fill="#ff89a1" d="M38 75q12-10 24 0-12 9-24 0"/>`:
 `<path fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round" d="${eyes[n-1]} ${mouth[n-1]}"/>`}</svg>`
}
