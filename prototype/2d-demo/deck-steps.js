// Scenery around the two platform doors. Looking along the ramp keeps the
// player on the deck; only an explicit descent is forwarded to the exit.
const bil=(en,cn)=>en+'\n\n'+cn;
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const responses=new Map();
function add(commands,en,cn){
  for(const cmd of commands)responses.set(cmd,cn?bil(en,cn):en);
}
add(['wipe feet','wipe my feet','clean feet','擦脚','擦鞋底'],"Cleaning your foot wouldn't do anything useful.",'擦擦脚也没什么用。');
add(['examine feet','look at feet','查看双脚'],'You see nothing unusual on your foot.','脚上没什么异样。');
add(['look under deck','look under porch','看平台下面'],"You don't see anything unusual under the deck.",'平台下面没什么异样。');
add(['look behind deck','看平台后面'],"There's nothing behind the deck.",'平台后面什么也没有。');
add(['look under ramp','look down ramp','看斜坡下方','顺着斜坡看'],limited);
add(['enter ramp','进入坡道'],"That's impossible.",'那不可能。');
add(['stand on deck','站上平台'],"There's no point in doing that.",'这么做没有用处。');
for(const [id,name] of [['deck','平台'],['ground','地面'],['ramp','斜坡'],['right door','右门'],['left door','左门']])
  add(['wipe feet on '+id],"You can't wipe your foot on the "+id+'.','你没法在'+name+'上擦脚。');

export function parseDeckSteps(s,input){
  if(s.room!=='front_deck')return null;
  const t=input.replace(/\bthe /g,'')
    .replace(/^看(左门|右门)后(?:面)?$/,'看门后$1')
    .replace(/^看(左门|右门)(?:下面|底下)$/,'看门底$1');
  if(['jump off deck','walk down ramp','go down ramp','下坡','走下斜坡','从平台跳下'].includes(t))
    return {type:'direction',dir:'d'};
  let reply=responses.get(t);
  const english=/^(look behind|look under|knock on|touch|feel) (left|right) door$/.exec(t);
  const chinese=/^(看门后|看门底|敲|触摸)(左门|右门)$/.exec(t);
  if(english||chinese){
    const action=english?.[1]??({'看门后':'look behind','看门底':'look under','敲':'knock on','触摸':'touch'})[chinese[1]];
    const side=english?.[2]??(chinese[2]==='左门'?'left':'right');
    const cn=side==='left'?'左门':'右门',open=s.hasFlag('front_deck_'+side+'_door_open');
    if(action==='look behind')return {type:'simple',verb:'yard_inside',noun:side};
    if(action==='look under')reply=bil("You don't see anything unusual under the "+side+' door.',cn+'底下没什么异样。');
    else if(action==='knock on')reply=open?bil("It's already open.",'门已经开着了。'):bil("There's no answer.",'无人应门。');
    else reply=bil('Fiddling with the '+side+" door wouldn't do anything useful.",'摆弄'+cn+'也没什么用。');
  }
  return reply?{type:'simple',verb:'deck_detail',reply}:null;
}

const actions={
  'examine deck':[['deck-under','俯身看平台下方','look under deck'],['deck-ramp','望向缓坡','examine ramp']],
  'examine ramp':[['ramp-down-view','顺坡望去','look down ramp'],['ramp-under','查看坡底','look under ramp']],
  'look under deck':[['deck-behind','往后看','look behind deck']],
  'read right door':[['right-peek','透过门看','look through right door'],['deck-wipe','擦擦鞋底','wipe feet']],
};
for(const side of ['left','right']){
  actions['look through '+side+' door']=[
    [side+'-behind','往门后看','look behind '+side+' door'],
    [side+'-under','俯看门底','look under '+side+' door'],
    [side+'-knock','敲门','knock on '+side+' door']
  ];
}
export function deckChoices(s,input){
  if(s.room!=='front_deck'||s.dead)return [];
  const key=input==='examine right door'?'read right door':input;
  return (actions[key]??[]).map(([id,label,command])=>({id,label,command}));
}

const details=new Map([
  ['look under deck',[134,201,86,58]],['look behind deck',[166,8,86,55]],
  ['examine ramp',[218,82,169,87]],['look down ramp',[289,100,132,78]],
  ['look under ramp',[235,116,98,64]]
]);
export function drawRampDetail(ctx,plate,input,playerX,portrait){
  const crop=details.get(input);
  if(!crop||!plate?.naturalWidth)return;
  const [sx,sy,sw,sh]=crop,w=portrait?202:175,h=w*sh/sw;
  const x=playerX<240?459-w:24,y=portrait?19:14;
  ctx.save();
  ctx.fillStyle='#251c18';ctx.fillRect(x-2,y-2,w+4,h+4);
  ctx.strokeStyle='#b79b71';ctx.lineWidth=.75;ctx.strokeRect(x-1,y-1,w+2,h+2);
  ctx.drawImage(plate,sx*plate.naturalWidth/480,sy*plate.naturalHeight/288,
    sw*plate.naturalWidth/480,sh*plate.naturalHeight/288,x,y,w,h);
  ctx.restore();
}

// Two short scrapes with opposite feet. Reverse the gait at the toe of
// each stroke without advancing the travel phase or moving the footprint.
export function wipePose(age){
  if(age<0||age>=.96)return null;
  const u=age/.96,weight=Math.sin(Math.PI*(u*2%1));
  return {moving:true,action:'walk',blend:.86*weight,walk:Math.sin(2*Math.PI*u)*1.65};
}
