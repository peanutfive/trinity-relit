// The same stairway is visible from both landings. A named climb at the
// wrong end takes time. Directional travel still uses the room's exits.
const shore='south_reservoir',rim='edge_reservoir';
const atStairs=s=>s.room===shore||s.room===rim;
const detail=noun=>({type:'simple',verb:'stair_detail',noun});
const views={
  top:"You're already at the top of the stairway.\n\n你已经站在台阶顶端了。",
  foot:"You're already at the bottom of the stairway.\n\n你已经站在台阶底下了。",
  listen:'At the moment, the stairway is silent.\n\n此刻，台阶上没有动静。',
  touch:"Fiddling with the stairway wouldn't do anything useful.\n\n摆弄台阶没什么用。",
  stairs:'You see the stairway that way.\n\n往那边看，能看见台阶。',
  reservoir:'You see the reservoir that way.\n\n往那边看，能看见蓄水池。',
  windmill:'You see the windmill that way.\n\n往那边看，能看见风车。',
  house:'You see the ranch house that way.\n\n往那边看，能看见牧场房屋。',
  insideDirection:"You can't look inside a direction.\n\n方向没有里外之分。",
  inside:"You can't look inside a stairway.\n\n没法往台阶里面看。",
  impossible:"That's impossible.\n\n那不可能。",
  close:"The pair of binoculars won't focus that closely.\n\n距离太近，望远镜对不上焦。",
  desert:'You see the desert that way.\n\n往那边望去是一片沙漠。',
};
export const stairDetails=Object.entries(views).map(([noun,text])=>({
  id:'stair_detail_'+noun,match:{verb:['stair_detail'],noun:[noun]},text,
}));
const bearings=['n','ne','e','se','s','sw','w','nw'];
const compass=['north','northeast','east','southeast','south','southwest','west','northwest'];
const chinese=['北','东北','东','东南','南','西南','西','西北'];
const sightlines={
  [shore]:{n:'stairs',ne:'windmill',nw:'house'},
  [rim]:{n:'reservoir',s:'stairs',w:'house'},
};
export function freeStairway(s,cmd){
  if(!atStairs(s)||cmd.type!=='direction')return null;
  if(s.room===rim){
    if(cmd.dir==='out')return "You're already outside.\n\n你已经在外面了。";
    if(bearings.includes(cmd.dir)&&!['n','s'].includes(cmd.dir))
      return "You'd tumble over the edge of the reservoir if you went that way.\n\n往那边走会从池沿摔下去。";
  }
  if(cmd.dir===(s.room===shore?'d':'u'))return "You can't go that way.\n\n那边走不通。";
  return null;
}
export function parseStairway(s,input){
  if(!atStairs(s))return null;
  const up=s.room===shore;
  if(up&&['look up','抬头看','向上看'].includes(input))return {type:'simple',verb:'examine',noun:'stairway'};
  if(input==='look in')return {type:'simple',verb:'bank_missing',noun:'inside'};
  const look=/^look (in )?([a-z]+)$/.exec(input)||/^向(里)?([东南西北]+)看$/.exec(input);
  if(look){
    const name=look[2],dir=bearings.includes(name)?name:bearings[compass.indexOf(name)]??bearings[chinese.indexOf(name)];
    if(dir)return detail(look[1]?'insideDirection':sightlines[s.room][dir]??'desert');
  }
  if(input==='go up'||input==='go down')return {type:'direction',dir:input==='go up'?'u':'d'};
  if((s.has('binoculars')||s.inRoom('binoculars'))&&/^(?:look at (?:the )?ground through (?:the )?binoculars|用望远镜看地面)$/.test(input))
    return detail('close');
  if(/^(?:x|examine|look at) (?:the )?staircase$/.test(input))
    return {type:'simple',verb:'bank_missing',noun:'staircase'};
  const match=/^(go up|ascend|climb|climb up|climb down|go down|descend|listen to|touch|enter|take|use|look in) (?:the )?(?:stairs|stairway)$/.exec(input)
    ||/^(爬上|攀爬|走上|上|下|走下|使用|进入|倾听|听|摸|触摸)(?:楼梯|台阶|石阶)$/.exec(input);
  if(!match)return null;
  if(['enter','take','进入'].includes(match[1]))return detail('impossible');
  if(match[1]==='look in')return detail('inside');
  if(['use','使用'].includes(match[1]))return {type:'direction',dir:up?'u':'d'};
  if(['listen to','听','倾听'].includes(match[1]))return detail('listen');
  if(['touch','摸','触摸'].includes(match[1]))return detail('touch');
  const down=['go down','climb down','descend','走下','下'].includes(match[1]);
  if(down===up)return detail(up?'foot':'top');
  return {type:'direction',dir:down?'d':'u'};
}
export function stairChoices(s,input){
  if(!atStairs(s))return [];
  if(input==='examine reservoir'||input==='look in reservoir')
    return [{id:'bank-observe-stairs',label:'细看台阶',command:'examine stairs'}];
  if(input!=='examine stairs')return [];
  const up=s.room===shore;
  return [
    {id:'stairs-listen',label:'听听动静',command:'listen to stairs'},
    {id:'stairs-travel',label:up?'走上台阶':'走下台阶',command:up?'go up stairs':'go down stairs'},
  ];
}
