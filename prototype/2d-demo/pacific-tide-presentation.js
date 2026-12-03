import {pacificTideView} from './pacific-tide.js';

// Each pair places the animal in water and its observer on continuous sand.
// Offshore objects have separate standing points so all can be reached with F.
const shore={
  south_beach:{water:[303,244],foot:[300,177]},
  east_beach:{water:[382,137],foot:[280,147]},
  north_beach:{water:[291,78],foot:[306,146]},
  west_beach:{water:[71,142],foot:[238,166]},
};
const westTree={water:[63,65],foot:[227,107]};
const fruit={
  tree:{water:[63,75],foot:[234,120]},
  islet:{water:[85,94],foot:[242,139]},
  floating:{water:[89,116],foot:[245,147]},
};
const act=(command,label)=>({command,label});
function target(room,id,kind,label,position,rx,ry,actions,priority){
  const [x,y]=position.foot;
  return {id:room+':'+id,kind,label,x,y,radius:17,baked:true,actions,
    pointerShape:{kind:'ellipse',x:position.water[0],y:position.water[1],rx,ry,priority}};
}
export function tideHotspots(state){
  const view=pacificTideView(state);
  if(!view.shore)return [];
  const room=state.room,objects=[];
  if(view.animal){
    const dolphin=view.animal==='dolphin',anchor=shore[room];
    const actions=[act('examine '+view.animal,'观察')];
    if(dolphin)actions.push(act('listen to dolphin','聆听'));
    const silhouette={...anchor,water:[anchor.water[0],anchor.water[1]-(dolphin?8:3)]};
    objects.push(target(room,view.animal,'tide_animal',dolphin?'海豚':'灰鳍',silhouette,16,13,actions,6));
  }
  if(room==='west_beach'){
    objects.push(target(room,'tree','tide_tree','椰子树',westTree,12,10,[act('examine tree','观察'),act('examine coconuts','细看树冠')],5));
    if(Object.hasOwn(fruit,view.coconut)){
      const noun=view.coconut==='tree'?'coconuts':'coconut';
      objects.push(target(room,view.coconut+'-fruit','tide_fruit','椰子',fruit[view.coconut],6,5,
        [act('examine '+noun,'观察'),act('point at '+noun,'指向')],7));
    }
  }
  return objects;
}
export function tideChoices(object){
  if(object?.kind==='tide_tree')return [{id:'tide-crown',...act('examine coconuts','细看树冠')}];
  return (object?.actions||[]).filter(a=>a.command.startsWith('point at ')||a.command==='listen to dolphin')
    .map(a=>({...a,id:a.command.startsWith('point')?'tide-point':'tide-listen'}));
}

function oval(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function wake(c,length,phase){
  c.lineWidth=.55;
  for(let i=0;i<2;i++){
    c.strokeStyle=i?'rgba(230,214,172,.57)':'rgba(47,82,80,.72)';
    c.beginPath();c.ellipse(0,.8+i*.8,length+i*2+Math.sin(phase),1+i*.55,0,.1,Math.PI*.93);c.stroke();
  }
}
function drawAnimal(c,position,dolphin,progress,clock){
  const t=clock*.95;
  c.save();c.translate(position[0]+3*Math.sin(t),position[1]+.6*Math.sin(t*2));
  const k=dolphin?1:progress===5?.85:.63;
  c.scale(k,k);
  wake(c,dolphin?12:8,t);
  // Slender swept dorsal emerging through the surface before identification.
  if(!dolphin){
    c.beginPath();c.moveTo(-7,0);c.bezierCurveTo(-3,-1,-2,-7,3,-8);
    c.bezierCurveTo(2,-5,2,-2,5,-.2);c.fillStyle='#394e54';c.fill();
    c.strokeStyle='#9ca69e';c.lineWidth=.7;c.beginPath();c.moveTo(-6,-.4);c.quadraticCurveTo(-2,-5,2,-7.4);c.stroke();
  }else{
    // Upright at the surface, belly turned into the dawn, a short distinct beak.
    c.translate(0,.8*Math.sin(2*t));
    const skin=c.createLinearGradient(-5,-8,5,-6);
    skin.addColorStop(0,'#314b54');skin.addColorStop(.5,'#677e80');skin.addColorStop(1,'#bdc2ae');
    c.beginPath();c.moveTo(-2,0);c.bezierCurveTo(-4,-3,-4,-8,-3,-12);
    c.lineTo(-7,-15);c.quadraticCurveTo(-5,-16,-2,-14);
    c.bezierCurveTo(-1,-19,2,-20,5,-18);c.quadraticCurveTo(7,-17,7,-15);
    c.lineTo(12,-14.7);c.quadraticCurveTo(13,-13,8,-12.8);
    c.bezierCurveTo(5,-12,5,-9,4,-7);c.quadraticCurveTo(2,-3,2,0);
    c.closePath();c.fillStyle=skin;c.fill();
    c.beginPath();c.moveTo(1,-9);c.quadraticCurveTo(4,-9,6,-5);c.quadraticCurveTo(3,-5,1,-7);c.fillStyle='#455d62';c.fill();
    oval(c,5,-15.8,.72,.67,'#203438');
  }
  c.restore();
}
function drawNut(c,x,y,floating,clock){
  c.save();c.translate(x,y+(floating?.6*Math.sin(clock*1.25):0));
  if(floating)wake(c,5.4,clock*.85);
  else oval(c,.2,.55,3,1,'rgba(57,43,27,.45)');
  oval(c,0,-1.2,2.8,2.15,'#57402b');
  oval(c,-.6,-1.8,1.9,1.45,'#85673c');
  oval(c,-1.15,-2.2,.8,.48,'#d2a35b');
  c.restore();
}
export const TIDE_TOSS_SECONDS=.95;
// At first the animal dives towards the fruit. Its beak then lifts the fruit
// clear of the surface; the arc ends at the saved item's contact point.
export function tideTossPose(age,landing){
  if(!landing || !Number.isFinite(age) || age<0 || age>=TIDE_TOSS_SECONDS)return null;
  const t=Math.min(1,age/.22);
  const swim=shore.west_beach.water,start=fruit.floating.water;
  const reach=[start[0]-10,start[1]+14];
  const lerp=(a,b,f)=>a+(b-a)*f;
  if(t<1)return {animal:swim.map((v,i)=>lerp(v,reach[i],t)),nut:[...start]};
  const p=(age-.22)/(TIDE_TOSS_SECONDS-.22);
  const x=lerp(start[0],landing.x,p);
  const y=lerp(start[1],landing.y,p)-4*25*p*(1-p);
  return {animal:reach.map((v,i)=>lerp(v,swim[i],p)),nut:[x,y]};
}
export function drawCoconutToss(c,ageSeconds,landing){
  const pose=tideTossPose(ageSeconds,landing);
  if(!pose)return false;
  drawNut(c,...pose.nut,false,ageSeconds);
  return true;
}
export function drawPacificTide(c,state,elapsed=0,toss=null){
  const view=pacificTideView(state);
  if(!view.shore)return;
  const pose=state.room==='west_beach' && view.coconut==='ground' && toss
    ?tideTossPose(toss.age,toss.landing):null;
  if(view.animal)drawAnimal(c,pose?.animal||shore[state.room].water,view.animal==='dolphin',
    state.counters.pacific_animal_approach,elapsed);
  if(state.room!=='west_beach')return;
  c.save();
  for(const [x,y] of [[62,74],[65,76]])oval(c,x,y,1.4,1.3,'#755432');
  if(view.coconut==='tree')oval(c,60,77,1.4,1.3,'#755432');
  if(view.coconut==='islet'||view.coconut==='floating'){
    drawNut(c,...fruit[view.coconut].water,view.coconut==='floating',elapsed);
  }
  c.restore();
}
