'use strict'
function teachBall(welcome,icon,tone,begin,side,modeName){
 const six=document.getElementById('players').value==='6'
 const eight=document.getElementById('players').value==='8'
 const isB=side==='B',pair=eight?(isB?[6,6]:[10,0]):six?(isB?[11,1]:[7,15]):isB?[11,1]:[0,1],names=Ball.allMasks
 const invitation=welcome.querySelector('.invitation')
 const lesson=document.createElement('div')
 lesson.id='lesson'
 lesson.innerHTML=`<div class="lesson-heading">✦　${modeName}練習場　✦</div>
  <ol><li>盲換</li><li>宣布</li><li>跟喊</li></ol>
  <div class="practice-table"></div>
  <div class="instruction" aria-live="polite"></div>
  <div class="choices"></div>
  <div class="lesson-tools"><button id="redo">重新練習</button><button id="skip">跳過教學</button></div>`
 if(isB||six||eight){
  lesson.classList.add('lesson-b')

  lesson.querySelector('ol').insertAdjacentHTML('beforeend','<li>能力</li>')
 }
 invitation.replaceWith(lesson)
 welcome.setAttribute('aria-label',modeName+'練習場')
 welcome.removeAttribute('aria-labelledby')
 const get=s=>lesson.querySelector(s)
 const table=get('.practice-table'),choices=get('.choices')
 let mine,coins,delay
 function finish(){
  clearTimeout(delay)
  lesson.replaceWith(invitation)
  welcome.removeAttribute('aria-label')
  welcome.setAttribute('aria-labelledby','welcome-title')
  begin()
 }
 function scene(step,title,tip,visible,actions){
  lesson.querySelectorAll('li').forEach((el,i)=>{
   if(i===step)el.setAttribute('aria-current','step')
   else el.removeAttribute('aria-current')
  })
  const cards=step===3?drill.cards.slice(0,4):[pair[mine],pair[1-mine]]
  table.classList.toggle('four-seats',step===3)
  const shown=k=>visible==='target'?k===1:visible>k
  table.innerHTML=cards.map((role,k)=>`
   <div class="practice-seat"><strong>${step===3?drill.names[k]:Ball.names[k]}</strong>
    <div data-id="${k}" class="card ${shown(k)?'':'back'}">${shown(k)?icon(role)+names[role]:''}</div>
    <b class="coin">${coins[k]}</b></div>`).join('')
  get('.instruction').innerHTML='<h3>'+title+'</h3><p>'+tip+'</p>'
  choices.replaceChildren()
  for(const [text,action] of actions){
   const b=document.createElement('button')
   if(!choices.childElementCount)b.className='gold'
   b.textContent=text
   b.onclick=action
   choices.append(b)
  }
  choices.firstElementChild?.focus({preventScroll:true})
 }
 function reset(){
  clearTimeout(delay)
  mine=0;coins=[6,6]
  if(eight)return scene(0,'八人局 · 記住八張面具','沒有中央牌。前四位盲換，第五位先行。這裡只練習你和阿哲的牌。'+(isB?'這副牌有兩張農民。':''),2,[['記好了，蓋牌',cover]])
  scene(0,'記住這兩張牌',(six?'六人局沒有中央牌，前四位盲換，第五位先行。':'')+'你是'+names[pair[0]]+'，阿哲是'+names[pair[1]]+'。正式對局要記住六張牌。',2,[['記好了，蓋牌',cover]])
 }
 function cover(){
  scene(0,'跟阿哲盲換','真換會交換兩張牌，假換會原樣放回。對手看不出差別。',0,
   [['真換',()=>swap(true)],['假換',()=>swap(false)]])
 }
 function swap(real){
  mine=Number(real)
  choices.replaceChildren()
  get('.instruction').textContent='兩張牌正在混洗…'
  delay=setTimeout(()=>scene(1,'還記得你的面具嗎？','先試著查看自己的牌。正式對局中，查看會用掉一回合。',0,
   [['查看自己',peek]]),Effects.shuffle(table,[0,1],1.6,tone))
 }
 function peek(){
  tone('peek')
  scene(1,'你現在是'+names[pair[mine]],'下一回合練習宣布身分。你可以說實話，也能假扮別人。',1,
   [['蓋牌，下一回合',declare]])
 }
 function declare(){
  if(eight)return eightPractice()
  if(six&&!isB)return scene(1,'選一個身分宣布','公主拿 2 枚，再指定別人亮牌。資助者拿 3 枚，左右鄰各拿 1 枚。這次沒人跟喊。',0,
   pair.map(role=>['我是'+names[role]+'！',()=>sixClaim(role)]))
  if(isB)return scene(1,'選一個身分宣布','寡婦補到 10 枚，女皇拿 3 枚。這次沒人跟喊，你不用亮牌。',0,
   pair.map(role=>['我是'+names[role]+'！',()=>claimB(role)]))
  scene(1,'選一個身分宣布','國王能拿 2 枚，女皇能拿 3 枚。沒人跟喊就不用亮牌。',0,
   [['我是國王！',()=>claim(0)],['我是女皇！',()=>claim(1)]])
 }
 function eightPractice(){
  function respond(){
   const role=isB?6:0
   scene(2,'阿哲宣布'+names[role],'跟喊就一起驗牌。'+(isB?'兩張農民同時驗明，兩人各拿 2 枚。':'只有真正的國王拿 2 枚，喊錯的人付 1 枚。'),0,
    [['我才是'+names[role]+'！',()=>settle(true)],['放棄',()=>settle(false)]])
  }
  function settle(join){
   const owner=join&&pair[mine]===(isB?6:0)?0:1
   if(isB&&join)coins=[8,8]
   else{
    coins[owner]+=isB?1:2
    if(join)coins[1-owner]--
   }
   scene(2,'跟喊結算',!join?'沒有人跟喊，阿哲直接拿到金幣。':isB?'兩位農民都拿到 2 枚，不用繳罰款。':Ball.names[owner]+'是國王，拿 2 枚。'+Ball.names[1-owner]+'繳 1 枚罰款。',join?2:0,
    [isB?['練習操偶師',puppet]:['進入遊戲',finish]])
  }
  function puppet(){
   const cards=Ball.deck(8,'B')
   cards.unshift(...cards.splice(cards.indexOf(8),1))
   drill=Ball.start(1,{n:8,side:'B',first:0,cards,c:[6,5,8,6,6,6,6,6]})
   Object.assign(drill,{step:'act',turn:1,opening:4})
   move('say',8)
   for(let j=1;j<8;j++)move('pass')
   function choose(){
    scene(3,drill.step==='target'?'操偶師 · 選第一位':'再選另一位玩家','新情境只顯示四席。兩人各付你 1 枚，再交換座位。面具和錢留在原位。',1,
     Ball.view(drill,0).legal.filter(k=>k<4).map(k=>[Ball.names[k],()=>{
      move(k)
      if(drill.step==='second')return choose()
      tone('coin')
      scene(3,'換座完成',drill.details.at(-1)+'。你共收到 2 枚。',1,[['進入遊戲',finish]])
     }]))
   }
   choose()
  }
  if(isB)return scene(1,'宣布農民','沒人跟喊時拿 1 枚。下一題重新從 6 枚開始，練習雙農民。',0,[['我是農民！',()=>{
   coins[0]++;tone('coin')
   scene(1,'你拿到 1 枚','接著試試兩位農民同時亮牌。',0,[['練習跟喊',()=>{coins=[6,6];respond()}]])
  }]])
  function spy(real){
   if(real)mine=1-mine
   table.querySelectorAll('.card').forEach(card=>{card.replaceChildren();card.classList.add('back')})
   choices.replaceChildren()
   get('.instruction').textContent='只有你知道是否交換。'
   delay=setTimeout(respond,Effects.shuffle(table,[0,1],1.6,tone))
  }
  scene(1,'宣布間諜','沒人跟喊，你可以私看自己的牌和阿哲的牌。',0,[['我是間諜！',()=>{
   tone('peek')
   scene(1,'只有你看得到這兩張牌','真換會交換面具，假換會原樣放回。',2,[['真換',()=>spy(true)],['假換',()=>spy(false)]])
  }]])
 }
 function claim(role){
  coins[0]+=role+2
  tone('coin')
  scene(1,mine===role?'宣布成功！':'假扮成功！','沒人跟喊，你以'+Ball.masks[role]+'的身分拿到 '+(role+2)+' 枚金幣。',0,
   [['換阿哲宣布',respond]])
 }
 function respond(){
  scene(2,'阿哲說「我是國王！」','跟喊就一起亮牌。真正的國王拿 2 枚，喊錯的人付法院 1 枚。',0,
   [['我才是國王！',()=>resolve(true)],['放棄',()=>resolve(false)]])
 }
 function resolve(join){
  let tip='你放棄跟喊，阿哲不用亮牌就拿到 2 枚。'
  if(join){
   coins[mine]+=2
   coins[1-mine]--
   tip=mine?'阿哲才是國王，他拿 2 枚。你付法院 1 枚。':'你才是國王，拿到 2 枚！阿哲付法院 1 枚。'
  }else coins[1]+=2
  tone(join&&mine?'penalty':'coin')
  scene(2,'練習完成',tip+'<br>正式對局會重新發牌，每人從 6 枚開始。',join?2:0,
   [['進入遊戲',finish]])
  get('#skip').hidden=true
 }
 function sixClaim(role){
  coins=Ball.effect([6,6,6,6,6,6],0,role,0).a.slice(0,2)
  tone('coin')
  const next=()=>scene(2,'阿哲說「我是資助者！」','跟喊會一起亮牌。真正的資助者拿 3 枚，左右鄰各拿 1 枚，喊錯的人最後再繳 1 枚。',0,
   [['我才是資助者！',()=>sixReply(true)],['放棄',()=>sixReply(false)]])
  if(role===7)return scene(1,'公主拿到 2 枚','請指定阿哲向其他人展示面具，他自己不能看。',0,
   [['指定阿哲',()=>scene(1,'阿哲的面具是'+names[pair[1-mine]],'你知道他的身分了。如果他緊接著行動，就不能宣布。練習跳到他下一次可宣布的回合。','target',[['繼續',next]])]])
  scene(1,'資助者拿到 3 枚','阿哲和另一位鄰居各拿 1 枚。練習只顯示你和阿哲。',0,[['換阿哲宣布',next]])
 }
 function sixReply(join){
  const k=join&&mine===1?0:1
  const {a}=Ball.effect([...coins,6,6,6,6],0,15,k)
  coins=a.slice(0,2)
  if(join)coins[1-k]--
  tone(join&&k?'penalty':'coin')
  scene(2,'跟喊結算',Ball.names[k]+'拿 3 枚，兩位鄰居各拿 1 枚。'+(join?Ball.names[1-k]+'再繳 1 枚。':'沒有驗牌，也沒有罰款。')+'接下來用獨立情境練習女巫與法官。',join?2:0,[['練習女巫',witch]])
 }
 function claimB(role){
  coins=Ball.effect(coins,0,role,0).a
  tone('coin')
  scene(1,role===pair[mine]?'宣布成功！':'假扮成功！',
   '沒人跟喊，你以'+names[role]+'的身分'+(role===11?'從 6 枚補到 10 枚。已有 10 枚以上就不補款。':'拿到 3 枚，現在有 9 枚。'),0,
   [['換阿哲宣布',()=>scene(2,'阿哲說「我是女皇！」','跟喊就一起亮牌。真正的女皇先拿 3 枚，遊戲若繼續，喊錯者再付法院 1 枚。',0,
    [['我才是女皇！',()=>respondB(true)],['放棄',()=>respondB(false)]])]])
 }
 function respondB(join){
  const owner=join&&mine===1?0:1
  const {a,end}=Ball.effect(coins,0,1,owner)
  coins=a
  let tip=join?Ball.names[owner]+'才是女皇，拿到 3 枚。':'你放棄跟喊，阿哲不用亮牌就拿到 3 枚。'
  if(end)tip+='你先達到 13 枚，立即獲勝，阿哲免繳罰款！'
  else if(join){
   coins[1-owner]--
   tip+=Ball.names[1-owner]+'付法院 1 枚。'
  }
  tone(end?'win':join&&owner===1?'penalty':'coin')
  scene(2,'跟喊練習完成',tip+'<br>接下來是獨立情境，每題重新設定金幣。',join?2:0,[['練習乞丐',beggar]])
 }

 // Start each demonstration at the declaration, using the same referee as a match.
 let drill
 function setup(role,c,court=0){
  const n=six?6:4
  const cards=Ball.deck(n,side)
  cards.unshift(...cards.splice(cards.indexOf(role),1))
  // Only four seats are shown. The remaining guests pass and start with six coins.
  drill=Ball.start(1,{n,side,first:0,cards,c:[...c,...Array(n-c.length).fill(6)],court})
  Object.assign(drill,{step:'act',turn:1,opening:4})
  coins=drill.c
 }
 function move(op='next',x){
  const {actor,rev}=Ball.view(drill,0)
  if(!Ball.move(drill,rev,actor,op,x))throw Error('練習步驟錯誤 '+drill.step)
  coins=drill.c
 }
 function announce(challenged=false){
  move('say',drill.cards[0])
  for(let j=1;j<drill.n;j++)move(challenged&&j===1?'join':'pass')
 }
 function beggar(){
  setup(12,[6,7,7,9])
  scene(3,'乞丐 · 誰要付你錢？','從左鄰阿哲開始，依序比較阿哲、阿晴、小雨。比你富有的人付你 1 枚，收到後用新金額再比。',1,
   [1,2,3].map(n=>['收 '+n+' 枚',()=>{
    const before=Ball.view(drill,0)
    announce()
    const after=Ball.view(drill,0)
    choices.replaceChildren()
    const duration=Payment.collect(table,[...table.querySelectorAll('.coin')],before,after,
     Payment.payers(before,after),1.4,tone,line=>get('.instruction').textContent=line)
    delay=setTimeout(()=>scene(3,n===coins[0]-6?'答對了！共收 2 枚':'一起算算，這次收 2 枚',
     '阿哲付你 1 枚，你變成 7 枚。阿晴也有 7 枚，不用付。小雨有 9 枚，再付你 1 枚。',1,[six?['練習法官',judge]:['練習女巫',witch]]),duration)
   }]))
 }
 function witch(){
  setup(9,[5,8,11,6])
  announce()
  scene(3,'女巫 · 想和誰交換？','可以和另一人交換全部金幣，也可以不換。選一位玩家，看看你的金額怎麼變。',1,
   [1,2,3,0].map(k=>[k?Ball.names[k]:'不交換',()=>{
    move(k)
    if(k)tone('coin')
    const tip=k?'你現在有 '+coins[0]+' 枚，'+Ball.names[k]+'拿到原本的 5 枚。':'你保留了 5 枚。'
    scene(3,k?'交換完成':'保留財產',tip+'女巫只換金幣，面具留在原位。',1,[six?['練習法官',judge]:['練習弄臣',jester]])
   }]))
 }
 function jester(){
  setup(13,[6,6,6,6])
  scene(3,'弄臣 · 先領錢，再盲換','從銀行拿 1 枚，再拿起另外兩位玩家的牌。不能看牌，也不能選自己或中央牌。',1,
   [['領取 1 枚',()=>{announce();tone('coin');chooseSeat()}]])
 }
 function chooseSeat(){
  const first=drill.target
  scene(3,first===undefined?'選第一位玩家':'已選'+Ball.names[first]+'，再選一位','你已拿到 1 枚，現在有 7 枚。請選擇要盲換的玩家。',1,
   Ball.view(drill,0).legal.map(k=>[Ball.names[k],()=>{
    move(k)
    if(drill.step==='second')return chooseSeat()
    scene(3,'弄臣 · '+Ball.names[first]+'與'+Ball.names[k],'其他玩家只會看到哪兩張牌被拿起。你要怎麼放回去？',1,
     [['真換',()=>mix(true)],['假換',()=>mix(false)]])
   }]))
 }
 function mix(real){
  move(real?'real':'fake')
  choices.replaceChildren()
  get('.instruction').textContent='弄臣盲換　'+drill.pair.map(k=>Ball.names[k]).join(' ＆ ')
  delay=setTimeout(()=>scene(3,real?'兩張牌已交換':'兩張牌原樣放回','只有你知道剛才是真換還是假換。你的牌和其他人的金幣都沒有改變。',1,
   [['練習法官',judge]]),Effects.shuffle(table,drill.pair,1.6,tone,true))
 }
 function judge(){
  setup(2,[6,6,6,6],3)
  announce(true)
  tone('reveal')
  scene(3,'法官 · 法院原有 3 枚','你宣布法官，阿哲跟喊。驗牌後，你才是法官。阿哲要繳 1 枚罰款，你這次能拿幾枚？',2,
   [3,4].map(n=>['拿 '+n+' 枚',()=>{
    move()
    tone('coin')
    scene(3,n===3?'答對了，先領 3 枚！':'罰款還沒進法院','你先取走法院原有的 3 枚，現在有 9 枚。接下來才輪到阿哲繳罰款。',2,
     [['結算罰款',()=>{
      move()
      tone('penalty')
      scene(3,modeName+'練習完成','阿哲付了 1 枚，法院現在有 '+drill.court+' 枚。<br>正式對局會重新發牌，每人從 6 枚開始。',0,[['進入遊戲',finish]])
      get('#skip').hidden=true
     }]])
   }]))
 }
 get('#redo').onclick=()=>{get('#skip').hidden=false;reset()}
 get('#skip').onclick=finish
 window.scrollTo(0,0)
 reset()
}
