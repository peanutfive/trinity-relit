import {vertexShadowView} from './islet-shadow.js';
import {solarPosition} from './river-sun.js';

// All positions in this file refer to the source painting. The room mirrors
// the entire view and its contacts together, including the rim of the hill.
export const capArt='./assets/herbs-toadstool-plain-v1.webp';
const sun=[[301,23],[280,14],[213,11],[181,15],[148,23]];
const shade=[[161,59],[189,62],[222,65],[273,63],[298,58]];
const trail=[[250,239],[254,226],[257,214],[255,203],[251,192],[250,181],[249,170],
  [246,159],[246,147],[238,130],[231,125],[227,114],[224,103]];

export function summitView(s){
  const {sector,phase,leverUp}=vertexShadowView(s);
  const side=solarPosition(s)??0;
  const light=s.flipped?4-side:side;
  return {sun:sun[light],shadow:shade[light],tip:sector===1?trail[phase]:null,
    triangle:[249,34],mushroom:[139,86],light,leverUp};
}

export function summitContacts(s){
  const v=summitView(s);
  function spot(noun,label,[x,y],at,rx,ry){
    const [u,w]=at;
    return {id:'summit:'+noun,kind:'summit_view',label,x,y,baked:true,radius:24,
      faceAt:at,focusPoint:at,pointerShape:{kind:'ellipse',x:u,y:w,rx,ry,priority:1},
      inspectionHint:'细看'+label,actions:[{label,command:'examine '+noun}]};
  }
  const sky=spot('sun','日光',[Math.min(302,Math.max(191,v.sun[0])),94],v.sun,14,12);
  const ridge=spot('triangle','三角形',[252,94],v.triangle,19,20);
  const fungi=spot('mushroom','菌群',[164,110],v.mushroom,24,13);
  const shadow=spot('shadow','林间长影',[v.shadow[0],114],v.shadow,23,8);
  if(v.tip){
    const [x,y]=v.tip;
    Object.assign(shadow,{x,y:y+8,label:'影尖',radius:23,faceAt:v.tip,focusPoint:v.tip,
      inspectionHint:'细看影尖',pointerShape:{kind:'ellipse',x,y:y+3,rx:10,ry:9,priority:2}});
  }
  return [ridge,fungi,sky,shadow];
}
