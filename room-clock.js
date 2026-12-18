'use strict'
// Render the server's deadline without rerendering cards or player menus.
const RoomClock=(()=>{
 let timer,until,phase
 const badge=document.createElement('div')
 badge.id='room-clock'
 badge.setAttribute('role','timer')
 badge.hidden=true
 badge.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;padding:6px 16px;border:2px solid #ffe1a3;border-radius:22px;color:#fff4ce;box-shadow:0 3px 12px #23091566;font:bold 18px/1.4 sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap'
 document.body.append(badge)
 function paint(){
  clearTimeout(timer)
  const ms=until-performance.now()
  badge.hidden=!(ms>0&&ms<=10000)
  if(!(ms>0))return
  const s=Math.ceil(ms/1000)
  if(!badge.hidden){
   badge.textContent='倒數 '+s+' 秒'
   badge.style.background=s<=5?'#a11935':'#3c1830'
  }
  timer=setTimeout(paint,Math.ceil(ms-(s>10?10000:(s-1)*1000)))
 }
 document.addEventListener('visibilitychange',paint)
 return function sync(snapshot,sent){
  const {remainingMs,v,round}=snapshot
  delete snapshot.remainingMs
  if(!v||!Number.isFinite(remainingMs)){
   phase=null
   until=0
  }else{
   const key=round+'/'+v.rev
   const now=performance.now()
   const estimate=now+remainingMs-Math.min(500,(now-sent)/2)
   // Ignore small network fluctuations so the display cannot count backwards.
   if(key!==phase||estimate<until-250||estimate>until+750)until=estimate
   phase=key
  }
  paint()
 }
})()
