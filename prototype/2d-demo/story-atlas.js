import {clipGardenSellerBag,sailPose,drawGardenHero} from './garden-acting.js';
import {renderPigeon,pigeonArtStatus} from './pigeon-art.js';
import {renderPramArt,renderPusherArt,pramArtStatus} from './pram-art.js';
import {renderUmbrellaMotion,umbrellaMotionArtStatus} from './umbrella-motion-art.js';
import { paintCharacter } from './character.js';
import { actorLayout, actorIdentity, boyPoseFrame, umbrellaWomanPoseFrame } from './actor-layout.js';
const image = new Image();
image.src = new URL('./assets/story-sprites-cutout.png', import.meta.url).href;
const details = new Image();
details.src = new URL('./assets/story-detail.png', import.meta.url).href;
const boyPoses = new Image();
boyPoses.src = new URL('./assets/boy-poses-v2.png', import.meta.url).href;
const umbrellaWomanPoses = new Image();
umbrellaWomanPoses.src = new URL('./assets/umbrella-woman-poses-v2.png', import.meta.url).href;
const umbrellaWomanFeet = [[319,514],[265,513],[244,515],[263,956],[275,959],[252,958]];
function paintUmbrellaWoman(ctx,object,options) {
  if(!umbrellaWomanPoses.complete||!umbrellaWomanPoses.naturalWidth)return false;
  const frame=umbrellaWomanPoseFrame(options),column=frame%3,row=Math.floor(frame/3);
  const [fx,fy]=umbrellaWomanFeet[frame],sy=row?528:0,sh=row?448:524,scale=33/433;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(umbrellaWomanPoses,column*512,sy,512,sh,
    object.x-fx*scale,object.y-(fy-sy)*scale,512*scale,sh*scale);
  ctx.restore();return true;
}
// Equal source cells, one shared anatomical scale, and individually measured
// ground anchors. Rising changes body height without making the boy grow.
const boyFeet = [[244,763],[246,766],[246,773],[195,783]];
function paintBoy(ctx,object,options) {
  if(!boyPoses.complete||!boyPoses.naturalWidth)return false;
  const column=boyPoseFrame(options),[fx,fy]=boyFeet[column],scale=21/491;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(boyPoses,column*384,160,384,640,
    object.x-fx*scale,object.y-(fy-160)*scale,384*scale,640*scale);
  ctx.restore();return true;
}
// The approved raster atlas uses hand-verified bounds, not assumed equal cells.
const bounds = {
  woman:[30,30,205,330],woman_give:[270,30,225,330],woman_alarm:[518,25,230,335],
  umbrella_woman:[780,20,220,345],boy:[1025,25,215,335],boy_startled:[1270,20,250,345],
  pigeon:[12,371,230,183],pigeon_flap:[254,359,233,195],
  runner0:[488,385,270,165],runner1:[765,385,255,165],runner_ruby0:[1021,385,253,165],runner_ruby1:[1275,385,260,165],
  ruby:[73,583,120,120],ball:[294,563,160,146],gnomon:[565,558,180,155],paper_bird:[785,575,218,140],paper_open:[1018,572,231,140],bag:[1300,565,218,150],
  pram:[0,722,258,272],pram_open:[260,718,277,277],umbrella:[565,719,108,275],umbrella_open:[687,728,319,267],sundial:[1019,722,246,277],white_door:[1324,710,204,290],
};
const detailBounds={seller_portrait:[80,15,655,528],umbrella_portrait:[810,10,670,531],missile:[30,550,740,430],runner_flutter:[780,545,750,460]};
function stamp(ctx,key,x,y,width,height,options={}) {
  const source=detailBounds[key]?details:image;
  const region=detailBounds[key]||bounds[key];
  if(!source.complete||!source.naturalWidth||!region)return false;
  const [sx,sy,sw,sh]=region;
  ctx.save();ctx.translate(x,y);if(options.flip)ctx.scale(-1,1);if(options.rotation)ctx.rotate(options.rotation);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(source,sx,sy,sw,sh,-width/2,-height,width,height);ctx.restore();return true;
}
const has=(state,key)=>state.hasFlag?.(key)??(state.flags||[]).includes(key);
export function renderStorySprite(ctx,object,state,time) {
  if(!image.complete||!image.naturalWidth)return false;
  const {kind,x,y}=object,options=object.visualOptions||object;
  if(renderUmbrellaMotion(ctx,object,state,time)||renderPigeon(ctx,object,state,time)
    ||(object.id!=='pram:lancaster_walk' && renderPramArt(ctx,object,state,time))
    ||renderPusherArt(ctx,object,state,time))return true;
  const bob=Math.sin(time*1.8)*.12;
  if(['woman','bird_woman','old_woman','umbrella_woman'].includes(kind)){
    const eastWoman=actorIdentity(object)==='lancaster_umbrella_woman',layout=actorLayout(object);
    if(eastWoman)return paintUmbrellaWoman(ctx,object,options);
    ctx.save();
    if(options.hideBag)clipGardenSellerBag(ctx,x,y+layout.yOffset+bob,layout.width,layout.height);
    const painted=stamp(ctx,options.alarm?'woman_alarm':options.give?'woman_give':'woman',x,y+layout.yOffset+bob,layout.width,layout.height);
    ctx.restore();return painted;
  }
  if(kind==='boy'||kind==='teenager')return paintBoy(ctx,object,options);
  if(kind==='birds'||kind==='pigeons'){
    for(let i=0;i<5;i++)stamp(ctx,'pigeon',x+(i*17)%36-18,y+(i*11)%22-11+Math.sin(time*3+i)*.2,10,8,{flip:i%2===0});
    return true;
  }
  if(kind==='pigeon')return stamp(ctx,Math.abs(options.flap||0)>.2?'pigeon_flap':'pigeon',x,y,12,options.flap?12:8,options);
  if(['roadrunner','large_bird','ruby_bird'].includes(kind)){
    const frame=options.step??Math.floor(time*11)%2;
    if(options.flying&&options.ruby)return stamp(ctx,'runner_flutter',x,y,37,23,options);
    return stamp(ctx,`runner${options.ruby?'_ruby':''}${frame}`,x,y,29,17,options);
  }
  if(kind==='ruby'||kind==='gem'){
    stamp(ctx,'ruby',x,y,8,8);
    if(Math.sin(time*3)>.85){ctx.fillStyle='#f9e4bd';ctx.fillRect(x-1,y-6,.7,2);ctx.fillRect(x-1.6,y-5.4,2,.7);}
    return true;
  }
  if(kind==='ball')return stamp(ctx,'ball',x,y,10,10);
  if(object.id==='item:gnomon' && state.room==='the_wabe'){
    if(has(state,'gnomon_unscrewed'))stamp(ctx,'gnomon',x+3,y-3,9,3.8);
    return true;
  }
  if(kind==='gnomon')return stamp(ctx,'gnomon',x,y,13,10,options);
  if(object.id==='round_pond:paper-craft' && object.drawAt){
    const [px,py]=object.drawAt,drift=Math.sin(time*1.8),lift=Math.sin(time*2.6);
    ctx.save();ctx.translate(px+drift,py+lift*.65);
    for(let i=0;i<2;i++){
      const progress=(time*.61+i*.5)%1;
      ctx.lineWidth=.65;ctx.strokeStyle='rgba(232,248,233,'+(.75*(1-progress))+')';
      ctx.beginPath();ctx.ellipse(0,0,8+progress*10,1.5+progress*3,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle='#19313d9c';ctx.beginPath();ctx.ellipse(0,0,9,1.7,0,0,Math.PI*2);ctx.fill();
    const folded=kind==='paper_boat',open=has(state,'bird_unfolded');
    const stamped=stamp(ctx,open?'paper_open':'paper_bird',0,0,20,folded?9:13,{rotation:.06*drift});
    ctx.restore();return stamped;
  }
  if(kind==='paper_boat')return stamp(ctx,'paper_bird',x,y,15,7,{rotation:.06});
  if(kind==='paper_bird'||kind==='paper')return stamp(ctx,has(state,'bird_unfolded')||options.unfold>.5?'paper_open':'paper_bird',x,y,has(state,'bird_unfolded')?18:15,11);
  if(kind==='bag')return stamp(ctx,'bag',x,y,13,12);
  if(kind==='missile')return stamp(ctx,'missile',x,y,56,33,options);
  if(kind==='umbrella'||kind==='umbrella_tree')return stamp(ctx,options.open?'umbrella_open':'umbrella',x,y,options.open?34:10,27,options);
  if(object.id==='the_wabe:sundial' && has(state,'gnomon_unscrewed')){
    // Keep the original stonework. The upper rim and cast shadow belong
    // to the removable needle, so redraw the bare engraved brass face.
    ctx.save();ctx.beginPath();ctx.rect(x-16,y-25.2,32,26);ctx.clip();
    stamp(ctx,'sundial',x,y,30,32);ctx.restore();
    ctx.save();ctx.translate(x,y-25);
    const brass=ctx.createLinearGradient(-11,0,10,1);
    ['#69422a','#c69850','#b8833d','#ebca7e'].forEach((color,i)=>brass.addColorStop(i/3,color));
    ctx.fillStyle=brass;ctx.strokeStyle='#ffda90';ctx.lineWidth=.52;
    ctx.beginPath();ctx.ellipse(0,0,11,3.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#634324';ctx.lineWidth=.35;
    for(let i=0;i<28;i++){
      const a=i*Math.PI/14,scale=i%4?.79:.48;
      ctx.beginPath();ctx.moveTo(10*Math.cos(a),2.85*Math.sin(a));
      ctx.lineTo(10*scale*Math.cos(a),2.85*scale*Math.sin(a));ctx.stroke();
    }
    ctx.fillStyle='#362010';ctx.beginPath();ctx.ellipse(0,0,1.15,.63,0,0,Math.PI*2);ctx.fill();
    ctx.restore();return true;
  }
  if(kind==='sundial'||kind==='dial')return stamp(ctx,'sundial',x,y,30,32);
  if(kind==='door'||kind==='white_door')return stamp(ctx,'white_door',x,y,25,46);
  if(kind==='pram'||kind==='perambulator'||kind==='carriage'){
    ctx.save();ctx.translate(x,y);
    if(options.broken??has(state,'pram_broken'))ctx.rotate(.09);
    const sailing=options.sail&&sailPose(time);
    if(sailing){
      const {grip,angle}=sailing;
      // The handle in this painting is off-centre, 192,209 in the 319x267 crop.
      // Pivot on that point, keeping the hook below the knuckles.
      const scale=34/319;
      ctx.save();ctx.translate(grip.x,grip.y);ctx.rotate(angle);
      ctx.drawImage(image,...bounds.umbrella_open,-192*scale,-209*scale,319*scale,267*scale);
      ctx.restore();
    }
    const board=options.board;
    const passenger=()=>paintCharacter(ctx,board?board.x-x:-3,board?board.y-y:-5,
      '#bca071',board?.face??'right',board?.walk??0,false,
      {time,blend:board?.moving?1:0,moving:board?.moving,airborne:board?.behind??true,
       action:board?.crouch?'pickup':'idle',actionProgress:.5});
    if(sailing)drawGardenHero(ctx,sailing);
    else if(options.rider||board?.behind)passenger();
    ctx.save();ctx.rotate(board?.rock??0);
    stamp(ctx,options.open||options.rider||has(state,'pram_open')?'pram_open':'pram',0,Math.sin(time*12)*(options.rolling?.25:0),42,31);
    ctx.restore();
    if(board&&!board.behind)passenger();

    ctx.restore();return true;
  }
  return false;
}
export function drawStoryPortrait(ctx,id,x=20,y=45,width=82,height=100) {
  if(!details.complete||!details.naturalWidth)return;
  const [sx,sy,sw,sh]=detailBounds[id==='umbrella_woman'?'umbrella_portrait':'seller_portrait'];
  ctx.save();ctx.fillStyle='#1b2b22ed';ctx.fillRect(x,y,width,height);ctx.imageSmoothingEnabled=true;
  const drawHeight=(width-6)*sh/sw;
  ctx.drawImage(details,sx,sy,sw,sh,x+3,y+height-drawHeight-3,width-6,drawHeight);ctx.strokeStyle='#c3a675';ctx.lineWidth=.7;ctx.strokeRect(x,y,width,height);ctx.restore();
}
export function spriteArtStatus(){return image.complete&&image.naturalWidth&&details.complete&&details.naturalWidth&&boyPoses.complete&&boyPoses.naturalWidth&&umbrellaWomanPoses.complete&&umbrellaWomanPoses.naturalWidth&&umbrellaMotionArtStatus()==='loaded'&&pigeonArtStatus()==='loaded'&&pramArtStatus()==='loaded'?'loaded':'loading';}
