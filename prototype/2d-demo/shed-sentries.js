// The lookout with the glass sits in the right jeep. His sightline stays
// on the road when the men take cover at the two-minute warning.
export const sentryPlate='./assets/shed-sentries-v1.webp';
export const lookoutSeat={x:353,y:117.5};
export const lookoutTrench={x:434,y:130.5};
const smooth=t=>t*t*(3-2*t);
export function watchPose(seconds){
  const phase=seconds%5.6;
  const up=Math.min(1,phase/.58,(5.6-phase)/.53);
  const lift=seconds?smooth(up):1;
  const light=seconds?Math.max(0,1-Math.abs(phase-1.06)/.44):.38;
  return {lift,shine:light*light};
}
function reflection(c,x,y,r,strength){
  if(!strength)return;
  c.save();
  c.globalAlpha*=strength;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffefd5');g.addColorStop(.28,'#f5e2be9c');g.addColorStop(1,'#eccea300');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  c.restore();
}
export function drawLookout(c,at,t,alarm){
  const {lift,shine}=watchPose(t);
  c.save();
  c.translate(at.x-.4*alarm,at.y-alarm*1.12);
  c.fillStyle='#423931';c.fillRect(-.9,.45,2.7,1.1);
  c.fillStyle='#b6906e';c.fillRect(-.55,-.85,1.3,1.5);
  c.fillStyle='#423c36';c.fillRect(-1.02,-1.34,2.14,.89);
  c.fillStyle='#a68159';c.fillRect(-1.12,-1.22,1.6,.23);
  const y=1-1.18*lift;
  c.beginPath();c.moveTo(1,1.34);c.lineTo(.06,.5);c.lineTo(-1.18,y);
  c.strokeStyle='#655346';c.lineWidth=.7;c.stroke();
  c.fillStyle='#282526';c.fillRect(-2.34,y-.52,2.54,.92);
  c.fillStyle='#b38c64';c.fillRect(-1.33,y+.08,.64,.53);
  c.fillStyle='#eac797';c.fillRect(-2.39,y-.49,.4,.68);
  reflection(c,-2.24,y-.14,2.17,shine);
  c.restore();
}

// Show the observation on its own page only. When the next line announces
// that the drivers leave, the camera returns to the distant view.
export function sentryView(input,page){
  return input==='examine soldiers'&&/方向盘|壕沟里的士兵|steering wheels|GIs in the trenches/.test(page);
}
export function drawSentries(c,plate,drivers,above,age){
  if(!plate?.naturalWidth)return false;
  const w=180,h=90,x=240-w/2,y=above?181:11;
  const half=plate.naturalHeight/2;
  c.save();
  c.fillStyle='#211b1a';c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle='#d3b786';c.lineWidth=.7;c.strokeRect(x-1,y-1,w+2,h+2);
  c.imageSmoothingEnabled=true;
  c.imageSmoothingQuality='high';
  c.drawImage(plate,0,(drivers?0:half)+1,plate.naturalWidth,half-2,x,y,w,h);
  // A single oblique reflection travels across the two objective lenses.
  for(const [i,[u,v]] of (drivers?[[188,162],[279,161]]:[[181,164],[265,162]]).entries()){
    const pulse=Number.isFinite(age)?Math.max(0,1-Math.abs(age-.66-i*.12)/.39):0;
    reflection(c,x+u*w/1254,y+v*h/627,5.3,pulse*pulse*.65);
  }
  c.restore();
  return true;
}

// Each man has a seat, a short landing beside his jeep and one place
// behind the parapet. Time is local to the line about leaving the jeeps.
export const takingCover=page=>/hurry out of their jeeps|匆忙跳下吉普车/.test(page);
const paths=[
  [319,117,323,131,426,132,0,2.62],
  [353,117.5,358,133,434,131.5,.24,2.04],
  [360,118,364,132,444,132.1,0,1.97],
];
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,f)=>a+(b-a)*f;
export function coverPose(i,age){
  const [x,y,start,foot,end,head,delay,length]=paths[i],time=age-delay;
  if(time<0)return {phase:'seat',x,y};
  if(time>=length+.55)return {phase:'trench',x:end,y:head};
  const drop=clamp(time/.32),run=clamp((time-.32)/length),duck=clamp((time-.32-length)/.23);
  const px=mix(x,start,drop)+run*(end-start);
  const ground=mix(foot,134,run)+Math.sin(Math.PI*run)*(i===1?3:1);
  const knee=smooth(duck),step=(px-start)*Math.PI/5;
  const height=8.3-1.35*Math.sin(drop*Math.PI);
  const py=mix(y,ground-height,drop*drop)-Math.sin(Math.PI*drop)*1.26-
    .6*Math.abs(Math.sin(step))*(1-knee);
  return {phase:'run',x:px,y:mix(py,head,knee),step,ground,knee,drop};
}
export function drawRunner(c,p){
  const {x,y,step,ground,drop,knee}=p;
  c.save();c.translate(x,y);
  const sway=Math.sin(step)*(1-knee);
  const stroke=(color,width,x1,y1,x2,y2,x3,y3)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);
    c.lineTo(x2,y2);c.lineTo(x3,y3);c.stroke();
  };
  if(drop===1){
    c.fillStyle='#4938328c';c.beginPath();c.ellipse(0,ground-y,3,.65,0,0,Math.PI*2);c.fill();
    for(const dir of [-1,1]){
      const a=dir*sway;
      stroke(dir===1?'#4c4035':'#332e2c',1.14,-1,4,a*1.8-.5,5.8-.5*Math.abs(a),
        2.6*a-1,ground-y-1.7*Math.max(0,-a));
    }
  }
  stroke('#514536',2.68,0,.6,-.66,2.46,-1.05,4.42);
  stroke('#8e7354',.92,-1,.93,-1.58,2.06,-1.6,3.52);
  stroke('#43392d',1.13,-.2,1.6,-1.1-1.77*sway,2.88,1-1.6*sway,2.18);
  c.fillStyle='#b68760';c.fillRect(-.63,-.92,1.65,1.9);
  c.fillStyle='#3a3831';c.fillRect(-1.1,-1.78,2.2,1.45);c.fillRect(-1.25,-1,2.76,.57);
  c.fillStyle='#98805b';c.fillRect(-1.05,-1.68,1.59,.44);
  c.restore();
}
