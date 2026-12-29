import {drawRoadrunner,drawRoadrunnerRuby} from './roadrunner-art.js';
import {crownRuby} from './islet-ruby.js';
import {roadrunnerView} from './roadrunner-story.js';
import {perchGlass,perchFeet,stone} from './islet-perch.js';

export function drawCapGem(c,pose,resolve,time){
  const gem=pose&&!pose.gaze?pose.gem:{x:stone[0],y:stone[1]};
  if(gem)drawRoadrunnerRuby(c,{width:4.4,facet:true,time,groundY:stone[1],...gem},resolve);
}

export function drawPerch(c,s,plate,resolve,time,pose){
  if(!plate?.naturalWidth)return;
  const {x,y,r,scale,focusX,focusY}=pose?.gaze
    ?{...perchGlass(s),x:168,y:68,r:55,scale:3.1,focusX:374,focusY:45}
    :perchGlass(s);
  c.save();
  c.translate(x,y);
  c.beginPath();c.arc(0,0,r,0,2*Math.PI);
  c.shadowColor='#18261fcc';c.shadowBlur=9;c.fillStyle='#1a231e';c.fill();c.shadowBlur=0;
  c.lineWidth=2.8;c.strokeStyle='#212821';c.stroke();
  c.lineWidth=.76;c.strokeStyle='#d9bf84';c.stroke();
  c.clip();
  c.save();c.scale(scale,scale);c.translate(-focusX,-focusY);
  c.drawImage(plate,0,0,480,288);
  const v=roadrunnerView(s);
  if(v.perched||pose)drawRoadrunner(c,{x:perchFeet[0],y:perchFeet[1],carrying:v.rubyInBeak,...pose?.bird},time??0,time===null,resolve);
  if(crownRuby(s))drawCapGem(c,pose,resolve,time);
  c.restore();
  const edge=c.createRadialGradient(0,0,r*.66,0,0,r);
  edge.addColorStop(0,'#17231e00');edge.addColorStop(1,'#0c1515af');
  c.fillStyle=edge;c.fillRect(-r,-r,2*r,2*r);
  c.restore();
}
