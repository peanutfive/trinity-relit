import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {trapRoot,trapLanding,flytrapTarget,trapMotion,flytrapPose,flytrapAtlas,drawNorthBogFlytrap} from '../north-bog-flytrap-art.js';

test('能从东边的泥径按 F 观察，鼠标和触屏只点到实际的叶颚',()=>{
  const plant=flytrapTarget(),road=SCENES.north_bog;
  assert.equal(isBlocked(road,plant.x,plant.y),false);
  assert.ok(findPath(road,{x:240,y:165},plant).length);
  assert.equal(nearbyTarget([plant],{x:plant.x,y:plant.y,face:'up'}),plant);
  for(const padding of [0,4]){
    assert.equal(pointerTarget([plant],{x:trapRoot.x,y:trapRoot.y-9},{padding}),plant);
    assert.equal(pointerTarget([plant],{x:plant.x+22,y:plant.y+9},{padding}),undefined);
  }
  assert.equal(plant.actions[0].command,'examine flytrap');
});
test('一只巨蜂从追逐位置落到叶颚，随后才咬合；合拢后没有第二只蜂',()=>{
  const open={here:true,open:true,beeCaught:false},closed={...open,open:false,beeCaught:true};
  const from={x:415,y:122};
  assert.equal(trapMotion({...open,here:false},closed),'capture');
  assert.deepEqual(flytrapPose(false,'capture',0,from).bee,from);
  const landed=flytrapPose(false,'capture',1.21,from);
  assert.equal(landed.aperture,1);
  assert.deepEqual(landed.bee,trapLanding);
  assert.ok(flytrapPose(false,'capture',1.3,from).aperture<.5);
  assert.deepEqual(flytrapPose(false,'capture',1.38,from),{aperture:0,bee:null});
  assert.equal(trapMotion(closed,closed),null);
});
test('触碰、慢慢重开及读取闭合存档，各自有正确的姿态',()=>{
  const open={here:true,open:true,beeCaught:false},closed={...open,open:false};
  assert.equal(trapMotion(open,closed),'snap');
  assert.equal(trapMotion(closed,open),'reopen');
  assert.equal(trapMotion({...closed,here:false},closed),null);
  assert.equal(flytrapPose(false,'snap',.16).aperture,0);
  assert.equal(flytrapPose(true,'reopen',0).aperture,0);
  assert.ok(flytrapPose(true,'reopen',.44).aperture>.4);
  assert.equal(flytrapPose(true,'reopen',.86).aperture,1);
  for(const open of [true,false])assert.deepEqual(flytrapPose(open,null,0),{aperture:+open,bee:null});
});
test('九帧透明叶颚共享地面锚点，闭合、中段、张开各取对应原画',()=>{
  const bytes=readFileSync(new URL('../'+flytrapAtlas,import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.toString('ascii',12,16),'VP8X');
  assert.equal(bytes.readUIntLE(24,3)+1,222*9);
  assert.equal(bytes.readUIntLE(27,3)+1,247);
  const calls=[],img={};
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),drawImage:(...args)=>calls.push(args)},
    {get:(o,k)=>k in o?o[k]:()=>{}});
  for(const aperture of [0,.5,1])assert.ok(drawNorthBogFlytrap(ctx,aperture,src=>src===flytrapAtlas?img:null));
  assert.deepEqual(calls.map(args=>args[1]),[0,222*4,222*8]);
  assert.deepEqual(calls[0].slice(2),calls[2].slice(2));
});
