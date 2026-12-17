'use strict'
const Narration=(()=>{
 const lines=[...document.querySelectorAll('.prologue p')]
 const audio=new Audio(introTrack.src)
 let run=0,timers=[]
 function reveal(time){
  lines.forEach((line,i)=>line.classList.toggle('lit',time>=introTrack.cues[i]))
 }
 function mix(active){
  document.dispatchEvent(new CustomEvent('narrating',{detail:active}))
 }
 function stop(){
  run++
  timers.forEach(clearTimeout)
  timers=[]
  audio.pause()
  mix(false)
  reveal(Infinity)
 }
 function start(){
  stop()
  const id=run
  reveal(0)
  function silent(){
   if(id!==run)return
   timers=introTrack.cues.slice(1).map(t=>setTimeout(()=>reveal(t),t*1000))
  }
  if(document.getElementById('voice').getAttribute('aria-pressed')==='false'){
   silent()
   return
  }
  audio.currentTime=0
  audio.play().then(()=>{
   if(id!==run)return
   mix(true)
  }).catch(silent)
 }
 audio.ontimeupdate=()=>{if(!audio.paused)reveal(audio.currentTime)}
 audio.onended=stop
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {start,stop}
})()
Narration.start()
