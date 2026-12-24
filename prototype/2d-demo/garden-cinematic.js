import {HANGING_UMBRELLA} from './umbrella-motion.js';

// All times are fractions of a presentation beat. The game clock is never read here.
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (a, b, amount) => a + (b - a) * amount;
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function sampleCanopyImpact(progress, thrower, hook, ground) {
  const t = clamp(progress), contact = .43, release = .54, landing = .90;
  const shot = clamp(t / contact);
  // The ball stamps at its base. Aim its centre at the branch beside the hook.
  const ball = {x:mix(thrower.x,hook.x-3,shot),
    y:mix(thrower.y-15,hook.y-5,shot)-27*Math.sin(shot*Math.PI)};
  const fall = clamp((t-release)/(landing-release));
  const ripple = Math.sin(clamp((t-contact)/(release-contact))*Math.PI);
  const bounce = Math.sin(clamp((t-landing)/(1-landing))*Math.PI);
  // The hook shakes free. Keep the ribs folded all the way to the ground.
  const umbrella = {...HANGING_UMBRELLA,x:mix(hook.x,ground.x,ease(fall))+ripple*2,
    y:mix(hook.y,ground.y-22,fall*fall)-bounce*2,
    suspended:1-fall*fall,
    rotation:HANGING_UMBRELLA.rotation*(1-fall)+ripple*.19+Math.sin(fall*Math.PI)*.64-bounce*.09};
  return {ball,umbrella,contact:t>=contact,falling:t>release&&t<landing,landed:t>=landing};
}

export function sampleRunaway(progress, start, wreck) {
  const t = clamp(progress), cut = .49, impact = .81;
  if (t < cut) {
    const f = t/cut, travel = f*f*(1.75-.75*f);
    // The side lane leads east through the gap beside the lawn sign.
    return {room:'lancaster_walk',x:mix(start.x,509,travel),
      y:mix(start.y,188,travel)+Math.sin(travel*Math.PI)*4,rolling:true,crash:0};
  }
  // Enter from the near end of the painted lakeside track. Keep moving into
  // contact; slowing the wheels early makes the crash read like parking.
  const f = clamp((t-cut)/(impact-cut));
  return {room:'long_water',x:mix(wreck.x-77,wreck.x,f),y:mix(303,wreck.y,f),
    rolling:t<impact,crash:clamp((t-impact)/(1-impact))};
}

export function gardenDoorWash(progress) {
  return ease((progress-.38)/.53);
}

export function drawGardenDoorWash(ctx, progress=1) {
  const opacity = gardenDoorWash(progress);
  if (!opacity) return;
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.fillStyle = '#e8e5d6';
  ctx.fillRect(0,0,480,288);
  ctx.restore();
}

// On the landing shot the engine already owns the destination state. Loose
// belongings become visible only when the wheels hit the bank.
export function gardenFrameObjects(objects,story,room){
  // Her logical anchor is at the seat, her slippers are six pixels lower.
  // The bench lip must stay behind the whole skirt both before and after feeding.
  if(room==='broad_walk')return objects.map(o=>o.id==='broad_walk:woman'?{...o,depthY:o.y+6}:o);
  if(room!=='long_water'||!story.runaway?.rolling)return objects;
  return objects.filter(o=>!o.id.startsWith('item:'));
}
