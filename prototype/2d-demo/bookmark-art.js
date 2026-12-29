import {pointInPolygon} from './world.js';

// A thumb-worn slip, with the lower right corner creased back over the print.
const top=[[-80,-31],[-77,-36],[-19,-35.5],[39,-36],[77,-35],[80,-32]];
const bottom=[[5,35],[-37,36],[-78,34],[-80,30]];
const full=[...top,[80,29],[76,35],...bottom];
const fold=[[79,-5],[43,35],[40,-1]];
const folded=[...top,fold[0],fold[1],...bottom];
const reverseFolded=folded.map(([x,y])=>[-x,y]);
const ease=t=>t*t*(3-2*t);

function pose({face='card',fromFace='card',age=Infinity,above=false,canSeeBack=false}){
  const t=ease(Math.max(0,Math.min(1,age/.46)));
  const wasBack=fromFace==='diagram'&&canSeeBack,nextBack=face==='diagram'&&canSeeBack;
  const rotation=Number(wasBack)+(Number(nextBack)-Number(wasBack))*t;
  const turn=Math.cos(Math.PI*rotation);
  const lift=Math.sin(Math.PI*t);
  return {
    x:240+2*lift,y:(above?216:73)-4*lift,
    angle:-.085+.12*rotation+.035*lift,
    sx:Math.abs(turn)*(1-.05*lift),sy:1-.055*lift,
    back:turn<0,showFold:canSeeBack,
  };
}

function polygon(c,points){
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();
}

// Broken typewriter ink, without actual letters or readable verse.
const printRows=[[-53,29],[-54,39],[-53,14],[-54,32],[-53,24],[-53,3]];
function typescript(c){
  const opacity=c.globalAlpha;
  c.fillStyle='#65513c';
  for(const [row,[start,end]] of printRows.entries()){
    const y=-17+row*5.9;
    for(let x=start,i=0;x<end;i++){
      const seed=(i*19+row*37)%11,width=1+seed%4;
      c.globalAlpha=opacity*(.27+.043*(seed%5));
      c.fillRect(x,y+(seed%3-1)*.22,Math.min(width,end-x),.9+(seed%3)*.24);
      x+=width+(seed%4===0?2.7:.72);
    }
  }
  c.globalAlpha=opacity;
}

// Loose, crossing pen strokes. The actual printed caption, when known, is
// supplied by the scene; it is not part of the drawn pattern.
const inkLines=[
  [-62,-14,-28,-30,-35,17,-8,8,16,-3,25,-21,46,-15],
  [-57,8,-31,17,-17,-29,-1,-16,23,4,-28,16,35,8],
  [-46,-24,-57,-1,-28,11,-15,8,12,-1,13,-25,51,-10],
  [-60,-4,-34,-20,6,16,25,4,45,-7,1,-21,-7,5],
  [-40,14,-18,-1,-21,-16,1,-9,24,-1,22,12,43,1],
];
function tangles(c){
  c.strokeStyle='#65533e';c.lineWidth=.75;
  for(const [x,y,...curves] of inkLines){
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(...curves.slice(0,6));c.bezierCurveTo(...curves.slice(6));c.stroke();
  }
}

function paper(c,shape,back){
  polygon(c,shape);
  c.save();
  c.shadowColor='#221a14aa';c.shadowBlur=4;c.shadowOffsetX=1;c.shadowOffsetY=2.5;
  c.fillStyle='#927349';c.fill();c.restore();
  const grain=c.createLinearGradient(-58,-36,46,40);
  grain.addColorStop(0,back?'#d7bb88':'#e4c99a');
  grain.addColorStop(.45,back?'#e6d1aa':'#ead6ad');
  grain.addColorStop(1,'#c7a679');
  c.fillStyle=grain;c.fill();c.strokeStyle='#916e46';c.lineWidth=1;c.stroke();
  c.clip();
  // Fibres and mottling stay registered to the stock when it turns.
  for(const [x,y,r] of [[-80,22,29],[64,-38,34],[-31,-21,20]]){
    const stain=c.createRadialGradient(x,y,0,x,y,r);
    stain.addColorStop(0,'#a8783840');stain.addColorStop(1,'#ac814800');
    c.fillStyle=stain;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<104;i++){
    const x=(i*53+i*i*3)%159-79,y=(i*31+i*i*7)%71-35;
    c.fillStyle=i%3===0?'#fff2ce55':'#98744830';
    c.fillRect(x,y, .6+(i%6)*.42,.38+(i%3)*.18);
  }
}

function turnedCorner(c,back){
  c.save();polygon(c,fold);
  c.shadowColor='#67462180';c.shadowBlur=2;c.shadowOffsetX=-1;c.shadowOffsetY=.8;
  const light=c.createLinearGradient(44,3,65,23);
  light.addColorStop(0,'#d0b38c');light.addColorStop(.63,'#ead8b5');light.addColorStop(1,'#b89972');
  c.fillStyle=light;c.fill();c.restore();
  c.save();polygon(c,fold);c.clip();
  c.translate(56,13);c.rotate(-1.25);c.scale(.54,.57);
  if(back)typescript(c);else tangles(c);
  c.restore();
  c.beginPath();c.moveTo(...fold[1]);c.lineTo(...fold[0]);
  c.strokeStyle='#f6e7c7';c.lineWidth=.75;c.stroke();
}

export function drawBookmarkDetail(c,options={}){
  const p=pose(options);
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  c.scale(Math.max(.012,p.sx),p.sy);
  paper(c,p.back?reverseFolded:p.showFold?folded:full,p.back);
  if(p.back){
    tangles(c);
    if(options.face==='diagram'&&typeof options.legend==='string'&&options.legend){
      c.font='8.5px monospace';c.textAlign='center';c.fillStyle='#493c30';
      c.fillText(options.legend,3,25,84);
    }
  }else typescript(c);
  if(p.showFold){
    if(p.back)c.scale(-1,1);
    turnedCorner(c,p.back);
  }
  c.restore();
}

export function bookmarkDetailHit(point,options={}){
  const p=pose(options);
  if(!point||p.sx<.23)return null;
  const dx=point.x-p.x,dy=point.y-p.y;
  const cos=Math.cos(p.angle),sin=Math.sin(p.angle);
  const x=(cos*dx+sin*dy)/p.sx,y=(cos*dy-sin*dx)/p.sy;
  if(!pointInPolygon(x,y,p.back?reverseFolded:p.showFold?folded:full))return null;
  if(p.showFold&&pointInPolygon(p.back?-x:x,y,fold))return p.back?'poem':'diagram';
  if(p.back)return x>=-65&&x<=54&&y>=-26&&y<=27?'diagram':null;
  return x>=-58&&x<=39&&y>=-21&&y<=18?'poem':null;
}
