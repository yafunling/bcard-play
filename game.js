'use strict'
const Ball = (() => {
const names=['你','阿哲','阿晴','小雨','中央甲','中央乙']
const masks=['國王','女皇','法官','小偷','魔術師','騙徒']
const rules=['向銀行拿 2 枚','向銀行拿 3 枚','取走法院全部金幣','向左右鄰各拿 1 枚','向一位首富拿 2 枚，可選自己','發動時有 10 枚以上即勝']
const seats=[0,1,2,3], slots=[...seats,4,5]
const people=['你','阿哲','阿晴','小雨','小葵','阿翔','阿澤','可可','小安','阿南','小月','阿樂']
const allMasks=[...masks,'農民','公主','操偶師','女巫','間諜','寡婦','乞丐','弄臣','宗師','資助者']
const allRules=[...rules,'拿 1 枚，兩位農民同時驗明則各拿 2 枚','拿 2 枚，指定一人向本人以外的所有人亮牌','向另兩人各拿 1 枚，再讓兩人換座，牌與錢留在原位','可與另一人交換全部金幣','偷看自己和另一人的牌，再真換或假換','不足 10 枚就補到 10 枚','從左鄰依序比較，比你富有者付你 1 枚，每次重算','拿 1 枚，再盲換另兩人的牌，可假換','指定一人猜自己的牌，猜錯付你 4 枚','自己拿 3 枚，左右鄰各拿 1 枚']
// 四人 B 面配牌。與 A 面共用的面具保留原編號。
const fourB=['乞丐','法官','女皇','女巫','弄臣','寡婦'].map(name=>allMasks.indexOf(name))
const artIndex=m=>({15:0,14:1,6:2,7:3,8:4,10:5,9:4,11:0,12:3,13:5}[m]??m)
const presets=[
 [slots,fourB],
 null,
 [[5,2,15,7,9,4],[12,1,2,0,3,11]],
 [[1,13,2,15,9,3,4],[12,5,2,0,7,4,11]],
 [[5,2,0,7,9,10,3,4],[12,2,6,6,7,8,4,11]],
 [[5,1,2,15,7,9,10,3,4],[12,14,2,15,6,6,7,8,11]],
 [[5,1,2,15,7,9,10,3,4,11],[12,14,2,15,6,6,7,9,4,11]],
 [[1,13,2,15,6,6,7,8,9,3,4],[5,14,2,15,6,6,7,8,9,10,4]],
 [[12,5,13,14,2,15,6,6,7,9,4,11],[5,1,14,2,15,6,6,7,8,9,10,4]]
]
function deck(n,side){
 if(!Number.isInteger(n)||n<4||n>12||!['A','B'].includes(side))throw Error('無效場景')
 return presets[n===5?0:n-4][side==='A'?0:1].slice()
}
const range=n=>Array.from({length:n},(_,i)=>i)
function random(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function shuffle(a,r){
 a=a.slice()
 for(let i=a.length-1;i;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const rich=c=>range(c.length).filter(i=>c[i]===Math.max(...c))
function verdict(c){
 const top=rich(c),z=c.filter(x=>x===0).length
 if(Math.min(...c)<0)return [[], '金幣不足，取消本次收付']
 if(c[top[0]]>=13)return [range(c.length).filter(k=>c[k]>=13),'達到 13 枚']
 if(z>1)return [[], '多人同時破產']
 if(z)return [top,'一人破產，首富獲勝']
}
function effect(c,court,m,i,t,second,owners=[i],wrong=false){
 const n=c.length,left=(i+1)%n,right=(i+n-1)%n
 const a=c.slice()
 if(m===5&&a[i]>=10)return {a,end:[[i],'騙徒達到 10 枚']}
 if(m<3)a[i]+=[2,3,court][m]
 if(m===3){a[i]+=2;a[left]--;a[right]--}
 if(m===4){a[t]-=2;a[i]+=2}
 if(m===6)for(const k of owners)a[k]+=owners.length
 if(m===7)a[i]+=2
 if(m===8){a[i]+=2;a[t]--;a[second]--}
 if(m===9)[a[i],a[t]]=[a[t],a[i]]
 if(m===11)a[i]=Math.max(10,a[i])
 if(m===12)for(let j=1;j<n;j++){
  const k=(i+j)%n
  if(a[k]>a[i]){a[k]--;a[i]++}
 }
 if(m===13)a[i]++
 if(m===14&&wrong){a[t]-=4;a[i]+=4}
 if(m===15){a[i]+=3;a[left]++;a[right]++}
 return {a,end:verdict(a)}
}
function start(seed,options={}){
 const r=random(seed)
 const n=options.n??4,side=options.side??'A',pool=deck(n,side),seats=range(n)
 const cards=options.cards?.slice()??shuffle(pool,r)
 if(cards.length!==pool.length||pool.some(m=>cards.filter(x=>x===m).length!==pool.filter(x=>x===m).length))throw Error('配牌不符場景')
 const first=options.first??Math.floor(r()*n)
 const labels=options.labels??people.slice(0,n)
 return {n,side,pool,seats,ids:seats.slice(),names:labels.concat(names.slice(4,4+pool.length-n)),shown:[],owners:[],cards,first,i:first,c:options.c?.slice()??seats.map(()=>6),court:options.court??0,
 styles:options.styles?.slice()??[null,...shuffle(seats.slice(1).map(k=>(k-1)%3),r)],show:!!options.show,
 turn:0,opening:0,step:'deal',rev:0,banned:false,claims:[],log:[],details:[],history:[],bluffs:seats.map(()=>0)}
}
function actor(s){
 if(s.step==='respond')return (s.i+s.count+1)%s.n
 if(['target','second','secret'].includes(s.step))return s.owner
 if(s.step==='guess')return s.target
 if(['open','act'].includes(s.step))return s.i
 return -1
}
function legal(s){
 switch(s.step){
 case 'act':return ['peek','swap',...s.banned?[]:['say']]
 case 'open':return ['swap']
 case 'respond':return ['join','pass']
 case 'target':return s.m===4?rich(s.c):s.seats.filter(k=>s.m===9||k!==s.owner)
 case 'second':return s.seats.filter(k=>k!==s.owner&&k!==s.target)
 case 'guess':return [...new Set(s.pool)]
 case 'secret':return ['real','fake']
 case 'end':return []
 default:return ['next']
 }
}
function finesPending(s){
 return s.step==='result'&&s.claims.length>1&&s.wrongIds.length>0
}
function view(s,p){
 const {i,c,court,first,opening,turn,step,rev,banned,claims,m,log,details,styles,show,owner,end,pair}=s
 const faces=s.cards.map((x,k)=>step==='deal'||end||
  step==='display'&&k===s.target&&p!==k||
  step==='check'&&k===s.target||
  step==='secret'&&s.m===10&&p===owner&&(k===owner||k===s.target)||
  step==='reveal'&&claims.includes(k)||step==='peek'&&p===i&&k===i?x:null)
 return {n:s.n,side:s.side,pool:s.pool.slice(),ids:s.ids.slice(),names:s.names.slice(),target:s.target,second:s.second,guess:s.guess,faces,i,c:[...c],court,bank:200-court-c.reduce((a,b)=>a+b),first,opening,turn,step,rev,banned,claims:[...claims],m,finesPending:finesPending(s),
 log:log.slice(-5),details:[...details],style:styles[p],styles:show?[...styles]:null,owner,end,pair,actor:actor(s),legal:legal(s),...(end?{history:[...s.history],bluffs:s.ids.map(id=>s.bluffs[id]),winningMask:s.winningMask}:{})}
}
function record(s,line){s.log.push(line);s.details.push(line)}
function finish(s,end){s.end=end;s.step=end?'end':'done'}
function pay(s){
 const names=s.names,masks=allMasks,seats=s.seats
 const {m,owner:i,target:t,c,court}=s
 if(i===undefined){record(s,'無人符合，跳過能力');s.step='result';return}
 const {a,end}=effect(c,court,m,i,t,s.second,s.owners,s.guess!==s.cards[t])
 let msg=names[i]+'發動'+masks[m]+([4,9].includes(m)?'，指定'+names[t]:'')
 if(Math.min(...a)<0)msg+='，付不足，取消收付'
 else{
  s.c=a
  if(m===2)s.court=0
  msg+=' · '+(seats.filter(k=>a[k]!==c[k]).map(k=>names[k]+(a[k]>c[k]?'+':'')+(a[k]-c[k])).join('、')|| (end?'立即獲勝':'金額不變'))
 }
 record(s,msg)
 if(end){
  if(end[0].includes(i))s.winningMask=m
  finish(s,end)
 }
 else if(m===7||m===13)s.step='target'
 else {
  if(m===8){
   const u=s.second
   record(s,names[t]+'與'+names[u]+'交換座位，牌和金幣留在原位')
   for(const list of [names,s.ids,s.styles])[list[t],list[u]]=[list[u],list[t]]
  }
  s.step='result'
 }
}
function activate(s){
 if(s.owner!==undefined&&[8,9,10,14].includes(s.m)){s.step='target';return}
 if(s.owner!==undefined&&s.m===4){
  const targets=rich(s.c)
  if(targets.length>1){s.step='target';return}
  s.target=targets[0]
 }
 pay(s)
}
function advance(s){
 s.i=(s.i+1)%s.n
 const banned=s.shown.includes(s.ids[s.i])
 s.shown=[];s.owners=[];s.second=s.guess=undefined
 if(!s.turn)s.opening++
 s.turn=s.opening===4?s.turn+1:0
 Object.assign(s,{step:s.turn?'act':'open',banned,claims:[],details:[],owner:undefined,target:undefined,pair:undefined,m:undefined})
}
function move(s,rev,p,op,x,real){
 if(rev!==s.rev||p!==actor(s)||!legal(s).includes(op))return false
 if(op==='swap'&&(!Number.isInteger(x)||x<0||x>=s.cards.length||x===p||typeof real!=='boolean'))return false
 if(op==='say'&&!s.pool.includes(x))return false
 s.rev++
 const names=s.names,masks=allMasks
 const who=names[p],prefix=s.turn?'第 '+s.turn+' 回合　':'開場　'
 if(op==='swap'){
  if(real)[s.cards[p],s.cards[x]]=[s.cards[x],s.cards[p]]
  s.pair=[p,x];s.step='lift'
  record(s,who+'與'+names[x]+'的牌被拿起')
  s.history.push(prefix+who+'與'+names[x]+(real?'真換':'假換'))
 }else if(op==='peek'){
  record(s,who+'查看自己的牌');s.step='peek'
 }else if(op==='say'||op==='join'||op==='pass'){
  if(op==='say'){s.m=x;s.count=0;s.step='respond';s.log.push('')}
  else s.count++
  const line=who+(op==='pass'?'放棄':(op==='say'?'宣布':'跟喊')+masks[s.m])
  s.details.push(line)
  s.log[s.log.length-1]=s.details.join(' → ')
  if(op!=='pass'){
   s.claims.push(p)
   const bluff=s.cards[p]!==s.m
   if(bluff)s.bluffs[s.ids[p]]++
   s.history.push(prefix+line+'（'+(bluff?'唬爛，當時是'+masks[s.cards[p]]:'相符')+'）')
  }
  if(s.count===s.n-1){
   if(s.claims.length>1)s.step='reveal'
   else {s.owner=s.i;s.owners=[s.i];activate(s)}
  }
 }else if(s.step==='target'){
  s.target=op
  if(s.m===7){
   s.shown.push(s.ids[op]);record(s,names[op]+'向其他人展示面具');s.step='display'
  }else if(s.m===8||s.m===13)s.step='second'
  else if(s.m===10){record(s,names[s.owner]+'使用間諜查看兩張牌');s.step='secret'}
  else if(s.m===14){record(s,names[op]+'接受宗師考驗');s.step='guess'}
  else pay(s)
 }else if(s.step==='second'){
  s.second=op
  if(s.m===8)pay(s)
  else s.step='secret'
 }else if(s.step==='secret'){
  const a=s.m===10?s.owner:s.target,b=s.m===10?s.target:s.second
  if(op==='real')[s.cards[a],s.cards[b]]=[s.cards[b],s.cards[a]]
  s.pair=[a,b]
  record(s,names[a]+'與'+names[b]+'的牌被拿起')
  s.history.push(prefix+who+'讓'+names[a]+'與'+names[b]+(op==='real'?'真換':'假換'))
  s.step='result'
 }else if(s.step==='guess'){
  s.guess=op;s.shown.push(s.ids[p])
  record(s,who+'猜'+masks[op]+'，亮出'+masks[s.cards[p]])
  s.step='check'
 }else if(s.step==='check')pay(s)
 else if(s.step==='display')s.step='result'
 else if(s.step==='deal')s.step='open'
 else if(s.step==='reveal'){
  s.wrongIds=s.claims.filter(k=>s.cards[k]!==s.m).map(k=>s.ids[k])
  s.shown=s.claims.map(k=>s.ids[k])
  s.owners=s.claims.filter(k=>s.cards[k]===s.m)
  s.owner=s.owners[0];activate(s)
 }
 else if(finesPending(s)){
  const wrong=s.wrongIds.map(id=>s.ids.indexOf(id))
  for(const k of wrong)s.c[k]--
  s.court+=wrong.length
  if(wrong.length)record(s,wrong.map(k=>names[k]+' −1').join('、')+'，法院 +'+wrong.length)
  finish(s,verdict(s.c))
 }else advance(s)
 return true
}
return {people,artIndex,deck,allMasks,allRules,start,move,view,random,shuffle,rich,effect,names,masks,rules,seats,slots}
})()
if(typeof module!=='undefined')module.exports=Ball

