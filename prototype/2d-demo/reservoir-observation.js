// Both banks share a focus setting. Looking at the water through the lenses
// targets the reservoir, but with the naked eye the two descriptions differ.
export const bankFocus={reservoir:1,windmill:2,ladder:12};
const names=new Map([
  ['windmill','windmill'],['风车','windmill'],['reservoir','reservoir'],['蓄水池','reservoir'],
  ['水库','reservoir'],['water','water'],['水面','water'],['池水','water'],
]);
const shore=s=>['north_reservoir','south_reservoir','under_windmill'].includes(s.room);
const millParts=new Map([
  ['ladder','ladder'],['rungs','ladder'],['梯子','ladder'],['木梯','ladder'],['梯级','ladder'],
  ['landing','windmill'],['planks','windmill'],['beams','windmill'],
  ['木台','windmill'],['木板','windmill'],['横梁','windmill'],
]);

export function parseBankObservation(s,input){
  if(!shore(s))return null;
  const under=s.room==='under_windmill';
  const name=text=>names.get(text)||(under?millParts.get(text):null);
  if(under){
    if(['look up','抬头看','向上看'].includes(input))return {type:'simple',verb:'examine',noun:'ladder'};
    const climb=/^(?:climb|go up) (?:the )?(ladder|rungs|windmill|landing)$/.test(input)||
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
  if(s.room==='south_reservoir')return null;
  const match=/^(examine|x|look at|look inside|look in|listen to) (?:the )?(.+)$/.exec(input)
    ||/^(观察|查看|往里看|倾听|听)(.+)$/.exec(input);
  const noun=match&&name(match[2]);
  if(!noun)return null;
  const verb=['listen to','倾听','听'].includes(match[1])?'bank_listen'
    :['look inside','look in','往里看'].includes(match[1])?'bank_inside':'examine';
  return {type:'simple',verb,noun};
}

export function freeBankObservation(s,cmd,room){
  if(!shore(s))return null;
  if(s.room==='under_windmill'){
    // A failed directional move is free. Trying the ladder itself is a turn.
    if(cmd.dir==='u'&&s.hasFlag('binoculars_broken'))return room.exits(s).u.fail;
    if(cmd.verb==='examine'&&cmd.noun==='platform')return "You can't see any platform here.\n\n这里看不到平台。";
  }
  if(cmd.verb==='examine'&&cmd.noun2==='binoculars'&&['windmill','reservoir','ladder'].includes(cmd.noun)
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
  return {id:'north_bank_'+id,match:{verb,noun},text};
}
export const bankObservations=[
  observation('water',['examine','bank_inside'],['water'],
    reservoirViews.water),
  observation('reservoir',['examine'],['reservoir'],
    reservoirViews.reservoir),
  observation('inside',['bank_inside'],['reservoir'],
    reservoirViews.inside),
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
