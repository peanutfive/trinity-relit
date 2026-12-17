import {parseThresholdView,freeThresholdView} from './ranch-threshold.js';
import {assemblyFloor} from './ranch-paper-items.js';
import {CUPBOARD_ITEM_NAMES} from './ranch-story.js';
import {ITEMS} from './exploration-items.js';
import {cageContents} from './cottage-cage.js';
import {roadrunnerView} from './roadrunner-story.js';
import {surfaceFloor} from './bathroom-objects.js';
import {usesTrailGround} from './mountain-optics.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const yard='ne_yard',bedroom='bedroom',doorFlag='ne_yard_outside_door_open';
const doorClosed=bil('The outside door is closed.','外门关着。');
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const nouns={
  door:['door','doorway','outside door','外门','门'],wall:['wall','stone wall','石墙','围墙'],
  deck:['deck','raised deck','front deck','前平台','平台'],corner:['corner','矩形印迹','地板印迹','印迹','痕迹','角落'],
  floor:['ground','floor','地面','地板'],windows:['window','windows','glass','玻璃','窗','窗子','窗户'],
  bed:['bed','床'],mattress:['mattress','床垫']
};
const lookup=new Map(Object.entries(nouns).flatMap(([k,values])=>values.map(value=>[value,k])));
const visible={
  closet:new Set(['floor']),
  assembly_room:new Set(['floor']),
  kitchen:new Set(['floor','windows']),
  hallway:new Set(['floor']),
  icehouse:new Set(['floor']),
  se_room:new Set(['floor','windows']),
  nw_room:new Set(['floor','windows']),
  spare_room:new Set(['floor','windows']),
  bathroom:new Set(['floor','windows']),
  [yard]:new Set(['door','wall','deck','ground']),
  [bedroom]:new Set(['door','corner','floor','windows'])
};
const absent={
  floor:bil("You can't see any floor here.",'这里看不到地板。'),
  corner:bil("You can't see any corner here.",'这里看不到那处角落。'),
  wall:bil("You can't see any stone wall here.",'这里看不到石墙。'),
  bed:bil("You can't see any bed here.",'这里看不到床。'),
  mattress:bil('[The word "mattress" isn\'t in the vocabulary that you can use.]','[这里没有可供指认的床垫。]')
};
const verbs={
  examine:'inspect',x:'inspect','look at':'inspect','观察':'inspect','查看':'inspect',
  search:'search','搜寻':'search','搜索':'search','搜查':'search','look in':'inside','look inside':'inside',
  'look through':'through','look out':'through','透过':'through','往外看':'through',
  'listen to':'listen','倾听':'listen','贴近听':'listen',touch:'touch',feel:'touch','触摸':'touch','摸':'touch',
  open:'open','轻推':'open','打开':'open',close:'close','关上':'close','关闭':'close',
};
const actions={
  door:['inspect','listen','through'],wall:['inspect'],deck:['inspect'],corner:['inspect','inside','search','touch'],
  floor:['inspect','search','touch'],windows:['inspect','search','listen','through','open','close','touch'],
  bed:['inspect'],mattress:['inspect']
};

export function parseRanchBedroomObservation(s,raw){
  if(!visible[s.room])return null;
  if(s.room==='closet'&&!s.hasFlag('closet_door_closed'))return null;
  const t=raw.trim().toLowerCase();
  const threshold=parseThresholdView(s,t);
  if(threshold)return threshold;
  if(t==='examine outside door'&&s.room===yard)return null;
  if(visible[s.room].has('windows')&&/^(?:(?:push|pull) (?:the )?(?:window|windows|glass)|(?:推|推一推|拉|拉一拉)(?:窗|窗户|玻璃))$/.test(t))
    return {type:'simple',verb:'bedroom_observe',noun:'windows',observation:'open'};
  const match=t.match(/^(examine|x|look at|search|look in|look inside|look through|look out|listen to|touch|feel|open|close) (?:the )?(.+)$/)
    ||t.match(/^(观察|查看|搜寻|搜索|搜查|透过|往外看|倾听|贴近听|触摸|摸|轻推|打开|关上|关闭)(.+)$/);
  if(!match)return null;
  const label=match[2],noun=lookup.get(label),action=verbs[match[1]];
  const checkWindow=noun==='windows'&&(visible[s.room].has('windows')||s.room==='hallway'||s.room==='icehouse');
  if(s.room!==yard&&s.room!==bedroom&&noun!=='floor'&&!checkWindow)return null;
  if(noun==='windows'&&action==='inside')
    return {type:'simple',verb:'bedroom_observe',noun,observation:'through',label};
  if(noun==='door'&&action==='inside')return {type:'simple',verb:'bedroom_observe',noun,observation:'through',label};
  if(!noun||!actions[noun].includes(action))return null;
  // Preserve the shared door's ordinary open/close events and other rooms' input.
  if(!visible[s.room].has(noun)&&!absent[noun]&&noun!=='windows')return null;
  const yardGround=s.room===yard&&['ground','地面'].includes(label);
  return {type:'simple',verb:'bedroom_observe',noun:yardGround?'ground':noun,observation:action,label};
}
export function freeRanchBedroomObservation(s,cmd){
  if(!visible[s.room]||!cmd)return null;
  const refusal=freeThresholdView(s,cmd);
  if(refusal)return refusal;
  if(cmd.type==='direction'&&!s.hasFlag(doorFlag) &&
      (s.room===yard&&['w','in'].includes(cmd.dir)||s.room===bedroom&&cmd.dir==='e'))return doorClosed;
  if(cmd.verb==='bedroom_observe'&&!visible[s.room].has(cmd.noun)){
    if(cmd.noun==='wall'&&cmd.label==='wall')return bil("[You don't need to refer to the wall to complete this story.]","[通关不需要指认这面墙。]");
    if(cmd.noun==='windows'){
      const hearing=cmd.observation==='listen';
      const name=['glass','玻璃'].includes(cmd.label)?'glass':cmd.label==='windows'?'windows':'window';
      return bil("You can't "+(hearing?'hear':'see')+' any '+name+' here.','这里'+(hearing?'听不到':'看不到')+(name==='glass'?'玻璃':'窗户')+'。');
    }
    return absent[cmd.noun]||null;
  }
  return null;
}
export function floorDescription(s,ground,here=false){
  const loose=surfaceFloor(s,s.roomItems().filter(id=>ITEMS[id]&&!ITEMS[id].fixed));
  if(s.room==='assembly_room')assemblyFloor(s,loose);
  if(s.room==='closet')loose.sort((a,b)=>s.cnt('closet_drop_'+b)-s.cnt('closet_drop_'+a));
  const en=[],cn=[];
  for(const id of loose){
    const name=CUPBOARD_ITEM_NAMES[id]||ITEMS[id].aliases[0];
    const glow=(usesTrailGround(s.room)||['base_of_tower','closet','assembly_room','icehouse','under_windmill'].includes(s.room))&&(id==='splinter'||id==='lantern'&&s.hasFlag('lantern_on'));
    en.push((/^[aeiou]/i.test(name)?'an ':'a ')+name+(glow?' (providing light)':''));
    cn.push(ITEMS[id].cn+(glow?'（发着光）':''));
  }
  if(roadrunnerView(s).visible&&!(s.room==='assembly_room'&&here)){
    const birdFirst=s.room==='south_reservoir'||s.hasFlag('runner_followed_to_glasses');
    let at=birdFirst&&loose.includes('binoculars')?loose.indexOf('binoculars'):loose.length;
    if(s.room==='assembly_room')at=0;
    if(s.hasFlag('runner_returned_to_ruby')&&loose.includes('ruby'))at=Math.min(at,loose.indexOf('ruby'));
    en.splice(at,0,'a roadrunner');cn.splice(at,0,'一只走鹃');
  }
  // The fixed case remains on the sand even after the ruby is removed.
  // Anything still on its lid is above the ground and isn't listed twice.
  if(s.room==='base_of_tower'&&ground){en.push('a box');cn.push('一只木箱');}
  const surface=ground?'ground':'floor',place=ground?'地面':'地板';
  if(here && !en.length)return null;
  if(!en.length)return bil('You see nothing unusual on the '+surface+'.',place+'上没有什么特别的。');
  const last=en.pop();
  const list=(en.length?en.join(', ')+' and ':'')+last;
  if(here)return bil((en.length?'You see ':"There's ")+list+' here.','这里有'+cn.join('、')+'。');
  return bil('You see '+list+' on the '+surface+'.',place+'上有'+cn.join('、')+'。');
}
const windowReplies={
  inspect:bil('The windows are closed.','窗户关着。'),search:bil('The windows are closed.','窗户关着。'),
  open:bil('The windows are stubborn and hard to move. You soon abandon the effort.','窗户卡得很紧。你推了一会儿，只好作罢。'),
  close:bil('The windows are already closed.','窗户已经关着了。'),
  through:limited,listen:bil('At the moment, the windows are silent.','此刻，窗边没有动静。'),
  touch:bil("Fiddling with the windows wouldn't do anything useful.",'摆弄窗户也没什么用。')
};
function describeInterior(s,e){
  e.describeRoom();
  // Items without a roomDesc are absent from the engine's ordinary listing.
  if(s.inRoom('binoculars')&&!e.items?.binoculars?.roomDesc)
    e.print(bil("There's a pair of binoculars here.",'这里有一副望远镜。'));
  if(s.inRoom('cage')){
    if(!e.items?.cage?.roomDesc)e.print(bil("There's a birdcage here.",'地上放着一只鸟笼。'));
    const contents=cageContents(s);
    if(contents)e.print(contents);
  }
}
export function handleRanchBedroomObservation(s,e,cmd){
  if(cmd?.verb==='threshold_view'){
    if(cmd.text)e.print(cmd.text);else describeInterior(s,e);
    return true;
  }
  if(cmd?.verb!=='bedroom_observe'||!visible[s.room]?.has(cmd.noun))return false;
  const action=cmd.observation;
  switch(cmd.noun){
    case 'corner':
      if(action==='touch')e.print(bil("Fiddling with the corner wouldn't do anything useful.",'在这处角落摸索也没什么用。'));
      else describeInterior(s,e);
      break;
    case 'ground':
    case 'floor':{
      const ground=cmd.noun==='ground';
      e.print(action==='touch'?bil("Fiddling with the "+cmd.noun+" wouldn't do anything useful.",ground?'在地上摸索也没什么用。':'在地板上摸索也没什么用。'):floorDescription(s,ground));break;
    }
    case 'windows':e.print(windowReplies[action]);break;
    case 'wall':
      e.print(bil('The stone wall is three or four feet high. It completely surrounds the ranch house.','石墙高三四英尺，把牧场房屋围了一圈。'));break;
    case 'deck':e.print(limited);break;
    case 'door':{
      const open=s.hasFlag(doorFlag);
      if(action==='listen')e.print(bil('At the moment, the outside door is silent.','此刻，外门后没有动静。'));
      else if(action==='through')e.print(open?limited:doorClosed);
      else e.print(bil('It looks as if the outside door is '+(open?'open.':'closed.'),open?'外门开着。':'外门关着。'));
      break;
    }
    default:return false;
  }
  return true;
}
