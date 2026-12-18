'use strict'
if(typeof module!=='undefined')globalThis.Ball=require('./game')
const guestBrain=typeof module!=='undefined'?require('./brain'):Brain

// Each guest keeps their own recollection of the cards at fixed seats.
function festival(seed,options,testing=false){
 const state=Ball.start(seed,options)
 const rng=Ball.random(seed^0x1746)
 const memories=state.ids.map(k=>Ball.view(state,k).faces)
 const read=(id=0)=>Ball.view(state,state.ids.indexOf(id))
 function play(rev,k,...action){
  const step=state.step,id=state.ids[k]
  if(!Ball.move(state,rev,k,...action))return false
  memories.forEach((memory,guest)=>{
   if(step==='secret'||action[0]==='swap'){
    const [a,b]=state.pair
    if(id!==guest)memory[a]=memory[b]=null
    else if(action[0]==='real'||action[2])[memory[a],memory[b]]=[memory[b],memory[a]]
   }
   read(guest).faces.forEach((m,j)=>{if(m!==null)memory[j]=m})
  })
  return true
 }
 function auto(){
  const k=Ball.view(state,0).actor
  if(k<0)return play(state.rev,-1,'next')
  const id=state.ids[k]
  if((options?.humans??(testing?[]:[0])).includes(id))return false
  return play(state.rev,k,...decideGuest(read(id),memories[id],rng))
 }
 return {read,play,auto,setShow:value=>state.show=value,...testing?{state,memories}:{}}
}
function decideGuest(v,known,r){
 const {actor:k,step,m,legal,c,pool,n}=v
 const pick=list=>list[Math.floor(r()*list.length)]
 const best=(list,score)=>{
  const values=list.map(score)
  return pick(list.filter((_,j)=>values[j]===Math.max(...values)))
 }
 const swap=()=>['swap',pick(known.map((_,j)=>j).filter(j=>j!==k)),r()<.5]
 const value=x=>{
  if(x===5)return c[k]>=10?30:0
  if(x===2)return v.court
  if(x===9)return Math.max(...c)-c[k]
  if(x===11)return Math.max(0,10-c[k])
  if(x===12)return Ball.effect(c,0,x,k).a[k]-c[k]
  if(x===4&&Ball.rich(c).length===1&&Ball.rich(c)[0]===k)return 0
  return [2,3,0,2,2,0,1,2,2,0,1,0,0,1,2,3][x]
 }
 const risk=[.12,.32,.58][v.style]??.3
 if(m===13){
  const move=guestBrain.jesterMove(v,(j,role)=>known[j]===null?1/pool.length:+(known[j]===role),r)
  if(move)return move
 }
 switch(step){
 case 'open':return swap()
 case 'act':{
  if(v.banned)return known[k]===null?['peek']:swap()
  const own=known[k]
  if(own===13&&guestBrain.shouldPlayJester(v))return ['say',13]
  if(own===null&&pool.includes(13)&&!known.includes(13)&&guestBrain.shouldPlayJester(v)
    &&r()<guestBrain.params[v.style??1][4])return ['say',13]
  if(own!==null&&value(own)+c[k]>=13)return ['say',own]
  // Larger tables see fewer voluntary swaps. Preserve the known Jester's play rate.
  if(n>=6&&own!==13&&r()<.12+.01*(n-6))return swap()
  if(own!==null&&value(own)>0&&r()>risk*.5)return ['say',own]
  if(own===null&&r()<(1-risk)*.55)return ['peek']
  const options=pool.filter(x=>value(x)>0&&(!known.slice(0,n).includes(x)||x===6))
  if(!options.length||r()<.1)return swap()
  return ['say',r()<.25?pick(options):best(options,value)]
 }
 case 'respond':return [known[k]===m||known[k]===null&&(r()<1/n+risk*.2||value(m)+c[v.i]>=13&&c[k]>1)?'join':'pass']
 case 'target':case 'second':
  if(m===14)return [best(legal,j=>(known[j]===null?20:0)+c[j])]
  if(m===9&&Math.max(...c)===c[k])return [k]
  return [best(legal,j=>c[j]-(j===k?1:0))]
 case 'secret':return [m===10?value(v.faces[v.target])>value(v.faces[k])?'real':'fake':r()<.5?'real':'fake']
 case 'guess':return [known[k]??pick(pool.filter(x=>!known.includes(x)||x===6))]
 default:throw Error(step)
 }
}
if(typeof module!=='undefined')module.exports=festival
