'use strict'
const Brain=(({slots,seats,rich,effect,random})=>{
const params=[[32,25,43,.65,.45,.75],[22,28,50,.5,.65,.55],[14,30,56,.35,.82,.35]]
const certain=m=>slots.map(k=>+(k===m))
const mix=(a,b,q)=>a.map((v,k)=>v*(1-q)+b[k]*q)
function init(v){
 return {belief:v.faces.map(certain),age:slots.map(()=>0),stats:seats.map(()=>({asked:0,joined:0,right:0,seen:0,last:''}))}
}
function remember(b,p,before,after,action,r,err=()=>{}){
 const {belief:h,age,stats}=b,i=before.actor,u=stats[i], [op,x,real]=action
 if(op==='swap'){
  const q=(before.operator??i)===p?+real:before.step==='secret'||!before.turn?.5:Math.min(.85,Math.max(.15,
   (params[before.styles?.[i]??1][3]+(before.c[i]<6?.08:0)-(u.last==='peek'?.12:0))))
  const a=h[i],d=h[x]
  h[i]=mix(a,d,q);h[x]=mix(d,a,q)
  for(const k of [i,x]){
   const rate=Math.min(++age[k],4)*.02,miss=r()<rate
   if(miss){
    const best=h[k].indexOf(Math.max(...h[k]))
    h[k]=mix(h[k],certain((best+1+Math.floor(r()*5))%6),.65)
   }
   err(p,k,rate,miss)
  }
 }
 if(op==='join'||op==='pass'){u.asked++;if(op==='join')u.joined++}
 if(before.step==='act')u.lastClaim=op==='say'?x:null
 if(i>=0&&!['target','second','secret'].includes(before.step))u.last=op
 if(['say','join','pass'].includes(op)&&Math.max(...h[i])<1){
  const m=op==='say'?x:before.m
  const trust=(u.right+1)/(u.seen+2)
  h[i]=mix(h[i],op==='pass'?slots.map(k=>k===m?0:.2):certain(m),trust*(op==='pass'?.12:before.c[i]>=10?.15:.32))
 }
 if(after.step==='reveal'||after.step==='peek')after.faces.forEach((m,k)=>{
  if(m===null)return
  h[k]=certain(m);age[k]=0
  if(after.step==='reveal'){stats[k].seen++;stats[k].right+=+(m===after.m)}
 })
}
// Use the same public threat test when declaring the Jester and picking targets.
function jesterThreats({c,court,pool}){
 const winning=(j,m)=>{
  if(m===14)return c[j]>=9
  if(m===8)return c[j]>=11
  if(m===4)return c[j]>=11&&rich(c).some(k=>k!==j)
  return effect(c,court,m,j,j).end?.[0].includes(j)
 }
 const urgent=j=>c[j]>=10||pool.some(m=>winning(j,m))
 return {winning,urgent}
}
function shouldPlayJester(v){
 const {urgent}=jesterThreats(v)
 return v.c.some((_,j)=>j!==v.actor&&urgent(j))
}
function jesterMove(v,chance,r){
 const {step,c,pool,legal,i,target}=v
 if(!['target','second','secret'].includes(step))return
 const {winning,urgent}=jesterThreats(v)
 if(step==='secret')return urgent(target)?['real']:undefined
 if(step==='second'&&!urgent(target))return
 // Rank threats at both selections. Only seek a safe donor for a lone threat.
 const threats=legal.filter(urgent)
 const safeDonor=step==='second'&&!threats.length
 const options=safeDonor?legal:threats
 if(!options.length)return
 const scores=options.map(j=>{
  const recipient=safeDonor?target:j
  const danger=pool.reduce((sum,m)=>sum+(winning(recipient,m)?chance(j,m):0),0)
  if(safeDonor)return -danger
  const order=(j-i+c.length-1)%c.length
  return c[j]+danger*3-order/c.length
 })
 const best=options.filter((_,k)=>scores[k]===Math.max(...scores))
 return [best[Math.floor(r()*best.length)]]
}
function decide(v,b,r,trace={}){
 const {actor:p,c,court,step,m,legal}=v,{belief:h,stats}=b
 const base=params[v.style], [look,swap,say,rate,bluff,threshold]=base
 const others=slots.filter(k=>k!==p)
 if(step==='open')return ['swap',others[Math.floor(r()*5)],r()<.5]
 const own=h[p],confidence=Math.max(...own),cash=c[p],leaders=rich(c)
 const risk=(c[leaders[0]]-cash)*.012
 const threat=c.map((n,k)=>n+h[k][5]*(n>=10&&!v.roles?4:0)+h[k][2]*court+h[k][1]+.25*((k+4-v.i)%4===1)+stats[k].joined/(stats[k].asked+2))
 trace.threat=threat
 function choose(list,gap=.25){
  const max=Math.max(...list.map(a=>a[1]))
  const pool=list.filter(a=>a[1]>=max-gap*Math.abs(max))
  ;(trace.scores??=[]).push(list)
  if(pool.length===1)return pool[0][0]
  let t=r()*pool.reduce((s,a)=>s+a[1],0)
  ;(trace.draws??=[]).push(t)
  return (pool.find(a=>(t-=a[1])<=0)??pool.at(-1))[0]
 }
 const target=leaders.filter(k=>k!==p).sort((a,b)=>threat[b]-threat[a])[0]??p
 function value(i,k,t=leaders.find(j=>j!==i)??i){
  const role=v.roles?.[k]??k
  const {a,end}=effect(c,court,role,i,t)
  if(end)return end[0].includes(i)?end[0].length===1?20:-2:-10
  return a[i]-c[i]+(role===3?.5:role===4&&i!==t?.4:0)
 }
 const values=slots.map(k=>value(p,k,target))
 trace.values=values
 // Only use public balances and this player's estimates. A bluff can win too.
 const rivals=seats.filter(j=>j!==p)
 const urgent=rivals.filter(j=>slots.some(k=>value(j,k)===20))
 const priority=j=>threat[j]+((j+3)%4===v.i?3:0)
 urgent.sort((a,b)=>priority(b)-priority(a))
 trace.urgent=urgent
 if(step==='target'&&v.roles?.[m]===9)return [target]
 if(v.roles?.[m]===13){
  const move=jesterMove(v,(j,role)=>h[j][v.roles.indexOf(role)],r)
  if(move)return move
 }
 if((step==='target'||step==='second')&&v.roles?.[m]===13)
  return [choose(legal.map(k=>[k,Math.max(1,priority(k))]),.15)]
 if(step==='secret')return [r()<rate?'real':'fake']
 if(step==='target')return [choose(leaders.map(k=>[k,Math.max(.01,20*value(p,4,k)+(k===p?0:priority(k)+(urgent.includes(k)?10:0)))]),0)]
 if(step==='respond'){
  const q=own[m],gain=values[m],forced=v.claims.length>1
  const stop=value(v.i,m)===20
  const cost=(v.i+1)%4===p?.09:0
  trace.win=q===1&&gain===20
  trace.shared=q===1&&gain===-2
  const block=!forced&&stop&&h[v.i][m]<1&&cash>1
  trace.block=block
  const join=trace.win||block||(!(cash===1&&q!==1)&&gain>=0&&(
   (gain>0&&q>=threshold+cost-risk-(gain===20?.25:gain*.035))||
   (!forced&&gain>0&&c[v.i]>=9&&q>.1&&stats[v.i].right<stats[v.i].seen)))
  return [join?'join':'pass']
 }
 const win=values.findIndex((n,k)=>n===20&&own[k]===1)
 trace.win=legal.includes('say')&&win>=0
 if(trace.win)return ['say',win]
 trace.shared=legal.includes('say')&&values.some((n,k)=>n===-2&&own[k]===1)
 // The Jester's two-player swap is worth more than its one-coin payout.
 const jester=v.roles?.indexOf(13)??-1
 if(legal.includes('say')&&own[jester]===1&&(shouldPlayJester(v)||r()<.85))return ['say',jester]
 // When the Jester is still plausible, try a defensive bluff before other counters.
 if(legal.includes('say')&&own[jester]>0&&own[jester]<1&&shouldPlayJester(v)&&r()<bluff)
  return ['say',jester]
 // A large court can otherwise make everyone trade wealth indefinitely.
 if(v.roles&&legal.includes('say')&&v.turn>24&&values[2]===20&&r()<.45)return ['say',2]
 if(urgent.length){
  const j=urgent[0]
  trace.block=true
  // Break a likely winning hand before announcing something the rival could claim.
  const lethal=slots.filter(k=>value(j,k)===20)
  const held=lethal.reduce((s,k)=>s+h[j][k],0)
  const gift=lethal.reduce((s,k)=>s+own[k],0)
  const exchange=()=>['swap',j,held>=gift]
  if(!legal.includes('say'))return exchange()
  if(stats[p].lastClaim!=null&&held>gift+.35)return exchange()
  // Race a rival with a winning bluff instead of another round of coin transfers.
  const finish=slots.filter(k=>values[k]===20)
  if(finish.length&&cash>1&&r()<bluff){
   return ['say',choose(finish.map(k=>[k,1+own[k]-Math.max(...rivals.map(x=>h[x][k]))+.01]))]
  }
  const counters=[]
  for(const k of [4,3,2]){
   if(values[k]<=0)continue
   const victim=leaders.filter(x=>x!==p).sort((a,b)=>priority(b)-priority(a))[0]??p
   const {a,end}=effect(c,court,v.roles?.[k]??k,p,victim)
   if(end&&!end[0].includes(p))continue
   const drain=urgent.reduce((s,x)=>s+(c[x]-a[x])*(x===j?2:1),0)
   const clear=k===2&&court>0&&urgent.some(x=>c[x]+court>=13)
   if(!drain&&!clear)continue
   const exposure=Math.max(...rivals.map(x=>h[x][k]*(value(x,k)===20?2:1)))
   counters.push([k,(drain+(clear?5:0)+own[k]*3)*(1-.85*Math.min(1,exposure))])
  }
  if(counters.length){
   const counter=choose(counters,.12)
   // Vary repeated raids so the same coins cannot circulate indefinitely.
   if(stats[p].lastClaim===counter)return exchange()
   return ['say',counter]
  }
  if(stats[p].last!=='swap')return exchange()
 }
 const bluffing=cash>1&&!urgent.length&&r()<bluff
 const favorite=own.indexOf(confidence)
 const claims=slots.filter(k=>values[k]>0&&legal.includes('say')).map(k=>{
  const danger=Math.max(...seats.filter(j=>j!==p).map(j=>h[j][k]*(.6+(stats[j].joined+1)/(stats[j].asked+2)+(value(j,k)===20?1:0))))
  const benefit=values[k]===20?5:values[k]
  const score=benefit*(own[k]+(1-own[k])*(bluff+risk+.12+(stats[p].last==='peek'?.08:0)-danger*.55))
  const feint=bluffing&&own[k]<confidence&&danger<1.1
  return [k,Math.max(.02,feint?score+1.2:bluffing&&k===favorite?score*.85:score)]
 })
 const expected=i=>h[i].reduce((sum,q,k)=>sum+q*values[k],0)
 const swaps=others.map(k=>[k,Math.max(.1,3+expected(k)-expected(p)+(k<4?(threat[k]-cash)*.35:0))])
 const best=Math.max(...claims.map(a=>a[1]),0)
 const weights=[['peek',look*(1-confidence)*2],['swap',swap*(.65+Math.max(...swaps.map(a=>a[1]))*.07)],['say',say*(.35+best*.42+risk)]]
 const op=choose(weights.filter(([o,w])=>w>0&&(o!=='say'||claims.length)),.35)
 if(op==='peek')return [op]
 if(op==='say')return [op,choose(claims)]
 const k=choose(swaps)
 return [op,k,r()<Math.max(.05,Math.min(.95,rate+(expected(k)-expected(p))*.12))]
}
return {init,remember,decide,params,jesterMove,shouldPlayJester}
})(typeof module!=='undefined'?require('./game'):Ball)
if(typeof module!=='undefined')module.exports=Brain
