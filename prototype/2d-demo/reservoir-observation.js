import {parseStairway,freeStairway} from './reservoir-stairs.js';
import {roadrunnerView} from './roadrunner-story.js';

// Both banks share a focus setting. Looking at the water through the lenses
// targets the reservoir, but with the naked eye the two descriptions differ.
export const bankFocus={reservoir:1,windmill:2,ladder:12,stairway:13};
const names=new Map([
  ['windmill','windmill'],['风车','windmill'],['reservoir','reservoir'],['蓄水池','reservoir'],
  ['水库','reservoir'],['water','water'],['水面','water'],['池水','water'],
]);
const waterLevel=s=>s.room==='reservoir'||s.room==='edge_reservoir';
const shore=s=>waterLevel(s)||['north_reservoir','south_reservoir','under_windmill'].includes(s.room);
const basinParts=new Map([
  ['edge of reservoir','reservoir'],['edge of the reservoir','reservoir'],['concrete sides','reservoir'],
  ['pool','reservoir'],['池壁','reservoir'],['混凝土池壁','reservoir'],
  ['stairs','stairway'],['stairway','stairway'],['台阶','stairway'],['石阶','stairway'],['楼梯','stairway'],
  ['landing','windmill'],['木台','windmill'],
]);
const simple=(verb,noun)=>({type:'simple',verb,noun});
const absent={edge:'边缘',wall:'墙',steps:'台阶',ladder:'梯子',stairs:'楼梯',floor:'地板'};
const missingViews={
  timbers:'[The word "timbers" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“timbers”这个词。]',
  blades:'[The word "blades" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“blades”这个词。]',
  staircase:'[The word "staircase" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“staircase”这个词。]',
  bottom:"You can't see the bottom from here.\n\n从这里看不到池底。",
  inside:'[What do you want to look in?]\n\n[你想往什么里面看？]',
  rim:'[The word "rim" isn\'t in the vocabulary that you can use.]\n\n[这里不能使用“rim”这个词。]',
  which_sides:'Which sides do you mean, the reservoir or the windmill?\n\n你想看蓄水池的侧面，还是风车的侧面？',
  which_bottom:'Which bottom do you mean, the reservoir or the windmill?\n\n你想看蓄水池的底部，还是风车的底部？',
};

const millParts=new Map([
  ['ladder','ladder'],['rungs','ladder'],['梯子','ladder'],['木梯','ladder'],['梯级','ladder'],
  ['landing','windmill'],['planks','windmill'],['beams','windmill'],
  ['木台','windmill'],['木板','windmill'],['横梁','windmill'],
]);

// Keep visual verbs as "examine" so the same darkness rule also
// covers looking around, checking the bottom and looking up.
function submergedView(input){
  if(['全部拿起','全部拿走','拿全部','打捞散物'].includes(input))return simple('take','all');
  if(/^(?:look up|抬头看|向上看|(?:examine|look at|x) (?:the )?surface|(?:观察|查看)水面)$/.test(input))
    return simple('examine','surface');
  if(/^(?:look around|look down|往下看|向下看|低头看)$/.test(input)||
    /^(?:examine|look at|look in|look inside|x) (?:the )?(?:water|reservoir|bottom(?: of (?:the )?reservoir)?)$/.test(input)||
    /^(?:观察|查看|往里看)(?:池底|池水|水库|蓄水池|水底)$/.test(input))return simple('examine','bottom');
  if(input==='listen'||input==='听')return simple('underwater_listen','ambient');
  if(/^(?:listen to (?:the )?(?:water|reservoir)|(?:听|倾听)(?:池水|水声|水|蓄水池))$/.test(input))
    return simple('underwater_listen','water');
  return null;
}

const onBank=s=>s.room==='north_reservoir'||s.room==='south_reservoir';

export function shoreChoices(s,input){
  if(!onBank(s)||s.dead)return [];
  if(input==='examine windmill')return [
    {id:'mill-behind',label:'看看风车背后',command:'look behind windmill'},
    {id:'mill-under',label:'看风车下方',command:'look under windmill'},
    {id:'mill-listen',label:'静听片刻',command:'listen to windmill'}
  ];
  if(input==='look under windmill')return [{id:'mill-ladder',label:'细看木梯',command:'examine ladder'}];
  if(input==='examine ladder')return [{id:'mill-reach',label:'试着攀爬',command:'climb ladder'}];
  if(input==='examine water')return [{id:'shore-listen',label:'静听水声',command:'listen to water'}];
  return [];
}

export function parseBankObservation(s,input){
  if(s.room==='underwater')return submergedView(input);
  if(!shore(s))return null;
  const stair=parseStairway(s,input);
  if(stair)return stair;
  const under=s.room==='under_windmill';
  const south=s.room==='south_reservoir',near=waterLevel(s);
  if(onBank(s)){
    const t=input.replace(/\bthe /g,'');
    if(['look behind windmill','看风车背后','看风车后面'].includes(t))return simple('bank_behind','windmill');
    if(['look under windmill','看风车下方','看风车下面'].includes(t))return simple('bank_under','windmill');
    if(['look behind reservoir','look under reservoir','看池壁后面','看池壁下面'].includes(t))return simple('examine','water');
    if(['smell water','闻池水'].includes(t))return simple('bank_smell','water');
    if(/^(?:climb (?:ladder|windmill)|爬上?(?:梯子|木梯|风车))$/.test(t))return simple('bank_distant','windmill');
    if(/^(?:(?:look at|examine|x) ladder|(?:观察|查看)(?:梯子|木梯))$/.test(t))return simple('examine','ladder');
    if(south&&/^(?:look under (?:stairs|stairway)|看台阶下面)$/.test(t))return simple('stair_detail','foot');
  }
  const name=text=>names.get(text)||((under||south)&&millParts.get(text))||
    ((south||near)&&basinParts.get(text))||null;
  if(near||south){
    if(['look down','低头看','往下看','向下看'].includes(input)){
      if(near)return simple('examine','water');
      if(roadrunnerView(s).visible&&!s.roomItems().length)return simple('bank_ground','roadrunner');
    }
    if(near){
      if(['look up','抬头看','向上看'].includes(input))return simple('bank_sky','sky');
      const vague=/^(?:examine|x|look at) (?:the )?(rim|sides|bottom)$/.exec(input)?.[1];
      if(vague)return simple('bank_missing',vague==='rim'?vague:'which_'+vague);
      if(input==='look in')return simple('bank_missing','inside');
      if(input==='look through water')return simple('examine','water');
      if(/^(?:examine|x|look at) (?:the )?bottom of (?:the )?reservoir$/.test(input)||input==='观察池底')
        return simple('bank_missing','bottom');
    }
    const absentTarget=/^(?:climb|look over|look at|examine|x) (?:the )?(edge|wall|steps|ladder|stairs)(?: through binoculars)?$/.exec(input)?.[1];
    if(['edge','wall','steps'].includes(absentTarget))return simple('bank_missing',absentTarget);
    if(near&&(/^(?:观察|查看|爬|爬上)(?:梯子|木梯)$/.test(input)||absentTarget==='ladder'))
      return simple('bank_missing','ladder');
    if(s.room==='reservoir'&&(/^(?:观察|查看)(?:台阶|楼梯|石阶)$/.test(input)||absentTarget==='stairs'))
      return simple('bank_missing','stairs');
    if(south){
      if(/^(?:climb|go up) (?:the )?reservoir$/.test(input)||
        /^(?:爬|爬上|走上|上)蓄水池$/.test(input))return {type:'direction',dir:'u'};
    }
  }
  if(under){
    if(['look up','抬头看','向上看'].includes(input))return {type:'simple',verb:'examine',noun:'ladder'};
    const climb=/^use (?:the )?ladder$/.test(input)||/^(?:climb|go up) (?:the )?(ladder|rungs|windmill|landing)$/.test(input)||
      /^(?:爬|爬上|攀爬)(?:木梯|梯子|风车|木台)$/.test(input);
    if(climb)return s.hasFlag('binoculars_broken')
      ?{type:'simple',verb:'climb',noun:'ladder'}:{type:'direction',dir:'u'};
    if(/^(?:take|get) (?:the )?(ladder|landing)$/.test(input)||/^拿(?:木梯|梯子|木台)$/.test(input)){
      return {type:'simple',verb:'take_mill_part',noun:'ladder'};
    }
  }
  const lens=/^(?:look at|examine|observe) (?:the )?(.+?) (?:through|with) (?:the )?(?:pair of )?binoculars$/.exec(input)
    ||/^look through (?:the )?(?:pair of )?binoculars at (?:the )?(.+)$/.exec(input)
    ||/^(?:用|透过)(?:双筒)?望远镜(?:观察|看)(.+)$/.exec(input);
  if(lens){
    const target=name(lens[1]);
    if(!target)return null;
    return {type:'compound',verb:'examine',noun:target==='water'?'reservoir':target,prep:'through',noun2:'binoculars'};
  }
  const match=/^(examine|x|look at|look inside|look in|listen to) (?:the )?(.+)$/.exec(input)
    ||/^(观察|查看|往里看|倾听|听)(.+)$/.exec(input);
  const noun=match&&name(match[2]);
  if(!noun)return null;
  const verb=['listen to','倾听','听'].includes(match[1])?'bank_listen'
    :['look inside','look in','往里看'].includes(match[1])?'bank_inside':'examine';
  return {type:'simple',verb,noun};
}

export function freeBankObservation(s,cmd,room){
  const stopped=freeStairway(s,cmd);
  if(stopped)return stopped;
  if((s.room==='reservoir'||s.room==='underwater')&&cmd.type==='direction'){
    if(s.room==='underwater'&&cmd.dir==='in')return "You're already inside.\n\n你已经在里面了。";
    const exit=room.exits(s)[cmd.dir];
    if(exit?.to===s.room&&exit.fail)return exit.fail;
  }
  if(!shore(s))return null;
  if(cmd.verb==='bank_missing'){
    if(Object.hasOwn(missingViews,cmd.noun))return missingViews[cmd.noun];
    if(Object.hasOwn(absent,cmd.noun))return "You can't see any "+cmd.noun+" here.\n\n这里看不到"+absent[cmd.noun]+'。';
  }
  if(s.room==='under_windmill'){
    // A failed directional move is free. Trying the ladder itself is a turn.
    if(cmd.dir==='u'&&s.hasFlag('binoculars_broken'))return room.exits(s).u.fail;
    if(cmd.verb==='examine'&&cmd.noun==='platform')return "You can't see any platform here.\n\n这里看不到平台。";
  }
  if(cmd.verb==='examine'&&cmd.noun2==='binoculars'&&Object.hasOwn(bankFocus,cmd.noun)
     &&!s.has('binoculars')&&!s.inRoom('binoculars')){
    return "You can't see any binoculars here.\n\n这里看不到望远镜。";
  }
  return null;
}

export const reservoirViews={
  inside:'The reservoir is filled to the brim with black, murky water.\n\n蓄水池里盛满了黑沉浑浊的水。',
  reservoir:'The reservoir resembles a big aboveground swimming pool, sixty feet long and thirty across, with tall concrete sides.\n\n蓄水池像座大型地上游泳池，长六十英尺、宽三十英尺，四周是高高的混凝土池壁。',
  water:'You stand on tiptoe and peer into the reservoir. But little can be seen beneath the murky water.\n\n你踮起脚朝蓄水池里看，浑浊的水下几乎什么也看不清。',
};

function observation(id,verb,noun,text){
  return {id:'bank_'+id,match:{verb,noun},text};
}
export const shoreObservations=[
  observation('distant_mill',['bank_distant'],['windmill'],
    "You couldn't do that from where you're standing.\n\n你站的地方离风车太远，爬不到那儿。"),
  observation('mill_behind',['bank_behind'],['windmill'],
    "There's nothing behind the windmill.\n\n风车背后什么也没有。"),
  observation('mill_under',['bank_under'],['windmill'],
    "You don't see anything unusual under the windmill.\n\n风车下面没什么异样。"),
  observation('water_smell',['bank_smell'],['water'],
    'It smells just like a reservoir.\n\n闻起来就是蓄水池的气味。'),
];
export const bankObservations=[
  observation('water',['examine','bank_inside'],['water'],
    s=>waterLevel(s)?'Little can be seen beneath the murky water.\n\n浑浊的水下几乎什么也看不清。':reservoirViews.water),
  observation('reservoir',['examine'],['reservoir'],
    reservoirViews.reservoir),
  observation('inside',['bank_inside'],['reservoir'],
    s=>s.room==='reservoir'?"The reservoir you're in is filled to the brim with black, murky water.\n\n你所在的蓄水池里盛满了黑沉浑浊的水。":reservoirViews.inside),
  observation('windmill',['examine'],['windmill'],s=>{
    const broken=s.hasFlag('binoculars_broken');
    return 'The windmill is a squat, unsightly affair of beams and planks. A rickety ladder climbs the side to a '+
      (broken?'broken-down':'square')+' landing near the top.\n\n这座风车用横梁和木板搭成，矮墩墩的，模样并不好看。侧面一架摇摇晃晃的梯子通向靠近顶端的'+(broken?'破损木台。':'方形木台。');
  }),
  observation('mill_inside',['bank_inside'],['windmill'],
    "Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"),
  observation('mill_sound',['bank_listen'],['windmill'],
    'At the moment, the windmill is silent.\n\n此刻，风车悄无声息。'),
  observation('water_sound',['bank_listen'],['reservoir','water'],
    'At the moment, the reservoir is silent.\n\n此刻，蓄水池静悄悄的。'),
];

export const stairView=observation('stairs',['examine'],['stairway'],s=>s.room==='edge_reservoir'
  ?'The stairway leads down to the ground.\n\n台阶向下通到地面。'
  :'The stairway leads up to the edge of the reservoir.\n\n台阶向上通到蓄水池边沿。');
export const ladderView=observation('ladder',['examine'],['ladder'],
  'The ladder leads up the side of the windmill.\n\n梯子沿着风车的一侧向上延伸。');
export const skyView=observation('sky',['bank_sky'],['sky'],
  "You don't see anything unusual.\n\n你没看到什么异样。");
