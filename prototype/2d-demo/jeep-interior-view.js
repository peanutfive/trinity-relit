import {outerJeepDoorOpen,parkedWalletOpen} from './parked-jeep-story.js';

export const JEEP_CABIN='parked_jeep_interior';
export const SNAPSHOT_ART='./assets/parked-jeep-snapshot-v1.webp';
const prefix=JEEP_CABIN+':';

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

export function drawSnapshot(ctx,photo,layout){
  const {x,y,width,height,angle}=layout;
  ctx.save();ctx.fillStyle='#15201abe';ctx.fillRect(0,0,480,288);
  ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle='#d6cdbb';ctx.fillRect(-width/2-3,-height/2-3,width+6,height+6);
  ctx.drawImage(photo,-width/2,-height/2,width,height);
  ctx.restore();
}
