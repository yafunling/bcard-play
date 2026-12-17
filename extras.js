'use strict'
// Atlas order is shared by the portraits and their victory scenes.
const Extras=(()=>{
 const list=[
  [15,'patron','慷慨解囊','◉','#ffda72','#08614e','自己拿 3 枚，左右鄰各拿 1 枚','bounty',12],
  [14,'master','一代宗師','✧','#ffe6a5','#9d2819','對方猜錯，付你 4 枚','ember',15],
  [6,'farmer','五穀豐登','✦','#ffdf73','#286e93','兩位農民亮牌，各拿 2 枚','grain',18],
  [7,'princess','明鏡生輝','❀','#ffe2ee','#a72e57','拿 2 枚，指定一人向他人亮牌','gleam',12],
  [8,'puppet','掌中乾坤','♦','#e7b4ff','#57217e','兩人各付 1 枚，再交換座位','strings',7],
  [10,'spy','瞞天過海','◆','#9aedff','#17397d','私看兩張牌，再決定真換或假換','scan',3]
 ]
 const byId=Object.fromEntries(list.map(row=>[row[0],row]))
 const icons=[
  '<path d="M55 23L88 35 124 23 108 55Q195 150 90 146T71 55Z" fill="#62356d"/><path d="M63 56H116"/><circle cx="90" cy="97" r="25"/><path d="M90 82L101 97 90 112 79 97Z" fill="#986111"/>',
  '<rect x="39" y="29" width="102" height="102" fill="#ffe6a6"/><path d="M29 25H151V39H29ZM29 122H151V136H29Z" fill="#a32d1b"/><circle cx="90" cy="80" r="30" fill="#a32d1b"/><path d="M90 50Q60 64 90 80T90 110Q40 90 90 50" fill="#fff3cf"/>',
  '<path d="M90 145V36M35 56L83 143M145 56L97 143"/>'+[-32,0,32].map(a=>'<g transform="rotate('+a+' 90 140)">'+[0,1,2,3].map(j=>'<path d="M90 '+(35+j*21)+'q-21 -4 -22 -23q23 3 22 23q21 -4 22 -23q-23 3 -22 23"/>').join('')+'</g>').join('')+'<path d="M68 110H112V126H68Z" fill="#ca2847"/>',
  '<rect x="82" y="86" width="16" height="63" rx="7"/><ellipse cx="90" cy="63" rx="47" ry="53" fill="#82d5ee"/><path d="M73 82L107 39M94 84L113 60" stroke="white" stroke-width="8"/><path d="M90 99L103 115 90 130 77 115Z" fill="#2345b5"/>',
  '<path d="M28 28H152M57 28V72M123 28V72" fill="none"/><path d="M47 12L136 44M47 44L136 12" stroke="#efad57" stroke-width="10"/>'+[57,123].map(x=>'<g transform="translate('+x+' 87)"><circle r="15"/><path d="M-14 21H14V42H-14ZM-12 40L-20 57M12 40L20 57M-14 25L-29 14M14 25L29 14"/></g>').join(''),
  '<path d="M108 99L152 143" stroke-width="16"/><circle cx="76" cy="64" r="48" fill="#17529c" stroke-width="9"/><path d="M43 65Q76 29 109 65Q76 101 43 65" fill="#fff"/><circle cx="76" cy="65" r="14" fill="#0a2149"/>'
 ]
 function artwork(m,call){
  const n=list.indexOf(byId[m])
  const bonus=['3','4','2','✦','⇄','?'][n]
  return '<svg class="insignia" viewBox="0 0 180 160" aria-hidden="true"><g fill="#ffd15d" stroke="#fff2b6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+icons[n]+'</g>'+
   (call?'':'<g class="stamp-extra"><circle cx="146" cy="42" r="29" fill="#211632" stroke="#ffdf89" stroke-width="4"/><text x="146" y="53" text-anchor="middle" font-size="34" font-weight="bold" fill="#fff2a2">'+bonus+'</text></g>')+'</svg>'
 }
 function open(welcome,icon,tone){
  Narration.stop()
  const invitation=welcome.querySelector('.invitation')
  const page=document.createElement('section')
  page.id='extras'
  page.innerHTML='<div class="extra-heading"><h2>新職業預覽</h2><button>返回首頁</button></div><p>六人「簡單」有資助者與公主。八人兩桌都有公主，「簡單」加入間諜，「唬爛」加入農民與操偶師。宗師目前僅供預覽。</p><div class="extra-grid"></div><div class="extra-show"></div><p class="extra-rule" aria-live="polite"></p><div class="extra-acts"><button>宣布身分</button><button>發動能力</button><button>勝利演出</button></div>'
  invitation.replaceWith(page)
  welcome.setAttribute('aria-labelledby','extra-title')
  page.querySelector('h2').id='extra-title'
  const grid=page.querySelector('.extra-grid'),stage=page.querySelector('.extra-show')
  let m,timeout
  function stop(){
   clearTimeout(timeout);Dialogue.stop();SFX.stop();stage.replaceChildren()
  }
  function still(){
   stage.innerHTML=icon(m)+'<div><small>能力說明</small><h2>'+Ball.allMasks[m]+'</h2><p>'+Ball.allRules[m]+'</p></div>'
   page.querySelector('.extra-rule').textContent='選擇下方演出試看，可隨時切換角色。'
  }
  function select(id){
   stop();m=id
   for(const b of grid.children)b.setAttribute('aria-pressed',String(+b.dataset.id===id))
   still()
  }
  for(const [id] of list){
   const b=document.createElement('button')
   b.dataset.id=id;b.innerHTML=icon(id)+Ball.allMasks[id]
   b.onclick=()=>select(id);grid.append(b)
  }
  const [call,award,win]=page.querySelectorAll('.extra-acts button')
  function play(action){
   stop()
   page.querySelector('.extra-rule').textContent=Ball.allMasks[m]+'　·　'+Ball.allRules[m]
   let duration=4500
   if(action==='win'){
    stage.innerHTML='<div class="s0" hidden><div class="label"></div></div>'
    Effects.victory(stage,[0],0,tone,{owner:0,winningMask:m,faces:[m],preview:true})
   }else if(action==='call'){
    stage.innerHTML=icon(m)+'<div><small>宣布身分</small><h2>我是'+Ball.allMasks[m]+'！</h2></div>'
    duration=Math.max(1800,Dialogue.say(0,m,false))
   }else{
    duration=Roles.play(stage,{speaker:0,role:action},m,1,tone,0).duration
   }
   timeout=setTimeout(still,duration)
  }
  call.onclick=()=>play('call');award.onclick=()=>play('award');win.onclick=()=>play('win')
  function leave(){
   stop();page.replaceWith(invitation);welcome.setAttribute('aria-labelledby','welcome-title')
   document.removeEventListener('keydown',escape);Narration.start();document.getElementById('gallery').focus({preventScroll:true})
  }
  function escape(e){if(e.key==='Escape')leave()}
  document.addEventListener('keydown',escape)
  page.querySelector('.extra-heading button').onclick=leave
  window.scrollTo(0,0);select(list[0][0]);grid.firstChild.focus({preventScroll:true})
 }
 return {list,byId,open,artwork}
})()
if(typeof module!=='undefined')module.exports=Extras
