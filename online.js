'use strict'
;(()=>{
const box=document.querySelector('#room'),notice=document.querySelector('#notice')
const code=new URLSearchParams(location.search).get('room')?.toUpperCase()
const remote='https://bcard-rooms.wyc7.workers.dev'
const api=location.protocol==='https:'?remote+'/api':'/api'
const storage=new URL('.',location.href).pathname+'-ball-room-'+code
let token=code&&localStorage.getItem(storage),state,busy=false,menu='',selected,queued
const masks=Ball.allMasks,unique=v=>[...new Set(v.pool)]
const button=(label,cmd,value='')=>`<button data-cmd="${cmd}" data-value="${value}">${label}</button>`
const move=(label,...action)=>button(label,'move',encodeURIComponent(JSON.stringify(action)))
function entrance(){
 const joining=/^[A-F0-9]{6}$/.test(code)
 box.innerHTML=`<h2>${joining?'加入房間 '+code:'邀朋友一起入席'}</h2>
 <form id="enter"><input name="nickname" required maxlength="10" autocomplete="nickname" placeholder="你的暱稱" aria-label="暱稱">
 ${joining?'':`<p><select name="n" aria-label="人數"><option value="4">四人桌</option><option value="6">六人桌</option><option value="8">八人桌</option></select>
 <select name="side" aria-label="模式"><option value="A">簡單 A</option><option value="B">唬爛 B</option></select></p>
 <small>至少兩位真人，空位由電腦補上</small>`}
 <p><button>${joining?'確認入座':'建立房間'}</button></p></form>
 ${joining?'<a href="online.html">其他房間</a>':`<hr><form><input name="room" pattern="[a-fA-F0-9]{6}" required placeholder="朋友的六碼房號" aria-label="房號"><button>加入房間</button></form><a href="./">回單機首頁</a>`}`
 box.querySelector('#enter').onsubmit=e=>{
  e.preventDefault()
  const form=new FormData(e.target)
  send(joining?'join':'create',{name:form.get('nickname').trim(),n:Number(form.get('n')),side:form.get('side')})
 }
}
async function send(cmd,extra={}){
 if(busy){
  if(busy==='poll'&&cmd!=='poll')queued={cmd,extra,state}
  return
 }
 busy=cmd
 try{
  const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({code,token,cmd,round:state?.round,rev:state?.v?.rev,...extra}),signal:AbortSignal.timeout(6000)})
  const next=await response.json()
  if(next.left){localStorage.removeItem(storage);location.replace('online.html');return}
  if(!next.players){
   if(token&&next.expired){localStorage.removeItem(storage);token=null;state=null;entrance()}
   notice.textContent=next.error
   return
  }
  if(!token){
   localStorage.setItem(new URL('.',location.href).pathname+'-ball-room-'+next.code,next.token)
   location.replace('?room='+next.code)
   return
  }
  notice.textContent=next.error||''
  delete next.error
  if(JSON.stringify(state)!==JSON.stringify(next)){
   if(state?.v?.rev!==next.v?.rev||state?.round!==next.round)menu=''
   state=next
   render()
  }
 }catch{
  notice.textContent=token?'連線中斷，正在重試…':'無法連線，請確認伺服器與瀏覽器儲存設定'
 }finally{
  busy=false
  const pending=queued
  queued=null
  if(pending&&pending.state===state)send(pending.cmd,pending.extra)
 }
}
function controls(v,seat){
 const {pending,me}=state
 if(pending.length)return (pending.includes(me)?button(v.step==='deal'?'記好了，蓋牌':'確認蓋牌','ack'):'已蓋牌')+'　還有 '+pending.length+' 人未確認'
 if(v.actor!==seat)return v.actor<0?'裁判處理中…':'等待 '+v.names[v.actor]+' 操作'
 const back=button('返回','menu')
 if(menu==='swap')return v.names.map((name,k)=>k===seat?'':button(name,'pick',k)).join('')+back
 if(menu==='confirm')return '與 '+v.names[selected]+' '+move('真換','swap',selected,true)+move('假換','swap',selected,false)+back
 if(menu==='say')return unique(v).map(m=>move(masks[m],'say',m)).join('')+back
 if(v.step==='guess')return v.legal.map(m=>move(masks[m],m)).join('')
 if(['second','target'].includes(v.step))return v.legal.map(k=>move(v.names[k],k)).join('')
 const labels={join:'跟喊',pass:'放棄',peek:'偷看自己的牌',real:'真換',fake:'假換'}
 return v.legal.map(op=>op==='swap'?button('交換','menu','swap'):op==='say'?button('宣布面具','menu','say'):move(labels[op],op)).join('')
}
function face(m){
 if(m===null)return '<span class="hiddenCard"></span><small>已蓋牌</small>'
 const k=Ball.artIndex(m)
 return `<span class="art" data-mask="${m}" style="--col:${k%3*50}%;--row:${Math.floor(k/3)*100}%"></span><b>${masks[m]}</b>`
}
function render(){
 const {me,players,n,side,v}=state
 const offline=players.filter(p=>!p.online).map(p=>p.name)
 const heading=`<h2>房間 ${code}　·　${n} 人 ${side==='A'?'簡單 A':'唬爛 B'}</h2>`
 const warning=offline.length?'<p class="warning">等待重新連線　'+offline.join('、')+'</p>':''
 const tiles=items=>`<div class="tiles" style="--cols:${items.length===6?3:Math.min(4,items.length)}">${items.join('')}</div>`
 if(!v){
  const seats=Array.from({length:n},(_,i)=>{
   const p=players[i]
   return `<div class="${i===me?'mine':''}">${p?p.name+(me===i?'（你）':''):'空位'}<small>${!p?'開局補電腦':!i?'房主':p.ready?'已準備':'準備中'}</small></div>`
  })
  const local=['localhost','127.0.0.1'].includes(location.hostname)
  box.innerHTML=heading+'分享連結，邀朋友入座'+tiles(seats)+warning+
   (local?'<p class="warning">這個網址限本機使用。跨裝置請從啟動視窗列出的區網網址建立房間。</p>':'')+
   '<input readonly aria-label="邀請連結" id="invite">'+button('複製連結','copy')+
   '<hr><div>'+(!me?button('開始遊戲','start'):players[me].ready?'已準備，等待房主':button('準備','ready'))+button('離開','leave')+'</div>'
  box.querySelector('#invite').value=location.href
  return
 }
 const seat=v.ids.indexOf(me)
 const phase={deal:'公開發牌 · 記住每張面具',open:'開場交換 '+(v.opening+1)+'/4',act:v.banned?'已亮牌，本回合不可宣布':'選擇行動',respond:'跟喊或放棄',target:'指定目標',second:'指定第二人',guess:'猜自己的面具',secret:'決定是否交換',display:'公主展示',reveal:'公開驗牌',peek:'私人查看',check:'宗師驗牌',result:'能力結算',lift:'拿起兩張牌',done:'回合結束'}
 const cards=v.faces.map((m,k)=>`<div class="${k===seat?'mine ':''}${k===v.actor?'moving':''}">${v.names[k]}${k===seat?'（你）':''}
 ${k<n?'<b> · '+v.c[k]+' 枚</b>':''}${face(m)}</div>`)
 const result=v.end
 const title=result?(result[0].map(k=>v.names[k]).join('、')||'平手')+' · '+result[1]:
  (v.m===undefined?'':masks[v.m]+'　')+phase[v.step]
 const open=box.querySelector('#rules')?.open
 box.innerHTML=heading+`<small>${v.turn?'第 '+v.turn+' 回合':'開場'} · 回合主人 ${v.names[v.i]}　法院 ${v.court} 枚</small>`+
  tiles(cards.slice(0,n))+(cards.length>n?tiles(cards.slice(n)):'')+
  '<h2>'+title+'</h2>'+(result?'':warning)+
  '<div id="choices">'+(result?(players[me].ready?'等待其他人選擇…':button('再玩一局','again'))+button('離開','leave'):
   controls(v,seat))+'</div>'+
  (v.log.length?'<p>'+v.log.at(-1)+'</p>':'')+
  (result?'<details><summary>終局揭曉</summary>'+v.history.join('<br>')+'</details>':'')+
  '<details id="rules" '+(open?'open':'')+'><summary>面具能力</summary>'+unique(v).map(m=>'<b>'+masks[m]+'</b>　'+Ball.allRules[m]).join('<br>')+'</details>'+
  '<details><summary>最近紀錄</summary>'+v.log.join('<br>')+'</details>'
}
box.onclick=async e=>{
 const {cmd,value}=e.target.dataset
 if(!cmd)return
 if(cmd==='copy'){
  const field=box.querySelector('#invite')
  field.select()
  try{await navigator.clipboard.writeText(field.value);e.target.textContent='已複製'}
  catch{e.target.textContent=document.execCommand('copy')?'已複製':'請手動複製'}
 }else if(cmd==='menu'||cmd==='pick'){
  if(cmd==='pick'){selected=Number(value);menu='confirm'}else menu=value
  render()
 }else send(cmd,cmd==='move'?{action:JSON.parse(decodeURIComponent(value))}:{})
}
if(token)send('poll')
else entrance()
setInterval(()=>{if(token)send('poll')},location.protocol==='https:'?1500:700)
})()
