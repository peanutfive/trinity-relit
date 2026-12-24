// Foot positions, hands and props are expressed in the game's 480 × 288 space.
import {paintCharacter} from './character.js';
import {sampleCanopyImpact} from './garden-cinematic.js';

const clamp=t=>Math.min(1,Math.max(0,t));
const ease=value=>{const t=clamp(value);return t*t*(3-2*t);};
const between=(t,a,b)=>ease((t-a)/(b-a));
const at=(x,y)=>({x,y});
const offset=(p,x,y)=>at(p.x+x,p.y+y);
const mix=(a,b,p)=>at(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const facing=(a,b)=>a.x>b.x?'left':'right';
const side=face=>face==='left'?-1:1;
const spriteSheet=typeof Image==='function'?new Image():null;
if(spriteSheet)spriteSheet.src=new URL('./assets/story-sprites-cutout.png',import.meta.url).href;
const coatSheet=typeof Image==='function'?new Image():null;
if(coatSheet)coatSheet.src=new URL('./assets/hero-sprites.png',import.meta.url).href;

function traveller(foot,face,pose='idle',walk=0) {
  return {...foot,face,pose,walk,hand:null};
}

function approach(origin,destination,t,inEnd,outStart) {
  const p=t<inEnd?between(t,0,inEnd):1-between(t,outStart,1);
  const span=distance(origin,destination);
  return {foot:mix(origin,destination,p),walking:span>.5&&p>0&&p<1,
    // Count steps by distance travelled, including the return.
    walk:(t<outStart?p:2-p)*span*.39};
}

export function handPose(hero,hand,bend=1) {
  const s=side(hero.face),shoulder=offset(hero,s*1.1,-23.8);
  // A two-link arm bends at the elbow; keep a little bend even at full reach.
  const dx=hand.x-shoulder.x,dy=hand.y-shoulder.y;
  const length=Math.max(.01,Math.hypot(dx,dy));
  const reach=Math.min(length,15.2);
  const wrist=offset(shoulder,dx*reach/length,dy*reach/length);
  const bow=Math.sqrt(Math.max(1,7.7*7.7-reach*reach/4))*s*bend;
  const elbow=offset(mix(shoulder,wrist,.51),-dy/length*bow,dx/length*bow);
  return {...hero,shoulder,elbow,hand:wrist};
}

// The bounds match the project seller's extended pose (215 × 330 in the atlas).
const bagEdge=[[154,125],[158,109],[163,98],[169,94],[180,99],[193,98],
  [204,102],[204,111],[198,123],[196,140],[191,152],[177,155],[170,147],
  [170,138],[163,135],[157,131]];
function bagContour(ctx,project) {
  bagEdge.forEach(([x,y],i)=>{const p=project(x,y);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});
  ctx.closePath();
}

// Call inside a saved canvas state just before stamping woman_give. Keep
// the seller's painted sleeve and fingertips visible as they release the bag.
export function clipGardenSellerBag(ctx,x,baseY,width,height) {
  ctx.beginPath();ctx.rect(x-width/2,baseY-height,width,height);
  bagContour(ctx,(u,v)=>at(x+(u/215-.5)*width,baseY+(v/330-1)*height));
  ctx.clip('evenodd');
}

function purchase(t,a) {
  const station=offset(a.woman,13.7,12.1),travel=approach(a.player,station,t,.22,.81);
  const sellerPalm=offset(a.woman,1.6,-6.8);
  // Centre of the painted bag relative to the common seated actor's feet.
  const parcel=offset(a.woman,5.98,-11.8);
  const hero=traveller(travel.foot,travel.walking?
    (t<.22?facing(a.player,station):facing(station,a.player)):'left',
    travel.walking?'walk':'idle',travel.walk);
  const pocket=offset(hero,-2,-15);
  let hand=mix(pocket,sellerPalm,between(t,.22,.38));
  hand=mix(hand,parcel,between(t,.41,.54));
  hand=mix(hand,pocket,between(t,.58,.78));
  const acting=!travel.walking&&t>=.22&&t<=.81?handPose(hero,hand):hero;
  return {hero:acting,seller:{give:t>=.41&&t<.7,hideBag:t>=.565&&t<.7},
    coin:t>=.23&&t<.395?acting.hand:null,
    bag:t>=.565&&t<.81?{...acting.hand,amount:between(t,.565,.77)}:null,crumbs:[]};
}

function scatterHand(hero,t) {
  const s=side(hero.face),pocket=offset(hero,s*2,-16);
  const pitch=(start,end)=>{
    const p=clamp((t-start)/(end-start));
    const palm=offset(hero,s*11,-22);
    if(p<.28)return mix(pocket,offset(hero,-s*3,-19),ease(p/.28));
    if(p<.63)return mix(offset(hero,-s*3,-19),palm,ease((p-.28)/.35));
    return mix(palm,pocket,ease((p-.63)/.37));
  };
  return t<.46?pitch(.04,.46):pitch(.46,.86);
}

function feeding(t,a) {
  const hero=traveller(a.player,facing(a.player,a.birds));
  const acting=handPose(hero,scatterHand(hero,t)),crumbs=[];
  for(let i=0;i<16;i++){
    const batch=i<8?0:1;
    const release=(batch ? .675 : .265)+(i%8)*.009;
    if(t<release)continue;
    const f=clamp((t-release)/(.16+(i%3)*.035));
    const hand=handPose(hero,scatterHand(hero,release)).hand;
    const destination=offset(a.birds,Math.cos(i*2.41)*(4+(i%6)*2.3),Math.sin(i*1.87)*(2+i%4));
    const crumb=mix(hand,destination,f);
    crumb.y-=Math.sin(f*Math.PI)*(4+(i%5)*1.2);
    crumb.alpha=1-between(t,Math.min(.95,release+.26),Math.min(1,release+.39));
    if(crumb.alpha)crumbs.push(crumb);
  }
  return {hero:acting,bag:null,crumbs};
}

function reaching(t,a) {
  const face=facing(a.player,a.ruby),station=offset(a.ruby,-12*side(face),-1);
  const travel=approach(a.player,station,t,.20,.79);
  if(travel.walking)return {hero:traveller(travel.foot,t<.2?face:facing(station,a.player),'walk',travel.walk)};
  // The pickup frame's painted fingertips are 12px to the front and 3px up.
  // The hero remains bent for an instant after the bird snatches the stone.
  const pose=t<.26?'inspect':t<.49?'pickup':t<.62?'idle':'inspect';
  const look=t<.50?face:t<.57?'down':'right';
  return {hero:traveller(travel.foot,look,pose),seller:{alarm:t>=.4&&t<.8}};
}

function throwing(t,a,hook,ground) {
  const hero=traveller(a.player,facing(a.player,hook)),s=side(hero.face);
  const pocket=offset(hero,s*3,-16),raised=offset(hero,-s*6,-29),release=offset(hero,s*10,-26);
  const windup=.13,toss=.235,contact=.43;
  let hand=t<windup?mix(pocket,raised,between(t,0,windup)):mix(raised,release,between(t,windup,toss));
  if(t>toss)hand=mix(release,pocket,between(t,toss,.53));
  const acting=t<.55?handPose(hero,hand,-1):hero;
  const landed=sampleCanopyImpact(1,a.player,hook,ground).ball;
  const p=clamp((t-toss)/(contact-toss));
  const ball=t<toss?offset(acting.hand,0,5):mix(offset(release,0,5),landed,p);
  ball.y-=Math.sin(p*Math.PI)*19;
  return {hero:acting,ball};
}

export function sampleGardenActing(event) {
  if(!event)return null;
  const a=event.anchors,t=clamp(event.elapsed/event.duration);
  switch(event.type){
    case 'crumbs_purchase':return purchase(t,a);
    case 'feed_birds':return feeding(t,a);
    case 'ruby_snatch':return reaching(t,a);
    case 'umbrella_dislodged':return throwing(t,a,event.hook,event.ground);
    default:return null;
  }
}

function patch(ctx,points,colour) {
  ctx.fillStyle=colour;ctx.beginPath();
  points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.closePath();ctx.fill();
}
function sleeve(ctx,a,b,top,bottom) {
  const length=distance(a,b)||1,n=at((b.y-a.y)/length,(a.x-b.x)/length);
  const edge=(p,w)=>offset(p,n.x*w,n.y*w);
  patch(ctx,[edge(a,-top),edge(a,top),edge(b,bottom),edge(b,-bottom)],'#866348');
  patch(ctx,[edge(a,top*.15),edge(a,top*.82),edge(b,bottom*.85),edge(b,bottom*.1)],'#b18d61');
}
// Traced from the right-facing idle coat. Only these two articulated sections
// move. The body, knees, hat and feet always use their original painted pose.
const upperSleeve={from:at(136,71),to:at(137,103),
  outline:[[124,75],[128,67],[135,64],[141,65],[147,74],[148,90],[146,105],[140,109],[130,107],[126,101]]};
const lowerSleeve={from:at(137,103),to:at(145,151),
  outline:[[126,101],[132,97],[140,96],[147,100],[148,113],[150,124],[153,134],[149,139],[152,143],[153,149],[150,154],[142,156],[137,155],[133,151],[134,144],[135,140],[130,136],[128,126]]};

function paintSleevePiece(ctx,piece,from,to,face){
  const a=piece.from,b=piece.to;
  const angle=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
  ctx.save();ctx.translate(from.x,from.y);ctx.rotate(angle(from,to)-Math.PI/2);
  ctx.scale(.16*side(face),distance(from,to)/distance(a,b));
  ctx.rotate(Math.PI/2-angle(a,b));ctx.translate(-a.x,-a.y);
  ctx.beginPath();
  piece.outline.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.clip();
  ctx.drawImage(coatSheet,0,768,256,256,0,0,256,256);ctx.restore();
}
export function drawGardenHero(ctx,frame,sceneScale=1) {
  if(!frame?.hero)return false;
  const h=frame.hero;
  paintCharacter(ctx,h.x,h.y,'#bca071',h.face,h.walk,false,{moving:h.pose==='walk',
    blend:h.pose==='walk'?1:0,sceneScale,time:0,action:h.pose,actionProgress:.5});
  if(h.hand){
    ctx.save();
    if(coatSheet?.complete&&coatSheet.naturalWidth){
      ctx.imageSmoothingEnabled=true;
      paintSleevePiece(ctx,upperSleeve,h.shoulder,h.elbow,h.face);
      paintSleevePiece(ctx,lowerSleeve,h.elbow,h.hand,h.face);
    }else{
      sleeve(ctx,h.shoulder,h.elbow,1.8,1.55);
      sleeve(ctx,h.elbow,mix(h.elbow,h.hand,.82),1.55,1.25);
      const cuff=mix(h.elbow,h.hand,.8);
      patch(ctx,[offset(cuff,-1,-.7),offset(cuff,.45,-1),offset(h.hand,1.2,-.1),
        offset(h.hand,.6,1),offset(h.hand,-.75,.95)],'#c79568');
      patch(ctx,[offset(h.hand,-.6,-.65),offset(h.hand,.65,-.8),offset(h.hand,1,.3)],'#eed0a2');
    }
    ctx.restore();
  }
  return true;
}

// In the seated composite the umbrella and the visible fist share one grip.
export function sailPose(time){
  const grip=at(7.5+Math.sin(time*9)*.35,-27+Math.sin(time*5)*.48);
  return {hero:handPose(traveller(at(-3,-5),'right'),grip),grip,angle:1.12+.08*Math.sin(time*7)};
}

function drawParcel(ctx,bag) {
  const w=4.2+bag.amount*1.7,h=5.3+bag.amount*1.3;
  const project=(u,v)=>at(bag.x+(u-179)/50*w,bag.y+(v-124)/61*h);
  ctx.save();ctx.beginPath();bagContour(ctx,project);
  if(spriteSheet?.complete&&spriteSheet.naturalWidth){
    ctx.clip();const top=project(154,94);
    ctx.drawImage(spriteSheet,270+154,30+94,51,62,top.x,top.y,w*51/50,h*62/61);
  }else{ctx.fillStyle='#bd9353';ctx.fill();}
  ctx.restore();
}

export function drawGardenActingProps(ctx,frame) {
  if(!frame)return;
  ctx.save();
  if(frame.coin){
    ctx.fillStyle='#b99857';ctx.beginPath();ctx.ellipse(frame.coin.x,frame.coin.y-.4,1.75,.95,-.35,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e7d19a';ctx.fillRect(frame.coin.x-.8,frame.coin.y-.95,1.35,.6);
  }
  if(frame.bag)drawParcel(ctx,frame.bag);
  if(frame.ball){
    const {x,y}=frame.ball;
    if(spriteSheet?.complete&&spriteSheet.naturalWidth)
      ctx.drawImage(spriteSheet,294,563,160,146,x-5,y-10,10,10);
    else{ctx.fillStyle='#d6ceaa';ctx.beginPath();ctx.arc(x,y-5,4.6,0,Math.PI*2);ctx.fill();
      patch(ctx,[at(x-2,y-5),at(x,y-8),at(x+2,y-6),at(x+1,y-4)],'#555342');}
  }
  const opacity=ctx.globalAlpha;
  for(const [i,crumb] of (frame.crumbs||[]).entries()){
    ctx.fillStyle=i%3?'#d8c393':'#eee1b7';
    ctx.globalAlpha=opacity*crumb.alpha;ctx.fillRect(crumb.x,crumb.y,i%3?1.1:1.55,.8);
  }
  ctx.restore();
}
