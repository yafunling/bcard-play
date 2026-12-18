'use strict'
if(typeof module!=='undefined')Object.assign(globalThis,{Ball:require('./game'),Brain:require('./brain')})
function match(seed,options={},test){
 const s=Ball.start(seed,options)
 // The decision engine tracks six probabilities per card. Translate only
 // mask IDs at its boundary, keeping all player and centre positions intact.
 const roles=s.side==='B'?s.pool.slice().sort((a,b)=>Ball.artIndex(a)-Ball.artIndex(b)):null
 function botView(p){
  const v=Ball.view(s,p)
  if(!roles)return v
  v.roles=roles
  v.faces=v.faces.map(x=>x===null?null:roles.indexOf(x))
  if(v.m!==undefined)v.m=roles.indexOf(v.m)
  return v
 }
 const rng=Ball.seats.map(p=>Ball.random(seed^Math.imul(p+1,0x9e3779b9)))
 const bots=Ball.seats.filter(p=>s.styles[p]!=null)
 const memory=bots.map(()=>null)
 for(const p of bots)memory[p]=Brain.init(botView(p))
 function play(rev,p,...action){
  const before=botView(p)
  if(!Ball.move(s,rev,p,...action))return false
  for(const k of bots){
   let visible=action
   let mover=p
   if(roles&&action[0]==='say')visible=['say',roles.indexOf(action[1])]
   if(before.step==='secret'){
    mover=before.target
    visible=['swap',before.second,action[0]==='real']
   }
   if(visible[0]==='swap'&&k!==p)visible=visible.slice(0,2)
   Brain.remember(memory[k],k,{actor:mover,operator:p,m:before.m,turn:before.turn,styles:before.styles,c:before.c,step:before.step},botView(k),visible,rng[k],test?.error)
  }
  return true
 }
 function auto(){
  const {actor:p,rev}=Ball.view(s,0)
  if(p===-1)return play(rev,p,'next')
  if(!bots.includes(p))return false
  const v=botView(p),trace={},t=test?performance.now():0
  const action=Brain.decide(v,memory[p],rng[p],trace)
  if(roles&&action[0]==='say')action[1]=roles[action[1]]
  test?.decision(v,memory[p],trace,action,performance.now()-t,s)
  return play(rev,p,...action)
 }
 return {read:(id=0)=>Ball.view(s,s.ids.indexOf(id)),play,auto,setShow:value=>s.show=value,...(test?{s,memory}:{})}
}
if(typeof module!=='undefined')module.exports=match
