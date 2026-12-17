import {reservoirViews} from './reservoir-observation.js';

const targets=new Map([
  ['landing','planks'],['platform','planks'],['plank','planks'],['planks','planks'],['木台','planks'],['木板','planks'],['平台','planks'],
  ['ladder','ladder'],['rungs','ladder'],['木梯','ladder'],['梯子','ladder'],['梯级','ladder'],
  ['reservoir','reservoir'],['蓄水池','reservoir'],['水库','reservoir'],['water','water'],['池水','water'],['水面','water'],
  ['ground','ground'],['地面','ground'],['windmill','windmill'],['风车','windmill'],
]);
const absent={floor:'地板',deck:'平台',beam:'横梁',rung:'梯级',edge:'边缘'};

const extra=new Map([
  ['look up','sky'],['抬头看','sky'],['向上看','sky'],['look around','windmill'],['环顾四周','windmill'],
  ['look under planks','under'],['看看木板下方','under'],['look behind planks','planks'],
  ['touch planks','touch'],['摸摸木板','touch'],['触摸木板','touch'],
  ['listen to planks','listen'],['倾听木板','listen'],['听木板','listen'],
  ['listen to ladder','sound'],['倾听梯子','sound'],['touch ladder','rung'],['触摸梯子','rung'],
  ['look behind ladder','behind'],['看梯后','behind'],['look under ladder','ladder_foot'],
  ['pull ladder','pull_ladder'],['push ladder','push_ladder'],
  ['pull binoculars','pull_glass'],['push binoculars','push_glass'],['listen to binoculars','sound_glass'],
  ['look through binoculars','magnify'],['透过望远镜看','magnify'],['touch binoculars','touch_glass'],
  ['look behind binoculars','behind_glass'],['look under binoculars','under_glass'],
  ['reach for binoculars','take_fixed'],['read binoculars','read_glass'],
]);

export function parseLandingObservation(input,s){
  const t=input.replace(/\bthe /g,'').replace(/ (?:platform|landing|plank)$/,' planks');
  if(/^(?:look at|examine|x) lens$/.test(t))return {type:'simple',verb:'landing_missing',noun:'lens'};
  if(s?.inRoom('binoculars')&&['put binoculars in pocket','drop binoculars'].includes(t))
    return {type:'simple',verb:'landing_missing',noun:'holding'};
  if(s?.inRoom('binoculars')&&t==='take all'&&s.roomItems().length===1)
    return {type:'simple',verb:'take',noun:'binoculars'};
  if((s?.has('splinter')||s?.inRoom('splinter'))&&/^(?:(?:examine|look at|x) (?:wood|splinter)|(?:查看|观察)木片)$/.test(t))
    return {type:'simple',verb:'landing_view',noun:'wood'};
  if(/^(?:(?:examine|take|look at|x|pull) (?:strap|binocular strap)|(?:观察|查看|拿起|拉)(?:挂带|背带))$/.test(t))
    return {type:'simple',verb:'landing_view',noun:'strap'};
  if(extra.has(t))return {type:'simple',verb:'landing_view',noun:extra.get(t)};
  if(['look down','低头看','往下看','向下看'].includes(input)){
    return {type:'simple',verb:'landing_view',noun:'below'};
  }
  if(/^(?:climb|go) down (?:the )?ladder$/.test(input)||input==='爬下梯子')return {type:'direction',dir:'d'};
  if(/^(?:take|get) (?:the )?(planks|ladder)$/.test(input)||/^拿(?:木板|梯子)$/.test(input)){
    return {type:'simple',verb:'landing_view',noun:'take_fixed'};
  }
  const match=/^(examine|x|look at|look in|look inside) (?:the )?(.+)$/.exec(input)
    ||/^(观察|查看|往里看)(.+)$/.exec(input);
  if(!match)return null;
  const noun=targets.get(match[2]);
  if(!noun)return null;
  const inside=['look in','look inside','往里看'].includes(match[1]);
  if(inside&&noun!=='reservoir'&&noun!=='water')return null;
  return {type:'simple',verb:'landing_view',noun:inside&&noun==='reservoir'?'inside':noun};
}

export function missingLandingView(cmd,s){
  if(cmd.verb==='landing_missing')return cmd.noun==='lens'?
    '[The word "lens" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“lens”这个词。]':
    "You're not holding a pair of binoculars.\n\n你手里没有望远镜。";
  if(cmd.verb==='landing_view'&&s&&!s.has('binoculars')&&!s.inRoom('binoculars')){
    if(cmd.noun==='strap')return "You can't see any strap here.\n\n这里看不到挂带。";
    if(cmd.noun==='magnify'||cmd.noun.endsWith('_glass'))return "You can't see any binoculars here.\n\n这里看不到望远镜。";
  }
  if(cmd.verb!=='examine'||!Object.hasOwn(absent,cmd.noun))return null;
  return "You can't see any "+cmd.noun+" here.\n\n这里看不到"+absent[cmd.noun]+'。';
}

const views={
  ...reservoirViews,
  wood:'The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.\n\n木片大约一英尺长，边缘闪烁着腐朽的幽微磷光。',
  push_ladder:"Pushing around the ladder wouldn't do anything useful.\n\n推梯子也没什么用。",
  pull_ladder:"Pulling on the ladder wouldn't do anything useful.\n\n拉扯梯子也没什么用。",
  push_glass:"Pushing around the pair of binoculars wouldn't do anything useful.\n\n推这副望远镜也没什么用。",
  pull_glass:"Pulling on the pair of binoculars wouldn't do anything useful.\n\n拉这副望远镜也没什么用。",
  sound_glass:'At the moment, the pair of binoculars is silent.\n\n此刻，望远镜没有发出声响。',
  sky:"You don't see anything unusual.\n\n你没看到什么异样。",
  under:"Little can be seen from where you're standing.\n\n从你站的地方看不清多少。",
  touch:"Fiddling with the landing wouldn't do anything useful.\n\n摆弄木台也没什么用。",
  rung:"Fiddling with the ladder wouldn't do anything useful.\n\n摆弄梯子也没什么用。",
  sound:'At the moment, the ladder is silent.\n\n此刻，木梯没有发出声响。',
  behind:"There's nothing behind the ladder.\n\n梯子后面什么也没有。",
  ladder_foot:"You don't see anything unusual under the ladder.\n\n梯子下面没什么异样。",
  magnify:'Everything appears much closer.\n\n眼前的一切都近了许多。',
  touch_glass:"Fiddling with the pair of binoculars wouldn't do anything useful.\n\n摆弄这副望远镜也没什么用。",
  behind_glass:"There's nothing behind the pair of binoculars.\n\n望远镜后面什么也没有。",
  under_glass:"You don't see anything unusual under the pair of binoculars.\n\n望远镜下面没什么异样。",
  read_glass:'How can you read a pair of binoculars?\n\n望远镜上有什么可读的？',
  planks:'The landing overlooks the edge of the adjacent reservoir. Its planks are gray and rotten with age.\n\n从木台上可以俯瞰旁边的蓄水池边沿。脚下的木板已经发灰，年久腐朽。',
  ladder:'The ladder leads down the side of the windmill.\n\n梯子沿着风车的一侧向下延伸。',
  below:'You see the reservoir down below.\n\n蓄水池就在脚下。',
  take_fixed:"That's impossible.\n\n那不可能。",
};

// Leave strain and collapse entirely to the landing's onTurn, including
// the observation that finally tips the planks.
export const landingObservationEvents=[
  {id:'landing_strap',match:{verb:['landing_view'],noun:['strap']},
    when:s=>s.inRoom('binoculars')||s.has('binoculars'),
    act(s,eng){
      const second=s.cnt('landing_strap_count')%2===1;
      s.inc('landing_strap_count');
      eng.print((second?'The strap is permanently affixed to the pair of binoculars.':'The strap is firmly attached to the pair of binoculars.')+
        '\n\n挂带牢牢固定在望远镜上。');
    },text:''},
  ...Object.entries(views).map(([noun,text])=>({
    id:'landing_view_'+noun,match:{verb:['landing_view'],noun:[noun]},text,
  })),
  {id:'landing_ground',match:{verb:['landing_view'],noun:['ground']},
    when:s=>s.inRoom('binoculars'),text:'You see a pair of binoculars on the ground.\n\n脚下放着一副望远镜。'},
  {id:'landing_surroundings',match:{verb:['landing_view'],noun:['windmill','ground']},
    act(s,eng){eng.describeRoom();},text:''},
];
