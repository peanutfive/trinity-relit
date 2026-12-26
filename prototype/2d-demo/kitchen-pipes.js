import {nextEmptySearch} from './ranch-story.js';
import {takingOffWatch} from './local-watch.js';

// The painted openings share the same stove pipes. Only a loose object
// accepted by the opening can slip back down onto the floor.
const bil=(en,cn)=>en+'\n\n'+cn;
const lip=[139,77];
const items=[
  ['watch','wristwatch','手表',true],['shroud','burial shroud','裹尸布',false],
  ['bandage','bandage','绷带',true],['knife','steak knife','牛排刀',true],
  ['screwdriver','screwdriver','螺丝刀',true],['splinter','splinter','木片',false],
  ['cage','birdcage','鸟笼',false],['spade','spade','铲子',false]
];
const responses={
  inside:bil('You see nothing unusual in the stove pipes.','炉管里没有什么特别的东西。'),
  search:bil('You see nothing unusual inside the stove pipes.','炉管里面没什么异样。'),
  under:bil("You don't see anything unusual under the stove pipes.",'炉管下面没什么异样。'),
  behind:bil("There's nothing behind the stove pipes.",'炉管后面什么也没有。'),
  touch:bil("Fiddling with the stove pipes wouldn't do anything useful.",'摆弄炉管也没什么用。'),
  fixed:bil('The stove pipes are firmly attached to the wall.','墙上的那截炉管固定得很牢，拆不下来。'),
  listen:bil('At the moment, the stove pipes are silent.','此刻，炉管里没有动静。'),
  smell:bil('It smells just like stove pipes.','闻起来就是炉管的气味。'),
  enter:bil("That's impossible.",'那不可能。'),
  read:bil('How can you read stove pipes?','炉管怎么读呢？'),
  knock:bil("There's no point in doing that.",'这么做没有用处。'),
  narrow:bil('The stove pipes are too narrow.','炉管太窄了。'),
  pocket:bil("You'll have to take it out of your pocket first.",'你得先把它从口袋里拿出来。'),
  top:bil("There's no good surface on the stove pipes.",'炉管上没有放得稳的地方。'),
};
const observations=new Map([
  ...['examine','look in','look inside','look through','look over','查看','观察','看进'].map(v=>[v,'inside']),
  ...['take','move','pull','push','open','close','试着取下','拿起','拉','推'].map(v=>[v,'fixed']),
  ['look behind','behind'],['查看后方','behind'],['look under','under'],['查看下方','under'],
  ['listen to','listen'],['倾听','listen'],['smell','smell'],['闻','smell'],['knock on','knock'],
  ['search','search'],['搜寻','search'],['touch','touch'],['触摸','touch'],['enter','enter'],['read','read']
]);
export function pipeCommand(s,id){
  if(!id||s.room!=='kitchen'||!s.has(id))return null;
  const item=items.find(([key])=>key===id);
  return item?'put '+item[1]+' in stove pipes':null;
}

export function parseKitchenPipes(s,input){
  if(s.room!=='kitchen')return null;
  const t=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  const cmd=(action,id)=>({type:'simple',verb:'pipe_action',action,noun:id||'stove pipes'});
  if(t==='examine stove')return cmd('implicit');
  if(t==='看炉管下面')return cmd('under');
  if(t==='看炉管后面')return cmd('behind');
  const put=/^put (.+) (in|into|on) (?:stove )?pipes?$/.exec(t)||/^把(.+)(放进|塞进|放在)炉管上?$/.exec(t);
  if(put){
    const item=items.find(row=>row.slice(0,3).includes(put[1]));
    if(!item)return null;
    const [id,en,cn,slides]=item;
    if(!s.has(id))return {type:'simple',verb:'pipe_missing',reply:s.inRoom(id)||s.itemAt(id)==='cupboard'
      ?bil("You're not holding a "+en+".",'你手里没有'+cn+'。'):bil("You're not holding that.",'你没拿着那件东西。')};
    if(s.inPocket(id))return cmd('pocket');
    if(put[2]==='on'||put[2]==='放在')return cmd('top',id);
    return cmd(slides?'slide':'narrow',id);
  }
  const match=/^(.+?) (?:stove )?pipes?$/.exec(t)||/^(.+?)炉管$/.exec(t);
  const action=observations.get(match?.[1]);
  return action?cmd(action):null;
}
export function handleKitchenPipes(s,e,cmd){
  if(cmd.verb!=='pipe_action')return false;
  if(s.wearing(cmd.noun)){
    const [,en]=items.find(row=>row[0]===cmd.noun);
    const remove={shroud:'先脱下裹尸布。',bandage:'先解下头上的绷带。'};
    s.take(cmd.noun);
    e.print(cmd.noun==='watch'?takingOffWatch:bil('[taking off the '+en+' first]','['+remove[cmd.noun]+']'));
  }
  if(cmd.action==='slide'){
    const [id,en,cn]=items.find(row=>row[0]===cmd.noun);
    s.drop(id);
    e.print(bil('The '+en+' slides off the stove pipes and lands at your feet.',cn+'从炉管上滑下来，落在你脚边。'));
  }else if(['implicit','inside','search','under'].includes(cmd.action)){
    const word=nextEmptySearch(s,3);
    const line=cmd.action==='implicit'?bil('[the stove pipes] You see nothing unusual in the stove pipes.','[炉管] 炉管里没有什么特别的东西。'):responses[cmd.action];
    e.print(line.replace('unusual',word));
  }else e.print(responses[cmd.action]);
  return true;
}
export function pipeChoices(s,input){
  if(s.room!=='kitchen'||s.dead||input!=='examine stove pipes')return [];
  return [
    {id:'pipes-listen',label:'贴近听听',command:'listen to stove pipes'},
    {id:'pipes-under',label:'俯看下方',command:'look under stove pipes'},
    {id:'pipes-behind',label:'往后看',command:'look behind stove pipes'}
  ];
}

// The floor position is committed once. Save/reload and reduced motion
// always show that same resting point, independent of the visual flight.
export function pipeFall(before,s,input,clock){
  if(before.room!=='kitchen'||s.room!=='kitchen'||s.dead||!/^put .+ in stove pipes$/.test(input))return null;
  const id=items.find(([key,,,slides])=>slides&&['worn','inventory'].includes(before.itemLoc[key])&&s.inRoom(key))?.[0];
  if(!id)return null;
  // The watch and companion gifts also have their own saved pointer targets.
  if(id==='bandage'||id==='watch'){
    for(const axis of ['x','y'])s.setCnt(id+'_floor_'+axis+'_kitchen',s.cnt('ranch_floor_kitchen_'+id+'_'+axis));
  }
  return {id,start:clock};
}
export function slidePose(fall,object,clock){
  if(!fall||!object||fall.id!==object.itemId)return null;
  const cloth=fall.id==='bandage',t=(clock-fall.start)/(cloth?.81:.62);
  if(t<0||t>=1)return null;
  const [x,y]=lip,d=object.x-x,h=object.y-y;
  const u=Math.max(0,(t-.2)/.8),f=cloth?u:Math.min(1,u/.8);
  const drop=f*f,bounce=!cloth&&u>.8?2.5*Math.sin((u-.8)*Math.PI*5):0;
  return {
    x:x-7*Math.max(0,1-t/.2)+d*u+(cloth?Math.sin(u*2*Math.PI)*2:0),
    y:y+h*drop-bounce,angle:Math.sin(Math.PI*t)*(cloth?.45:1.5),
    groundY:y+h*u,
  };
}

export function drawSlidingItem(c,object,pose,draw,state,time){
  c.save();
  c.fillStyle='rgba(31,19,11,.33)';
  c.beginPath();c.ellipse(pose.x,Math.max(89,pose.groundY),6,1.7,0,0,Math.PI*2);c.fill();
  c.translate(pose.x,pose.y);c.rotate(pose.angle);
  draw(c,{...object,x:0,y:0,drawAt:[0,0],visualOptions:{falling:true}},state,time);
  c.restore();
}

const details=new Map([
  ['examine stove pipes',[70,20,86,78]],
  ['listen to stove pipes',[79,25,53,58]],
  ['look under stove pipes',[94,54,62,46]],
  ['look behind stove pipes',[69,22,58,59]]
]);
export function drawPipeDetail(c,plate,input,portrait){
  const crop=details.get(input);
  if(!crop||!plate?.naturalWidth)return;
  const [sx,sy,sw,sh]=crop,scale=Math.min(136/sw,(portrait?155:121)/sh);
  const w=sw*scale,h=sh*scale,x=454-w,y=portrait?16:12;
  c.save();
  c.fillStyle='#251c18';c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle='#b79b71';c.lineWidth=.75;c.strokeRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(scale,scale);c.translate(-sx,-sy);
  c.drawImage(plate,0,0,480,288);
  c.restore();
}
