import {outerJeepDoorOpen,parkedWalletOpen} from './parked-jeep-story.js';

export const JEEP_CABIN='parked_jeep_interior';
export const SNAPSHOT_ART='./assets/parked-jeep-snapshot-v1.webp';
const prefix=JEEP_CABIN+':';

export function jeepClue(s,touch){
  if(s.room!==JEEP_CABIN)return;
  const controls=touch?'轻触车内的实物。':'用左右方向键环顾车内。';
  const door=outerJeepDoorOpen(s)?'左边车门开着，门槛下能看见路肩。':'左手边的车门关着，门槛被挡住了。';
  if(s.itemLoc.wallet!==JEEP_CABIN)return controls+door;
  if(parkedWalletOpen(s) && s.itemLoc.snapshot!=='wallet')return controls+door+'敞开的钱包里已经空了。';
  return controls+door+'收音机旁的地板上有一块磨亮的皮革。';
}

export function jeepStep(s,command){
  if(s.room!=='tower_outer_road' || s.dead ||
    !['examine jeep','examine door','open door'].includes(command))return null;
  return outerJeepDoorOpen(s)?{label:'坐进车里',command:'enter jeep'}:{label:'拉开车门',command:'open door'};
}

export function walletChoices(s,command){
  if(s.dead || (!s.inRoom('wallet') && !s.carrying('wallet')))return [];
  const onFloor=s.room===JEEP_CABIN && s.inRoom('wallet');
  const open=parkedWalletOpen(s);
  const inspecting=command==='examine wallet' || (onFloor && ['open wallet','take wallet'].includes(command));
  const actions=[];
  // Keep the photo under the first control after unfolding the wallet.
  // A second tap on the same spot should not immediately fold it shut.
  if((inspecting || ['look in wallet','open wallet'].includes(command)) && open && s.itemAt('snapshot')==='wallet')
    actions.push({id:'wallet-see-photo',label:'细看照片',command:'examine snapshot'});
  if(inspecting)actions.push({id:'wallet-fold',label:open?'合上钱包':'翻开钱包',command:open?'close wallet':'open wallet'});
  if(onFloor && command==='examine wallet')actions.push({id:'wallet-pickup',label:'拾起钱包',command:'take wallet'});
  return actions;
}

function foldFrame(portrait){
  const scale=portrait?4.6:3.5;
  return {scale,x:240-211*scale,y:(portrait?144:84)-201*scale};
}

export function walletPart(point,portrait,wallet,open,inside){
  const {x,y,scale}=foldFrame(portrait);
  const u=(point.x-x)/scale,v=(point.y-y)/scale;
  const hits=([left,top,w,h])=>u>=left && u<=left+w && v>=top && v<=top+h;
  if(open && inside && hits(wallet.insidePhotoRect))return 'wallet-see-photo';
  if(hits(open?wallet.openRect:wallet.rect))return 'wallet-fold';
}

export function drawWallet(c,resolve,wallet,s,portrait){
  const open=parkedWalletOpen(s),art=resolve(open?wallet.openImage:wallet.image);
  if(!art?.naturalWidth)return;
  const {x,y,scale}=foldFrame(portrait);
  c.save();c.fillStyle='#101914d9';c.fillRect(0,0,480,288);
  c.translate(x,y);c.scale(scale,scale);
  c.shadowColor='#080c0bea';c.shadowOffsetY=4;c.shadowBlur=10;
  c.drawImage(art,...(open?wallet.openRect:wallet.rect));
  if(open && s.itemLoc.snapshot==='wallet'){
    const photo=resolve(SNAPSHOT_ART);
    if(photo?.naturalWidth)c.drawImage(photo,...wallet.insidePhotoRect);
  }
  c.restore();
}

// Use the same crop and door layer as the road. Only the driver's side
// is interactive, so tapping the background still dismisses the close-up.
function driverFrame(portrait){
  const scale=portrait?3.5:2.4;
  return {scale,x:240-360*scale,y:(portrait?144:84)-140*scale};
}

export function driverSideContains(point,portrait){
  const {x,y,scale}=driverFrame(portrait);
  const u=(point.x-x)/scale,v=(point.y-y)/scale;
  return u>=363 && u<=390 && v>=120 && v<=152;
}

export function drawDriverSide(c,resolve,scene,open,portrait){
  const plate=resolve(scene.background.image);
  if(!plate?.naturalWidth)return;
  const {x,y,scale}=driverFrame(portrait);
  c.save();
  c.fillStyle='#111c1bd1';c.fillRect(0,0,480,288);
  c.translate(x,y);c.scale(scale,scale);
  c.fillStyle='#b9a379';c.fillRect(309,108,102,64);
  c.beginPath();c.rect(310,109,100,62);c.clip();
  c.drawImage(plate,0,0,480,288);
  const leaf=scene.jeepDoor;
  const layer=open && resolve(leaf.image);
  if(layer?.naturalWidth)c.drawImage(layer,...leaf.rect);
  c.restore();
}

export function cabinHotspots(s,layout){
  const {cabin,spawn:[x,y]}=layout;
  const open=outerJeepDoorOpen(s);
  function target(id,label,points,actions){
    return {id:prefix+id,kind:'jeep_cabin_part',label,x,y,radius:24,baked:true,
      pointerShape:{kind:'polygon',points,priority:2,touchPadding:2},actions};
  }
  const single=(label,command)=>[{label,command}];
  const targets=[
    target('seat','座椅',cabin.seat,single('观察座椅','examine seat')),
    target('radio','收音机',cabin.radio,single('观察收音机','examine radio')),
  ];
  if(s.itemLoc.wallet===JEEP_CABIN){
    const wallet=cabin.wallet,unfolded=parkedWalletOpen(s);
    targets.push({...target('wallet','钱包',unfolded?wallet.openPoints:wallet.points,[
      {label:'观察钱包',command:'examine wallet'},{label:'拾起钱包',command:'take wallet'},
    ]),kind:'jeep_floor_wallet',itemId:'wallet'});
    if(unfolded){
      const [left,top,w,h]=wallet.insidePhotoRect;
      if(s.itemLoc.snapshot==='wallet'){
        const photo=target('snapshot','照片',[[left,top],[left+w,top],[left+w,top+h],[left,top+h]],
          single('细看照片','examine snapshot'));
        photo.pointerShape.priority=4;targets.push(photo);
      }
      const [foldX,foldY]=wallet.foldPoint;
      const flap=target('fold','皮夹内页',[[foldX-4,foldY-3],[foldX+4,foldY-3],
        [foldX+4,foldY+3],[foldX-4,foldY+3]],single('合上钱包','close wallet'));
      flap.pointerShape.priority=3;targets.push(flap);
    }
  }
  targets.push(target('door','车门',open?cabin.door.open:cabin.door.closed,
    single(open?'关上车门':'打开车门',open?'close door':'open door')),
    target('exit','门槛',cabin.exit,single('下车','out')));
  return targets;
}

export function cabinFocus(targets,id,step=0){
  if(!targets.length)return null;
  let index=targets.findIndex(o=>o.id===id);
  if(index<0)index=0;
  return targets[(index+step+targets.length)%targets.length];
}

export function drawCabinFocus(ctx,target){
  const shape=target?.pointerShape;
  if(!shape)return;
  let {x,y}=shape;
  if(shape.points){
    x=shape.points.reduce((sum,p)=>sum+p[0],0)/shape.points.length;
    y=shape.points.reduce((sum,p)=>sum+p[1],0)/shape.points.length;
  }
  if(!Number.isFinite(x)||!Number.isFinite(y))return;
  ctx.save();ctx.strokeStyle='#f1d697';ctx.lineWidth=1;
  ctx.shadowColor='#332817';ctx.shadowBlur=2;
  ctx.beginPath();
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    ctx.moveTo(x+a*4,y+b*8);ctx.lineTo(x+a*8,y+b*8);ctx.lineTo(x+a*8,y+b*4);
  }
  ctx.stroke();ctx.restore();
}

export function snapshotLayout(photo,portrait){
  const height=portrait?222:157;
  return {x:240,y:portrait?143:85,width:height*photo.naturalWidth/photo.naturalHeight,height,angle:-.031};
}

export function snapshotContains(point,layout){
  const dx=point.x-layout.x,dy=point.y-layout.y,cos=Math.cos(layout.angle),sin=Math.sin(layout.angle);
  return Math.abs(dx*cos+dy*sin)<layout.width/2 && Math.abs(dy*cos-dx*sin)<layout.height/2;
}

export function drawSnapshot(ctx,photo,layout,recognized=false){
  const {x,y,width,height,angle}=layout;
  ctx.save();ctx.fillStyle='#15201abe';ctx.fillRect(0,0,480,288);
  ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle='#d6cdbb';ctx.fillRect(-width/2-3,-height/2-3,width+6,height+6);
  ctx.drawImage(photo,-width/2,-height/2,width,height);
  ctx.restore();
  if(!recognized)return;
  // A second, deliberate inspection brings the wire loop and grip into focus.
  const r=height*.31,cx=x+width/2+r*.78,cy=y+height*.13;
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);
  ctx.lineWidth=3;ctx.strokeStyle='#53432b';ctx.stroke();
  ctx.lineWidth=1.5;ctx.strokeStyle='#eedcaf';ctx.stroke();ctx.clip();
  const w=photo.naturalWidth,h=photo.naturalHeight;
  ctx.drawImage(photo,w*.46,h*.60,w*.44,h*.352,cx-r,cy-r,r*2,r*2);
  ctx.restore();
}
