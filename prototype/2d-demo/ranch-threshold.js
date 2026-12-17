import {ROOMS} from '../js/data/ranch.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const plain=bil("You don't see anything unusual.",'你没看到什么异样。');
const ordinary=bil("You don't see anything unusual in that direction.",'往那边看，没有什么异样。');
const frontClosed=bil('The front door is closed.','前门关着。');
const houseView=bil('You see the ranch house that way.','往那边看，能看见牧场房屋。');
const directions={
  kitchen:{n:houseView,e:houseView,w:bil('You see the outer door that way.','往那边看，能看见外门。')},
  hallway:{},icehouse:{},
  se_room:{
    n:houseView,
    e:bil('You see the front door that way.','往那边看，能看见前门。'),
    w:bil('You see the kitchen that way.','往那边看，能看见厨房。'),
  },
  bedroom:{e:bil('You see the outside door that way.','往那边看，能看见外门。'),w:ordinary},
  nw_room:{n:ordinary,w:ordinary,s:bil('You see the kitchen that way.','往那边看，能看见厨房。')},
  spare_room:{
    e:bil('You see the bedroom that way.','往那边看，能看见卧室。'),
    w:bil('You see the screen door that way.','往那边看，能看见纱门。'),
    n:bil('You see the bathroom that way.','往那边看，能看见浴室。'),s:ordinary,
  },
};
const compass={north:'n',east:'e',south:'s',west:'w','北':'n','东':'e','南':'s','西':'w'};
const smallRoomViews={
  'look up':plain,'抬头看':plain,
  'look outside':bil("You don't see anything unusual outside.",'外面看不出什么异样。'),
  listen:bil("You don't hear anything unusual.",'你没有听见什么异样的动静。'),
  'examine ceiling':bil("You don't see anything unusual about the ceiling.",'天花板看不出什么异样。'),
};
const unavailable={
  table:bil("You can't see any table here.",'这里看不到桌子。'),
  threshold:bil("You can't see any threshold here.",'这里看不到门槛。'),
  doorway:bil("You can't see any doorway here.",'这里看不到门口。'),
  door:bil("You can't see any door here.",'这里看不到门。'),
  bedroom:bil("You can't see any bedroom here.",'这里看不到卧室。'),
  wall:bil("[You don't need to refer to the wall to complete this story.]",'[通关不需要指认这面墙。]'),
  'look in':bil('[What do you want to look in?]','[你想往什么里面看？]'),
};
const answer=(text,free=false)=>({type:'simple',verb:'threshold_view',text,free});
const inspect=noun=>({type:'simple',verb:'bedroom_observe',noun,observation:'inspect'});
const unknown=word=>answer(bil('[The word "'+word+'" isn\'t in the vocabulary that you can use.]','[这里不能使用“'+word+'”这个词。]'),true);
const futile=bil("There's no point in doing that.",'这样做没什么用。');
const impossible=bil("That's impossible.",'这办不到。');

// "Area" refers to the entire room. The lighter patch on the boards is the corner.
function bedroomDetail(s,t){
  if(/^(?:look (?:behind|under|through) (?:the )?corner|查看角落后面|查看印迹下方)$/.test(t))return inspect('corner');
  if(/^(?:(?:enter|sit in) (?:the )?corner|靠近角落|走进角落)$/.test(t))
    return answer(bil("You're already close enough to the corner.",'你已经离角落够近了。'));
  if(/^(?:listen to (?:the )?corner|倾听角落|倾听印迹)$/.test(t))
    return answer(bil('At the moment, the corner is silent.','这会儿，角落里没有动静。'));
  if(t==='take corner')return answer(impossible);
  if(t==='sit on floor'||t==='knock on corner')return answer(futile);
  if(t==='lie down in corner')return answer(bil('This is no time for resting.','现在可没时间休息。'));
  if(t==='sit in area')return answer(bil('[Which way do you want to go?]','[你想往哪边走？]'),true);
  if(t==='look under area')return answer(bil("You don't see anything unusual under the room.",'房间下面没有什么异样。'));
  if(t==='look behind area')return answer(bil("There's nothing behind the room.",'房间后面什么也没有。'));
  if(t==='listen to area')return answer(bil('At the moment, the room is silent.','此刻，房内一片寂静。'));
  if(t==='look at bed through binoculars'||t==='look in bed')return answer(bil("You can't see any bed here.",'这里看不到床。'),true);
  if(t==='look under mattress'||t==='sit on mattress')return unknown('mattress');
  const word=/^look at (rectangle|mark) through binoculars$/.exec(t);
  if(word)return unknown(word[1]);
  if(t==='examine rectangular area')return unknown('rectangular');
  const put=/^put (?:the )?(ruby|binoculars) (?:in|on) (?:the )?(?:corner|area)$/.exec(t)
    ||/^(?:把)?(红宝石|望远镜)放(?:进|在|入)角落$/.exec(t);
  if(put){
    const id=['红宝石','ruby'].includes(put[1])?'ruby':'binoculars';
    if(s.carrying(id))return answer(impossible);
    if(s.inRoom(id)&&id==='ruby')return answer(bil("You're not holding a ruby.",'你手里没有红宝石。'),true);
  }
}

// A glance through a doorway must not invoke the corresponding exit.
export function parseThresholdView(s,t){
  const room=s.room;
  if(room==='ne_yard')return t==='examine bedroom'?answer(unavailable.bedroom,true):null;
  if(!directions[room]&&room!=='bathroom')return null;
  if(['kitchen','hallway','nw_room'].includes(room)&&/^(?:knock (?:on )?(?:the )?(?:outer )?door|敲(?:一敲)?(?:外门|门))$/.test(t)){
    if(room==='nw_room')return answer(unavailable.door,true);
    return answer(s.hasFlag('hallway_outer_door_open')?bil("It's already open.",'门已经开着了。'):bil("There's no answer.",'无人应门。'));
  }
  if(['look down','低头看','向下看'].includes(t))return inspect('floor');
  const heading=/^(?:look (n|ne|e|se|s|sw|w|nw|north|east|south|west)|向([东南西北])看)$/.exec(t);
  if(heading){
    const dir=heading[1]||heading[2];
    const text=room==='bathroom'?ordinary:directions[room][compass[dir]||dir]??(['se_room','kitchen'].includes(room)?ordinary:null);
    return text?answer(text):null;
  }
  if(/^(?:examine|enter) spare room$/.test(t))return unknown('spare');
  if(t==='examine threshold'||t==='查看门槛')return answer(unavailable.threshold,true);
  if(room==='bedroom'){
    const detail=bedroomDetail(s,t);
    if(detail)return detail;
    const unrecognized=/^examine (mark|rectangle|doorframe)$/.exec(t);
    if(unrecognized)return unknown(unrecognized[1]);
    if(['examine bedroom','examine area','look in area','查看卧室'].includes(t))return answer(null);
    if(t==='查看浅色区域')return inspect('corner');
    if(t==='search area')return answer(plain);
    if(t==='touch area')return answer(bil("Fiddling with the room wouldn't do anything useful.",'在房间里摸索也没什么用。'));
  }
  if(room==='spare_room'){
    if(/^(?:examine|read) wall map$/.test(t))
      return answer(bil('[Please try to express that another way.]','[请换个说法。]'),true);
    if(/^(?:read (?:the )?map|阅读(?:挂图|地图)|读图)$/.test(t))
      return {type:'simple',verb:'examine',noun:'map'};
    if(/^(?:(?:pull|turn|push) (?:the )?map|(?:拉|翻动|推)挂图)$/.test(t))
      return {type:'simple',verb:'take',noun:'map'};
    if(/^(?:look behind (?:the )?map|查看挂图背面)$/.test(t))
      return answer(bil("There's nothing behind the map.",'挂图背后什么也没有。'));
    if(/^(?:look under (?:the )?map|查看挂图下方)$/.test(t))
      return answer(bil("You don't see anything unusual under the map.",'挂图下方没有什么异样。'));
    if(t==='look in map')return answer(bil("You can't look inside a map.",'挂图没有里面可看。'));
    if(t==='search map'||t==='搜查挂图')return answer(plain);
    if(t==='listen to map'||t==='倾听挂图')return answer(bil('At the moment, the map is silent.','此刻，挂图没有发出声音。'));
    if(t==='touch map'||t==='触摸挂图')return answer(bil("Fiddling with the map wouldn't do anything useful.",'摆弄挂图也没什么用。'));
    if(t==='knock on wall'||t==='敲墙')return answer(bil("The wall isn't affected.",'墙面毫无变化。'));
    if(t==='examine wall'||t==='查看墙面')return answer(unavailable.wall,true);
    if(t==='knock on glass'||t==='敲玻璃')return answer(futile);
    if(t==='look outside'||t==='往外看')return answer(smallRoomViews['look outside']);
    if(t==='examine mesh')return unknown('mesh');
    if(t==='look through mesh')return answer(bil('[You don\'t need to use the word "mesh" to complete this story.]','[这里用不着“mesh”这个词。]'),true);
    if(t==='listen to back yard')return answer(bil('[This story doesn\'t recognize the word "yard."]','[这里无法识别“yard”这个词。]'),true);
    if(['enter bathroom','进入浴室'].includes(t))return {type:'direction',dir:'n'};
    if(['examine bedroom','examine bathroom','look in bathroom','查看卧室','查看浴室'].includes(t))return answer(limited);
  }
  if(room==='kitchen'){
    if(t==='examine wall'||t==='查看墙壁')return answer(unavailable.wall,true);
    if(t==='enter kitchen')return answer(bil("You're already in the kitchen.",'你已经在厨房里了。'));
    if(t==='examine doorway')return {type:'simple',verb:'examine',noun:'outer door'};
    if(t==='look in floor'||t==='往里看地板')return answer(bil("You can't look inside a floor.",'你没法往地板里面看。'));
  }
  if(room==='se_room'){
    if(['examine house','examine room','查看房屋','查看房间'].includes(t))return answer(null);
    if(t==='examine deck'||t==='查看平台')return answer(bil("You can't see any deck here.",'这里看不到平台。'),true);
    if(/^(?:knock (?:on )?(?:the )?(?:front )?door|敲(?:一敲)?(?:前门|门))$/.test(t))
      return answer(s.hasFlag('front_deck_left_door_open')?bil("It's already open.",'门已经开着了。'):bil("There's no answer.",'无人应门。'));
    if(/^(?:knock on (?:the )?glass|敲玻璃)$/.test(t))
      return answer(bil("There's no point in doing that.",'这么做没有用。'));
    if(/^(?:look under (?:the )?(?:front )?door|看(?:前门|门)下面|俯看门底)$/.test(t))
      return answer(bil("You don't see anything unusual under the front door.",'前门底下没什么异样。'));
    if(/^(?:look behind (?:the )?(?:front )?door|看(?:前)?门后(?:面)?|往门后看)$/.test(t))
      return answer(s.hasFlag('front_deck_left_door_open')?limited:frontClosed);
    if(/^(?:(?:touch|feel) (?:the )?(?:front )?door|摸摸前门|触摸前门)$/.test(t))
      return answer(bil("Fiddling with the front door wouldn't do anything useful.",'摆弄前门也没什么用。'));
    const front=/^(examine|look at|look over|look through|look in|listen to|enter) (?:the )?(?:front door|door|doorway)$/.exec(t)
      ||/^(查看|观察|透过|倾听|进入)(?:前门|门)$/.exec(t);
    if(front){
      const open=s.hasFlag('front_deck_left_door_open');
      if(['enter','进入'].includes(front[1]))return answer(bil("That's impossible.",'那不可能。'));
      if(['listen to','倾听'].includes(front[1]))return answer(bil('At the moment, the front door is silent.','此刻，前门后没有动静。'));
      if(['look through','look in','透过'].includes(front[1]))return answer(open?limited:frontClosed);
      return answer(bil('It looks as if the front door is '+(open?'open.':'closed.'),open?'前门开着。':'前门关着。'));
    }
  }
  if(['kitchen','hallway','icehouse'].includes(room)&&Object.hasOwn(smallRoomViews,t))return answer(smallRoomViews[t]);
  if(room==='bathroom'||room==='nw_room'||room==='se_room'){
    if(Object.hasOwn(smallRoomViews,t))return answer(smallRoomViews[t]);
    if(t==='look around')return answer(null);
    if(t==='examine doorway')return answer(unavailable.doorway,true);
  }
  if(room==='nw_room'||room==='se_room'){
    if(t==='examine kitchen'||t==='查看厨房')return answer(limited);
    if(t==='examine table')return answer(unavailable.table,true);
    if(t==='examine chair')return unknown('chair');
    if(t==='examine dining room')return unknown('dining');
  }
  if(room==='bathroom'){
    if(t==='wash hands')return unknown('wash');
    if(t==='knock on wall'||t==='敲墙')return answer(bil("The wall isn't affected.",'墙面毫无变化。'));
    if(/^(?:knock on (?:the )?glass|敲(?:敲)?玻璃)$/.test(t))return answer(futile);
    if(t==='look out')return answer(smallRoomViews['look outside']);
    if(['examine bathroom','查看浴室'].includes(t))return answer(null);
    const absent=/^(?:examine|look through) (?:the )?(doorway|door|wall)$/.exec(t);
    if(absent||t==='look in')return answer(unavailable[absent?.[1]??t],true);
  }
  return null;
}

export function freeThresholdView(s,cmd){
  if(cmd?.verb==='threshold_view'&&cmd.free)return cmd.text;
  if(cmd?.type!=='direction')return null;
  if(s.room==='se_room'&&cmd.dir==='e'&&!s.hasFlag('front_deck_left_door_open'))return frontClosed;
  if(s.room==='bathroom'&&cmd.dir==='n')return bil("There's no exit that way.",'那边没有出口。');
  if(Object.hasOwn(directions,s.room)){
    const exit=ROOMS[s.room].exits(s)[cmd.dir];
    if(exit?.to===s.room)return exit.fail;
  }
  return null;
}
