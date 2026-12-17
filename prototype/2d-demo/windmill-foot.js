import {floorDescription} from './ranch-bedroom-observation.js';
import {nextEmptySearch} from './ranch-story.js';

const room='under_windmill';
const groundNames={splinter:'木片',spade:'铲子',bandage:'绷带'};
const bil=(en,cn)=>en+'\n\n'+cn;
const views=new Map();
function add(commands,en,cn){
  for(const key of commands)views.set(key,bil(en,cn));
}
add(['look west','look w','向西看','往西看'],'You see the reservoir that way.','往那边看，能看见蓄水池。');
add(['touch ground','摸摸地面','触摸地面'],"Fiddling with the ground wouldn't do anything useful.",'在地上摸索也没什么用。');
add(['touch windmill','触摸风车','摸摸风车'],"Fiddling with the windmill wouldn't do anything useful.",'摆弄风车也没什么用。');
add(['smell windmill','闻风车'],'It smells just like a windmill.','闻起来就是风车的气味。');
add(['listen','静听'],"You don't hear anything unusual.",'你没听到什么异样。');
add(['listen to ladder','倾听梯子','听木梯'],'At the moment, the ladder is silent.','此刻，木梯没有发出声响。');
add(['touch ladder','摸梯子','触摸木梯'],"Fiddling with the ladder wouldn't do anything useful.",'摆弄梯子也没什么用。');
add(['pull ladder','拉梯子'],"Pulling on the ladder wouldn't do anything useful.",'拉扯梯子也没什么用。');
add(['push ladder','推梯子'],"Pushing around the ladder wouldn't do anything useful.",'推梯子也没什么用。');
add(['read ladder','阅读梯子'],'How can you read a ladder?','梯子上有什么可读的？');
add(['climb down ladder','爬下梯子'],"You're already at the bottom of the ladder.",'你已经在梯子底下了。');
add(['look behind ladder','看梯子背后','看木梯后面'],"There's nothing behind the ladder.",'梯子后面什么也没有。');
add(['look behind windmill','看风车背后','看风车后面'],"There's nothing behind the windmill.",'风车背后什么也没有。');

export function parseMillFoot(s,input){
  if(s.room!==room)return null;
  const t=input.replace(/\bthe /g,'').replace(/\brungs$/,'ladder').replace(/^(look (?:behind|under)) (?:landing|beams|planks)$/,'$1 windmill');
  const cmd=(verb,noun,reply)=>({type:'simple',verb,noun,reply});
  if(t==='look in')return cmd('bank_missing','inside');
  const term=/^(?:examine|x|look at|look under|look behind) (timbers|blades)$/.exec(t)?.[1];
  if(term)return cmd('bank_missing',term);
  const item=/^(take|drop) (spade|splinter|bandage)$/.exec(t);
  if(item&&s.carrying(item[2])){
    const id=item[2];
    if(item[1]==='drop')return cmd('mill_drop',id);
    return cmd('mill_view',id,bil("You're already holding the "+id+'.','你已经拿着'+groundNames[id]+'了。'));
  }
  if(views.has(t))return cmd('mill_view',t,views.get(t));
  if(/^(?:look (?:north|south|east|northeast|southeast|southwest|northwest|n|s|e|ne|se|sw|nw)|[往向](?:北|南|东|东北|西北|东南|西南)看)$/.test(t))
    return cmd('mill_view','desert',bil('You see the desert that way.','往那边望去是一片沙漠。'));
  if(['look down','look at ground','examine ground','search ground','x ground','低头看','查看地面','向下看'].includes(t))
    return cmd('mill_ground','ground');
  if(['look under ladder','看梯子下面','看木梯下方'].includes(t))return cmd('mill_under','ladder');
  if(['look under windmill','看风车下方','看风车下面'].includes(t))return cmd('mill_under','windmill');
  if(['look around','环顾四周'].includes(t))return cmd('mill_around','windmill');
  if(/^(?:look (?:behind|under|through) (?:reservoir|water)|看池壁后面|看池壁下面|往水里看)$/.test(t))
    return cmd('examine','water');
  const hidden=/^(?:examine|look at|x) (wall|floor|stairs|steps|edge)$/.exec(t)?.[1];
  if(hidden)return cmd('bank_missing',hidden);
  return null;
}
export function handleMillFoot(s,e,cmd){
  if(s.room!==room)return false;
  if(cmd.verb==='mill_view')e.print(cmd.reply);
  else if(cmd.verb==='mill_drop'){
    s.drop(cmd.noun);
    e.print(bil('You drop the '+cmd.noun+'.','你放下了'+groundNames[cmd.noun]+'。'));
  }
  else if(cmd.verb==='mill_ground')e.print(floorDescription(s,true));
  else if(cmd.verb==='mill_around')e.describeRoom();
  else if(cmd.verb==='mill_under'){
    const adjective=nextEmptySearch(s,3);
    const prefix=adjective==='interesting'?'You see nothing ':"You don't see anything ";
    e.print(bil(prefix+adjective+' under the '+cmd.noun+'.',(cmd.noun==='ladder'?'梯子':'风车')+'下面没什么异样。'));
  }else return false;
  return true;
}

const choices={
  'examine windmill':[
    ['foot-ladder','细看木梯','examine ladder'],
    ['foot-under','俯看梁架下方','look under windmill'],
    ['foot-behind','看看风车背后','look behind windmill'],
  ],
  'look under windmill':[['foot-touch','摸摸木梁','touch windmill'],['foot-listen','听听风车','listen to windmill']],
  'examine ladder':[
    ['rung-touch','摸摸梯级','touch ladder'],['rung-listen','贴近听听','listen to ladder'],
    ['rung-behind','往梯后看','look behind ladder'],['rung-under','俯看梯脚','look under ladder']
  ],
  'touch ladder':[['rung-pull','拉一拉','pull ladder'],['rung-push','推一推','push ladder']],
  'examine water':[['mill-pool','往池里看','look in reservoir']],
  'look down':[['mill-west','朝西看','look west'],['mill-east','朝东看','look east'],['mill-ground','摸摸沙土','touch ground']],
};
export function millFootChoices(s,input){
  if(s.dead||s.room!==room)return [];
  return (choices[input]??[]).map(([id,label,command])=>({id,label,command}));
}

// Use the same plate as the room, including the folded landing after the fall.
// Leave the central approach, ladder, follower and traveller in full view.
const crops=new Map([
  ['examine windmill',[229,1,104,130]],['look behind windmill',[235,59,94,77]],
  ['look under windmill',[231,99,102,84]],['touch windmill',[280,75,47,89]],
  ['listen to windmill',[243,1,78,88]],['examine ladder',[248,62,52,112]],
  ['look behind ladder',[251,84,54,61]],['look under ladder',[235,130,73,52]],
  ['touch ladder',[253,109,40,46]],['listen to ladder',[255,73,49,76]],
  ['pull ladder',[253,106,40,46]],['push ladder',[253,106,40,46]],
  ['look west',[0,64,155,119]],['look east',[324,91,154,111]],
  ['look in reservoir',[53,78,114,101]],['examine water',[35,111,115,84]],
]);
export function drawMillFoot(c,plate,input,objects,player,dialogueAbove=false){
  const crop=crops.get(input);
  if(!crop||!plate?.naturalWidth)return;
  const [sx,sy,sw,sh]=crop,scale=Math.min(141/sw,136/sh);
  const w=sw*scale,h=sh*scale,y=dialogueAbove?268-h:38;
  const protectedActors=[player,...objects.filter(o=>o.kind==='companion_bird'||o.itemId)];
  const x=[462-w,471-w,18].find(left=>protectedActors.every(o=>o.x<left-17||o.x>left+w+17||o.y>y+h+42||o.y<y-4));
  if(x===undefined)return;
  c.save();
  c.fillStyle='#251c18';c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle='#b79b71';c.lineWidth=.75;c.strokeRect(x-1,y-1,w+2,h+2);
  c.drawImage(plate,sx*plate.naturalWidth/480,sy*plate.naturalHeight/288,
    sw*plate.naturalWidth/480,sh*plate.naturalHeight/288,x,y,w,h);
  c.restore();
}
