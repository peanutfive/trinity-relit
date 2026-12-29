import { withinReach } from './interaction-targets.js';

// Give the player control over ambiguous targets without consulting the solution.
export function gardenTargets(objects, player) {
  return objects.filter(o=>(!o.pointerOnly||o.selectable) && withinReach(player,o))
    .flatMap(o=>o.alternate?[o,o.alternate]:[o]);
}

export function cycleGardenTarget(objects, player, current, step=1) {
  const choices=gardenTargets(objects,player);
  const i=choices.findIndex(o=>o.id===current);
  if(!choices.length)return null;
  return choices[i<0 ? (step>0?0:choices.length-1) : (i+step+choices.length)%choices.length];
}

export function gardenFeedback(item,target,state) {
  if(target.id==='broad_walk:woman' && item!=='bag'){
    if(state?.hasFlag('bag_bought'))return '已经付过钱了。她正望着地上的鸽子。';
    if(item==='credit_card')return '她手里只有一把零钱。这里刷不了卡。';
    return '她伸着手，嘴里仍在念叨着三十便士。';
  }
  if(item==='ball' && target.id==='lancaster_gate:tree' && !state?.hasFlag('umbrella_woman_done'))
    return '树下还站着人，不能往那儿扔球。';
  if(item==='coin' && target.id==='the_wabe:sundial')
    return '硬币恰好有七条边，但盘上没有放硬币的凹槽。只有中央的指针接着底座。';
  if(item==='coin' && target.id==='item:gnomon')
    return '硬币插不进去。指针底部倒有一圈细细的接缝。';
  if(item==='coin' && target.kind==='birds')return '鸽子只顾在草里找吃的。';
  if(item==='bag' && target.id==='broad_walk:woman')return '面包屑已经在你手里了。';
  if(item==='umbrella' && target.kind==='pram')return '你还站在车外，伞柄也没地方固定。';
  if(['coin','small_coin'].includes(item) && ['tree','umbrella'].includes(target.kind))
    return '这么小的硬币，很难打中树枝。';
  return '手里的东西用不到这里。';
}

export function drawGardenFocus(ctx,target,time) {
  const offset={woman:33,boy:24,headphones:4,birds:9,ruby:10,ball:12,gnomon:11,
    umbrella:29,pram:32,sundial:34,tree:43,sign:35,door:49,boats:12,dish:7};
  const [x,y]=target.focusPoint??[target.x,target.y-(target.id==='lancaster_gate:umbrella-tree'?22:offset[target.kind]??14)];
  ctx.save();
  ctx.translate(x,Math.max(6,y-2+Math.sin(time*3)*.7));
  ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(0,1);ctx.lineTo(3,-2);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.strokeStyle='#37291ed6';ctx.lineWidth=2.5;ctx.stroke();
  ctx.strokeStyle='#ffe2a0';ctx.lineWidth=1.3;ctx.stroke();
  ctx.restore();
}

// The angry lawn releases the traveller back at the same legal foot position.
// This visual path does not run a second command or move the actual collider.
export function drawLawnRebuff(c,player,state,progress,drawActor,drawProp,withUmbrella=true){
  const t=Math.min(1,progress);
  const ease=n=>{const v=Math.max(0,Math.min(1,n));return v*v*(3-2*v);};
  const travel=ease((t-.12)/.37)-ease((t-.61)/.32);
  const caught=ease((t-.45)/.13)-ease((t-.73)/.19);
  const x=player.x+(362-player.x)*travel,y=player.y+(197-player.y)*travel;
  c.save();
  c.translate(x,y);
  c.rotate(-.22*travel+.96*caught);
  drawActor(c,0,0,'#bca071','right',t*28,false,{moving:true,blend:travel,time:t*2.25});
  if(withUmbrella)drawProp(c,{kind:'umbrella',x:6,y:-19,visualOptions:{
    openness:ease(t/.14)-ease((t-.81)/.18),gripAnchor:true,rotation:.55*travel-.38*caught,
  }},state,t);
  c.restore();
  if(caught<=0)return;
  c.save();
  c.lineWidth=1.15;
  for(let i=-9;i<=9;i++){
    const h=(8+4*Math.sin(i*7))*caught,base=x+i*1.35;
    c.strokeStyle=['#4c5b1c','#83902b','#dcc867'][(i+9)%3];
    c.beginPath();c.moveTo(base,y+1);
    c.quadraticCurveTo(base+Math.cos(t*54+i)*5,y-h*.65,x+i*.55,y-h);
    c.stroke();
  }
  c.restore();
}
