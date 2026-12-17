'use strict'
const Portraits=(()=>{
function mood({c,end},last,k){
 if(end?.[0].length)return end[0].includes(k)?'win':'lose'
 return c[k]>last[k]?'happy':c[k]<last[k]?'hurt':null
}
const titles={calm:'平靜',happy:'開心',hurt:'沮喪',relief:'得意',worry:'緊張',surprise:'驚訝',win:'歡呼',lose:'失落',draw:'錯愕',object:'不服氣',awkward:'尷尬'}
// Columns follow Ball.names. Rows are the six painted expressions.
const rows={calm:0,happy:1,win:1,hurt:2,lose:2,object:3,relief:4,awkward:5,worry:5,surprise:5,draw:5}
function draw(k,state,name,react){
 const title=name+' · '+titles[state]
 const position=k>=4?(rows[state]%3*50)+'% '+(k>=6?(Math.floor(rows[state]/3)+2*(k-6))*100/3:Math.floor(rows[state]/3)*100)+'%':(k*100/3)+'% '+(rows[state]*20)+'%'
 return '<div class="portrait '+state+(react?' react':'')+'" data-mood="'+state+'" role="img" aria-label="'+title+'" title="'+title+'">'+
  '<span class="player-art seat-art-'+k+'" style="background-position:'+position+'"></span></div>'
}
return {mood,draw}
})()
if(typeof module!=='undefined')module.exports=Portraits
