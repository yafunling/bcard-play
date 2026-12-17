'use strict'
const Roles=(()=>{
 const extra=typeof module!=='undefined'?require('./extras'):typeof Extras==='undefined'?null:Extras
 const keys=['king','queen','judge','thief','magic','joker']
 const bKeys={12:'beggar',9:'witch',13:'jester',11:'widow'}
 const sixKeys={6:'farmer',8:'puppet',10:'spy',7:'princess',15:'patron'}
 function bEvent(before,after){
  const {m,step,owner:k}=after
  if(!before||(!bKeys[m]&&!sixKeys[m]))return

  if(k===undefined)return
  // The witch settles after choosing. The jester earns the coin before choosing.
  if(m===8||m===10){
   if(after.step!=='target'||!['respond','reveal'].includes(before.step))return
   return {role:'award',speaker:k}
  }
  if(m===9?before.step!=='target':!['respond','reveal'].includes(before.step))return
  if(!['result','end'].includes(step)&&!((m===13||m===7)&&step==='target'))return
  return {role:'award',speaker:k,gain:after.c[k]-before.c[k],target:after.target,ended:!!after.end}
 }
 function resultLine(m,e){
  switch(m){
   case 12:return e.gain?'共收到 '+e.gain+' 枚金幣':'沒有人比我富有'
   case 9:return e.target===e.speaker?'保留原有財產':'與'+Ball.people[e.target]+'交換財產'
   case 13:return e.ended?'領取 1 枚，達到 13 枚！':'領取 1 枚，再盲換兩張牌'
   case 11:return e.gain?'補足 '+e.gain+' 枚，現有 10 枚':'已有 10 枚以上，不補款'
  }
 }
 function event(before,after){
  if(!before||!keys[after.m]||after.m===2)return

  if(!['respond','reveal','target'].includes(before.step)||!['result','end'].includes(after.step)||after.owner===undefined)return
  const k=after.owner,gain=after.c[k]-before.c[k]
  const payer=after.c.findIndex((n,j)=>n<before.c[j])
  const won=after.m===5&&after.end?.[0].includes(k)
  return {role:gain>0||won?'award':'miss',speaker:k,gain,payer,draw:!!after.end&&!after.end[0].length}
 }
 function artwork(m,e){
  const gold='#ffcf5a',light='#fff4bc',red='#d92d50'
  const star='<path fill="'+light+'" d="M0 -14L4 -4 14 0 4 4 0 14 -4 4 -14 0 -4 -4Z"/>'
  const gem='<path fill="#eb467d" d="M-32 -8L-17 -25H17L32 -8 0 27Z"/><path fill="#ffb0c9" d="M-32 -8L-17 -25 0 -8 17 -25 32 -8Z"/><path fill="#fff4fa" d="M-12 -8L0 -25 12 -8 0 21Z"/>'
  const coin='<circle r="17" fill="'+gold+'" stroke="#fff3b5" stroke-width="2"/><circle r="12" stroke="#c57815" stroke-width="2" fill="none"/><path fill="#c57815" d="M0 -9L6 0 0 9 -6 0Z"/>'
  const fan=Array.from({length:9},(_,j)=>'<g class="fan-leaf" style="--angle:'+((j-4)*17)+'deg"><path d="M90 129L75 38Q90 22 105 38Z" fill="'+(j%2?'#92245c':'#de4881')+'" stroke="#ffcf79" stroke-width="2"/><circle cx="90" cy="47" r="4" fill="#ffeacf"/></g>').join('')
  const symbols=[
   '<g class="royal-crown"><path fill="#eb9529" d="M26 56L63 82 90 25 117 82 154 56 137 130H43Z"/><path fill="'+gold+'" d="M26 56L63 82 90 25 117 82 154 56 137 108H43Z"/><path fill="'+light+'" d="M39 107H141V119H39ZM43 126H137V134H43Z"/><path fill="'+red+'" d="M90 62L105 84 90 103 75 84Z"/><circle cx="26" cy="55" r="8"/><circle cx="154" cy="55" r="8"/><circle cx="90" cy="26" r="9"/></g>',
   '<g class="silk-fan">'+fan+'</g><g transform="translate(90 103)"><g class="jewel">'+gem+'</g></g>',
   '',
   '<g class="loot"><path fill="#9c5526" stroke="#ffd784" stroke-width="4" d="M63 34Q92 48 117 34L105 62Q186 149 90 145Q-6 149 75 62Z"/><path fill="none" stroke="#ffe39c" stroke-width="8" stroke-linecap="round" d="M69 61H110"/><g transform="translate(90 106) scale(1.52)">'+coin+'</g></g>',
   '<g class="hat"><path d="M37 85H143L132 143H48Z" fill="#251346" stroke="#ebc5ff" stroke-width="3"/><path fill="#d544a6" d="M41 99H139L136 115H44Z"/><ellipse cx="90" cy="85" rx="77" ry="13" stroke="#f8d3ff" fill="#130b28" stroke-width="4"/></g><g class="wand"><path stroke="#f5f0ff" stroke-width="12" d="M67 76L140 14"/><path stroke="#7b4bcc" stroke-width="13" d="M76 69L127 25"/><g transform="translate(140 15)">'+star+'</g></g>',
   '<g class="trick"><path fill="#ffd06a" d="M13 46Q51 29 90 57Q129 29 167 46Q155 134 105 113L90 132 75 113Q25 134 13 46Z"/><path fill="#e04753" d="M90 57Q129 29 167 46Q155 134 105 113L90 132Z"/><path fill="#231330" d="M32 64Q60 61 78 85Q44 94 32 64ZM148 64Q120 61 102 85Q136 94 148 64Z"/><path fill="#fff3a4" d="M90 51L100 68 90 86 80 68Z"/></g>'
  ]
  if(bKeys[m]){
   const call=e.role==='call'
   const at=(x,y,body,cls='')=>'<g transform="translate('+x+' '+y+')"><g class="'+cls+'">'+body+'</g></g>'
   const bowl='<path d="M20 88Q32 144 90 144T160 88Z" fill="#a45222" stroke="#ffce80" stroke-width="5"/><ellipse cx="90" cy="88" rx="71" ry="17" fill="#592812" stroke="#fbc583" stroke-width="5"/><path d="M40 111Q90 134 140 111" fill="none" stroke="#d68c42" stroke-width="6"/>'
   const flask='<path d="M73 30H107V68Q181 138 111 145H69Q-1 138 73 68Z" fill="#523276" stroke="#e3c6ff" stroke-width="5"/><path d="M50 105Q67 87 90 100T130 105Q151 145 90 138Q29 145 50 105" fill="#a5f83b"/><rect x="68" y="22" width="44" height="19" rx="5" fill="#fbb449"/><circle cx="80" cy="116" r="7" fill="#fff"/>'
   const purse='<path d="M-16 -35H16L10 -17Q52 30 0 32Q-52 30 -10 -17Z" stroke="#ffe29a" stroke-width="3"/><path d="M-15 -17H15" stroke="#fff1ba" stroke-width="6"/>'+at(0,8,coin)
   const card='<rect x="-28" y="-39" width="56" height="78" rx="6" stroke="#ffe099" stroke-width="4"/><path d="M0 -28L18 0 0 28 -18 0Z" fill="#ffdc82"/><path d="M0 -14L8 0 0 14 -8 0Z" fill="#9c1655"/>'
   const rose=Array.from({length:8},(_,i)=>'<ellipse ry="33" rx="21" cy="-22" transform="rotate('+i*45+')" fill="#c82452" stroke="#ff92a6" stroke-width="3"/>').join('')+'<circle r="25" fill="#840e3e"/><path d="M18 0Q8 -25 -11 -12Q-28 4 -7 15Q11 22 9 2Q6 -8 -4 0" stroke="#ff7f99" stroke-width="5" fill="none"/>'
   const falling=Array.from({length:e.gain||0},(_,j)=>at(60+j*30,77,coin,'alms coin-'+j)).join('')
   const pair=(shape,y)=>at(46,y,'<g fill="#a22a58">'+shape+'</g>','trade-left')+at(134,y,'<g fill="#305bc5">'+shape+'</g>','trade-right')
   if(m===12)symbols[m]='<g>'+bowl+'</g>'+(call?at(90,42,'<text text-anchor="middle" y="16" font-size="59" font-weight="bold">?</text>','ask-coin'):falling)
   if(m===9)symbols[m]=call||e.target===e.speaker?'<g>'+flask+'</g>'+at(88,17,'<circle r="9" fill="#bbff6a"/>','fizz'): at(90,80,'<path d="M-55 -40Q0 -89 55 -40L36 -39M55 40Q0 89 -55 40L-36 39" fill="none" stroke="#bbff6a" stroke-width="6"/>')+pair(purse,80)
   if(m===13)symbols[m]=call?'<g><path d="M32 117Q9 7 90 78Q116 -12 153 62Q113 47 122 122Z" fill="#d92f48" stroke="#ffc649" stroke-width="4"/><path d="M62 114Q45 25 15 64Q52 0 91 92L104 114Z" fill="#1da99e"/><rect x="29" y="108" width="102" height="24" rx="9"/>'+at(17,64,coin,'bell')+at(154,62,coin,'bell')+'</g>':e.ended?at(90,82,'<g transform="scale(3)">'+coin+'</g>'):'<g>'+at(90,29,coin,'bell')+'</g>'+pair(card,100)
   if(m===11)symbols[m]=call?at(90,76,'<path d="M-45 6L-61 75 0 47 61 75 45 6Z" fill="#28132d" stroke="#dd86af" stroke-width="3"/>'+rose):'<g><path d="M21 82V55Q21 24 52 24H128Q159 24 159 55V82Z" stroke="#f8c774" stroke-width="6" fill="#771843"/><rect x="20" y="77" width="140" height="64" rx="9" fill="#ad3551" stroke="#ffcd66" stroke-width="6"/><path d="M48 79V139M132 79V139" stroke="#ffda77" stroke-width="9"/>'+at(90,107,gem,'jewel')+'</g>'+at(90,52,'<text text-anchor="middle" y="14" font-weight="bold" font-size="46" fill="#fff4ba">10</text>','ten-seal')
  }
  if(m===0&&e.role==='award'){
   symbols[0]+='<g transform="translate(90 82)"><g class="royal-flash">'+star+'</g></g>'
  }
  if(m===3&&e.role==='award'){
   symbols[m]+=[-1,1].map(dir=>'<g transform="translate(90 40) scale('+dir+' 1)"><g class="snatched-coin">'+coin+'</g></g>').join('')
  }
  if(m===4&&e.role==='award'&&e.payer!==e.speaker){
   const coin='<circle r="15" fill="#ffad20" stroke="#fff3ad" stroke-width="3"/><circle r="11" fill="#df7715"/>'+star
   symbols[m]+=[47,94].map((x,j)=>'<g transform="translate('+x+' '+(42-j*23)+')"><g class="spell-coin coin-'+j+'">'+coin+'</g></g>').join('')
  }
  if(bKeys[m])symbols[m]='<g>'+symbols[m]+'</g>'
  const sparks=[[18,35],[139,20],[153,126],[33,144],[88,11]].map(([x,y],j)=>
   '<g transform="translate('+x+' '+y+') scale('+(j%2 ? .75:.52)+')"><g class="twinkle">'+star+'</g></g>').join('')
  return '<svg class="insignia" viewBox="0 0 180 160" fill="'+gold+'" aria-hidden="true">'+symbols[m]+sparks+'</svg>'
 }
 function play(felt,e,m,speed,tone,voiceTime){
  const data=extra?.byId[m]
  const key=data?.[1]??bKeys[m]??keys[m],name=Ball.allMasks[m],call=e.role==='call',miss=e.role==='miss'
  const duration=Math.max(voiceTime,(call?1600:miss?1350:1880)/speed)
  const label=Ball.people[e.speaker]+(call?'宣布'+name:'發動'+name+'能力')
  const line=call?'我是'+name+'！':data?(m===6&&e.gain===1?'從銀行領取 1 枚金幣':m===7&&e.ended?'領取 2 枚，達到 13 枚！':data[6]):bKeys[m]?resultLine(m,e):miss?(m===5?'未滿 10 枚，未能獲勝':e.draw?'金幣不足，平手':'指定自己，金額不變'):
   ['銀行賞金 ＋2','銀行賞金 ＋3','','左右鄰各付 1 枚',e.speaker===e.payer?'指定自己，金額不變':'向'+Ball.people[e.payer]+'取走 2 枚','滿 10 枚，直接獲勝！'][m]
  const layer=document.createElement('div')
  layer.className='cut-in role-show '+key+' '+e.role
  if(data){layer.style.setProperty('--stage',data[5]);layer.style.setProperty('--light',data[4]);layer.classList.add('extra-role')}
  layer.style.setProperty('--duration',duration+'ms')
  layer.setAttribute('aria-hidden','true')
  const burst=!miss?Array.from({length:call?7:14},(_,j)=>
   '<i style="--n:'+j+';--x:'+(j*37%96+2)+'%;--tilt:'+(j*49%150-75)+'deg">'+(data?.[3]??{9:'✦',11:'❀',12:call?'✧':'◉',13:'♦'}[m]??(call?['✧','❀','','◆','✦','♦'][m]:['◉','❀','','◉','✦','♦'][m]))+'</i>').join(''):''
  layer.innerHTML=burst+'<div class="judgment"><div class="judge-art art" data-mask="'+m+'" style="--col:'+(Ball.artIndex(m)%3*50)+'%;--row:'+Math.floor(Ball.artIndex(m)/3)*100+'%"></div><div class="ruling"><small>'+label+'</small><strong>'+line+'</strong></div>'+(data?extra.artwork(m,call):artwork(m,e))+'</div>'
  felt.append(layer)
  tone(miss?'fail':key+(call?'Call':'Award'))
  return {duration,label,line}
 }
 return {event,play,keys,bEvent,bKeys,sixKeys}
})()
if(typeof module!=='undefined')module.exports=Roles
