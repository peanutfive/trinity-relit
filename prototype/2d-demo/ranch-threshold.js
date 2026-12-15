import {ROOMS} from '../js/data/ranch.js';

const bil=(en,cn)=>en+'\n\n'+cn;
const limited=bil("Little can be seen from where you're standing.",'从你站的地方看不清多少。');
const plain=bil("You don't see anything unusual.",'你没看到什么异样。');
const ordinary=bil("You don't see anything unusual in that direction.",'往那边看，没有什么异样。');
const directions={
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

// A glance through a doorway must not invoke the corresponding exit.
export function parseThresholdView(room,t){
  if(room==='ne_yard')return t==='examine bedroom'?answer(unavailable.bedroom,true):null;
  if(!directions[room]&&room!=='bathroom')return null;
  if(['look down','低头看','向下看'].includes(t))return inspect('floor');
  const heading=/^(?:look (n|ne|e|se|s|sw|w|nw|north|east|south|west)|向([东南西北])看)$/.exec(t);
  if(heading){
    const dir=heading[1]||heading[2];
    const text=room==='bathroom'?ordinary:directions[room][compass[dir]||dir];
    return text?answer(text):null;
  }
  if(/^(?:examine|enter) spare room$/.test(t))return unknown('spare');
  if(t==='examine threshold'||t==='查看门槛')return answer(unavailable.threshold,true);
  if(room==='bedroom'){
    const unrecognized=/^examine (mark|rectangle|doorframe)$/.exec(t);
    if(unrecognized)return unknown(unrecognized[1]);
    if(['examine bedroom','examine area','look in area','查看卧室','查看浅色区域'].includes(t))return inspect('corner');
    if(t==='search area')return answer(plain);
    if(t==='touch area')return answer(bil("Fiddling with the room wouldn't do anything useful.",'在房间里摸索也没什么用。'));
  }
  if(room==='spare_room'){
    if(['enter bathroom','进入浴室'].includes(t))return {type:'direction',dir:'n'};
    if(['examine bedroom','examine bathroom','look in bathroom','查看卧室','查看浴室'].includes(t))return answer(limited);
  }
  if(room==='bathroom'||room==='nw_room'){
    if(Object.hasOwn(smallRoomViews,t))return answer(smallRoomViews[t]);
    if(t==='look around')return answer(null);
    if(t==='examine doorway')return answer(unavailable.doorway,true);
  }
  if(room==='nw_room'){
    if(t==='examine kitchen'||t==='查看厨房')return answer(limited);
    if(t==='examine table')return answer(unavailable.table,true);
    if(t==='examine chair')return unknown('chair');
    if(t==='examine dining room')return unknown('dining');
  }
  if(room==='bathroom'){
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
  if(s.room==='bathroom'&&cmd.dir==='n')return bil("There's no exit that way.",'那边没有出口。');
  if(Object.hasOwn(directions,s.room)){
    const exit=ROOMS[s.room].exits(s)[cmd.dir];
    if(exit?.to===s.room)return exit.fail;
  }
  return null;
}
