'use strict'
const Effects=(()=>{
 // The animation receives only public slot numbers. Both moving cards are blank backs.
 function markJester(felt,pair){
  for(const k of pair){
   const seat=felt.querySelector('[data-id="'+k+'"]').parentElement
   seat.classList.add('jester-pick')
  }
 }
 function shuffle(felt,pair,speed,tone,jester=false){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration=jester?(reduced?1800:2900):reduced?850:2300
  const cards=pair.map(k=>felt.querySelector('[data-id="'+k+'"]'))
  if(jester)markJester(felt,pair)
  if(reduced){
   cards.forEach(card=>card.classList.add('mix-highlight'))
   return duration
  }
  const stage=document.createElement('div')
  stage.className=jester?'mix-stage jester-mix':'mix-stage'
  stage.setAttribute('aria-hidden','true')
  stage.style.setProperty('--mix-time',duration/speed+'ms')
  const box=felt.getBoundingClientRect()
  cards.forEach((card,index)=>{
   const r=card.getBoundingClientRect()
   const back=document.createElement('div')
   back.className='card back mixing'
   back.style.setProperty('--x',r.left+r.width/2-box.left-box.width/2+'px')
   back.style.setProperty('--y',r.top+r.height/2-box.top-box.height/2+'px')
   back.style.setProperty('--side',index?1:-1)
   if(jester){
    back.style.setProperty('--card',r.height+'px')
    card.classList.add('jester-slot')
   }else card.style.visibility='hidden'
   stage.append(back)
  })
  felt.append(stage)
  for(const part of [.32,.5,.68,.95]){
   setTimeout(()=>{if(stage.isConnected)tone(part===.95?'land':'shuffle')},part*duration/speed)
  }
  return duration+100
 }

 const finales=[
  ['王者加冕','♛','#ffbd45','#802519','kingAward'],
  ['玫瑰盛典','❀','#ffa2d2','#8a2354','queenAward'],
  ['一槌定音','⚖','#ffda71','#204a91','gavel'],
  ['月夜大盜','◉','#87ffbe','#075843','thiefAward'],
  ['星河奇蹟','✦','#d6adff','#54209b','magicAward'],
  ['華麗謝幕','♦','#ffb36a','#096579','jokerAward']
 ]
 finales[9]=['命運逆轉','✧','#c3ff80','#53209c','witchFinale']
 finales[11]=['金色遺產','❦','#ffcca6','#90204d','widowFinale']
 finales[12]=['聚沙成金','✦','#ffda70','#995011','beggarFinale']
 finales[13]=['滿堂喝采','♦','#ffcb54','#006375','jesterFinale']
 // Props are clipped to the illustrated scene, away from the winner's name.
 const props={9:['potion',15],11:['petal',16],12:['ducat',12],13:['toss',3]}
 const extra=typeof module!=='undefined'?require('./extras'):typeof Extras==='undefined'?null:Extras
 for(const [id,key,title,symbol,ink,bg,,prop,count] of extra?.list??[]){
  finales[id]=[title,symbol,ink,bg,key+'Finale']
  props[id]=[prop,count]
 }
 function animateScene(frame,role){
  const [kind,count]=props[role]
  for(let j=0;j<count;j++){
   const piece=document.createElement('b')
   piece.className=kind
   piece.setAttribute('aria-hidden','true')
   piece.style.setProperty('--j',j)
   piece.style.setProperty('--seed',(j*37%97)/97)
   frame.append(piece)
  }
 }
 function victory(felt,winners,delay,tone,view,onCovered){
  if(!winners.length)return
  const seats=winners.map(k=>felt.querySelector('.s'+k))
  const mask=view?.winningMask
  const theme=mask??view?.faces[winners[0]]
  const [titleText,symbol,ink,bg,cue]=finales[theme]||['勝利','✦','#ffce75','#663450','win']
  const shared=winners.length>1
  const soloScene=!shared&&!!props[theme]
  const winnerText=winners.map(k=>view?.names?.[k]??Ball.people[k]).join('、')+(shared?' 共享勝利':' 獲勝')
  setTimeout(()=>{
   if(!seats[0].isConnected)return
   felt.querySelector('.celebration')?.remove()
   tone(shared?'win':cue)
   for(const seat of seats){
    seat.classList.add('winner')
    if(!seat.querySelector('.crown'))seat.querySelector('.label').insertAdjacentHTML('afterbegin','<span class="crown" aria-label="贏家">♛</span>')
   }
   const layer=document.createElement('div')
   layer.className='celebration finale theme-'+theme+(shared?' shared':'')
   layer.style.setProperty('--ink',ink)
   layer.style.setProperty('--glow',bg)
   layer.setAttribute('role','status')
   const title=document.createElement('div')
   title.className='victory-title'
   const portraits=winners.map(k=>{
    const role=k===view?.owner&&mask!==undefined?mask:view?.faces[k]
    if(role===undefined)return ''
    return '<div class="champion-art"><div data-mask="'+role+'" style="--col:'+Ball.artIndex(role)%3*50+'%;--row:'+Math.floor(Ball.artIndex(role)/3)*100+'%"></div><span>'+(view?.names?.[k]??Ball.people[k])+' · '+Ball.allMasks[role]+'</span></div>'
   }).join('')
   const heading=shared?'共享榮耀':mask===undefined&&!soloScene?'首富獲勝':titleText
   title.innerHTML='<div class="champions">'+portraits+'</div><div class="honours"><small>'+winnerText+'</small><strong>'+heading+'</strong><span>'+(mask===undefined?(soloScene?'首富獲勝':'終局面具'):'致勝能力 · '+Ball.allMasks[mask])+'</span></div>'
   if(soloScene)animateScene(title.querySelector('.champion-art>div'),theme)
   layer.append(title)
   for(let j=0;j<42;j++){
    const bit=document.createElement('i')
    bit.setAttribute('aria-hidden','true')
    bit.style.left=(j*37%100)+'%'
    bit.textContent=shared?'✦':symbol
    bit.style.color=[ink,'#fff4c4','#ffd053'][j%3]
    bit.style.setProperty('--drift',(j*53%163-81)+'px')
    bit.style.animationDelay=(j*73%730)+'ms'
    bit.style.animationDuration=(2150+j*47%1250)+'ms'
    layer.append(bit)
   }
   felt.append(layer)
   if(!shared&&!soloScene)setTimeout(()=>{if(layer.isConnected)tone('win')},theme===2?450:850)
   setTimeout(()=>{
    if(!layer.isConnected||view?.preview)return
    playCurtain(tone,()=>{
     layer.remove()
     onCovered?.()
    },true)
   },4500)
  },delay)
 }
 // A new claim is public immediately. Its validity is only used after verification.
 function challengeEvents(before,after){
  if(before?.step==='respond'&&after.claims.length>before.claims.length)
   return [{speaker:after.claims.at(-1),success:false}]
  if(before?.step!=='reveal')return []
  const replies=before.claims.slice(1)
  const right=replies.filter(k=>k===after.owner||after.m===6&&before.faces[k]===6)
  const wrong=replies.filter(k=>!right.includes(k))
  const events=[]
  for(const speaker of right)events.push({speaker,success:true})
  if(wrong.length)events.push({wrong})
  return events
 }
 function awkward(felt,{wrong},mask,speed,tone){
  const line=wrong.length===1?'呃……我記錯了。':'我們剛才有說話嗎？'
  const label=wrong.map(k=>Ball.people[k]).join('、')+'　跟喊失敗'
  const duration=2450/speed
  const cut=document.createElement('div')
  cut.className='cut-in awkward'
  cut.style.setProperty('--duration',duration+'ms')
  cut.setAttribute('aria-hidden','true')
  const faces=wrong.map(k=>'<div class="flustered">'+Portraits.draw(k,'awkward',Ball.people[k],false)+
   '<span class="sweat"></span><b>'+Ball.people[k]+'</b></div>').join('')
  cut.innerHTML=`
   <div class="crow-flight">
    <svg viewBox="0 0 156 95" fill="#171627">
     <g stroke="#e4dff6" stroke-width="2" stroke-linecap="round">
      <path d="M3 54h14m7 0h9M10 62h8M0 69h24"/>
     </g>
     <path fill="#333149" class="crow-wing far" d="M91 58Q75 13 44 10L47 22 38 18 43 31 35 28Q54 56 91 58Z"/>
     <path d="M42 57L23 46 28 59 21 65 46 66Q80 85 110 69C134 59 124 28 103 31Q90 31 85 45Q65 43 42 57Z"/>
     <path d="M119 45Q142 44 153 60L118 56Z" fill="#e8ae58"/>
     <circle cx="111" cy="44" r="6" fill="white"/><circle cx="113" cy="44" r="3"/>
     <path stroke="#171627" stroke-width="3" fill="none" d="M72 69l-8 11-6-1m24-9-7 12-5-1"/>
     <path class="crow-wing" fill="#29283c" d="M87 58Q67 16 27 13L39 26 25 24 40 37 30 38Q52 65 87 58Z"/>
    </svg><em>嘎～</em>
   </div>
   <div class="oops-group">${faces}</div>
   <div class="oops-caption"><small>跟喊失敗</small><strong>${line}</strong></div>`
  felt.append(cut)
  tone('fail')
  for(const part of [.35,.61])setTimeout(()=>{if(cut.isConnected)tone('crow')},duration*part)
  return {duration,label,line}
 }
 function challenge(felt,{speaker,success},mask,speed,tone,voiceTime=0){
  const lines=['王冠借戴夠了吧？','還敢冒充本女皇？','這下沒話說了吧？','偷我的名號？','你的把戲穿幫啦！','想騙過騙徒？']
  lines[7]='鏡子可不會說謊！'
  lines[15]='金幣是我送的！'
  lines[9]='你的魔法失靈啦！'
  lines[11]='這筆錢可輪不到你！'
  lines[12]='連我的飯碗也搶？'
  lines[13]='這回換你逗大家笑！'
  const line=success?(lines[mask]||'看清楚了嗎？'):'我才是'+Ball.allMasks[mask]+'！'
  const label=Ball.people[speaker]+'　'+(success?'跟喊成功':'你說謊！')
  const duration=Math.max((success?2100:1450)/speed,voiceTime)
  const cut=document.createElement('div')
  cut.className='cut-in '+(success?'taunt':'objection')
  cut.style.setProperty('--duration',duration+'ms')
  cut.setAttribute('aria-hidden','true')
  cut.innerHTML='<div class="slash"></div><div class="cut-content">'+
   Portraits.draw(speaker,success?'relief':'object',Ball.people[speaker],false)+
   '<div class="cut-words"><small>'+label+'</small><strong>'+line+'</strong></div></div>'
  felt.append(cut)
  tone(success?'success':'challenge')
  return {duration,label,line}
 }
 function judgeEvent(before,after){
  if(!before||after.m!==2)return

  if(['respond','reveal'].includes(before.step)&&['result','end'].includes(after.step)&&after.owner!==undefined)
   return {judge:'award',speaker:after.owner,amount:before.court}
 }
 function judge(felt,{judge,speaker,amount},mask,speed,tone,voiceTime){
  const award=judge==='award'
  const power=award?amount/(amount+5):0
  const label=Ball.people[speaker]+(award?'發動法官能力':'宣布法官')
  const line=award?(amount?'領取法院 '+amount+' 枚金幣':'法院目前沒有金幣'):'我是法官！'
  const duration=Math.max((award?1650+power*1700:1650)/speed,voiceTime)
  const layer=document.createElement('div')
  layer.className='cut-in tribunal '+judge
  layer.style.setProperty('--power',power)
  layer.style.setProperty('--duration',duration+'ms')
  layer.setAttribute('aria-hidden','true')
  layer.innerHTML=`
   <div class="judgment">
    <div class="judge-art art" style="--col:100%;--row:0%"></div>
    <div class="ruling"><small>${label}</small><strong>${line}</strong></div>
    <svg viewBox="0 0 150 135" class="gavel" stroke="#512a27" stroke-width="3" fill="#af552f">
     <rect x="12" y="113" width="82" height="12" rx="5" fill="#f0a443"/>
     <rect x="20" y="105" width="66" height="10" rx="4"/>
     <g class="hammer">
      <rect x="62" y="68" width="82" height="14" rx="7"/>
      <rect x="33" y="48" width="40" height="54" rx="6"/>
      <rect x="28" y="45" width="50" height="11" rx="4" fill="#ffda86"/>
      <rect x="28" y="94" width="50" height="11" rx="4" fill="#ffda86"/>
      <path d="M35 66h36v16H35z" fill="#ffda86" stroke="none"/>
     </g>
     <path class="strike" d="M22 92L4 77M12 99H0M83 93l17-10M89 101h21" stroke="#ffe797" stroke-width="5"/>
    </svg>
   </div>`
  if(award&&amount>0){
   const rings=amount>=8?3:amount>=4?2:1
   for(let j=0;j<rings;j++){
    const ring=document.createElement('div')
    ring.className='verdict-ring'
    ring.style.animationDelay=duration*(.3+j*.095)+'ms'
    layer.append(ring)
   }
   for(let n=0;n<Math.ceil(58*power);n++){
    const coin=document.createElement('i')
    coin.className='court-spark'
    coin.textContent='✦'
    coin.style.cssText='--angle:'+(137.51*n)+'deg;--distance:'+(18+power*18+n%7*2)+'cqw;animation-delay:'+duration*(.3+n%9*.023)+'ms'
    layer.append(coin)
   }
  }
  felt.append(layer)
  setTimeout(()=>{if(layer.isConnected)award?tone('verdict',amount):tone('gavel')},duration*.3)
  return {duration,label,line}
 }
 function trickEvent(before,after){
  if(after.m!==5||after.winningMask!==5||after.owner===undefined||!['respond','reveal'].includes(before?.step)||
     !['result','end'].includes(after.step))return
  return {trick:true,speaker:after.owner,amount:after.c[after.owner],won:after.winningMask===5}
 }
 function trick(felt,{speaker,amount,won},mask,speed,tone){
  const duration=(won?2400:1950)/speed
  const label=Ball.people[speaker]+'發動騙徒能力'
  const line=won?amount+' 枚，一舉奪勝！':amount+' 枚，還差 '+(10-amount)+' 枚！'
  const layer=document.createElement('div')
  layer.className='cut-in trickster '+(won?'jackpot':'shortfall')
  layer.style.setProperty('--duration',duration+'ms')
  layer.setAttribute('aria-hidden','true')
  const coins=Array.from({length:10},(_,n)=>'<i class="'+(n<amount?'filled':'')+'" style="--n:'+n+'">✦</i>').join('')
  layer.innerHTML=`<div class="trick-stage">
   <div class="trick-flip"><div class="art" style="--col:100%;--row:100%"></div><div class="trick-back"></div></div>
   <div class="trick-score"><small>♦　${label}　♦</small><div class="trick-coins">${coins}</div><strong>${line}</strong></div>
  </div>`
  felt.append(layer)
  tone('jokerCall')
  setTimeout(()=>{if(layer.isConnected)tone(won?'success':'fail')},duration*.56)
  return {duration,label,line}
 }
 return {shuffle,markJester,victory,challengeEvents,challenge,awkward,judgeEvent,judge,trickEvent,trick}
})()
if(typeof module!=='undefined')module.exports=Effects
