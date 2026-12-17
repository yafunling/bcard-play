'use strict'
;(()=>{
 const toggle=document.getElementById('music'),slider=document.getElementById('volume')
 const opening=document.getElementById('opening-music')
 const tracks={}
 let current,rhythm,openingMuted=false
 let ctx,gain,source,duck=1,lastVolume=Number(slider.value)
 let accent=1,recover,until=0,pressure=0,percussion
 function setPressure(){
  if(!source||current!=='game')return
  if(pressure&&!percussion){
   // Match the recording's pickup and restart the pulse with every loop.
   const rate=24000,bar=ctx.createBuffer(1,Math.round(source.buffer.duration*rate),rate)
   const samples=bar.getChannelData(0)
   let seed=91
   const length=rate/10
   for(let beat=0,offset=rate*.2;offset+length<=samples.length;beat++,offset+=length){
    for(let j=0;j<length;j++){
     const t=j/rate
     seed=Math.imul(seed,1664525)+1013904223|0
     const hiss=seed/2147483648*Math.exp(-85*t)*.09
     const drum=Math.sin(2*Math.PI*(97*t+.57*(1-Math.exp(-50*t))))*Math.exp(-40*t)
     samples[offset+j]=(beat%4===0?.72:beat%2===0?.32:.12)*(drum+hiss)*Math.min(1,t*500,(length-j)/100)
    }
   }
   rhythm=ctx.createBufferSource()
   percussion=ctx.createGain()
   percussion.gain.value=0
   rhythm.buffer=bar
   rhythm.loop=true
   rhythm.connect(percussion)
   percussion.connect(gain)
   rhythm.start(0,(ctx.currentTime-songStart)%bar.duration)
  }
  if(percussion)percussion.gain.setTargetAtTime(pressure===12 ? .84 : pressure===11 ? .55 : 0,ctx.currentTime,pressure ? .45 : .055)
 }
 let songStart=0
 document.addEventListener('sprint',e=>{pressure=e.detail;setPressure()})
 document.addEventListener('music-dip',e=>{
  until=Math.max(until,performance.now()+e.detail)
  accent=.34;mix()
  clearTimeout(recover)
  recover=setTimeout(()=>{accent=1;mix()},until-performance.now())
 })
 function mix(){
  const level=Number(slider.value)
  const volume=current==='opening'?(openingMuted?0:lastVolume):level
  toggle.textContent=level?'♫ 音樂 開':'♫ 音樂 關'
  toggle.setAttribute('aria-pressed',String(level>0))
  slider.setAttribute('aria-valuetext',level+'%')
  slider.title='音樂音量 '+level+'%'
  if(gain)gain.gain.setTargetAtTime(document.hidden?0:volume*.006*Math.min(duck,accent),ctx.currentTime,.055)
 }
 function decode(pcm){
  const raw=atob(pcm)
  const rate=48000,frames=raw.length/4
  const buffer=ctx.createBuffer(2,frames,rate)
  for(let side=0;side<2;side++){
   const channel=buffer.getChannelData(side)
   for(let i=0,j=side*2;i<frames;i++,j+=4){
    const n=raw.charCodeAt(j)+256*raw.charCodeAt(j+1)
    const fade=Math.min(1,i/192,(frames-1-i)/384)
    channel[i]=(n>=32768?n-65536:n)/32768*fade
   }
  }
  return buffer
 }
 function openingLabel(){
  const playing=current==='opening'&&ctx.state==='running'&&!openingMuted
  opening.textContent=playing?'關閉片頭曲':'播放片頭曲'
  opening.setAttribute('aria-pressed',String(playing))
 }
 function start(){
  const next=opening.isConnected?'opening':'game'
  if(current===next)return
  source?.stop()
  rhythm?.stop()
  rhythm=percussion=null
  current=next
  mix()
  if(!tracks[next]){
   if(next==='opening'){
    tracks.opening=decode(openingPCM)
    openingPCM=null
   }else{
    tracks.game=decode(musicPCM)
    musicPCM=null
   }
  }
  source=ctx.createBufferSource()
  source.buffer=tracks[next]
  source.loop=true
  source.connect(gain)
  songStart=ctx.currentTime
  source.start(songStart)
  setPressure()
  toggle.dataset.playback='loop'
  toggle.dataset.track=current
  openingLabel()
 }
 function unlock(){
  if(!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   ctx.onstatechange=openingLabel
   gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)
   mix()
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  start()
 }
 toggle.onclick=()=>{
  const current=Number(slider.value)
  if(current)lastVolume=current
  slider.value=current?0:lastVolume
  mix()
  unlock()
 }
 slider.oninput=()=>{
  if(Number(slider.value))lastVolume=Number(slider.value)
  mix()
  unlock()
 }
 opening.onclick=()=>{
  openingMuted=opening.getAttribute('aria-pressed')==='true'
  unlock()
  mix()
  openingLabel()
 }
 // Let the button handle its own gesture before updating its label.
 for(const event of ['pointerdown','touchend','keydown','click']){
  document.addEventListener(event,e=>{if(e.target!==opening)unlock()},{passive:true})
 }
 const scene=new MutationObserver(unlock)
 scene.observe(document.body,{childList:true})
 scene.observe(document.getElementById('welcome'),{childList:true})
 document.addEventListener('narrating',e=>{duck=e.detail ? .16 : 1;mix()})
 document.addEventListener('visibilitychange',mix)
 // Follow actual overlays so skipping an effect or starting a new game restores the mix.
 const felt=document.getElementById('felt')
 new MutationObserver(()=>{
  const level=felt.querySelector('.cut-in,.celebration') ? .27 : 1
  if(level!==duck){duck=level;mix()}
 }).observe(felt,{childList:true})
 mix()
 unlock()
})()
