'use strict'
;(()=>{
 const $=id=>document.getElementById(id)
 const lobby=$('lobby'),body=$('room-body'),notice=$('connection')
 const params=new URLSearchParams(location.search)
 const local=location.protocol==='http:'
 const api=local?'/api':'https://bcard-rooms.wyc7.workers.dev/api'
 const published='https://yafunling.github.io/bcard-play/'
 const base=new URL('.',location.href)
 let code=params.get('room')?.toUpperCase(),state,busy,queued,poll,token,session
 const valid=x=>/^[A-F0-9]{6}$/.test(x)
 const key=()=>base.pathname+'-ball-room-'+code
 const invite=()=>new URL('?room='+code,base).href
 const notify=text=>{
  notice.textContent=text
  notice.hidden=!text
 }
 function error(text){
  if(lobby.open)$('room-error').textContent=text
  else notify(text)
 }
 function open(title){
  $('room-title').textContent=title
  $('room-error').textContent=''
  if(!lobby.open)lobby.showModal()
 }
 function entrance(create){
  const n=$('players').value,side=$('side').value
  // File pages have an opaque origin. Use the identical hosted game for network play.
  if(location.protocol==='file:'){
   location.assign(published+'?play='+(create?'host':'join')+'&n='+n+'&side='+side)
   return
  }
  open(create?'建立房間':'加入房間')
  body.innerHTML=`<form id="seat-form">
   <label>你的暱稱<input name="nickname" required maxlength="10" placeholder="輸入暱稱" autocomplete="nickname"></label>
   ${create?`<label>牌桌人數<select name="n">${[4,6,8].map(k=>'<option value="'+k+'">'+k+' 人</option>').join('')}</select></label>
    <label>遊戲模式<select name="side"><option value="A">簡單 A</option><option value="B">唬爛 B</option></select></label>
    <small>至少兩位真人，開局時由電腦補滿空位。</small>`:
    `<label>房號<input name="code" required pattern="[0-9A-Fa-f]{6}" maxlength="6" placeholder="六碼房號" value="${valid(code)?code:''}"></label>`}
   <footer><button type="button" id="room-back">返回</button><button class="gold">${create?'建立房間':'確認入座'}</button></footer></form>`
  const form=$('seat-form')
  if(create){form.elements.n.value=n;form.elements.side.value=side}
  $('room-back').onclick=()=>lobby.close()
  form.elements.nickname.focus()
  form.onsubmit=e=>{
   e.preventDefault()
   const f=new FormData(form)
   if(!create)code=f.get('code').toUpperCase()
   if(!create&&resume())return
   send(create?'create':'join',{name:f.get('nickname').trim(),n:Number(f.get('n')),side:f.get('side')})
  }
 }
 function resume(){
  token=localStorage.getItem(key())
  if(!token)return false
  open('重新連線')
  body.textContent='正在恢復你的座位…'
  send('poll')
  return true
 }
 function waiting(){
  const {me,n,side,players}=state
  open('房間 '+code+'　·　'+n+' 人 '+(side==='A'?'簡單':'唬爛'))
  const ready=players.length>=2&&players.every((p,i)=>p.online&&(!i||p.ready))
  body.innerHTML=`<label>邀請連結<input id="share-url" readonly></label><button id="copy-room">複製邀請連結</button>
   <ol>${Array.from({length:n},(_,i)=>{
    const p=players[i]
    return '<li>'+(p?p.name+(i===me?'（你）':'')+'　'+(!p.online?'離線':!i?'房主':p.ready?'已準備':'準備中'):'空位 · 開局補電腦')+'</li>'
   }).join('')}</ol>
   <small>${!me?'至少兩位真人，全員準備後即可開局。':'準備後請等房主開局。'}</small>
   <p>每次操作限 30 秒，最後 10 秒顯示倒數。</p>
   <footer><button id="leave-room">離開</button><button id="room-go" class="gold">${!me?'開始遊戲':players[me].ready?'已準備':'準備'}</button></footer>`
  $('share-url').value=invite()
  $('copy-room').onclick=async e=>{
   const btn=e.currentTarget
   $('share-url').select()
   try{await navigator.clipboard.writeText(invite());btn.textContent='已複製'}
   catch{btn.textContent=document.execCommand('copy')?'已複製':'請手動複製'}
  }
  $('room-go').disabled=me?players[me].ready:!ready
  $('room-go').onclick=()=>send(me?'ready':'start')
  $('leave-room').onclick=()=>send('leave')
 }
 function update(next){
  const old=state
  state=next
  if(!next.v){
   if(session){
    document.dispatchEvent(new CustomEvent('ball-room',{detail:null}))
    session=null
   }
   notify('')
   if(JSON.stringify(old)!==JSON.stringify(next))waiting()
   return
  }
  if(lobby.open)lobby.close()
  const {me,players,v,pending}=next
  const offline=players.filter(p=>!p.online).map(p=>p.name)
  notify(v.end?(players[me].ready?'已選擇再玩，等待其他玩家…':''):
   offline.length?'等待重新連線 · '+offline.join('、'):
   '房間 '+code+'　'+players[me].name+(pending.length?'　還有 '+pending.length+' 人未確認':''))
  if(!session)session={
   id:me,send,read:()=>state.v,pending:()=>state.pending.includes(me),
   waiting:()=>state.pending.length?'等待其他玩家確認':'等待裁判結算',
   ready:()=>state.players[me].ready,
   play(rev,seat,...action){
    if(rev!==state.v.rev)return false
    if(action[0]==='next'){
     if(state.pending.includes(me))send('ack')
    }else if(state.v.ids[seat]===me)send('move',{action})
    return false
   }
  }
  if(old?.round!==next.round||old?.v?.rev!==v.rev||old.pending.includes(me)!==pending.includes(me))
   document.dispatchEvent(new CustomEvent('ball-room',{detail:session}))
  if(v.end&&$('again'))$('again').disabled=players[me].ready
 }
 async function send(cmd,extra={}){
  if(busy){
   if(busy==='poll'&&cmd!=='poll')queued={cmd,extra,round:state?.round,rev:state?.v?.rev}
   return
  }
  busy=cmd
  clearTimeout(poll)
  try{
   const sent=performance.now()
   const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({cmd,token,code,round:state?.round,rev:state?.v?.rev,...extra}),signal:AbortSignal.timeout(8000)})
   const next=await response.json()
   if(next.left||next.expired){
    localStorage.removeItem(key())
    token=null
    if(next.left||session){location.replace(base.href);return}
    entrance(false);error(next.error);return
   }
   if(!next.players){error(next.error||'無法進入房間');return}
   RoomClock(next,sent)
   if(!state){
    code=next.code;token=next.token
    localStorage.setItem(key(),token)
    history.replaceState(null,'',invite())
   }
   const message=next.error
   delete next.error
   $('room-error').textContent=''
   update(next)
   if(message)error(message)
  }catch(e){
   console.error(e)
   error(token?'連線中斷，正在重試…':'連線失敗，請檢查網路後再試。')
  }finally{
   busy=null
   const q=queued
   queued=null
   if(q&&q.rev===state?.v?.rev&&q.round===state?.round)send(q.cmd,q.extra)
   else if(token)poll=setTimeout(()=>send('poll'),local?500:1100)
  }
 }
 $('host-table').onclick=()=>entrance(true)
 $('join-table').onclick=()=>entrance(false)
 lobby.oncancel=e=>{if(token)e.preventDefault()}
 if(valid(code)){
  if(!resume())entrance(false)
 }else if(params.has('play')){
  if(['4','6','8'].includes(params.get('n')))$('players').value=params.get('n')
  if(['A','B'].includes(params.get('side')))$('side').value=params.get('side')
  $('players').onchange()
  entrance(params.get('play')==='host')
 }
})()
