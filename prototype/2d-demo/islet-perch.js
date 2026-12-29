import {crownRuby} from './islet-ruby.js';
import {roadrunnerView} from './roadrunner-story.js';

export const perchFeet=[374,52],stone=[390,54];
const ask='ask roadrunner for ruby',point='point at ruby',survey='look on toadstool';
const choices={
  point:{id:'perch-point',label:'指向红宝石',command:point},
  ask:{id:'perch-ask',label:'向它伸手讨要',command:ask},
  reach:{id:'perch-reach',label:'伸手去够',command:'take ruby'},
  survey:{id:'perch-survey',label:'仰看菌盖顶',command:survey},
};
export function perchChoices(s,input){
  if(s.room!=='islet'||s.dead)return [];
  const v=roadrunnerView(s),onCap=crownRuby(s);
  if(!onCap&&!v.perched)return [];
  if(input==='examine toadstool')return [choices.survey];
  if(input==='examine roadrunner'&&v.perched&&(onCap||v.rubyInBeak))return [choices.point,choices.ask];
  if(input==='examine ruby'||input===survey&&onCap)
    return v.perched?[choices.point,choices.reach]:[choices.reach];
  return [];
}
export function perchAlternate(spot,action){
  const {label,command}=choices[action];
  // Save knowledge uses namespaced identifiers. Dialog button IDs stay local.
  return {id:'perch:'+action,x:spot.x,y:spot.y,radius:spot.radius,faceAt:spot.faceAt,kind:'tower_bird_gesture',
    label,physicalHint:label,actions:[{label,command}]};
}

const seconds=.97;
export function perchMotion(before,after,cmd,now){
  if(!crownRuby(after)||!roadrunnerView(before).perched||![ask,point].includes(cmd))return;
  return {start:now,drop:!crownRuby(before),duration:seconds};
}
const clamp=t=>Math.max(0,Math.min(t,1));
export function perchFrame(motion,time){
  if(!motion)return;
  const t=time-motion.start;
  if(t>=seconds||t<0)return;
  const held=motion.drop&&t<.27;
  const bird={pose:'gesture',carrying:held,beakItem:held?'ruby':null,
    headTilt:.26*Math.sin(Math.PI*clamp(t/.64))-.27*Math.sin(Math.PI*clamp((t-.45)/.52)),
    gape:motion.drop?Math.sin(Math.PI*clamp((t-.17)/.26)):0};
  // Release beside the lower mandible. Land on the crown's slope, then
  // roll the last two pixels until the stone catches in the moss.
  if(held)return {bird};
  const [x,y]=stone;
  if(!motion.drop||t>.84)return {bird,gem:{x,y}};
  const u=clamp((t-.27)/.33),v=clamp((t-.6)/.24);
  return {bird,gem:{x:383.5+4.5*u+2*(2*v-v*v),y:41+12.5*u*u+.5*v-2.3*Math.sin(Math.PI*v),groundY:y}};
}

const glass={x:391,y:71,r:64,scale:3.5,focusX:376,focusY:45};
export function perchGlass(s){
  return roadrunnerView(s).perched?glass:{...glass,scale:6.3,focusX:389,focusY:51};
}
export function perchDetail(s,input){
  if(s.room!=='islet')return false;
  return ['examine roadrunner','examine ruby','take ruby',point,ask,survey].includes(input)&&
    (roadrunnerView(s).perched||crownRuby(s));
}
export function perchHit(p,s){
  const {x,y,scale,focusX,focusY}=perchGlass(s);
  const px=(p.x-x)/scale+focusX,py=(p.y-y)/scale+focusY;
  const [gx,gy]=crownRuby(s)?stone:[383,39.5];
  if(Math.hypot(gx-px,gy-1.7-py)<5)return roadrunnerView(s).perched?'point':'reach';
  if(roadrunnerView(s).perched&&Math.hypot(px-373,py-44)<8.5)return 'ask';
}
