'use strict'
const Narration=(()=>{
 const lines=[...document.querySelectorAll('.prologue p')]
 const delays=[0,3887,8819]
 let timers=[]
 function stop(){
  timers.forEach(clearTimeout)
  timers=[]
  lines.forEach(line=>line.classList.add('lit'))
 }
 function start(){
  stop()
  lines.forEach((line,i)=>{
   if(!i)return
   line.classList.remove('lit')
   timers.push(setTimeout(()=>line.classList.add('lit'),delays[i]))
  })
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 return {start,stop}
})()
Narration.start()
