// The stairway has a different command at each end. Looking at the top
// tread or at the dim opening should never commit the player to climbing.
const hall='hallway',ice='icehouse',kitchen='kitchen',yard='back_yard';
const doorOpen=s=>s.hasFlag('hallway_outer_door_open');
const closed='The outer door is closed.\n\n外门关着。';
const limited="Little can be seen from where you're standing.\n\n从你站的地方看不清多少。";
const unseen="There's no exit that way.\n\n那边没有出口。";
const askIn='[Which way do you want to go in?]\n\n[你想从哪边进去？]';
const askOut='[Which way do you want to go out?]\n\n[你想从哪边出去？]';
const missing={
  ice:"You can't see that here.\n\n这里看不到冰。",
  steps:"You can't see any steps here.\n\n这里看不到台阶。",
  yard:'[The word "yard" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“yard”这个词。]',
  walls:"[You don't need to refer to the wall to complete this story.]\n\n[完成这个故事无需特意查看墙壁。]",
  light:"You can't see any light here.\n\n这里看不到光源。",
  up:"[There aren't any verbs in that sentence.]\n\n[这句话里没有动词。]",
};
const details={
  darkness:'"Fool," sniggers a voice in your ear.\n\n“傻瓜。”一个声音在你耳边窃笑。',
  kitchen:limited,hallway:limited,
  stair:'You see the stairway that way.\n\n往那边看，能看见楼梯。',
  door:'You see the outer door that way.\n\n往那边看，能看见外门。',
  corridor:'You see the hallway that way.\n\n往那边看，能看见走廊。',
  top:"You're already at the top of the stairway.\n\n你已经站在楼梯顶端了。",
  ceilingQuiet:'At the moment, the ceiling is silent.\n\n此刻，天花板上没有动静。',
  quiet:"You don't hear anything unusual.\n\n你没听见什么异样。",
  west:"You don't see anything unusual in that direction.\n\n往那边看，没什么异样。",
  listen:'At the moment, the outer door is silent.\n\n此刻，外门那边没有动静。',
  light:'The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.\n\n木片约一英尺长，边缘闪烁着腐朽的诡异磷光。',
  clarify:'[Which way do you want to go?]\n\n[你想往哪个方向走？]',
};
const view=noun=>({type:'simple',verb:'hall_view',noun});
const refusal=noun=>({type:'simple',verb:'hall_missing',noun});
const stair={type:'simple',verb:'examine',noun:'stairs'};
const splinter=s=>s.has('splinter')||s.inRoom('splinter');
const directions={hallway:{w:'stair',e:'door',n:'corridor',s:'corridor'},icehouse:{e:'stair',w:'west'},
  kitchen:{w:'door'},back_yard:{s:'corridor'}};

export function parseHallwayView(s,text){
  const room=s.room;
  if(!Object.hasOwn(directions,room))return null;
  const heading=/^look (n|e|s|w|north|east|south|west)$/.exec(text)?.[1]?.[0];
  if(heading&&directions[room][heading])return view(directions[room][heading]);
  if(room===kitchen||room===hall){
    if(/^(?:look (?:through|in|inside) (?:the )?(?:outer )?door|(?:透过|往里看)外?门)$/.test(text))return view('through');
    if(/^(?:listen to (?:the )?(?:outer )?door|(?:贴近听|听|倾听)外?门)$/.test(text))return view('listen');
    if(room===hall&&text==='enter kitchen')return view('clarify');
  }
  const detail=/^(?:examine |x |look at )(?:the )?(.+)$/.exec(text)?.[1]||/^(?:观察|查看)(.+)$/.exec(text)?.[1];
  if(room!==kitchen&&['hallway','走廊'].includes(detail))return view(room===hall?'room':'hallway');
  if(room!==hall&&room!==ice)return null;
  // A failed window observation never changes the previous optical focus.
  if(/^(?:look at |examine )(?:the )?window (?:through|with) (?:the )?binoculars$/.test(text)||
    /^look through (?:the )?binoculars at (?:the )?window$/.test(text)||/^(?:用|透过)(?:双筒)?望远镜(?:看|观察)窗(?:户)?$/.test(text))
    return {type:'simple',verb:'bedroom_observe',noun:'windows',label:'window',observation:'inspect'};
  if(detail==='steps')return refusal('steps');
  if(['stairs','stairway','楼梯','台阶'].includes(detail))return stair;
  if(['darkness','黑暗','暗处'].includes(detail))return view('darkness');
  const climb=/^(?:climb (?:the )?stair(?:s|way)|爬(?:上)?楼梯)$/.test(text);
  if(room===hall){
    if(climb)return view('top');
    if(/^(?:go down (?:the )?stair(?:s|way)|下楼梯?|走下楼梯)$/.test(text))return {type:'direction',dir:'d'};
    if(detail==='yard')return refusal('yard');
    if(detail==='light'&&!splinter(s))return refusal('light');
    if(['wall','walls','墙','墙壁'].includes(detail)||['touch wall','触摸墙壁'].includes(text))return refusal('walls');
    if(['kitchen','厨房'].includes(detail))return view('kitchen');
  }else{
    if(climb||/^(?:go up (?:the )?stair(?:s|way)|上楼梯?|走上楼梯)$/.test(text))return {type:'direction',dir:'u'};
    if(detail==='ice'||detail==='冰')return refusal('ice');
    if(/^(?:listen to (?:the )?ceiling|倾听天花板)$/.test(text))return view('ceilingQuiet');
    if(/^(?:listen to (?:the )?walls?|倾听墙(?:壁)?)$/.test(text))return refusal('walls');
    if(text==='up stairs')return refusal('up');
    if(['look up','抬头看','向上看'].includes(text))return stair;
    if(['walls','wall','墙','墙壁'].includes(detail))return refusal('walls');
    if(['light','光源'].includes(detail))return splinter(s)?view('light'):refusal('light');
    if(['listen','听听'].includes(text))return view('quiet');
  }
  return null;
}

export function freeHallwayView(s,cmd){
  if(cmd.verb==='hall_missing')return missing[cmd.noun];
  if(cmd.type!=='direction')return null;
  const dir=cmd.dir;
  if((s.room===hall&&dir==='e'||s.room===kitchen&&dir==='w')&&!doorOpen(s))return closed;
  if((s.room===hall||s.room===yard||s.room===kitchen)&&dir==='in')return askIn;
  if((s.room===hall||s.room===kitchen)&&dir==='out')return askOut;
  if(s.room===hall&&dir==='u')return unseen;
  if(s.room===ice){
    if(dir==='in')return "You're already inside.\n\n你已经在里面了。";
    if(dir==='d'||dir==='w')return unseen;
  }
  return null;
}
export function handleHallwayView(s,e,cmd){
  if(cmd.verb!=='hall_view')return false;
  if(cmd.noun==='room')e.describeRoom();
  else if(cmd.noun==='through')e.print(doorOpen(s)?limited:closed);
  else e.print(details[cmd.noun]);
  return true;
}

const detailSpot=(id,label,x,y,command,points)=>({
  id,kind:'ranch_view',label,baked:true,x,y,radius:14,physicalHint:label,
  pointerShape:{kind:'polygon',points,priority:4},actions:[{label,command}],
});
const views={
  hallway:[
    detailSpot('hallway:darkness','凝视暗处',180,124,'examine darkness',[[85,117],[143,85],[143,131],[92,151],[85,149]]),
    detailSpot('hallway:treads','查看楼梯',163,146,'examine stairs',[[127,138],[146,133],[146,149],[124,155]]),
  ],
  icehouse:[detailSpot('icehouse:daylight','望向楼梯口',307,130,'look up',[[433,39],[452,71],[448,88],[433,84]])],
};
export const hallwayViews=room=>views[room]||[];
