'use strict'
;(()=>{
const $=id=>document.getElementById(id)
const header=document.querySelector('header')
function settings(open){
 $('settings').setAttribute('aria-expanded',String(open))
 $('settings').textContent=open?'收起':'設定'
}
$('settings').onclick=()=>settings($('settings').getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!header.contains(e.target))settings(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')settings(false)})
function lockTable(locked){
 for(const button of document.querySelectorAll('#styles,#help,#reset,#toggle-info,#settings,#legend button'))button.disabled=locked
 if(locked)settings(false)
}
const infoToggle=$('toggle-info')
let pendingResize=false
infoToggle.onclick=()=>{
 // Keep fixed animation coordinates valid until the last moving card or coin lands.
 const moving=$('felt').getAnimations({subtree:true}).filter(a=>
  a.playState==='running'&&a.effect.target.matches('.mixing,.flying-coin'))
 if(moving.length){
  pendingResize=!pendingResize
  infoToggle.setAttribute('aria-busy',String(pendingResize))
  Promise.allSettled(moving.map(a=>a.finished)).then(()=>{
   if(pendingResize){pendingResize=false;infoToggle.click()}
  })
  return
 }
 infoToggle.removeAttribute('aria-busy')
 const hidden=!$('info').hidden
 $('info').hidden=hidden
 document.body.classList.toggle('wide',hidden)
 infoToggle.setAttribute('aria-expanded',String(!hidden))
 infoToggle.textContent=hidden?'展開資訊欄':'收起資訊欄'
}
let names=Ball.names
const players=$('players')
const {allMasks:masks,allRules:rules}=Ball
const sidePicker=$('side')
const modeName=()=>sidePicker.selectedOptions[0].text
let pool=Ball.deck(4,'A')
const palette=['#926325','#9d405a','#456ba0','#38766a','#76529a','#a14e31']
function icon(m){
 const k=Ball.artIndex(m)
 return '<span class="art" data-mask="'+m+'" aria-hidden="true" style="--col:'+(k%3)*50+'%;--row:'+Math.floor(k/3)*100+'%"></span>'
}
function legend(){
 $('legend').innerHTML=pool.map(k=>'<button title="查看'+masks[k]+'插畫與能力">'+icon(k)+'<b>'+masks[k]+(k===6?' ×2':'')+'</b><span>'+rules[k]+'</span></button>').join('')
 $('legend').querySelectorAll('button').forEach((el,j)=>el.onclick=()=>{
  const k=pool[j]
  modal(masks[k],rules[k])
  $('body').insertAdjacentHTML('afterbegin',icon(k))
 })
}
let game,timer,speed=1,show=false,menu='',chosen=-1,previous,cutRev,cuts=[],network
const tone=SFX.play
const welcome=$('welcome')
document.addEventListener('click',SFX.unlock,{once:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)SFX.stop()})
function fresh(){
 lockTable(false)
 settings(false)
 sprint(0)
 $('panel').classList.remove('results')
 window.scrollTo(0,0)
 Dialogue.stop()
 SFX.stop()
 clearTimeout(timer)
 stopClock()
 document.body.dataset.side=sidePicker.value
 const n=Number(players.value)
 document.body.dataset.players=n
 pool=[...new Set(Ball.deck(n,sidePicker.value))]
 legend()
 game=network||(n>=6?festival(crypto.getRandomValues(new Uint32Array(1))[0],{n,side:sidePicker.value,show}):sidePicker.value==='A'?match(crypto.getRandomValues(new Uint32Array(1))[0],{show}):match(crypto.getRandomValues(new Uint32Array(1))[0],{show,side:'B'}))
 names=game.read().names
 previous=null;cutRev=null;responseRev=null;cuts=[];menu='';chosen=-1;render()
}
function modal(title,body,restart=false){
 clearTimeout(timer)
 $('title').textContent=title;$('body').textContent=body;$('body').scrollTop=0
 $('confirm').hidden=!restart
 document.querySelector('dialog').showModal()
}
const dialog=document.querySelector('dialog')
$('close').onclick=()=>dialog.close()
dialog.onclose=()=>{if(game)render()}
$('confirm').onclick=()=>{dialog.close();fresh()}
$('reset').onclick=()=>modal('重新開局','目前進度將清除，重新抽選先手、面具和電腦個性。',true)
$('help').onclick=()=>modal(players.value+' 人局 · '+modeName(),[
 ...(network?[
 '每次操作限 30 秒，最後 10 秒顯示倒數。確認看牌也有時限。斷線暫停，重連後繼續計時。',
 '逾時自動蓋牌或放棄跟喊。未行動時隨機選一張牌假換，已進入交換決定時採假換。未指定目標時隨機選擇合法對象。'
 ]:limit?[
 '記牌、盲換、一般行動、跟喊回應、驗牌、指定首富和確認罰款各限 '+limit+' 秒。一般回合選擇與查看共用時間，剩下 '+countdownStart+' 秒時顯示倒數，最後 5 秒有提示音。兩倍速不影響時限。',
 '逾時自動蓋牌或繼續結算。未回應視為放棄，未送出行動則與已選對象或隨機對象假換。未指定首富時從合法目標隨機選一位。',
 ]:['本局不限時。記牌和查看自己的牌後，請按蓋牌繼續。']),
 (players.value==='8'?'先記住八張牌。':'先記住六張牌。')+'從隨機先手起，順時針盲換四次，再由下一位開始一般回合。真換會互換兩張牌，假換會原樣放回。',
 '正常回合可查看自己、盲換或宣布任一面具。上一回合被迫亮牌者本回合不能宣布。',
 '無人跟喊就直接發動。有人跟喊時，所有聲稱者一起驗牌，符合者發動。遊戲若繼續，喊錯者各付法院 1 枚。',
 ...pool.map(k=>masks[k]+'　'+rules[k]),
 '先達 13 枚即勝。無人達標時，一人歸零由首富獲勝，可共享。多人同時歸零或付不足則平手。'].join('\n\n'))
$('speed').onclick=()=>{speed=3-speed;$('speed').textContent='速度 '+speed+'×'}
$('sound').onclick=()=>$('sound').textContent='音效 '+(SFX.toggle()?'開':'關')
$('styles').onclick=()=>{show=!show;$('styles').textContent='個性 '+(show?'顯示':'隱藏');game.setShow(show);render()}
const lines=a=>a.map(x=>'<div>'+x+'</div>').join('')||'尚無紀錄'
const limit=0 // Zero disables player deadlines during playtesting.
const countdownStart=7
let clock=null
function stopClock(){
 clearTimeout(clock?.timer)
 clock=null
 $('countdown')?.remove()
}
function timedStep(v){
 if(!limit)return
 if(v.step==='peek'&&v.i===v.ids.indexOf(0))return 'act'
 if(v.actor===v.ids.indexOf(0)||v.step==='display'||v.step==='deal'||v.step==='reveal'||v.finesPending)return v.step
}
function expire(){
 const {rev,actor,step,legal}=game.read()
 stopClock()
 if(navigator.userActivation?.hasBeenActive)tone('timeout')
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 let action=['next']
 if(step==='open'||step==='act'){
  const target=menu==='swap'&&chosen>=0?chosen:pick(game.read().faces.map((_,k)=>k).filter(k=>k!==actor))
  action=['swap',target,false]
 }else if(step==='respond')action=['pass']
 else if(['target','second'].includes(step))action=[pick(legal)]
 else if(step==='secret')action=['fake']
 if(game.play(rev,actor,...action)){
  menu='';chosen=-1
  render()
 }
}
function tick(){
 if(!clock)return
 clearTimeout(clock.timer)
 const ms=clock.deadline-performance.now()
 if(ms<=0){expire();return}
 const seconds=Math.min(limit,Math.ceil(ms/1000))
 const badge=$('countdown')
 badge.hidden=seconds>countdownStart
 if(!badge.hidden){
  badge.classList.toggle('urgent',seconds<=5)
  badge.style.setProperty('--remaining',seconds*100/countdownStart+'%')
  badge.textContent='倒數 '+seconds+' 秒'
 }
 if(seconds<=5&&clock.last!==seconds&&navigator.userActivation?.hasBeenActive)tone(seconds===1?'last':'tick',5-seconds)
 clock.last=seconds
 clock.timer=setTimeout(tick,Math.ceil(ms-(seconds-1)*1000))
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
document.addEventListener('click',e=>{
 if(clock&&performance.now()>=clock.deadline&&e.target.closest('main section')){
  e.stopImmediatePropagation()
  expire()
 }
},true)
function home(){
 lockTable(false)
 sprint(0)
 clearTimeout(timer)
 stopClock()
 Dialogue.stop()
 SFX.stop()
 game=null
 delete document.body.dataset.side
 delete document.body.dataset.players
 $('panel').classList.remove('results')
 for(const id of ['felt','panel','details','log'])$(id).replaceChildren()
 document.body.prepend(welcome)
 Narration.start()
 window.scrollTo(0,0)
 $('start').focus({preventScroll:true})
}
function standings(v,celebrate=false){
 const [w,reason]=v.end
 const order=Array.from(v.c.keys()).sort((a,b)=>v.c[b]-v.c[a])
 const mostBluffs=Math.max(...v.bluffs)
 let rank=1
 const rows=order.map((k,i)=>{
  if(i&&v.c[k]!==v.c[order[i-1]])rank=i+1
  const face=v.faces[k]
  const king=mostBluffs>0&&v.bluffs[k]===mostBluffs
  const crown=king?`<svg class="bluff-crown" viewBox="0 0 80 58" aria-hidden="true">
   <path fill="#ffbe28" stroke="#6b3110" stroke-width="4" stroke-linejoin="round" d="M14 51 7 14 28 28 40 7 53 28 73 14 66 51Z"/>
   <path fill="#ffeb84" d="M15 47 11 23 28 33 40 14 47 29 30 47Z"/>
   <g fill="#ff5376" stroke="#fff0a2" stroke-width="3"><circle cx="7" cy="14" r="5"/><circle cx="40" cy="7" r="5"/><circle cx="73" cy="14" r="5"/></g>
   <path d="M26 38l5 -3m18 0 6 3M36 39q5 6 9 0" fill="none" stroke="#461524" stroke-width="4" stroke-linecap="round"/>
   <rect x="12" y="47" width="56" height="9" rx="4" fill="#ffc32a" stroke="#fff0aa" stroke-width="3"/>
  </svg>`:''
  return `<tr class="${rank===1?'coin-leader':''} ${king?'laureate':''}">
   <td><span class="place">${rank}</span></td>
   <th scope="row"><span class="player-name">${crown}${names[k]}</span>${king?'<span class="bluff-title">唬爛王</span>':''}</th>
   <td><b class="bluff-count">${v.bluffs[k]}</b> 次</td>
   <td><div class="last-mask">${icon(face)}${masks[face]}</div></td>
   <td><b class="coin">${v.c[k]}</b></td></tr>`
 }).join('')
 const title=w.length?w.map(k=>names[k]).join('、')+(w.length>1?' 共享勝利':' 獲勝'):'整局平手'
 const panel=$('panel')
 panel.innerHTML=`<div class="scoreboard">
  <div class="score-caption">${title}　·　${reason}</div>
  <h3>金幣排行榜</h3>
  <p>${v.bluffs.some(Boolean)?'金幣相同並列，唬爛次數最多獲封「唬爛王」。':'這一局，大家都說了實話！'}</p>
  <table aria-label="金幣排行榜"><thead><tr><th>排名</th><th>玩家</th><th>唬爛次數</th><th>最後角色</th><th>金幣</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="score-links"><button id="history">終局揭曉</button>${w.length?'<button id="replay">重播勝利</button>':''}</div>
  <div class="score-actions"><button class="gold" id="again">再玩一局</button><button id="home">回到主畫面</button></div>
 </div>`
 panel.classList.add('results')
 panel.scrollTop=0
 const board=panel.querySelector('.scoreboard')
 if(celebrate&&board.querySelector('.laureate')){
  const award=()=>{
   if(!board.isConnected)return
   board.classList.add('coronating')
   tone('bluffKing')
  }
  const curtain=$('curtain')
  if(curtain)curtain.addEventListener('curtain-end',award,{once:true})
  else award()
 }
 $('history').onclick=()=>modal('整局紀錄',v.history.join('\n'))
 if(w.length)$('replay').onclick=()=>{
  SFX.stop()
  Effects.victory($('felt'),w,0,tone,v)
 }
 $('again').onclick=network?()=>network.send('again'):fresh
 $('home').onclick=network?()=>network.send('leave'):home
 if(network?.ready())$('again').disabled=true
}
let pressure=0,heartbeat
function sprint(level){
 if(pressure===level)return
 pressure=level
 clearInterval(heartbeat)
 document.dispatchEvent(new CustomEvent('sprint',{detail:level}))
 if(level===12){
  const beat=()=>{if(!dialog.open&&!$('felt').querySelector('.cut-in'))tone('heartbeat')}
  beat()
  heartbeat=setInterval(beat,1000)
 }
}
function updateSprint(v){
 const high=Math.max(...v.c)
 const level=!v.end&&high>=11?high:0
 sprint(level)
 if(!level)return
 const leaders=v.c.map((_,k)=>k).filter(k=>v.c[k]===level).map(k=>names[k]).join('、')
 const warning=document.createElement('strong')
 warning.className='sprint-note'+(level===12?' urgent':'')
 warning.setAttribute('role','status')
 warning.textContent=level===12?leaders+' 差 1 枚獲勝！':'最後衝刺 · '+leaders+' 11 枚'
 $('turn').append(warning)
}
let responseRev=null
function announceTurn(response=false){
 const banner=document.createElement('div')
 banner.className=response?'turn-call response-call':'turn-call'
 banner.setAttribute('aria-hidden','true')
 banner.innerHTML='<strong><i>✦</i>'+(response?'要不要跟喊？':'輪到你了！')+'<i>✦</i></strong>'
 const duration=speed===1?1650:1100
 banner.style.setProperty('--cue-time',duration+'ms')
 $('felt').append(banner)
 setTimeout(()=>banner.remove(),duration)
 tone(response?'yourResponse':'yourTurn')
}
function render(){
 clearTimeout(timer)
 const v=game.read(),{step,i,m,actor,faces,c,turn,rev,claims}=v
 names=v.names
 const me=v.ids.indexOf(network?.id??0)
 if(v.end){lockTable(true);sprint(0)}
 else lockTable(false)
 const phase=timedStep(v)
 if(clock&&(clock.phase!==phase||clock.turn!==turn))stopClock()
 const next=()=>send('next')
 function send(...a){
  if(game.play(rev,actor,...a)){menu='';chosen=-1;render()}
 }
 function select(mode,k=-1){menu=mode;chosen=k;render()}
 const changed=previous?.rev!==rev
 if(network&&previous&&rev>previous.rev+1){previous=null;cuts=[]}
 const judgeEvent=changed&&Effects.judgeEvent(previous,v)
 const ruling=judgeEvent?.judge==='award'?judgeEvent:null
 const roleEvent=changed&&Roles.bEvent(previous,v)
 const widow=m===11&&roleEvent?.role==='award'
 const royal=changed?Payment.royalAward(previous,v):null
 const payout=widow?{speaker:roleEvent.speaker,amount:roleEvent.gain}:ruling??royal
 const victims=changed&&previous?Payment.theftTargets(previous,v):[]
 if(changed&&cutRev!==rev){
  cutRev=rev
  cuts=Effects.challengeEvents(previous,v)
  const roleCut=judgeEvent??Effects.trickEvent(previous,v)??
   (royal||victims.length||previous&&Payment.magician(previous,v)
    ?{role:'award',speaker:v.owner,payer:v.target,gain:v.c[v.owner]-previous.c[v.owner]}
    :roleEvent)
  if(roleCut)cuts.push(roleCut)
 }
 if(cuts.length){
  lockTable(true)
  stopClock()
  const event=cuts.shift()
  // Cut-ins use guest identities. The table and game actions use seat numbers.
  for(const key of ['speaker','payer','target'])if(Number.isInteger(event[key]))event[key]=v.ids[event[key]]
  if(event.wrong)event.wrong=event.wrong.map(k=>v.ids[k])
  $('felt').querySelectorAll('.speech,.cut-in,.turn-call').forEach(el=>el.remove())
  if(previous.step==='reveal')$('felt').querySelectorAll('.card:has(.art)').forEach(el=>{
   el.replaceChildren();el.className='card back'
  })
  $('felt').querySelectorAll('button.card').forEach(el=>el.disabled=true)
  const playCut=event.role?Roles.play:event.trick?Effects.trick:event.judge?Effects.judge:event.wrong?Effects.awkward:Effects.challenge
  const voiceTime=event.success===false?Dialogue.say(event.speaker,m,true):0
  const {duration,label,line}=playCut($('felt'),event,m,speed,tone,voiceTime)
  $('panel').innerHTML='<h3>'+label+'</h3>'+line
  timer=setTimeout(render,duration)
  return
 }
 if(changed&&previous){
  if(previous.step==='act'&&step==='respond')Dialogue.say(v.ids[i],m,false)
  const cue={display:'reveal',lift:'lift',reveal:'reveal',done:'penalty',peek:'peek',
   end:v.end?.[0].length?null:'draw'}
  if(cue[step])tone(cue[step])
 }
 const selectable=k=>actor===me&&(['target','second'].includes(step)?v.legal.includes(k):(menu==='swap'||step==='open')&&chosen<0&&k!==me)
 function seat(k){
  const face=faces[k],held=menu==='swap'&&chosen>=0&&(k===me||k===chosen)
  const active=i===k&&!v.end,ok=selectable(k),tag=ok?'button':'div'
  const label=names[k]+(network&&k===me?'（你）':'')+(v.styles?.[k]!=null?' · '+['謹慎','均衡','冒險'][v.styles[k]]:'')
  return '<div data-person="'+names[k]+'" class="'+(k<v.n?'seat s'+k+(k===me?' human-seat':''):'')+(active?' active':'')+'"><div class="label'+(ok?' pick':'')+'">'+label+(active?' <span>· 行動中</span>':'')+'</div><'+tag+' aria-label="'+names[k]+'" data-id="'+k+'" class="card '+(held?'':face===null?'back':changed?'flip':'')+'" style="--color:'+palette[Ball.artIndex(face)]+'">'+(held?'已拿起':face===null?'':icon(face)+masks[face])+'</'+tag+'>'+(k<v.n?'<b class="coin">'+c[k]+'</b>':'')+'</div>'
 }
 $('turn').textContent=(v.n>=6?v.n+' 人 · ':'')+modeName()+' · '+(v.end?'終局':turn?'第 '+turn+' 回合':'開場 '+(step==='deal'?'記牌':(v.opening+1)+' / 4'))+'　·　'+names[i]+(turn?'的回合':step==='deal'?'先手':'盲換')
 const courtThreshold=3
 const collecting=changed&&previous?.court>=courtThreshold&&v.court===0
 const highlighted=v.court>=courtThreshold||collecting
 $('felt').innerHTML='<div class="chip court'+(highlighted?' rich-court':'')+'">'+(highlighted?icon(2):'')+'法院　<b class="coin">'+v.court+'</b></div><div class="chip bank">銀行　<b class="coin">'+v.bank+'</b></div>'+c.map((_,k)=>seat(k)).join('')+'<div class="center">'+faces.slice(v.n).map((_,j)=>seat(v.n+j)).join('')+'</div>'
 if(step==='respond'||step==='reveal'){
  for(const speaker of claims){
   const bubble=document.createElement('div')
   const announcing=speaker===i
   const entering=!announcing&&changed&&!previous?.claims.includes(speaker)
   bubble.className='speech '+(announcing?'announce':'challenge')+(entering?' speaking':'')
   bubble.textContent=(announcing?'我是':'我才是')+masks[m]+'！'
   $('felt').querySelector('.s'+speaker).append(bubble)
  }
 }
 const order=changed&&previous?Payment.payers(previous,v):[]
 const magic=changed&&previous&&Payment.magician(previous,v)
 const neighbors=changed&&previous?Payment.patronNeighbors(previous,v):[]
 const patron=neighbors.length===2
 const transferLine=royal?names[royal.speaker]+'發動'+masks[m]+'能力，從銀行領取 '+royal.amount+' 枚金幣。':
  ruling?(ruling.amount?names[ruling.speaker]+'從法院領走全部 '+ruling.amount+' 枚金幣。':
  '法院沒有金幣，'+names[ruling.speaker]+'本次領取 0 枚。'):
  patron?names[v.owner]+'拿 3 枚，'+neighbors.map(k=>names[k]).join('和')+'各拿 1 枚。':
  magic?(v.owner===v.target?names[v.owner]+'指定自己，金幣數量不變。':
  names[v.owner]+'向首富'+names[v.target]+'拿了 2 枚金幣。'):
  victims.length?names[v.owner]+'從'+victims.map(k=>names[k]).join('和')+'各偷走 1 枚金幣。':''
 let payment=0
 if(order.length){
  lockTable(true)
  const spots=c.map((_,k)=>$('felt').querySelector('.s'+k+' .coin'))
  payment=Payment.collect($('felt'),spots,previous,v,order,speed,tone,line=>{
   $('panel').querySelector('h3').textContent=line
  })
  setTimeout(()=>{if(spots[0].isConnected)lockTable(false)},payment)
 }else{
  Payment.warnPlayers($('felt'),previous,v,tone)
  if(changed&&previous&&['result','done','end','target'].includes(step))
   payment=Payment.play($('felt'),previous,v,speed,tone,victims,neighbors,payout)
  if((victims.length||magic||patron||payout)&&!v.end){
   const anchor=$('felt').querySelector('.thief-seat,.magician-seat,.patron-seat,.judge-seat,.widow-seat,.royal-seat')
   lockTable(true)
   setTimeout(()=>{if(anchor.isConnected)lockTable(false)},payment)
  }
 }
 if(payment&&!v.end){
  const anchor=$('felt').querySelector('.s0')
  setTimeout(()=>{if(anchor.isConnected)updateSprint(v)},payment)
 }else updateSprint(v)
 if(collecting){
  const court=$('felt').querySelector('.court')
  setTimeout(()=>{court.classList.remove('rich-court');court.querySelector('.art')?.remove()},payment)
 }
 document.querySelectorAll('button.card').forEach(el=>el.onclick=()=>['target','second'].includes(step)?send(+el.dataset.id):select('swap',+el.dataset.id))
 $('log').innerHTML=lines(v.log);$('details').innerHTML=lines(v.details)
 const panel=$('panel')
 function prompt(title,desc=''){panel.innerHTML='<h3>'+title+'</h3>'+desc+'<div class="actions"></div>'}
 function button(text,fn,gold=false,disabled=false){
  const el=document.createElement('button');el.textContent=text;el.onclick=fn;el.disabled=disabled
  if(gold)el.className='gold'
  panel.lastElementChild.append(el)
  return el
 }
 const back=()=>button('返回',()=>select(''))
 let wait=0
 if(network&&['deal','display','reveal','peek','check'].includes(step)&&!network.pending()){
  prompt(step==='peek'&&i!==me?names[i]+'正在查看自己的牌':step==='display'&&v.target===me?'其他人正在看你的面具':'已蓋牌',network.waiting())
 }else if(step==='deal'){
  prompt(v.n===8?'記住八張面具':'記住六張面具',(limit?limit+' 秒後自動蓋牌。':'')+(v.n>=6?'沒有中央牌，前四位盲換，第五位先行。':'每人起始 6 枚，先達 13 枚獲勝。')+'由'+names[i]+'開始盲換。')
  button('記好了，蓋牌',next,true)
 }else if(step==='end'){
  const [w,reason]=v.end
  if(changed){
   prompt(w.length?'舞會落幕':'整局平手',transferLine+reason)
   if(w.length)Effects.victory($('felt'),w,payment,tone,v,()=>standings(v,true))
   else timer=setTimeout(()=>standings(v,true),payment)
  }else standings(v)
 }else if(step==='lift'){
  prompt(v.details.at(-1),'兩張牌在桌心混洗，蓋好放回後交棒。')
  wait=Effects.shuffle($('felt'),v.pair,speed,tone)
 }else if(step==='peek'){
  prompt(names[i]+'查看自己的牌')
  if(i!==me){
   wait=1250
   const back=$('felt').querySelector('.s'+i+' .card.back')
   back.classList.add('secret-peek')
   back.style.setProperty('--peek-time',wait/speed+'ms')
   back.insertAdjacentHTML('beforeend',`<svg class="peek-eye" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="37" fill="#071e2b" stroke="#ffda7e" stroke-width="3"/>
    <path d="M10 40Q40 2 70 40Q40 78 10 40Z" fill="#fff1bd"/>
    <g><circle cx="40" cy="40" r="15" fill="#c98127"/><circle cx="40" cy="40" r="10" fill="#081929"/><circle cx="44" cy="36" r="4" fill="white"/></g>
   </svg>`)
  }else{
   const seat=$('felt').querySelector('.s'+me)
   const card=seat.querySelector('.card')
   card.classList.remove('flip')
   seat.classList.add('peek-stage')
   seat.style.setProperty('--peek-time',.58/speed+'s')
   seat.insertAdjacentHTML('beforeend',
    '<div class="peek-title">你的面具</div><div class="peek-turn"><div class="peek-back" aria-hidden="true"></div></div>'+
    '<div class="peek-rule">'+rules[faces[me]]+'</div>')
   seat.querySelector('.peek-turn').append(card)
   button('蓋牌',next,true)
  }
 }else if(step==='reveal'){
  prompt('共同驗牌　·　'+masks[m],'請對照聲稱者的牌面。')
  button('看完了，結算',next,true)
 }else if(step==='display'){
  const target=$('felt').querySelector('.s'+v.target)
  target.classList.add('princess-target')
  target.querySelector('.label').textContent=names[v.target]+' · 被看牌'
  target.querySelector('.card').insertAdjacentHTML('afterend',`
   <svg class="princess-eye" aria-hidden="true" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="30" fill="#541637" stroke="#ffde89" stroke-width="3"/>
    <path d="M21 16l-3-10 9 5 5-9 5 9 9-5-3 10Z" fill="#ffdc78"/>
    <g><path d="M7 34Q32 5 57 34Q32 63 7 34Z" fill="#fff6de"/>
    <circle cx="32" cy="34" r="12" fill="#bc4668"/><circle cx="32" cy="34" r="8" fill="#2d1238"/>
    <circle cx="35" cy="31" r="3" fill="white"/></g>
   </svg>`)
  prompt('公主指定'+names[v.target]+'亮牌',v.target===me?'其他人正在看你的面具，只有你看不到牌面。':names[v.target]+'的面具是'+masks[faces[v.target]]+'，只有'+names[v.target]+'自己看不到。')
  button('繼續',next,true)
 }else if(step==='result'||step==='done'){
  const jester=step==='result'&&m===13&&v.pair
  if(step==='result'&&v.pair&&changed)wait=Effects.shuffle($('felt'),v.pair,speed,tone,!!jester)
  if(step==='result'&&m===8&&v.owner!==undefined){
   const swapped=[v.target,v.second].map(k=>$('felt').querySelector('.s'+k))
   for(const seat of swapped)seat.classList.add('puppet-seat')
   prompt('操偶師　'+names[v.target]+' ⇄ '+names[v.second], '兩人各付 1 枚給'+names[v.owner]+'後換座。牌和金幣留在原位。'+(swapped.some(el=>el.classList.contains('human-seat'))?'請認明標示「你」的新座位。':''))
   if(changed){
    payment=Math.max(payment,2750/speed)
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const labels=swapped.map(el=>el.querySelector('.label'))
     const rects=labels.map(el=>el.getBoundingClientRect())
     labels.forEach((el,j)=>{
      const a=rects[1-j],b=rects[j],x=a.left-b.left+(a.width-b.width)/2,y=a.top-b.top
      el.animate([{transform:'translate('+x+'px,'+y+'px)'},
       {transform:'translate('+(x/2+(j?25:-25))+'px,'+(y/2+(j?20:-20))+'px) scale(1.15)'},
       {transform:'none'}],{duration:820/speed,delay:900/speed,easing:'ease-in-out',fill:'backwards'})
     })
    }
   }
  }else if(step==='result'&&m===10&&v.pair){
   prompt('間諜　'+v.pair.map(k=>names[k]).join(' 與 '),'只有間諜知道兩張牌是否交換。')
  }else if(step==='result'&&m===6&&v.owner!==undefined){
   const farmers=changed&&previous?c.map((_,k)=>k).filter(k=>c[k]>previous.c[k]):[]
   for(const k of farmers)$('felt').querySelector('.s'+k).classList.add('farmer-seat')
   prompt('農民收成',farmers.length===2?farmers.map(k=>names[k]).join('和')+'都驗明是農民，各拿 2 枚。':v.details.at(-1))
  }else if(royal){
   const k=royal.speaker
   prompt(masks[m]+'領款　'+names[k]+'　'+previous.c[k]+' → '+c[k]+' 枚',transferLine)
  }else if(widow){
   const {speaker,amount}=payout
   const name=names[speaker]
   prompt('寡婦　'+name+'　'+(amount?previous.c[speaker]+' → '+c[speaker]+' 枚':'不補款'),
    amount?name+'從銀行領取 '+amount+' 枚金幣，補到 10 枚。':name+'已有 '+c[speaker]+' 枚金幣，無須補款。')
  }else if(ruling){
   prompt('法官領款　'+names[ruling.speaker]+'　共 '+ruling.amount+' 枚',transferLine)
  }else if(patron){
   prompt('資助者發動　銀行發放 5 枚金幣',transferLine)
  }else if(magic){
   prompt(v.owner===v.target?'魔術師也是首富':'魔術師收款　'+names[v.target]+' → '+names[v.owner],transferLine)
  }else if(victims.length){
   prompt('小偷得手　'+names[v.owner]+' +2',transferLine)
  }else if(order.length){
   prompt('乞丐收款　'+names[v.owner],'付款順序　'+order.map(k=>names[k]).join(' → '))
  }else if(jester){
   if(!changed)Effects.markJester($('felt'),v.pair)
   prompt('弄臣盲換　'+v.pair.map(k=>names[k]).join(' ＆ '),'只有'+names[v.owner]+'知道兩張牌是否交換。')
  }else if(Payment.witchSwap(v)){
   const a=v.owner,b=v.target
   for(const k of [a,b]){
    const seat=$('felt').querySelector('.s'+k)
    seat.classList.add(k===a?'witch-out':'witch-in')
    seat.querySelector('.label').textContent=names[k]+(k===a?' · 女巫':' · 交換對象')
   }
   prompt('女巫交換金幣　'+names[a]+' ⇄ '+names[b],
    names[a]+' '+c[b]+' → '+c[a]+' 枚　｜　'+names[b]+' '+c[a]+' → '+c[b]+' 枚')
  }else prompt(step==='done'?'罰款結算':'能力結算',v.details.at(-1))
  if(v.finesPending&&!network)button('結算罰款',next,true)
  else wait=Math.max(wait,1650)
 }else if(step==='respond'){
  prompt(names[i]+'宣布'+masks[m]+'　·　輪到'+names[actor]+'回應',v.details.join(' → '))
  if(actor!==me)wait=1050
  else {button('我才是'+masks[m],()=>send('join'));button('放棄',()=>send('pass'))}
 }else if(step==='target'||step==='second'){
  if((m===13||m===8)&&step==='second')Effects.markJester($('felt'),[v.target])
  const hint=m===8?(step==='target'?'選第一位換座玩家。':'已選'+names[v.target]+'，再選另一人。兩人各付 1 枚，交換座位，面具和金幣留在原位。'):
   m===10?'選擇一人，私下查看雙方的面具，再決定是否交換。':m===7?'指定另一人向其他玩家亮牌，該玩家自己不能看。':m===9?'點選其他玩家交換全部財產，或選自己保留金幣。':
   m===13?step==='target'?'點選第一位要盲換的玩家。':'已選'+names[v.target]+'，再點選另一位玩家。':
   '由'+names[actor]+'指定一位首富，點選後立即結算。'
  prompt(names[actor]+'發動'+masks[m],actor!==me?names[actor]+'正在選擇對象。':hint)
  if(actor!==me)wait=1250
  else if(m===9)button('不交換',()=>send(actor))
 }else if(step==='secret'){
  if(m===13)Effects.markJester($('felt'),[v.target,v.second])
  if(m===10){
   for(const k of [v.owner,v.target])$('felt').querySelector('.s'+k).classList.add('spy-focus')
   prompt('間諜　'+names[v.owner]+' 與 '+names[v.target],actor===me?'只有你能看到這兩張面具。真換會交換兩張牌，假換會原樣放回。':'只有間諜能查看這兩張面具。')
  }else prompt('弄臣　·　'+names[v.target]+'與'+names[v.second],actor!==me?'正在盲換兩張牌。':'不能看牌，請決定是否交換。')
  if(actor!==me)wait=950
  else{button('真換',()=>send('real'));button('假換',()=>send('fake'))}
 }else if(actor!==me){prompt(names[actor]+(turn?'正在思考':'正在選擇盲換對象'));wait=950}
 else if(menu==='swap'||step==='open'){
  if(chosen<0){prompt('選擇盲換對象',v.n>=6?'點選其他玩家的牌，不能查看牌面。':'點選綠框中的一張牌，可選其他玩家或中央牌。');if(turn)back()}
  else{
   prompt('私人操作　·　你與'+names[chosen],'<div class="private"><div class="card back"></div><div class="card back"></div>真換會互換兩張牌，假換會原樣放回。</div>')
   button('真換',()=>send('swap',chosen,true));button('假換',()=>send('swap',chosen,false));button('重選',()=>select('swap'));if(turn)back()
  }
 }else if(menu==='peek'){prompt('查看自己的牌','確認後會用掉本回合的行動。');button('確認查看',()=>send('peek'),true);back()}
 else if(menu==='say'){
  if(chosen<0){prompt('選擇要宣布的面具');pool.forEach(k=>button(masks[k],()=>select('say',k)).insertAdjacentHTML('afterbegin',icon(k)));back()}
  else {prompt('宣布'+masks[chosen],rules[chosen]);button('確認公開',()=>send('say',chosen),true);button('重選',()=>select('say'));back()}
 }else{
  prompt('輪到你了',v.banned?'上一回合你已亮牌，本回合不能宣布。':'選擇一項行動。宣布時可以假冒其他面具。')
  if(step==='act'&&previous?.turn!==turn)announceTurn()
  button('查看自己',()=>select('peek'));button('盲換',()=>select('swap'));button('宣布',()=>select('say'),false,v.banned)
 }
 if(payment||step==='result'&&v.pair&&wait){
  const actions=document.querySelectorAll('#panel button,#felt button.card')
  actions.forEach(el=>el.disabled=true)
  setTimeout(()=>actions.forEach(el=>el.disabled=false),payment||wait/speed)
  if(v.finesPending&&wait){
   timer=setTimeout(render,wait/speed)
   wait=0
  }
 }
 previous=v
 if(dialog.open)return
 if(step==='respond'&&Dialogue.remaining()>0){
  panel.querySelectorAll('button').forEach(el=>el.disabled=true)
  timer=setTimeout(render,Math.ceil(Dialogue.remaining()))
  return
 }
 if(step==='respond'&&actor===me&&responseRev!==rev){
  responseRev=rev
  announceTurn(true)
 }
 if(phase){
  const badge=document.createElement('span')
  badge.id='countdown'
  badge.setAttribute('role','timer')
  panel.prepend(badge)
  clock??={phase,turn,deadline:performance.now()+limit*1000+payment}
  tick()
 }
 if(wait&&!network)timer=setTimeout(()=>{if(game.auto())render()},Math.max(payment,wait/speed))
}
function preview(){
 const cards=Ball.deck(Number(players.value),sidePicker.value)
 $('guest-count').textContent=players.value==='8'?'八人牌桌':players.value==='6'?'六人牌桌':'四人牌桌'
 // The third portrait sits in front of the two side cards.
 const cast=players.value==='8'?(sidePicker.value==='B'?[6,7,8]:[9,4,10]):players.value==='6'
  ?sidePicker.value==='B'?[12,11,1]:[15,9,7]
  :sidePicker.value==='B'?[12,13,9]:[1,5,0]
 welcome.querySelectorAll('.cast .art').forEach((el,j)=>{
  const k=Ball.artIndex(cast[j])
  el.dataset.mask=cast[j]
  el.style.setProperty('--col',k%3*50+'%')
  el.style.setProperty('--row',Math.floor(k/3)*100+'%')
 })
 $('preview').textContent=cards.map(x=>masks[x]).join('、')
 $('goal-rule').textContent=cards.includes(5)?'有 10 枚以上，發動騙徒也能贏。':'有人破產時，金幣最多的人獲勝。'
}
players.onchange=sidePicker.onchange=preview
$('gallery').onclick=()=>Extras.open(welcome,icon,tone)
preview()
function beginBall(){
 Narration.stop()
 welcome.remove()
 fresh()
 playCurtain(tone,()=>$('panel').querySelector('button')?.focus({preventScroll:true}))
}
$('start').onclick=beginBall
document.addEventListener('ball-room',e=>{
 const session=e.detail
 if(!session){
  if(network){
   network=null
   $('styles').hidden=$('reset').hidden=false
   home();preview()
  }
  return
 }
 if(!network){
  network=session
  players.value=session.read().n
  sidePicker.value=session.read().side
  $('styles').hidden=$('reset').hidden=true
  beginBall()
 }else{
  menu='';chosen=-1;cuts=[]
  render()
 }
})
$('tutorial').onclick=()=>{
 Narration.stop()
 teachBall(welcome,icon,tone,beginBall,sidePicker.value,modeName())
}
})()

