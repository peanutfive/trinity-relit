import {enterSouthernDirtRoad} from './southern-dirt-road-story.js';
import {junctionDesertEntrance} from './junction-western-desert-story.js';
import {shelterDescription,enterShed,shedView} from './shed-clock.js';
import {shelterLensEvent,throughShelterLens} from './shed-optics.js';
import {opticActions} from './binocular-strap.js';
import {keyChoices,parseShedKey} from './shed-key.js';
export const ROADSIDE_SHED='tower_roadside_shed';

const listenTargets=new Map([
  ['listen','outside'],['倾听','outside'],['聆听','outside'],['听听四周','outside'],
  ['listen to shed','shed'],['listen to the shed','shed'],['listen to storage shed','shed'],['听棚屋','shed'],['听储物棚','shed'],
  ['listen to road','road'],['listen to the road','road'],['听公路','road'],
  ['listen to voices','voices'],['listen to the voices','voices'],['听人声','voices'],
]);
const views=new Map(),missing=new Map();
function view(id,inputs,en,cn){
  for(const input of inputs)views.set(input,id);
  return {id:'roadside_'+id,match:{verb:['shed_view'],noun:[id]},text:typeof en==='function'?en:en+'\n\n'+cn};
}
const entrance='Bright light spills across the desert from the open south entrance.';
const light='明亮的灯光从南边敞开的入口洒向沙漠。';
export const thinManDescription="The thin man near the shelter is drawn and haggard; it looks as if he hasn't slept in days.\n\n掩体旁的瘦男人面容憔悴，像是好几天都没合过眼了。";
const soldiers=s=>shedView(s,s.turns-1).drivers?
  'The GIs in the jeeps are obviously under a lot of strain. Their fingers drum impatiently on their steering wheels, and their eyes dart back and forth between the shelter and the horizon. One of them is training a pair of binoculars on the road leading south.\n\n吉普车上的士兵显然都绷紧了神经。他们焦躁地用手指敲着方向盘，目光在掩体和地平线之间来回扫动。有个人正举着望远镜，注视着通往南方的公路。':
  'The GIs in the trenches are obviously under a lot of strain. Their eyes dart back and forth between the shelter and the horizon. One of them is training a pair of binoculars on the road leading south.\n\n壕沟里的士兵显然都绷紧了神经。他们的目光在掩体和地平线之间来回扫动。有个人正举着望远镜，注视着通往南方的公路。';
const details=[
  view('man',['examine thin man','查看瘦男人','查看人影'],()=>thinManDescription),
  view('hear_man',['listen to thin man','听瘦男人'],'At the moment, the thin man is silent.','此刻，瘦男人没有出声。'),
  view('attire',['examine pipe','examine hat','查看烟斗','查看帽子'],"You don't see anything unusual about that.",'你没看出什么异样。'),
  view('shelter',['examine shelter','look behind shed','看棚后','看储物棚后面','查看掩体','查看覆土掩体'],
    'The square shelter is built of heavy timber, covered with a thick layer of earth on the north side. '+entrance,
    '方形掩体由粗重的木料搭成，北面覆着厚厚一层土。'+light),
  view('inside',['look inside shelter','look in shelter','往掩体里看'],
    "The shelter appears to be crowded with men and equipment. But you can't see much detail from where you're standing.",
    '掩体里似乎挤满了人和设备。从你站的地方看不清细节。'),
  view('entrance',['examine entrance','查看入口'],entrance,light),
  view('murmur',['listen to shelter','听掩体'],'Muted voices and crackling radios can be heard inside the shelter.',
    '掩体里隐约传来低低的人声和无线电的噼啪声。'),
  view('jeeps',['examine jeep','examine jeeps','查看吉普车'],"The jeeps are near the shelter's entrance.",'吉普车停在掩体入口附近。'),
  view('soldiers',['examine men','examine soldiers','查看士兵'],soldiers),
  view('hidden',['hide behind shed','躲到棚后'],"You're already behind the shed.",'你已经在棚后了。'),
  view('under',['look under shed','看储物棚下面'],"You don't see anything unusual under the shed.",'棚子底下没什么异样。'),
  view('closed',['search shed','look through shed','enter shed','go to shed','搜查储物棚','进入储物棚'],"You can't see any opening here.",'你没看到可以进去的地方。'),
  view('distant',['enter jeep','enter jeeps','take jeep','get in jeep','climb into jeep','上吉普车'],"You couldn't do that from where you're standing.",'你离得太远，没法这么做。'),
  view('inside_jeep',['look inside jeep','look in jeep','look inside jeeps','看车里'],"Little can be seen from where you're standing.",'从你站的地方望去，看不清多少东西。'),
  view('trenches',['examine trenches','查看壕沟'],"The trenches are near the shelter's entrance.",'壕沟就在掩体入口附近。'),
  view('gis',['listen to soldiers','听士兵'],'At the moment, the GIs are silent.','此刻，士兵们都没出声。'),
  view('climb',['climb shed','爬上储物棚'],'The shed is too high.','棚子太高了。'),
  view('touch',['touch shed','摸储物棚'],"Fiddling with the shed wouldn't do anything useful.",'摆弄棚子也没什么用。'),
];
for(const [term,cn] of [['guards','警卫'],['wall','墙'],['door','门']]){
  const msg="You can't see any "+term+" here.\n\n这里看不到"+cn+'。';
  missing.set(term==='door'?'open door':'examine '+term,msg);
  missing.set(term==='door'?'开门':'查看'+cn,msg);
}
for(const [term,cn] of [['radios','无线电'],['engines','引擎']]){
  const msg='[The word "'+term+'" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“'+cn+'”这个词。]';
  missing.set('listen to '+term,msg);missing.set('听'+cn,msg);
}
export function parseShedAction(s,text){
  if(s.room!==ROADSIDE_SHED)return null;
  if(throughShelterLens(text))return {type:'simple',verb:'shed_lens',noun:'shelter'};
  const keyAction=parseShedKey(s,text);
  if(keyAction)return keyAction;
  let key=text.replace(/\bthe /g,'').replace(/^(?:x|look at) /,'examine ')
    .replace(/storage shed$/,'shed').replace(/bunker$/,'shelter');
  // A bare "man" refers to the men by the jeeps while the doorway is empty.
  if(/^(?:examine|listen to|talk to) man$/.test(key))
    key=key.replace(/man$/,shedView(s).man?'thin man':'soldiers');
  const speaker=['talk to thin man','招呼瘦男人'].includes(key)?'man':
    ['talk to soldiers','招呼士兵'].includes(key)?'soldiers':null;
  if(speaker)return {type:'simple',verb:'shed_call',noun:speaker};
  if(/^(?:(?:enter|go in) (?:shelter|entrance)|(?:go to|walk to|run to|approach) (?:shelter|entrance|jeeps?|soldiers))$/.test(key)
    || /^(?:走向|靠近|跑向)(?:掩体|吉普车|士兵|入口)$/.test(key)||key==='进入掩体')
    return {type:'simple',verb:'approach_shelter',noun:'shelter',running:/^(?:run |跑向)/.test(key)};
  if(missing.has(key))return {type:'simple',verb:'shed_missing',noun:key};
  if(views.has(key))return {type:'simple',verb:'shed_view',noun:views.get(key)};
  const noun=['listen to jeeps','listen to jeep','听吉普车'].includes(key)?'outside':listenTargets.get(key);
  return noun?{type:'simple',verb:'roadside_listen',noun}:null;
}
export const freeShedObservation=cmd=>cmd?.verb==='shed_missing'?missing.get(cmd.noun):null;

export function shedChoices(s,input){
  if(s.dead||s.room!==ROADSIDE_SHED)return [];
  const keyActions=keyChoices(s,input);
  if(keyActions.length)return keyActions;
  const choices={
    'examine shed':[['探头张望','look behind shed'],['俯身查看','look under shed'],['贴近听','listen to shed']],
    'examine shelter':[['往里看','look inside shelter'],['细看入口','examine entrance'],['倾听','listen to shelter'],['靠近掩体','enter shelter']],
    'examine entrance':[['靠近掩体','enter shelter']],
    'examine jeeps':[['细看士兵','examine soldiers'],['倾听','listen to jeeps']],
    'examine soldiers':[['走近些','go to soldiers'],['倾听','listen to soldiers'],['打招呼','talk to soldiers']],
    'talk to soldiers':[['再喊一声','talk to soldiers']],
  };
  if(shedView(s).man){
    choices['examine thin man']=[['再看一眼','examine thin man'],['倾听','listen to thin man'],['打招呼','talk to thin man']];
    choices['listen to thin man']=[['打招呼','talk to thin man']];
    choices['talk to thin man']=[['再喊一声','talk to thin man']];
    choices['examine entrance'].unshift(['细看人影','examine thin man']);
  }
  const key=input==='look behind shed'?'examine shelter':input;
  return (choices[key]??[]).map(([label,command])=>({id:'shed-'+command.replaceAll(' ','-'),label,command}));
}

export function roadsideShedRoom(northExit,roadEvents){
  return {
    name:'Behind the Shed',cn:'储物棚后方',
    desc:shelterDescription,onEnter:enterShed,
    exits:()=>({
      n:northExit,
      ne:{to:ROADSIDE_SHED,canRun:true,confirmation:true},
      e:{...enterSouthernDirtRoad(ROADSIDE_SHED),walkTurns:1,
        text:'You slip quietly around the back of the shed.\n\n你悄悄绕过了储物棚。'},
      se:enterSouthernDirtRoad(ROADSIDE_SHED),
      s:{to:ROADSIDE_SHED,canRun:true,confirmation:true},
      sw:junctionDesertEntrance,w:junctionDesertEntrance,nw:junctionDesertEntrance,
    }),
    events:[...details,...roadEvents,...opticActions,shelterLensEvent,
      {id:'roadside_shed_structure',match:{verb:['examine'],noun:['shed','storage shed','棚屋','储物棚','铁皮棚']},
        text:"It's a nondescript metal structure, just large enough to hide behind.\n\n这是一间不起眼的金属棚屋，大小刚好能挡住一个人。"},
      {id:'roadside_shed_sounds',match:{verb:['roadside_listen'],noun:['outside']},
        text:'You hear the mutter of idling engines.\n\n你听见引擎空转的低沉声响。'},
      {id:'roadside_shed_silent',match:{verb:['roadside_listen'],noun:['shed']},
        text:'At the moment, the shed is silent.\n\n此刻，棚屋里没有动静。'},
      {id:'roadside_shed_road_silent',match:{verb:['roadside_listen'],noun:['road']},
        text:'At the moment, the south road is silent.\n\n此刻，南面的公路上没有动静。'}],
  };
}
