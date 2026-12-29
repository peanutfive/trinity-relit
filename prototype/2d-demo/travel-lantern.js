import {lanternView,lanternSwitchCommand} from './lantern-story.js';

// The switch is mechanical. On an exhausted lamp it can remain on even
// after the light has gone out. Never predict charge from elapsed real time.
export function travellingLamp(state,held){
  if(!['wabe','tundra','ranch','islet','desert'].includes(state.chapter)||
    state.itemLoc?.lantern!=='inventory'||['reservoir','underwater'].includes(state.room))return null;
  const {lit,switchOn,remaining}=lanternView(state);
  const selected=held==='lantern';
  if(!switchOn&&!selected)return null;
  return {
    lit,selected,visible:selected||lit,
    action:lanternSwitchCommand(state),label:switchOn?'关灯':'开灯',
    strength:!lit?0:remaining<=4 ? .35 : remaining<=9 ? .65 : 1,
    status:!remaining?'电量耗尽':!lit?'未点亮':remaining<=4?'即将熄灭':remaining<=9?'光线微弱':'亮着',
  };
}

// The travelling lamp hangs on the opposite hip when the hand holds the
// cage. The underground and submerged scenes retain their own light passes.
export function drawTravellingLamp(ctx,state,player,held,scale,clock,render){
  const lamp=travellingLamp(state,held);
  if(!lamp?.visible)return;
  const side=(player.face==='left'?-1:1)*(lamp.selected?1:-1);
  const size=Math.max(.67,Math.min(1.05,scale*.65));
  const step=clock&&player.walk?Math.sin(player.walk*2)*.5:0;
  ctx.save();
  ctx.translate(player.x+side*6*scale,player.y-6*scale+step);
  ctx.scale(size,size);
  if(lamp.lit){
    const glow=ctx.createRadialGradient(0,-9,1,0,-9,21);
    glow.addColorStop(0,'#fff2ad');
    glow.addColorStop(.4,'#edb55a99');
    glow.addColorStop(1,'#c5803c00');
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha*=lamp.strength;
    ctx.fillStyle=glow;
    ctx.fillRect(-21,-30,42,42);
    ctx.restore();
  }
  render(ctx,{kind:'lantern',x:0,y:0},state,clock);
  ctx.restore();
}
