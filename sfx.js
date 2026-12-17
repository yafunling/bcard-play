'use strict'
// Original one-shots. The same PCM renderer drives the game and the audition reel.
const SFX=(()=>{
 const rate=32000
 const durations={overture:2.6,curtainCall:2.25,bluffKing:1.85,lift:.34,shuffle:.23,land:.35,peek:.42,coin:.67,declare:.65,
  yourResponse:1.08,yourTurn:1.12,heartbeat:.64,challenge:1.25,success:1.18,fail:.76,crow:.42,reveal:1.05,penalty:.62,
  win:2.58,draw:1.15,ready:.22,tick:.62,last:.84,timeout:.86,gavel:.65,verdict:1.8,danger:.72,
  kingCall:.8,kingAward:1.42,queenCall:.92,queenAward:1.44,thiefCall:.8,thiefAward:1.16,
  magicCall:.97,magicAward:1.32,jokerCall:.81,jokerAward:1.56,
  beggarCall:.88,beggarAward:1.42,witchCall:.93,witchAward:1.51,
  jesterCall:.89,jesterAward:1.42,widowCall:.99,widowAward:1.58,
  beggarFinale:4.22,witchFinale:4.22,jesterFinale:4.22,widowFinale:4.22}
 // Short calls leave space for the spoken name, awards and finales resolve the motif.
 const signatures={
  patron:[294,370,440,587,740,'gold'],
  master:[196,294,330,392,587,'drum'],
  farmer:[392,494,587,494,784,'pure'],
  princess:[523,784,988,1175,1568,'gold'],
  puppet:[440,330,523,392,659,'brass'],
  spy:[247,262,370,330,494,'pure']
 }
 for(const key of Object.keys(signatures)){
  durations[key+'Call']=.94;durations[key+'Award']=1.62;durations[key+'Finale']=4.22
 }
 function render(name,intensity=0){
  const out=new Float32Array(Math.ceil(rate*durations[name]))
  let seed=14731
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
  const sin=Math.sin,tau=Math.PI*2
  function layer(start,len,amp,attack,decay,wave){
   const offset=Math.round(start*rate),n=Math.min(Math.floor(len*rate),out.length-offset)
   for(let j=0;j<n;j++){
    const t=j/rate,p=j/n
    const env=Math.min(1,t/attack,(1-p)*8)*Math.exp(-decay*p)
    out[j+offset]+=amp*wave(t,p)*env
   }
  }
  function pitch(start,len,hz,end,amp,shape='pure',attack=.003,decay=4){
   let phase=0
   layer(start,len,amp,attack,decay,(t,p)=>{
    phase+=tau*(end+(hz-end)*Math.exp(-8*p))/rate
    if(shape==='drum')return sin(phase)+.39*sin(phase*2.02)+.21*sin(phase*3.01)
    if(shape==='brass')return Math.tanh(1.5*sin(phase)+.78*sin(2*phase)+.48*sin(3*phase)+.22*sin(4*phase))
    if(shape==='gold')return sin(phase)+.43*sin(phase*2.69)+.19*sin(phase*4.21)
    return sin(phase)
   })
  }
  function rush(start,len,amp,rise=.2,cut=.42){
   let low=0,slow=0
   layer(start,len,amp,len*rise,1.9,(t,p)=>{
    low+=(noise()-low)*cut
    slow+=(low-slow)*.065
    return low-slow
   })
  }
  function impact(t,amount=1,base=56){
   pitch(t,.82,base*3.7,base,.76*amount,'drum',.002,5)
   pitch(t,.46,295,base*1.94,.31*amount,'drum',.001,5)
   rush(t,.16,.58*amount,.018,.8)
   rush(t,.55,.34*amount,.025,.18)
  }
  function chord(t,notes,len,vol){
   notes.forEach((f,i)=>pitch(t+i*.009,len,f*.977,f,vol,'brass',.028,1.9))
  }
  function chime(t,f,vol){pitch(t,.53,f,f,vol,'gold',.0015,5)}
  const key=name.replace(/(Call|Award|Finale)$/,'')
  const motif=signatures[key]
  if(motif){
   const call=name.endsWith('Call'),final=name.endsWith('Finale')
   const shape=motif[5],level=call?.095:.17
   const phrase=(t,step,scale)=>{
    for(let j=0;j<(call?3:5);j++){
     const f=motif[j]*scale,at=t+j*step
     pitch(at,.47,key==='spy'?f*1.45:f*.99,f,level,shape,.009,3.4)
     if(key==='patron')chime(at+.045,f*3,level*.57)
     if(key==='master')pitch(at,.4,172,86,level,'drum')
     if(key==='farmer')pitch(at,.35,f*1.96,f*2,level*.39,'pure',.055,2)
     if(key==='princess')chime(at+.082,f*1.5,level*.37)
     if(key==='puppet')pitch(at+.075,.11,510,190,level,'drum')
     if(key==='spy')rush(at,.145,level,.32,.45)
    }
   }
   phrase(.03,call?.17:final?.21:.135,1)
   if(!call){
    if(final){impact(0,.42,65);phrase(1.19,.128,1.5);phrase(2.04,.15,1);rush(2.46,.8,.36,.5,.66)}
    const f=motif[0]/(motif[0]>360?2:1),t=final?2.8:.74
    chord(t,[f/2,f,f*1.25,f*1.5],final?1.38:.82,final?.16:.092)
    chime(t+.1,f*4,.16)
   }
  }
  switch(name){
   case 'yourResponse':
    rush(0,.22,.25,.65,.5)
    for(const t of [.06,.24])pitch(t,.23,330,105,.36,'drum')
    chime(.06,880,.24)
    chime(.24,659.25,.23)
    chime(.41,1174.66,.28)
    pitch(.41,.63,554,587.33,.17,'brass',.018,4)
    break
   case 'yourTurn':
    pitch(0,.25,260,94,.28,'drum')
    rush(0,.23,.18,.2,.45)
    chime(.02,659.25,.22)
    chime(.16,880,.24)
    chime(.34,1318.51,.20)
    pitch(.34,.72,659.25,659.25,.15,'pure',.01,3)
    break
   case 'heartbeat':
    for(const [t,f,v] of [[0,64,.39],[.205,79,.25]]){
     pitch(t,.36,f*2,f,v,'drum',.012,5)
     pitch(t,.19,215,f*2,.24*v,'pure',.009,4)
     rush(t,.14,.16,.08,.1)
    }
    break
   case 'bluffKing':{
    // A falling whistle, a springy landing and a deliberately sour fanfare.
    layer(0,.39,.28,.04,.4,(t,p)=>sin(tau*t*(1190-488*p)))
    let phase=0
    layer(.37,.68,.56,.006,3.4,(t,p)=>{
     phase+=tau*(195+135*sin(tau*8*t)*Math.exp(-4*p))/rate
     return sin(phase)+.34*sin(phase*2)
    })
    pitch(.37,.17,320,79,.53,'drum')
    for(const [t,f] of [[.75,392],[.92,466],[1.1,554]]){
     pitch(t,.16,f*.88,f,.28,'brass',.014,1.8)
    }
    pitch(1.28,.55,415,232,.32,'brass',.025,2.2)
    pitch(1.28,.55,419,224,.22,'brass',.025,2.2)
    break
   }
   case 'curtainCall':
    rush(0,1.48,.38,.5,.22)
    chord(0,[196,293.66,392,493.88],.63,.16)
    chord(.46,[146.83,220,369.99,440],.72,.19)
    for(const t of [.83,1.03,1.19,1.31])
     pitch(t,.28,176,73,.32,'drum')
    impact(1.44,.91,49)
    chord(1.44,[98,196,246.94,293.66,392],.8,.2)
    chime(1.47,784,.12)
    chime(1.58,1175,.08)
    break
   case 'overture':
    impact(0,1,49)
    rush(.08,1.35,.44,.52,.24)
    for(const [t,f] of [[0,196],[.24,293.66],[.42,392]]){
     pitch(t,.34,f*.97,f,.28,'brass',.018,1.3)
     pitch(t,.36,165,73,.4,'drum')
    }
    chord(.62,[146.83,220,293.66,440],.65,.19)
    impact(.62,.76,55)
    rush(.76,.65,.35,.88,.58)
    impact(1.31,1.14,49)
    chord(1.31,[98,196,293.66,392,493.88],1.26,.2)
    rush(1.31,1.15,.35,.01,.85)
    ;[784,988,1175,1568].forEach((f,i)=>chime(1.33+.085*i,f,.1))
    break
   case 'danger':
    for(const t of [.04,.26]){
     pitch(t,.36,168,57,.46,'drum',.004,4.6)
     pitch(t,.22,622,466,.155,'brass',.012,3)
    }
    break
   case 'verdict':{
    const power=intensity/(intensity+5)
    impact(0,.34+.68*power,100-56*power)
    pitch(0,.22,760,455,.29+.18*power,'drum',.001,6)
    pitch(.055,.38,420,225,.14,'drum')
    if(!intensity)break
    const count=2+Math.round(10*power)
    for(let j=0;j<count;j++)chime(.105+j*.067,[587,740,880,1175,1480,1760][j%6],.07+.115*power)
    if(intensity>=4){impact(.245,.62*power,55);chord(.26,[147,220,294],.62+.6*power,.16*power)}
    if(intensity>=8){impact(.49,.82*power,48);rush(.49,1.12,.36*power,.02,.6);chord(.57,[370,440,587],1.12,.13*power)}
    break
   }
   case 'kingCall':
    impact(0,.47,64);chord(.02,[147,220],.5,.12)
    pitch(.19,.48,280,294,.11,'brass');break
   case 'kingAward':
    impact(0,.72,66);impact(.34,.57,73)
    ;[294,370,440].forEach((f,j)=>pitch(j*.145,.36,f*.95,f,.23,'brass',.017,2.6))
    chord(.49,[147,220,294,370,587],.89,.13);break
   case 'queenCall':
    ;[659,831,988,1319].forEach((f,j)=>chime(.071*j,f,.092))
    rush(.04,.65,.15,.42,.6);break
   case 'queenAward':
    ;[392,494,587,784,988,1175,1568,1976,2349].forEach((f,j)=>chime(.083*j,f,.19-j*.008))
    chord(.47,[196,294,392],.92,.104);break
   case 'thiefCall':
    rush(0,.24,.43,.45,.4);rush(.21,.18,.28,.35,.7)
    pitch(.09,.31,236,116,.16,'drum');pitch(.3,.29,178,88,.13,'drum');break
   case 'thiefAward':
    for(const t of [0,.27]){rush(t,.23,.43,.36,.74);chime(t+.1,1397,.16);chime(t+.14,1760,.13)}
    impact(.52,.55,92);break
   case 'magicCall':
    pitch(0,.62,246,970,.105,'pure',.025,2.8)
    ;[1175,1568,1976].forEach((f,j)=>chime(.2+j*.076,f,.072));break
   case 'magicAward':
    rush(0,.6,.5,.65,.39);pitch(0,.59,1860,294,.14)
    impact(.38,.57,84)
    ;[587,740,880,1175,1480,1760].forEach((f,j)=>chime(.38+.057*j,f,.154));break
   case 'jokerCall':
    ;[392,466,349].forEach((f,j)=>pitch(j*.14,.27,f*1.2,f,.14,'brass',.006,3))
    chime(.32,1760,.07);break
   case 'jokerAward':
    ;[330,277,330,392,554,659].forEach((f,j)=>pitch(j*.117,.31,f*.86,f,.19,'brass',.008,2.3))
    impact(.7,.85,55);chord(.71,[165,247,330,494],.78,.15)
    chime(.78,1318,.17);break
   case 'gavel':
    impact(0,.62,92)
    pitch(0,.19,760,455,.38,'drum',.001,6)
    pitch(.052,.27,420,225,.17,'drum');break
   case 'tick':case 'last':{
    const final=name==='last',a=final ? .85:.42+intensity*.08
    pitch(0,.32,178,66,.68*a,'drum')
    pitch(.16,.32,139,56,.4*a,'drum')
    rush(0,.06,.26,.04,.87)
    chime(0,final?1047:784,.12*a)
    if(final){chime(.16,1319,.11);rush(.25,.53,.18,.7,.35)}
    break
   }
   case 'timeout':impact(0,.67);chord(0,[147,220],.68,.15);break
   case 'challenge':
    rush(0,.29,.78,.78,.6);pitch(0,.25,125,740,.16)
    impact(.21,1.12,53);chord(.21,[146.83,220,293.66],.88,.23)
    chime(.22,1175,.17);rush(.22,.74,.37,.04,.78);break
   case 'success':
    impact(0,.72,65)
    ;[440,554.37,659.25,880].forEach((f,i)=>chime(i*.085,f,.2))
    chord(.26,[220,329.63,440],.78,.17);break
   case 'reveal':
    rush(0,.22,.56,.7,.7);impact(.14,.87,61)
    ;[587,880,1175].forEach((f,i)=>chime(.15+i*.037,f,.18));break
   case 'beggarCall':
    for(const t of [0,.19]){
     pitch(t,.24,410,205,.18,'drum',.002,6)
     rush(t,.065,.17,.025,.53)
    }
    pitch(.34,.44,366,555,.096,'pure',.04,2.5);break
   case 'beggarAward':
    ;[784,988,1175].forEach((f,j)=>{
     const t=.24+j*.2
     pitch(t,.23,342,171,.2,'drum')
     chime(t+.015,f,.17);chime(t+.068,f*1.5,.085)
    })
    chord(.78,[196,294,392],.61,.097);break
   case 'witchCall':
    rush(0,.79,.21,.48,.24)
    ;[220,330,494,740].forEach((f,j)=>pitch(.13*j,.24,f*.4,f,.135,'pure',.021,3))
    chime(.39,988,.076);break
   case 'witchAward':
    for(const t of [.06,.45]){
     pitch(t,.67,196,1047,.134,'pure',.038,2.5)
     pitch(t,.67,1175,247,.134,'pure',.038,2.5)
     rush(t,.55,.36,.47,.42)
    }
    ;[659,988,1319].forEach((f,j)=>chime(.81+j*.068,f,.15));break
   case 'jesterCall':
    ;[523,784,659].forEach((f,j)=>{
     pitch(j*.123,.21,f*.92,f,.114,'brass',.01,3)
     chime(j*.123+.04,f*2,.067)
    });break
   case 'jesterAward':
    chime(.02,1568,.16)
    for(const t of [.22,.54]){
     rush(t,.15,.58,.15,.75);rush(t+.073,.14,.34,.16,.53)
     pitch(t+.09,.2,480,155,.18,'drum')
    }
    chime(.76,1175,.15);chime(.85,1760,.13);break
   case 'widowCall':
    pitch(0,.95,294,294,.116,'gold',.006,3)
    ;[880,740,587].forEach((f,j)=>pitch(.12+j*.155,.51,f*1.014,f,.1,'pure',.019,3));break
   case 'widowAward':
    impact(.04,.38,95)
    ;[294,370,440,587,740,880,1175,1480,1760,2349].forEach((f,j)=>chime(.12+j*.082,f,.13-j*.005))
    chord(.83,[147,220,294,370],.72,.12);break
   case 'beggarFinale':
    // A wooden bowl, followed by a cascade of coins and bright horns.
    impact(0,.55,82)
    ;[294,370,440,587].forEach((f,i)=>pitch(.08+i*.16,.45,f*1.2,f,.24,'drum'))
    for(let i=0;i<12;i++){
     const t=1.11+i*.205
     chime(t,[1175,1480,1760,2217][i%4],.16)
     pitch(t,.15,406,196,.12,'drum')
    }
    chord(.8,[196,294,392],1.55,.16)
    chord(1.96,[220,330,440],1.1,.16)
    chord(2.8,[147,294,370,440,587],1.38,.18);break
   case 'witchFinale':
    // Two glissandi trade places over the bubbling potion.
    rush(0,1.7,.43,.46,.32)
    pitch(0,1.5,1175,147,.15,'pure',.16,2)
    pitch(.1,1.5,147,1175,.12,'pure',.32,2)
    for(let i=0;i<15;i++){
     const f=[294,440,587,740,880][i%5]
     pitch(.4+i*.17,.19,f*.61,f,.21,'pure',.012,3)
    }
    ;[440,587,880,1175,1480,1760].forEach((f,i)=>chime(2.1+i*.13,f,.17))
    chord(2.76,[147,220,294,370],1.4,.16);rush(2.5,.7,.3,.4,.6);break
   case 'jesterFinale':
    // Syncopated card flicks, alternating bells and a tumbling drum roll.
    ;[587,740,880,1175,880,740,587,880,1175].forEach((f,i)=>{
     const t=.1+i*.32
     rush(t,.16,.42,.15,.74)
     pitch(t,.23,f*.77,f,.19,'brass',.012,3)
     chime(t+.11,f*2,.12)
     pitch(t,.22,196,98,.22,'drum')
    })
    for(let i=0;i<10;i++)rush(2.55+i*.047,.091,.24+i*.02,.08,.7)
    impact(3,.68,65);chord(3,[196,294,392,494,587],1.2,.18);break
   case 'widowFinale':
    // A low bell, two sweeping harp arpeggios and a resolving chord.
    pitch(0,2.4,220,220,.26,'gold',.012,3)
    ;[220,277,330,440,554,659,880,1109,294,370,440,587,740,880,1175,1480].forEach((f,i)=>{
     const t=.12+i*.175
     pitch(t,.91,f*1.01,f,.2,'pure',.008,3.4)
     chime(t,f*2,.065)
    })
    rush(.18,2,.22,.56,.23)
    chord(2.65,[147,220,294,370,440],1.53,.16);chime(3.12,1175,.19);break
   case 'win':
    rush(0,.58,.65,.58,.75)
    ;[0,.18,.36,.72,1.08].forEach((t,i)=>{
     const f=[293.66,369.99,440,587.33,739.99][i]
     pitch(t,.48,f*.98,f,.23,'brass',.013,2.6)
     if(i!==1)impact(t,i===4?1:.54,55)
    })
    chord(1.08,[146.83,220,293.66,369.99,440],1.43,.17)
    ;[587,740,880,1175,1480,1760].forEach((f,i)=>chime(1.08+i*.092,f,.14))
    rush(1.08,1.2,.46,.015,.82);break
   case 'penalty':impact(0,.67,72);pitch(.05,.46,440,110,.14,'brass');break
   case 'declare':impact(0,.49,84);chime(.032,587,.13);break
   case 'draw':case 'fail':
    ;[349,294,220].forEach((f,i)=>pitch(i*.15,.37,f,f*.91,.135,'brass',.016,2.6));break
   case 'crow':pitch(0,.29,530,240,.13,'brass',.025,2);rush(0,.28,.28,.08,.38);break
   case 'coin':case 'ready':
    ;[1319,1760,2217].forEach((f,i)=>chime(.078*i,f,.125));rush(0,.09,.19,.05,.64);break
   case 'land':pitch(0,.24,260,105,.32,'drum');rush(0,.18,.28,.04,.65);break
   case 'lift':case 'shuffle':case 'peek':
    rush(0,.18,.4,.32,.55);rush(.072,.14,.27,.26,.74)
    if(name==='peek')chime(.08,988,.09)
    break
  }
  const channels=[out.slice(),out.slice()]
  for(const [k,data] of channels.entries()){
   const d=Math.round(rate*(k ? .071:.053))
   for(let i=d;i<data.length;i++)data[i]+=.23*data[i-d]
   for(let i=0;i<data.length;i++)data[i]=.72*Math.tanh(data[i])*Math.min(1,(data.length-i)/320)
  }
  return channels
 }
 let ctx,bus,enabled=true
 const bank=new Map(),playing=new Set()
 function unlock(forVoice=false){
  if((!enabled&&!forVoice)||!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   bus=ctx.createDynamicsCompressor()
   bus.threshold.value=-10;bus.knee.value=6;bus.ratio.value=5
   bus.attack.value=.003;bus.release.value=.14
   bus.connect(ctx.destination)
  }
  if(ctx.state==='suspended')ctx.resume()
  return ctx
 }
 function play(name,intensity=0){
  if(!enabled||!name||document.hidden)return
  unlock()
  if(!ctx||ctx.state==='closed')return
  const id=name+intensity
  if(!bank.has(id)){
   const channels=render(name,intensity),buf=ctx.createBuffer(2,channels[0].length,rate)
   channels.forEach((samples,i)=>buf.copyToChannel(samples,i))
   bank.set(id,buf)
  }
  const source=ctx.createBufferSource()
  source.buffer=bank.get(id);source.connect(bus)
  source.onended=()=>playing.delete(source)
  playing.add(source);source.start()
  if(name.endsWith('Finale')||['overture','curtainCall','bluffKing','yourTurn','yourResponse','challenge','success','win','reveal','timeout','last','penalty','danger'].includes(name))
   document.dispatchEvent(new CustomEvent('music-dip',{detail:durations[name]*1000}))
 }
 function stop(){for(const src of playing)src.stop();playing.clear()}
 function toggle(){enabled=!enabled;if(enabled)play('ready');else stop();return enabled}
 return {play,stop,unlock,toggle,render,rate,durations}
})()
if(typeof module!=='undefined')module.exports=SFX
