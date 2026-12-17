'use strict'
function playCurtain(tone,ready,closing=false){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 if(!ctx||matchMedia('(prefers-reduced-motion: reduce)').matches){
  tone(closing?'curtainCall':'ready')
  ready()
  return
 }
 canvas.id='curtain'
 canvas.dataset.direction=closing?'close':'open'
 canvas.setAttribute('aria-hidden','true')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:1000'
 const ratio=Math.min(devicePixelRatio,1.5)
 const w=canvas.width=Math.round(innerWidth*ratio),h=canvas.height=Math.round(innerHeight*ratio)
 const silk=document.createElement('canvas')
 const sw=silk.width=Math.ceil(w/2)+4
 silk.height=h
 const paint=silk.getContext('2d')
 function gradient(x,y,dx,dy,stops){
  const g=paint.createLinearGradient(x,y,x+dx,y+dy)
  for(const [p,c] of stops)g.addColorStop(p,c)
  paint.fillStyle=g
  paint.fillRect(x,y,dx||sw,dy||h)
 }
 // Vary the widths and highlights of adjacent velvet folds.
 const folds=[0,.14,.235,.39,.51,.595,.76,.9,1]
 for(let j=1;j<folds.length;j++){
  const x=Math.floor(folds[j-1]*sw)
  gradient(x,0,Math.ceil(folds[j]*sw)-x,0,[
   [0,'#29000e'],[.13,'#610619'],[.26,'#ae0d26'],[.4,j%2?'#dc2435':'#c81a30'],
   [.52,'#b50922'],[.77,'#69051c'],[.94,'#30000e'],[1,'#29000e']])
 }
 const trim=Math.max(5,sw*.017)
 gradient(sw-trim,0,trim,0,[[0,'#80410e'],[.22,'#ffcc66'],[.38,'#fff0a0'],[.78,'#c48123'],[1,'#5b2604']])
 paint.fillStyle='#ffda7d'
 paint.fillRect(sw-trim*1.6,0,1.5*ratio,h)
 for(let y=0;y<h;y+=trim*1.25){
  paint.beginPath()
  paint.arc(sw-trim*2.35,y,trim*.23,0,Math.PI*2)
  paint.fill()
 }
 gradient(0,0,0,h,[[0,'#100010a8'],[.33,'#ff92551a'],[.72,'#29001325'],[1,'#13000fbf']])
 const controls=document.querySelectorAll('header,main')
 controls.forEach(el=>el.inert=true)
 document.body.append(canvas)
 const scroll=document.body.style.overflow
 document.body.style.overflow='hidden'
 const duration=closing?1450:2050
 const start=performance.now()
 let frame
 function draw(now){
  const t=closing?Math.max(0,1-(now-start)/duration):Math.min(1,Math.max(0,(now-start-300)/(duration-300)))
  const p=t*t*(3-2*t)
  ctx.clearRect(0,0,w,h)
  ctx.fillStyle='rgba(4,0,10,'+(.76*(1-p))+')'
  ctx.fillRect(0,0,w,h)
  // Gather the cloth at the tieback first, with the hem following behind.
  const strip=Math.max(1,Math.floor(h/480))
  for(let side=0;side<2;side++){
   ctx.setTransform(side?-1:1,0,0,1,side?w:0,0)
   for(let y=0;y<h;y+=strip){
    const bend=Math.sin(Math.PI*t)*(.16*Math.cos((y/h-.61)*4.6)+.06)
    const edge=sw*(1-p-bend)
    const width=sw*(1-.48*p-.4*bend)
    if(edge>0)ctx.drawImage(silk,0,y,sw,strip,edge-width,y,width,strip)
   }
  }
  ctx.resetTransform()
  if(now<start+duration)frame=requestAnimationFrame(draw)
 }
 function finish(){
  canvas.remove()
  document.body.style.overflow=scroll
  controls.forEach(el=>el.inert=false)
  canvas.dispatchEvent(new Event('curtain-end'))
  if(!closing)ready()
 }
 draw(start)
 setTimeout(()=>{
  cancelAnimationFrame(frame)
  if(!closing){finish();return}
  // Cover the table completely before swapping the finale for the results.
  draw(start+duration)
  ready()
  canvas.animate([{opacity:1},{opacity:0}],{delay:300,duration:500,fill:'forwards',easing:'ease-in-out'})
  setTimeout(finish,800)
 },duration)
 tone(closing?'curtainCall':'overture')
}
