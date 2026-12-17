'use strict'
const Dialogue=(()=>{
 const button=document.getElementById('voice')
 let enabled=true,current=null,until=0
 function stop(){
  if(current)current.stop()
  current=null;until=0
 }
 button.onclick=()=>{
  enabled=!enabled
  if(!enabled)stop()
  button.textContent=enabled?'語音 開':'語音 關'
  button.setAttribute('aria-pressed',String(enabled))
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 function say(seat,mask,join){
  const key=[seat,join?'join':'say',mask].join('-')
  if(!enabled||document.hidden||!voiceBank[key])return 0
  const ctx=SFX.unlock(true)
  if(!ctx)return 0
  stop()
  const binary=atob(voiceBank[key])
  const buf=ctx.createBuffer(1,binary.length/2,16000),out=buf.getChannelData(0)
  for(let j=0;j<out.length;j++){
   const n=binary.charCodeAt(j*2)+256*binary.charCodeAt(j*2+1)
   out[j]=(n>=32768?n-65536:n)/32768
  }
  const source=ctx.createBufferSource()
  const gain=ctx.createGain()
  gain.gain.value=join ? .88:.75
  source.buffer=buf;source.connect(gain);gain.connect(ctx.destination)
  const delay=join ? .29:.12
  current=source
  source.onended=()=>{if(current===source)current=null}
  source.start(ctx.currentTime+delay)
  const duration=Math.ceil((delay+buf.duration)*1000)+80
  until=performance.now()+duration
  document.dispatchEvent(new CustomEvent('music-dip',{detail:duration}))
  return duration
 }
 return {stop,say,remaining:()=>Math.max(0,until-performance.now())}
})()
