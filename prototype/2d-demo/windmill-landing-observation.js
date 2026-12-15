import {reservoirViews} from './reservoir-observation.js';

const targets=new Map([
  ['landing','planks'],['plank','planks'],['planks','planks'],['木台','planks'],['木板','planks'],
  ['ladder','ladder'],['rungs','ladder'],['木梯','ladder'],['梯子','ladder'],['梯级','ladder'],
  ['reservoir','reservoir'],['蓄水池','reservoir'],['水库','reservoir'],['water','water'],['池水','water'],['水面','water'],
  ['ground','ground'],['地面','ground'],['windmill','windmill'],['风车','windmill'],
]);
const absent={floor:'地板',deck:'平台',beam:'横梁',rung:'梯级'};

export function parseLandingObservation(input){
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

export function missingLandingView(cmd){
  if(cmd.verb!=='examine'||!Object.hasOwn(absent,cmd.noun))return null;
  return "You can't see any "+cmd.noun+" here.\n\n这里看不到"+absent[cmd.noun]+'。';
}

const views={
  ...reservoirViews,
  planks:'The landing overlooks the edge of the adjacent reservoir. Its planks are gray and rotten with age.\n\n从木台上可以俯瞰旁边的蓄水池边沿。脚下的木板已经发灰，年久腐朽。',
  ladder:'The ladder leads down the side of the windmill.\n\n梯子沿着风车的一侧向下延伸。',
  below:'You see the reservoir down below.\n\n蓄水池就在脚下。',
  take_fixed:"That's impossible.\n\n那不可能。",
};

// Leave strain and collapse entirely to the landing's onTurn, including
// the observation that finally tips the planks.
export const landingObservationEvents=[
  ...Object.entries(views).map(([noun,text])=>({
    id:'landing_view_'+noun,match:{verb:['landing_view'],noun:[noun]},text,
  })),
  {id:'landing_ground',match:{verb:['landing_view'],noun:['ground']},
    when:s=>s.inRoom('binoculars'),text:'You see a pair of binoculars on the ground.\n\n脚下放着一副望远镜。'},
  {id:'landing_surroundings',match:{verb:['landing_view'],noun:['windmill','ground']},
    act(s,eng){eng.describeRoom();},text:''},
];
