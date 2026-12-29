import {benchCommand,onPaper,paperChoices,paperListing,scoreScrewdriver,tableAction,tableInput,tableRefusal} from './ranch-paper-items.js';
import {pickupTooHeavy} from './item-mass.js';
import {nextEmptySearch,reservoirBottomLit} from './ranch-story.js';

const room='assembly_room',tool='screwdriver';
const found='assembly_paper_lifted',scored='assembly_screwdriver_scored';
const bil=(en,cn)=>en+'\n\n'+cn;
const replies={
  debris:bil('You sift through the debris on the workbench, but find nothing interesting.','你拨了拨工作台上的杂物，没找到什么值得注意的东西。'),
  read:bil('How can you read a brown paper?','牛皮纸上能读出什么呢？'),
  feel:bil("Fiddling with the brown paper wouldn't do anything useful.",'摆弄这张牛皮纸也没什么用。'),
  under:bil("You don't see anything interesting under the workbench.",'工作台底下没什么值得注意的。'),
  behind:bil("There's nothing behind the workbench.",'工作台后面空空如也。'),
  touch:bil("Fiddling with the workbench wouldn't do anything useful.",'摆弄工作台也没什么用。'),
  listen:bil('At the moment, the workbench is silent.','此刻，工作台那边没有动静。'),
  inside:bil("You can't look inside a workbench.",'工作台没有能往里看的地方。'),
  fixed:bil("That's impossible.",'这可办不到。'),
  inspect:bil("It's just an ordinary screwdriver. Really.",'只是一把普普通通的螺丝刀。真的。'),
};
const tags={
  workbench:{examine:'bench','look on':'bench','look under':'under','look behind':'behind',touch:'touch','listen to':'listen',
    'look in':'inside',take:'fixed',search:'lift'},
  paper:{examine:'paper','look on':'paper',touch:'feel',read:'read','look under':'lift',take:'lift',search:'lift',
    move:'lift',pull:'lift',lift:'lift'},
  debris:{examine:'debris'},
  screwdriver:{examine:'inspect',take:'take',drop:'drop'},
};
const commands={
  '观察工作台':'bench','查看工作台':'bench','看工作台下面':'under','看工作台后面':'behind','摸工作台':'touch',
  '观察牛皮纸':'paper','查看牛皮纸':'paper','掀开牛皮纸':'lift','掀开纸角':'lift','翻看杂物':'debris',
  '拿起螺丝刀':'take','拿螺丝刀':'take','查看螺丝刀':'inspect','放下螺丝刀':'drop','把螺丝刀放进口袋':'pocket','从口袋取出螺丝刀':'unpack',
};
export function parseWorkbench(s,raw){
  const here=s.room===room;
  if(here){
    const table=tableInput(s,raw);
    if(table)return table;
  }
  if(!here && !(['ranch','desert'].includes(s.chapter)&&(s.has(tool)||s.inRoom(tool))))return null;
  const input=raw.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ').replace(/^get /,'take ');
  let action=Object.hasOwn(commands,input)?commands[input]:null;
  if(input==='take screwdriver from pocket')action='unpack';
  else if(input==='put screwdriver in pocket')action='pocket';
  else{
    const match=input.match(/^(examine|look on|look under|look behind|look in|listen to|touch|read|take|search|lift|move|pull|drop) (workbench|bench|table|(?:brown )?papers?|debris|screwdriver)$/);
    if(match){
      const kind=match[2].replace(/^(bench|table)$/,'workbench').replace(/^(brown )?papers?$/,'paper');
      action=tags[kind][match[1]];
    }
  }
  if(!action)return null;
  const isTool=['take','drop','inspect','pocket','unpack'].includes(action);
  if(!here&&!isTool)return null;
  if(['kitchen','underwater'].includes(s.room)&&s.inRoom(tool)&&action==='take')return {type:'simple',verb:'take',noun:tool};
  if(s.room==='underwater'&&s.inRoom(tool)&&action==='inspect'&&!reservoirBottomLit(s))return {type:'simple',verb:'examine',noun:tool};
  return {type:'simple',verb:'bench_action',noun:isTool?tool:'workbench',action};
}
export function freeWorkbench(s,cmd){
  if(s.room===room&&cmd?.verb?.startsWith('table_'))return tableRefusal(s,cmd);
  if(cmd?.verb!=='bench_action'||cmd.noun!==tool)return null;
  if(!s.has(tool)&&!s.inRoom(tool)&&!onPaper(s,tool))return bil("You can't see any screwdriver here.",'这里看不到螺丝刀。');
  if(!s.has(tool)&&['drop','pocket'].includes(cmd.action))return bil("You're not holding a screwdriver.",'你手里没有螺丝刀。');
  return null;
}
export function handleWorkbench(s,e,cmd){
  if(tableAction(s,e,cmd))return true;
  if(cmd.verb!=='bench_action')return false;
  const act=cmd.action;
  if(act==='bench'||act==='paper'){e.print(paperListing(s,act));return true;}
  if(replies[act]){e.print(replies[act]);return true;}
  const say=(en,cn)=>e.print(bil(en,cn));
  if(act==='lift'){
    if(s.hasFlag(found)||s.itemAt(tool)){
      say('You lift the paper again, but find nothing '+nextEmptySearch(s)+'.','你又掀起牛皮纸，没发现什么。');
    }else{
      s.setFlag(found);s.placeItem(tool,room);
      say('As you lift the edge of the paper a screwdriver rolls out from underneath and lands on your foot. Ouch!','你刚掀起纸角，一把螺丝刀就从底下滚了出来，砸在你脚上。哎哟！');
    }
    return true;
  }
  if(act==='drop'&&s.inPocket(tool)){
    say("You'll have to take it out of your pocket first.",'得先把螺丝刀从口袋里拿出来。');
  }else if(act==='drop'){
    s.drop(tool);say('You drop the screwdriver.','你放下了螺丝刀。');
  }else if(act==='pocket'&&s.inPocket(tool)){
    say('The screwdriver is already in your pocket.','螺丝刀已经在口袋里了。');
  }else if(act==='pocket'){
    s.toPocket(tool);say('You put the screwdriver in your pocket.','你把螺丝刀收进口袋。');
  }else if(s.carrying(tool)){
    say("You're already holding the screwdriver.",'螺丝刀已经在你手里了。');
  }else if(act==='unpack'&&!s.inPocket(tool)){
    say("The screwdriver isn't in your pocket.",'螺丝刀不在口袋里。');
  }else if((s.room===room||s.room==='base_of_tower'&&s.inRoom(tool))&&pickupTooHeavy(s,tool)){
    say('Your load is too heavy.','负重太大，拿不动了。');
  }else if(s.carryCount()>=8){
    say("You're holding too much already.",'你拿不下更多东西了。');
  }else if(s.inPocket(tool)){
    s.take(tool);say('You take the screwdriver out of your pocket.','你从口袋里取出了螺丝刀。');
  }else{
    s.take(tool);
    if(!s.hasFlag(scored)&&s.hasFlag(found)){
      say('You pick up the screwdriver.','你捡起螺丝刀。');
      scoreScrewdriver(s,e);
    }else say('You take the screwdriver.','你拿起了螺丝刀。');
  }
  return true;
}
export function benchChoices(s,input){
  if(s.room!==room||s.dead||s.hasFlag('ranch_snake_bitten'))return [];
  const extra=paperChoices(s,input);
  if(input==='examine workbench')return [
    {id:'bench-paper',label:'细看牛皮纸',command:'examine paper'},
    {id:'bench-under',label:'俯身看台下',command:'look under workbench'},
    {id:'bench-debris',label:'翻看杂物',command:'examine debris'},
    ...extra,
  ];
  if(input==='examine paper')return [
    {id:'paper-edge',label:'掀起纸角',command:'look under paper'},
    {id:'paper-read',label:'找找字迹',command:'read paper'},
    ...extra,
  ];
  return extra;
}
export function benchTargets(s,heldItem){
  const target=(id,label,x,points,command,priority)=>({id:room+':'+id,kind:'ranch_view',baked:true,label,
    x,y:113,radius:16,pointerShape:{kind:'polygon',points,priority},actions:[{label:command.startsWith('put ')?'放下':'细看',command}]});
  return [
    target('bench','工作台',283,[[274,63],[325,63],[329,76],[328,99],[272,99],[271,76]],benchCommand(s,heldItem,'workbench'),2),
    target('paper','牛皮纸',313,[[277,64],[323,64],[326,76],[274,76]],benchCommand(s,heldItem,'paper'),4),
    {id:room+':floor',label:'地板',kind:'ranch_view',baked:true,x:205,y:193,radius:14,
      pointerShape:{kind:'ellipse',x:205,y:193,rx:14,ry:9,priority:-1},actions:[{label:'查看',command:'examine floor'}]},
  ];
}
