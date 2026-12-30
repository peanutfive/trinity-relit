import {vertexShadowView} from './islet-shadow.js';
import {solarPosition} from './river-sun.js';

const directions=[['west','西'],['northwest','西北'],['north','北'],['northeast','东北'],['east','东']];
const notices=new Map([
  [13,'The edge of a shadow inches into view.\n\n一道影子的边缘慢慢移入视野。'],
  [20,'The shadow moves slowly northward.\n\n影子缓缓向北移去。'],
  [24,"The shadow inches northward. It's almost out of sight.\n\n影子一点点向北挪动，就快看不见了。"],
  [26,'The edge of the shadow disappears northward.\n\n影子的边缘消失在北方。'],
]);
export function summitShade(s){
  const {sector,leverUp}=vertexShadowView(s);
  if(sector!==1)return '';
  return leverUp?'A triangular shadow creeps across the ground.\n\n一道三角形的影子在地上缓缓移动。':
    'A triangular shadow lies across the ground.\n\n地上横着一道三角形的影子。';
}
export function summitWait(s){
  if(s.room!=='summit')return Infinity;
  const {sector,phase,leverUp}=vertexShadowView(s);
  if(leverUp)for(const tick of notices.keys()){
    const left=tick-sector*13-phase;
    if(left>0)return left;
  }
  return Infinity;
}
export function reportSummitShade(s,e,before,moves){
  if(s.room!=='summit'||!before.leverUp)return;
  for(let i=1;i<=moves;i++){
    const line=notices.get(before.sector*13+before.phase+i);
    if(line)e.print(line);
  }
}

// The observer sees the old bearing first. The clock advances in postTurn,
// including on the move when the tip enters or leaves this room.
const sight=(reply,free=false)=>({type:'simple',verb:'summit_view',reply,free});
export function parseSummitView(s,text){
  if(s?.room!=='summit')return;
  const dir=/^look (n|north|ne|northeast|e|east|se|southeast|s|south|sw|southwest|w|west|nw|northwest)$/.exec(text);
  if(dir)return sight((s.flipped?['w','west']:['e','east']).includes(dir[1])?
    'You see the giant triangle that way.\n\n从那边望去，可以看见巨大的三角形。':
    'You see the forest that way.\n\n那边是一片树林。');
  const {sector,leverUp}=vertexShadowView(s);
  if(/^(?:follow (?:the )?shadow|追随影子|跟上影子)$/.test(text)){
    if(sector!==1)return sight("You couldn't do that from where you're standing.\n\n你站在这里，没法跟上那道影子。",true);
    return sight(leverUp?
      "You follow the shadow's sweep northward.\n\nYou'd tumble down the hill if you went that way.\n\n你跟着影子向北走去。\n\n往那边走，你会从山上滚下去。":
      "The shadow doesn't seem to be moving at the moment.\n\n影子眼下似乎一动也不动。");
  }
  const match=/^(?:(?:examine|look at|x) (?:the )?|(?:观察|查看|看))(.+)$/.exec(text);
  if(!match)return;
  const noun=match[1];
  if(['summit','hill','山丘','山顶'].includes(noun))return {type:'meta',cmd:'look'};
  if(['triangle','giant triangle','三角形'].includes(noun) ||
    noun==='gnomon' && !s.has('gnomon')&&!s.inRoom('gnomon'))
    return sight('Its dark edge divides the sky like a razor.\n\n它漆黑的边缘像剃刀一样割开天空。');
  if(/^(?:toadstools?|mushrooms?|菌群|毒菌|蘑菇)$/.test(noun))
    return sight('The toadstools become more numerous as your eyes sweep '+(s.flipped?'east':'west')+'ward.\n\n目光往'+(s.flipped?'东':'西')+'扫去，毒菌越来越密。');
  if(!['point','tip','shadow','影子','影尖','长影'].includes(noun))return;
  if(sector===1)return sight(leverUp?
    'Its sharp point is sweeping slowly northward.\n\n尖尖的影子正缓缓向北扫去。':
    'Its sharp point lies motionless across the ground.\n\n影尖静静地落在地上。');
  if(['point','tip','影尖'].includes(noun))
    return sight("You can't see any "+(noun==='point'?'point':'tip')+" here.\n\n这里看不到影尖。",true);
  const [en,cn]=directions[solarPosition(s)];
  return sight('The long shadow stretches '+en+' across the ground below.\n\n长影在山下的地面上向'+cn+'延伸。');
}
