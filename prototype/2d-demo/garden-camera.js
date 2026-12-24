import {runnerPose} from './garden-trail.js';
import {sampleRunaway} from './garden-cinematic.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;

// All focus pulls are keyed to action time. No live input is projected through
// the lens: the director locks movement for this interval, including the tail.
export function gardenShot(event){
  if(!event?.busy || !event.anchors)return null;
  const {type,anchors:a,elapsed,duration}=event,t=clamp(elapsed/duration);
  let x,y,zoom;
  const runner=['ruby_snatch','pond_dash'].includes(type)?runnerPose(type,t,a.ruby):null;
  switch(type){
    case 'crumbs_purchase':
      x=(a.woman.x+a.player.x)/2;y=(a.woman.y+a.player.y)/2-15;zoom=2.15;break;
    case 'feed_birds':
      x=mix(a.birds.x-8,a.ruby.x,ease((t-.34)/.44));y=a.birds.y-8;zoom=1.85;break;
    case 'ruby_snatch': {
      const chase=ease((t-.45)/.26);
      x=mix(a.ruby.x-16,runner.x+19,chase);
      y=mix(a.ruby.y-12,runner.y-10,chase);
      zoom=2.2-.7*chase;break;
    }
    case 'pond_dash':
      x=runner.x+22;y=runner.y-14;zoom=1.8;break;
    case 'umbrella_gust': {
      const gust=ease((elapsed-4.1)/2);
      x=mix(a.umbrellaWoman.x,a.umbrella.x, gust);
      y=mix(a.umbrellaWoman.y-24,a.umbrella.y-15,gust)-18*Math.sin(gust*Math.PI);
      zoom=1.94-.37*gust;break;
    }
    case 'umbrella_dislodged': {
      const strike=ease(t/.43),drop=ease((t-.54)/.37);
      x=mix(mix(a.player.x,event.hook.x,strike),event.ground.x,drop);
      y=mix(mix(a.player.y-20,event.hook.y-10,strike),event.ground.y-12,drop);
      zoom=1.78;break;
    }
    case 'pram_board':case 'pram_exit':
      x=a.pram.x;y=a.pram.y-15;zoom=1.75;break;
    case 'pram_runaway': {
      const cart=sampleRunaway(t,event.start,event.wreck);
      x=cart.x+20;y=cart.y-18;
      zoom=1.42+.36*ease((t-.59)/.23);break;
    }
    case 'missile_reveal':
      x=a.missile.x;y=a.missile.y-12;zoom=1.5;break;
    case 'door_reveal':
      x=a.door.x;y=mix(a.missile.y,a.door.y-20,ease(t/.69));zoom=1.47;break;
    case 'lake_ravens':case 'lake_swans':case 'lake_log':
      x=a.door.x+mix(78,16,ease(t));y=a.door.y-(type==='lake_ravens'?56:16);
      zoom=type==='lake_ravens'?1.42:1.95;break;
    case 'door_cross':
      x=a.door.x-10;y=a.door.y-20;zoom=1.84;break;
    default:return null;
  }
  const enter=ease(elapsed/Math.min(duration*.32,.63));
  const exit=type==='door_cross'?1:ease((duration-elapsed)/Math.min(duration*.29,.62));
  const strength=enter*exit;
  const scale=1+(zoom-1)*strength;
  // Lerp the centre too. Clamping a fixed off-centre aim as the zoom starts
  // would make a jarring stop when the edge of the plate leaves the frame.
  const axis=(half,target)=>Math.max(2*half*(1-scale),Math.min(0,half-scale*mix(half,target,strength)));
  return {scale,left:axis(240,x),top:axis(144,y),strength,runner};
}

export function frameGarden(ctx,shot){
  ctx.translate(shot.left,shot.top);
  ctx.scale(shot.scale,shot.scale);
}

export function finishGardenShot(c,shot,beat,t){
  // All pixels come from the live stage, including the sprites and foreground.
  // Collapse in screen coordinates so the sphere stays centred at every scale.
  const collapse=beat==='door_cross'?clamp((t-.48)/.49):0;
  const shade=c.createRadialGradient(240,144,82,240,144,283);
  shade.addColorStop(0,'#161b2000');shade.addColorStop(1,'#12171292');
  c.save();c.globalAlpha=shot.strength*(1-collapse);
  c.fillStyle=shade;c.fillRect(0,0,480,288);c.restore();
  if(collapse<=0)return;
  c.save();
  c.globalCompositeOperation='saturation';
  c.globalAlpha=ease(collapse/.35);
  c.fillStyle='#787878';c.fillRect(0,0,480,288);
  c.globalCompositeOperation='source-over';
  const radius=290*(1-collapse*collapse);
  c.fillStyle='#e8e5d6';c.beginPath();c.rect(0,0,480,288);c.arc(240,144,radius,0,Math.PI*2);c.fill('evenodd');
  if(radius>1){
    const rim=c.createRadialGradient(240,144,radius*.53,240,144,radius);
    rim.addColorStop(0,'#fdfef700');rim.addColorStop(.7,'#54585645');rim.addColorStop(1,'#fffffad9');
    c.fillStyle=rim;c.beginPath();c.arc(240,144,radius,0,Math.PI*2);c.fill();
  }
  c.restore();
}
