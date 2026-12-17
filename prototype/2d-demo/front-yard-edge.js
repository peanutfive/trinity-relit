// The deck is above the observer here. The same ramp commands from its
// upper end have different results and live in deck-steps.js.
const details=new Map();
const detail=(aliases,en,cn)=>{
  for(const input of aliases)details.set(input,en+'\n\n'+cn);
};
detail(['look under deck','看平台下面'],"You don't see anything unusual under the deck.",'平台下面没什么异样。');
detail(['look up ramp','顺坡往上看'],"Little can be seen from where you're standing.",'从你站的地方看不清多少。');
detail(['touch ramp','摸摸坡道'],"Fiddling with the ramp wouldn't do anything useful.",'摆弄坡道也没什么用。');
detail(['stand on ramp','jump on ramp','站上坡道'],"There's no point in doing that.",'这么做没有用处。');
detail(['smell water','闻池水'],'It smells just like a reservoir.','闻起来就是蓄水池的气味。');
detail(['look behind house','看房屋后面'],"There's nothing behind the ranch house.",'牧场房屋后面什么也没有。');
detail(['look behind wall','看石墙后面'],"There's nothing behind the stone wall.",'石墙后面什么也没有。');

export function parseYardEdge(s,input){
  if(s.room!=='front_yard')return null;
  const t=input.replace(/\bthe /g,'');
  if(['look under ramp','look down ramp','看坡底','看坡道下面'].includes(t))
    return {type:'simple',verb:'yard_bottom',noun:'ramp'};
  if(['look under reservoir','look behind reservoir','往水里看','看池壁后面'].includes(t))
    return {type:'simple',verb:'yard_examine',noun:'water'};
  const reply=details.get(t);
  return reply?{type:'simple',verb:'yard_detail',noun:'surroundings',reply}:null;
}

const choices={
  'examine ramp':[['slope-up-view','顺坡往上看','look up ramp'],['slope-under','俯看坡底','look under ramp']],
  'examine deck':[['yard-deck-under','看平台下方','look under deck']],
  'examine reservoir':[['yard-look-in','往池里看','look in reservoir']],
  'look in reservoir':[['yard-water','细看水面','examine water']],
  'examine water':[['yard-water-listen','静听水声','listen to water']],
  'examine house':[['yard-house-behind','往屋后看','look behind house']],
};
export function yardEdgeChoices(s,input){
  if(s.room!=='front_yard'||s.dead)return [];
  return (choices[input]??[]).map(([id,label,command])=>({id,label,command}));
}

// Near the southeast trail the dialogue must clear the actor's feet. Keep
// the inset below it and out of the companion's path at the base of the ramp.
const pool=new Map([
  ['examine reservoir',[308,41,171,123]],['look in reservoir',[321,55,130,91]],
  ['examine water',[324,91,106,72]],['listen to water',[332,99,112,76]],
  ['touch water',[322,127,120,84]],['climb reservoir',[315,124,110,80]]
]);
const slope=new Map([
  ['examine ramp',[84,82,109,64]],['look up ramp',[35,68,126,67]],
  ['look under ramp',[96,99,76,45]],['examine deck',[28,67,99,70]],
  ['look under deck',[48,93,75,45]]
]);
export function atYardPool(input){return pool.has(input);}

// On the painted ramp the centre line rises about one board for every
// five across. Only guide horizontal input that is already on the boards.
export function yardRampSlope(x,y,dx){
  const centre=108+(x-118)*.225;
  if(!dx||x<105||x>186||Math.abs(y-centre)>9)return 0;
  return dx*.225+Math.max(-.29,Math.min(.29,(centre-y)*.13));
}

export function tiptoe(age){
  if(age<0)return 0;
  const rise=Math.min(1,age/.45),ease=rise*rise*(3-2*rise);
  return ease*(1-Math.min(1,Math.max(0,(age-1.25)/.42)));
}

function reflections(c,t){
  // Short broken strokes remain above the real painted waterline.
  c.save();c.beginPath();
  c.moveTo(344,91);c.lineTo(370,67);c.lineTo(475,56);c.lineTo(475,183);
  c.lineTo(400,181);c.lineTo(344,156);c.closePath();c.clip();
  c.fillStyle='#f6d59e';
  for(let i=0;i<24;i++){
    const phase=t*(.85+i%4*.15)+i*2.7;
    const x=345+(i*29)%65+Math.sin(phase),y=75+(i*41)%88;
    c.globalAlpha=.23*(1+Math.cos(phase));
    c.fillRect(x,y,2+Math.sin(phase),.48);
  }
  c.restore();
}
export function drawYardDetail(c,plate,input,age,effects){
  const water=pool.has(input),crop=pool.get(input)??slope.get(input);
  if(!crop||!plate?.naturalWidth)return;
  const [sx,sy,sw,sh]=crop,w=water?150:169,h=w*sh/sw;
  const x=water?19:286,y=water?268-h:16;
  c.save();
  c.fillStyle='#251c18';c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle='#b79b71';c.lineWidth=.75;c.strokeRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(w/sw,h/sh);
  c.translate(-sx,-sy+(input==='examine water'&&effects?tiptoe(age)*5:0));
  c.drawImage(plate,0,0,480,288);
  if(water&&effects)reflections(c,age);
  c.restore();
}
