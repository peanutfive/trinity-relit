import {isletDoorView,isletGateBeat,vertexShadowView} from './islet-shadow.js';

// The shadow advances south across the actual strip of sand, following
// the bend of the shore. Both centre beats touch the sill of the white door.
const waypoints=[[275,109],[298,120],[319,133],[331,144],[342,148],[359,149],
  [365,151],[361,164],[343,177],[322,190],[293,204],[264,215],[235,222]];
const phaseAt=s=>{const {sector,phase}=vertexShadowView(s);return sector===12?phase:null;};
const smooth=n=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t);};
const blend=(a,b,t)=>a+(b-a)*t;

export function shadowSpot(s){
  const phase=phaseAt(s);
  if(phase===null||isletDoorView(s).legacy)return;
  const [x,y]=waypoints[phase];
  const centre=phase===5||phase===6;
  const atX=centre?326:Math.min(330,Math.max(243,x-15));
  const atY=Math.max(143,Math.min(195,y+10));
  const xx=centre?345:x-10;
  return {id:'islet:shadow',kind:'islet_shadow',label:'影尖',x:atX,y:atY,radius:26,
    closeReach:14,baked:true,faceAt:[x,y],focusPoint:[x,y-4],inspectionHint:'细看影尖',
    pointerShape:{kind:'polygon',priority:centre?3:1,touchPadding:3,
      points:[[xx-12,y+4],[x+3,y-4],[x+5,y+2],[xx-9,y+11]]},
    actions:[{label:'查看影尖',command:'examine shadow'}]};
}

export function gateMotion(before,after,time,cast){
  if(after.room!=='islet'||!['islet','sand_bar'].includes(before.room)||isletDoorView(after).legacy||
     !vertexShadowView(after).leverUp||after.turns<=before.turns)return;
  const from=phaseAt(before),to=phaseAt(after);
  if(from===to)return;
  // A ricochet must hit the closed boards before they swing away. On
  // the last beat a successful throw must clear the still-open aperture.
  const delay=cast?(cast.sill?1.13:.81):0;
  return {from,to,delay,time,beat:isletGateBeat(before,after)};
}

export function gateFrame(s,motion,time){
  if(s.room!=='islet'||isletDoorView(s).legacy)return;
  const phase=phaseAt(s);
  if(phase===null&&!motion)return;
  const from=motion?motion.from:phase;
  const age=motion?time-motion.time-motion.delay:Infinity;
  const start=waypoints[from]??[259,96],end=waypoints[phase]??[210,234];
  const opening=(phase===5||phase===6),wasOpen=from===5||from===6;
  const turn=opening===wasOpen?Number(opening):opening?smooth((age-.23)/.51):1-smooth((age-.09)/.44);
  const slide=smooth(age/(phase===6?.52:.36));
  const alpha=from===null?slide:phase===null?1-slide:1;
  if(phase===null&&!alpha)return;
  return {phase,beat:motion?.beat??null,turn,x:blend(start[0],end[0],slide),
    y:blend(start[1],end[1],slide),alpha};
}

function swing(c,opened,turn){
  if(!turn||!opened?.naturalWidth)return;
  // Use the same doorway and jamb as the stationary painting. Project the
  // vertical boards from a left hinge; the far stile recedes into darkness.
  c.save();
  c.beginPath();c.rect(354,112,21,41);c.clip();c.drawImage(opened,0,0,480,288);
  if(turn<1){
    const angle=turn*1.5,width=15*Math.cos(angle),depth=Math.sin(angle);
    c.translate(356,115);
    c.beginPath();c.moveTo(0,0);c.lineTo(width,2+depth*2);
    c.lineTo(width,37-depth*4);c.lineTo(0,34);c.closePath();
    const wash=c.createLinearGradient(0,0,width,0);
    wash.addColorStop(0,'#90775b');wash.addColorStop(.32,'#edd8b5');wash.addColorStop(1,'#cbb493');
    c.fillStyle=wash;c.fill();c.clip();
    c.fillStyle='#66533a85';
    for(let i=1;i<4;i++)c.fillRect(width*i/4,0,.5,39);
    c.fillStyle='#543b21';c.beginPath();c.arc(width*.84,21,1.05,0,Math.PI*2);c.fill();
    c.fillStyle='rgba(23,16,13,'+(.64*depth)+')';c.fillRect(0,0,16,38);
  }
  c.restore();
}

export function drawIslandGate(c,frame,opened){
  if(!frame)return;
  const {x,y,alpha,turn}=frame;
  const tailX=67,tailY=231+(y-149)*.55;
  c.save();
  c.globalAlpha*=alpha;
  const shade=c.createLinearGradient(x,y,tailX,tailY);
  shade.addColorStop(0,'#312d38cc');shade.addColorStop(.48,'#34333faf');shade.addColorStop(1,'#20384400');
  c.fillStyle=shade;
  c.beginPath();c.moveTo(x+1,y-1);
  c.lineTo(tailX-5,tailY-11);c.lineTo(tailX+5,tailY+14);c.lineTo(x+1,y+1);c.closePath();c.fill();
  c.restore();
  swing(c,opened,turn);
}
