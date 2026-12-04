import {propImage} from './art.js';
import {paintCharacter} from './character.js';
import {renderJapanSprite} from './japan-art.js';
import {renderUmbrellaMotion} from './umbrella-motion-art.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{const n=clamp(t);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
const traveller='./assets/river-ending-traveller-v1.webp';
const landing=[226,166];

// The traveler's lifted knee and outstretched hand are already painted in
// this original atlas. Rotate around his chest, not his boot or the town.
function paintFallingBody(ctx,x,y,angle,spread,scale=1.15){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
  const image=propImage(traveller);
  // A grazing highlight adheres to the alpha of the traveler, well above the town.
  ctx.save();ctx.filter='brightness(1.18) contrast(1.13) saturate(1.08)';
  ctx.shadowColor='rgba(255,220,154,.85)';ctx.shadowBlur=.5;ctx.shadowOffsetX=-.8;ctx.shadowOffsetY=-.5;
  if(image)ctx.drawImage(image,197,8,129,224,-6,-18.5,21.3,37);
  else paintCharacter(ctx,0,18,'#bca071','right',0,false,{airborne:true,action:'inspect',actionProgress:.5});
  ctx.restore();
  if(spread!==null){
    // Shift from the canopy's rigging anchor down to the hand on the wooden shaft.
    ctx.translate(13,-4);ctx.rotate(-.28-angle*.65);ctx.scale(1.35,1.35);
    renderUmbrellaMotion(ctx,{kind:'umbrella',x:0,y:spread<.16?0:spread<.72?-7.4:-8,
      visualOptions:{gripAnchor:true,openness:spread}},{},0);
  }
  ctx.restore();
}

export function drawJapanFall(ctx,time,effects=true){
  const t=effects?Math.max(0,time):1.4;
  const retreat=ease(t/2.6);
  renderJapanSprite(ctx,{kind:'japan_door',x:mix(291,323,retreat),y:mix(86,50,retreat),
    visualOptions:{scale:mix(.72,.26,retreat),opacity:mix(.96,.76,retreat),flying:true}}, {},0);
  const lean=effects?.94+.14*Math.sin(t*2):.94;
  const x=effects?239+3*Math.sin(t*1.6):239;
  const y=effects?mix(102,125,ease(t/.9))+1.6*Math.sin(t*2.2):125;
  paintFallingBody(ctx,x,y,lean,null);
}

export function drawJapanLanding(ctx,elapsed,background,effects=true){
  if(!effects || !Number.isFinite(elapsed) || elapsed<0 || elapsed>=2)return false;
  const t=elapsed;
  // The source is the same view just left. It grows towards the ground and
  // dissolves into the actual playground plate already painted underneath.
  const sky=1-ease((t-.40)/.85);
  if(background && sky>0){
    const zoom=1+.48*ease(t/1.3);
    ctx.save();ctx.globalAlpha*=sky;
    ctx.drawImage(background,228*(1-zoom),160*(1-zoom),480*zoom,288*zoom);
    ctx.restore();
  }
  const spread=ease(t/.35),righting=ease((t-.09)/.42);
  // The canopy checks the initial fast drop; its passenger then drifts the last few feet.
  const centerY=t<.36?mix(125,140,1-(1-t/.36)**2):mix(140,landing[1]-18.5,ease((t-.36)/1.33));
  const angle=mix(.94,-.12,righting)+.11*Math.sin((t-.50)*5)*righting*(1-ease((t-.52)/1));
  const x=mix(239,landing[0],ease(t/1.7))+3.2*Math.sin(Math.PI*ease((t-.25)/1.3));
  if(t>.90){
    const contact=ease((t-.90)/.85);
    ctx.save();ctx.fillStyle='rgba(46,32,20,'+(contact*.29)+')';ctx.beginPath();
    ctx.ellipse(landing[0]+2,landing[1]+.6,mix(11,5.8,contact),mix(2.5,1.35,contact),.12,0,Math.PI*2);
    ctx.fill();ctx.restore();
  }
  // Keep the same torso pivot through deployment. In the first frame he
  // occupies the same patch of sky; at the end his soles meet the sand.
  if(t<1.65){
    paintFallingBody(ctx,x,centerY,angle,spread,mix(1.15,1,ease((t-.70)/.8)));
  }else{
    const settle=ease((t-1.65)/.35);
    // The canopy slides out of his hand into the same patch of sand in which
    // it can be picked up. Its last frame matches the ordinary ground prop.
    ctx.save();ctx.translate(mix(235,213,settle),mix(132,147,settle));
    ctx.rotate(mix(-.32,0,settle));ctx.scale(mix(1.35,1,settle),mix(1.35,1,settle));
    renderUmbrellaMotion(ctx,{kind:'umbrella',x:0,y:0,visualOptions:{gripAnchor:true,openness:1}},{},0);
    ctx.restore();
    paintCharacter(ctx,...landing,'#bca071','down',0,false,{airborne:true,action:'pickup',actionProgress:.5+.5*settle});
  }
  return true;
}
