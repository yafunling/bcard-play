'use strict'
const Payment=(()=>{
 const balances=v=>[...v.c,v.court,v.bank]
 function highlight(spot,amount,ended){
  spot.classList.toggle('ten-coins',amount>=10)
  spot.parentElement.classList.toggle('match-point',!ended&&amount===12)
 }
 function warning(spot,k,active){
  spot.parentElement.classList.toggle('last-coin',active)
  if(active)spot.setAttribute('aria-label',(spot.parentElement.dataset.person||Ball.people[k])+'只剩 1 枚金幣')
  else spot.removeAttribute('aria-label')
 }
 function warnPlayers(felt,before,after,tone){
  let alert=false
  for(const k of after.c.keys()){
   const seat=felt.querySelector('.s'+k)
   const low=!after.end&&after.c[k]===1
   const spot=seat.querySelector('.coin')
   warning(spot,k,low)
   highlight(spot,after.c[k],after.end)
   if(low&&before?.c[k]>1){
    seat.classList.add('danger-enter')
    alert=true
   }
  }
  // Simultaneous fines and thefts produce one shared warning.
  if(alert)tone('danger')
 }
 function witchSwap(v){
  return v.step==='result'&&v.m===9&&Number.isInteger(v.owner)&&Number.isInteger(v.target)&&v.owner!==v.target
 }
 function routes(before,after){
  // Both purses travel, even when the balances are identical.
  if(witchSwap(after)){
   const {owner:a,target:b}=after
   return [{from:a,to:b,count:before.c[a]},{from:b,to:a,count:before.c[b]}]
  }
  const old=balances(before),delta=balances(after).map((n,i)=>n-old[i])
  const paths=[]
  for(const [from,n] of delta.entries()){
   let left=-n
   for(let to=0;left>0&&to<delta.length;to++){
    if(delta[to]<=0)continue
    const count=Math.min(left,delta[to])
    paths.push({from,to,count})
    delta[to]-=count
    left-=count
   }
  }
  return paths
 }
 function fly(felt,spots,{from,to,count},flight,stagger,speed,later,owner,lead=0,glow=''){
  const swap=owner!==null
  function point(el){
   const r=el.getBoundingClientRect(),box=felt.getBoundingClientRect()
   return [r.left-box.left+r.width/2,r.top-box.top+r.height/2]
  }
   const [x,y]=point(spots[from]),[tx,ty]=point(spots[to])
   const dx=tx-x,dy=ty-y
   const curve=Math.min(62,Math.hypot(dx,dy)*.24)/Math.max(1,Math.hypot(dx,dy))
   const rise=Math.max(0,(y+ty)/2+Math.abs(dx)*curve+36-felt.clientHeight)
   for(let n=0;n<count;n++){
    const coin=document.createElement('span')
    coin.className='flying-coin'
    if(glow)coin.classList.add(glow)
    if(swap)coin.classList.add(from===owner?'witch-out':'witch-in')
    coin.setAttribute('aria-hidden','true')
    coin.style.left=x+'px';coin.style.top=y+'px'
    felt.append(coin)
    const frames=Array.from({length:21},(_,j)=>{
     const p=j/20,arc=4*p*(1-p)
     const lift=Math.min(85,Math.max(0,Math.min(y,ty)-22))
     const bend=Math.abs(dy)>Math.abs(dx)?(x<felt.clientWidth/2?60:-60):0
     const xx=dx*p+(swap?-dy*curve:bend)*arc
     const yy=dy*p+(swap?dx*curve-rise:-lift)*arc
     return {transform:'translate('+xx+'px,'+yy+'px) rotateY('+(p*720)+'deg) scale('+(0.6+arc*.65)+')',opacity:Math.min(1,j/2,(20-j)/2)}
    })
    coin.animate(frames,{duration:flight/speed,delay:(lead+n*stagger)/speed,easing:'ease-in-out',fill:'both'})
    later(()=>coin.remove(),lead+flight+n*stagger+30)
   }
  }
 function payers(before,after){
  if(after.m!==12||after.step!=='result'||!Number.isInteger(after.owner))return []
  const a=after.owner,n=after.c.length
  // Follow the actual ability owner around the table, skipping unchanged seats.
  return Array.from({length:n-1},(_,j)=>(a+j+1)%n).filter(k=>before.c[k]>after.c[k])
 }
 function collect(felt,spots,before,after,order,speed,tone,report){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const a=after.owner,names=after.names
  const later=(fn,ms)=>setTimeout(()=>{if(spots[a].isConnected)fn()},ms/speed)
  const seat=k=>spots[k].parentElement
  const practice=felt.classList.contains('practice-table')
  function balance(k,value){
   const spot=spots[k]
   spot.textContent=value
   if(!practice){
    warning(spot,k,value===1)
    highlight(spot,value,false)
   }
  }
  function mark(k,kind,label){
   seat(k).classList.add(kind)
   if(practice)return
   seat(k).querySelector('.label').textContent=names[k]+' · '+label
   if(kind!=='paid-seat')seat(k).insertAdjacentHTML('afterbegin',Portraits.draw(after.ids[k],k===a?'happy':'hurt',names[k],true))
  }
  const travel=reduced?0:690,lead=reduced?400:230,interval=lead+travel+430
  mark(a,'beggar-seat','乞丐')
  for(const k of [a,...order])balance(k,before.c[k])
  order.forEach((k,j)=>{
   const start=j*interval
   later(()=>{
    mark(k,'giving-seat','付 1 枚')
    report('第 '+(j+1)+'／'+order.length+' 筆　'+names[k]+' → '+names[a]+'　1 枚')
   },start)
   later(()=>{
    balance(k,after.c[k])
    if(!reduced)fly(felt,spots,{from:k,to:a,count:1},travel,0,speed,later,null)
   },start+lead)
   later(()=>{
    balance(a,before.c[a]+j+1)
    tone('coin')
    const tag=document.createElement('span')
    tag.className='amount plus'
    tag.textContent='+1'
    spots[a].append(tag)
    later(()=>tag.remove(),390)
   },start+lead+travel)
   later(()=>{
    seat(k).classList.remove('giving-seat')
    seat(k).querySelector('.portrait')?.remove()
    mark(k,'paid-seat','已付')
    if(j===order.length-1)report(names[a]+'共收到 '+order.length+' 枚金幣')
   },start+interval-20)
  })
  return (order.length*interval+600)/speed
 }
 function theftTargets(before,after){
  const {owner,c,m,step}=after
  // Fines can also end a thief's turn. Only mark the two actual transfers.
  if(m!==3||!['result','end'].includes(step)||!Number.isInteger(owner)||c[owner]-before.c[owner]!==2)return []
  const neighbors=[(owner+1)%c.length,(owner+c.length-1)%c.length]
  return neighbors.every(k=>before.c[k]-c[k]===1)?neighbors:[]
 }
 function magician(before,after){
  const {m,owner,target,c,step}=after
  if(m!==4||!Number.isInteger(owner)||!Number.isInteger(target)||
     !['respond','reveal','target'].includes(before.step)||!['result','end'].includes(step))return false
  return owner===target||c[owner]-before.c[owner]===2&&before.c[target]-c[target]===2
 }
 function patronNeighbors(before,after){
  const {owner,c,m,step}=after
  if(m!==15||!['result','end'].includes(step)||!Number.isInteger(owner)||c[owner]-before.c[owner]!==3)return []
  return [(owner+1)%c.length,(owner+c.length-1)%c.length].filter(k=>c[k]-before.c[k]===1)
 }
 function royalAward(before,after){
  const {m,owner,step}=after
  if(!before||![0,1].includes(m)||!Number.isInteger(owner)||
     !['respond','reveal'].includes(before.step)||!['result','end'].includes(step))return null
  const amount=after.c[owner]-before.c[owner]
  if(amount<=0||before.bank-after.bank!==amount)return null
  return {speaker:owner,amount,royal:m===0?'king':'queen'}
 }
 function play(felt,before,after,speed,tone,victims=[],neighbors=[],payout=null){
  const swap=witchSwap(after)
  const theft=victims.length===2
  const magic=magician(before,after)
  const patron=neighbors.length===2
  const widow=payout&&after.m===11
  const featured=theft||magic||patron||!!payout
  const paths=routes(before,after)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const later=(fn,ms)=>setTimeout(()=>{if(anchor.isConnected)fn()},ms/speed)
  const anchor=felt.querySelector('.s0')
  const spots=[...after.c.map((_,k)=>'.s'+k),'.chip:not(.bank)','.bank'].map(s=>felt.querySelector(s+' .coin'))
  const old=balances(before),now=balances(after)
  const lead=featured?300:0
  const flight=reduced?0:swap?1100:featured?1050:670
  const stagger=reduced?0:payout?Math.min(200,1050/Math.max(1,payout.amount-1)):
   patron?190:magic?240:Math.min(115,320/Math.max(1,...paths.map(p=>p.count-1)))
  const landing=lead+flight+stagger*Math.max(0,...paths.map(p=>p.count-1))
  const mark=(k,kind,label)=>{
   const seat=spots[k].parentElement
   seat.classList.add(kind)
   seat.querySelector('.label').textContent=after.names[k]+' · '+label
  }
  if(payout?.royal){
   mark(payout.speaker,'royal-seat',Ball.allMasks[after.m]+' +'+payout.amount)
   spots[payout.speaker].parentElement.classList.add(payout.royal+'-seat')
   felt.querySelector('.bank').classList.add('royal-bank')
  }else if(widow){
   mark(payout.speaker,'widow-seat','寡婦 '+(payout.amount?'+'+payout.amount:'不補款'))
   if(payout.amount)felt.querySelector('.bank').classList.add('widow-bank')
  }else if(payout){
   mark(payout.speaker,'judge-seat','法官 '+(payout.amount?'+'+payout.amount:'0 枚'))
   felt.querySelector('.court').classList.add('court-payout')
  }else if(patron){
   mark(after.owner,'patron-seat','資助者 +3')
   for(const k of neighbors)mark(k,'funded-seat','受贈 +1')
  }else if(magic){
   const {owner,target}=after
   mark(owner,'magician-seat',owner===target?'魔術師兼首富':'魔術師 +2')
   if(owner!==target)mark(target,'rich-seat','首富 −2')
  }else if(theft){
   mark(after.owner,'thief-seat','小偷 +2')
   for(const k of victims)mark(k,'robbed-seat','被偷 −1')
  }
  for(const [i,spot] of spots.entries()){
   if(old[i]===now[i])continue
   spot.textContent=old[i]
   if(i<after.c.length)highlight(spot,old[i],after.end)
   const gain=now[i]>old[i]
   if(payout&&!reduced){
    if(gain)warning(spot,i,old[i]===1)
    // Decrement on departure, credit on arrival. The nameplate keeps the total.
    for(let n=1;n<=payout.amount;n++){
     later(()=>{
      spot.textContent=old[i]+(gain?n:-n)
      if(gain){
       warning(spot,i,false)
       highlight(spot,old[i]+n,after.end)
      }
     },lead+(gain?flight:0)+(n-1)*stagger)
    }
    continue
   }
   if(patron&&i===after.owner&&!reduced){
    for(const n of [1,2])later(()=>{
     spot.textContent=old[i]+n
     warning(spot,i,false)
     highlight(spot,old[i]+n,after.end)
     tone('coin')
    },lead+flight+(n-1)*stagger)
   }
   if(i<after.c.length&&(swap||featured))warning(spot,i,old[i]===1)
   else if(i<after.c.length&&gain&&!after.end&&old[i]===1)warning(spot,i,true)
   later(()=>{
    spot.textContent=now[i]
    if(i<after.c.length){
     warning(spot,i,!after.end&&now[i]===1)
     highlight(spot,now[i],after.end)
    }
    // Featured transfers show the amounts on the nameplates.
    if(featured)return
    if(i>=after.c.length||old[i]>=10||now[i]<10)spot.classList.add('changed')
    const tag=document.createElement('span')
    tag.className='amount '+(gain?'plus':'minus')
    tag.textContent=(gain?'+':'−')+Math.abs(now[i]-old[i])
    spot.append(tag)
    later(()=>tag.remove(),850)
   },patron&&neighbors.includes(i)?landing-stagger:swap||gain?landing:lead)
  }
  if(!reduced)for(const path of paths){
   const gift=patron&&neighbors.includes(path.to)
   const glow=payout?.royal?'royal-coin':widow?'widow-coin':payout?'court-coin':patron?(gift?'funded-coin':'patron-coin'):''
   fly(felt,spots,path,flight,stagger,speed,later,swap?after.owner:null,lead+(gift?stagger:0),glow)
  }
  if(paths.length)later(()=>tone('coin'),landing)
  const reactionTime=payout?landing+650:featured?2100:after.end?2050:swap?landing+850:1500
  for(const k of after.c.keys()){
   const mood=Portraits.mood(after,before.c,k)
   if(!mood)continue
   const seat=felt.querySelector('.s'+k)
   const guest=after.m===8&&after.step==='result'?before:after
   seat.insertAdjacentHTML('afterbegin',Portraits.draw(guest.ids[k],mood,guest.names[k],true))
   const face=seat.querySelector('.portrait')
   const duration=guest===before?900:reactionTime
   later(()=>face.classList.add('leaving'),duration-180)
   later(()=>face.remove(),duration)
  }
  if(payout)return (payout.amount?Math.max(2000,landing+900):1650)/speed
  if(patron)return 2600/speed
  if(featured)return 2250/speed
  return swap?Math.max(2200,landing+900)/speed:paths.length?(landing+300)/speed:0
 }
 return {routes,play,warnPlayers,witchSwap,payers,collect,theftTargets,magician,patronNeighbors,royalAward}
})()
if(typeof module!=='undefined')module.exports=Payment

