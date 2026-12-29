import {parseTowerRoads} from './tower-roads.js';
const room='tower_landing',base='base_of_tower';
const bil=(en,cn)=>en+'\n\n'+cn;
const views={
  cables:bil('The ropes and cables sway back and forth against the dark sky.','昏暗的天幕下，粗绳和缆线来回摇晃。'),
  reach:bil('The ropes and cables are out of your reach.','你伸手够不到那些粗绳和缆线。'),
  climb:bil("That's impossible.",'那不可能。'),
  listen:bil('At the moment, the ropes and cables are silent.','此刻，粗绳和缆线没有发出声响。'),
  quiet:bil("You don't hear anything unusual.",'你没听到什么异常的动静。'),
  through:bil("You can't look inside ropes and cables.",'你看不到绳缆里面。'),
  ground:bil('You see nothing unusual on the ground.','地面上没什么异样。'),
  down:bil('The ground is about fifty feet below.','地面在脚下约五十英尺处。'),
  horizon:bil("Little can be seen from where you're standing.",'从你站的地方看不清远处。'),
  east:bil('You see mountains that way.','朝那边望去，能看见群山。'),
  mountains:bil('The mountains loom on the eastern horizon.','群山隐现在东方的地平线上。'),
  west:bil('You see the desert that way.','朝那边望去，只有一片沙漠。'),
  southwest:bil('You see the searchlight that way.','你看见那边有一盏探照灯。'),
  light:bil('The distant searchlight bathes the tower in a raw white glare.','远处的探照灯把高塔照得一片惨白。'),
};
const absent=new Map([
  ['platform',bil("You can't see any platform here.",'在这儿看不见平台。')],
  ['girders',bil("You can't see any girders here.",'在这儿看不见钢梁。')],
  ['sky',bil("You can't see that here.",'在这儿看不见。')],
  ['rail',bil("You can't see any rail here.",'在这儿看不见栏杆。')],
  ['railing',bil("You can't see any railing here.",'在这儿看不见栏杆。')],
  ['steel',bil("You can't see any steel here.",'在这儿看不见钢材。')],
]);
const commands=new Map([
  ['examine cable','cables'],['查看缆绳','cables'],['查看粗绳','cables'],['查看缆线','cables'],
  ['listen to cable','listen'],['听缆绳','listen'],['listen','quiet'],['听听四周','quiet'],
  ['拉缆绳','reach'],['拿绳子','reach'],['伸手够缆绳','reach'],['climb cable','climb'],['爬绳子','climb'],
  ['look through cable','through'],['look under ladder','down'],['examine ground','ground'],
  ['examine horizon','horizon'],['眺望地平线','horizon'],['examine mountains','mountains'],['查看群山','mountains'],
  ['examine searchlight','light'],['查看探照灯','light'],
  ['look southwest','southwest'],['look sw','southwest'],['向西南看','southwest']
]);

export function parseTowerView(s,input){
  if(s.room!==room&&s.room!==base)return null;
  const atFoot=s.room===base;
  const normalized=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ');
  const road=parseTowerRoads(s,normalized);
  if(road)return road;
  const text=normalized.replace(/\b(?:ropes?|cables?)$/,'cable').replace(/^查看平台$/,'examine platform').replace(/^查看钢梁$/,'examine girders');
  const missing=text.match(/^(?:examine|look over) (.+)$/)?.[1];
  if(absent.has(missing))return {type:'simple',verb:'tower_missing',reply:absent.get(missing)};
  if(atFoot){
    if(['look down','examine ground','低头看','查看地面','往下看','向下看'].includes(text))
      return {type:'simple',verb:'tower_ground'};
    if(['look around','look under tower','仰望高塔','环视四周'].includes(text))return {type:'meta',cmd:'look'};
    if(text==='look under ladder')return {type:'simple',verb:'tower_view',reply:bil("You're already at the bottom of the ladder.",'你已经在梯子底下了。')};
    if(/^(?:look (?:north|west|south|east|northwest|southwest|northeast|southeast|n|w|s|e|nw|sw|ne|se)|向(?:东|西|北|南|西北|西南|东北|东南)看)$/.test(text))
      return {type:'simple',verb:'tower_view',reply:views.west};
  }
  if(/^(?:examine (?:desert|tower)|查看(?:沙漠|高塔))$/.test(text))return {type:'meta',cmd:'look'};
  let action=commands.get(text);
  if(/^(?:touch|take|pull|reach for) cable$/.test(text))action='reach';
  if(/^(?:look (?:east|northeast|southeast|e|ne|se)|向(?:东|东北|东南)看)$/.test(text))action='east';
  if(/^(?:look (?:north|west|south|northwest|n|w|s|nw)|向(?:北|西|南|西北)看)$/.test(text))action='west';
  return action?{type:'simple',verb:'tower_view',reply:views[action]}:null;
}

export function landingLight(s){
  const origin=s.counters?.desert_clock_arrival_turn;
  return s.room===room&&Number.isSafeInteger(origin)&&s.turns-origin>=4;
}

export function landingHotspots(s){
  if(s.room!==room)return [];
  const target=(id,label,x,y,faceAt,pointerShape,command)=>({
    id:'landing:'+id,kind:'tower_view',label,x,y,radius:13,baked:true,faceAt,
    // The bottom approach faces away from the cables. Keep F free until
    // the player turns towards them or moves up to their inspection point.
    ...(id==='cables'?{closeReach:5}:{}),
    pointerShape:{priority:1,...pointerShape},inspectionHint:label,
    actions:[{label,command}]
  });
  const targets=[
    target('cables','缆绳',201,193,[97,93],{kind:'polygon',touchPadding:6,
      points:[[81,0],[118,0],[112,82],[106,172],[98,253],[70,253],[79,149]]},'examine ropes'),
    target('below','往下看',251,180,[263,123],{kind:'polygons',touchPadding:4,polygons:[
      [[156,117],[359,94],[362,104],[158,129]],[[164,159],[358,128],[358,138],[165,167]],
      [[261,109],[281,107],[284,166],[264,168]]
    ]},'look down')
  ];
  if(landingLight(s))targets.push(target('light','探照灯',300,173,[173,85],
    {kind:'ellipse',x:173,y:85,rx:17,ry:12},'examine searchlight'));
  return targets;
}

export function landingChoices(s,input){
  if(s.dead||(s.room!==room&&s.room!==base))return [];
  if(s.room===base&&input==='look down')
    return [{id:'tower-ground-listen',label:'凝神听听',command:'listen'}];
  if(input==='examine ropes')return [
    {id:'cable-reach',label:'伸手去够',command:s.room===base?'pull rope':'pull cable'},
    {id:'cable-listen',label:'凝神听听',command:s.room===base?'listen to rope':'listen to cable'}
  ];
  if(s.room===base)return input==='examine tower'?[
    {id:'frame-ladder',label:'细看梯级',command:'examine ladder'},
    {id:'frame-platform',label:'抬头找平台',command:'examine platform'},
    {id:'frame-ropes',label:'看悬绳',command:'examine ropes'}
  ]:[];
  if(input==='look down')return [
    {id:'landing-above',label:'抬头找平台',command:'examine platform'},
    {id:'landing-steel',label:'找找钢梁',command:'examine girders'}
  ];
  if(input==='examine searchlight')return [
    {id:'landing-east',label:'望向东方',command:'look east'},
    {id:'landing-west',label:'望向西方',command:'look west'}
  ];
  return [];
}
