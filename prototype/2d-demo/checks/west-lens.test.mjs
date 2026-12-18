import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget} from '../interaction-targets.js';
import {mountainLensMotion} from '../mountain-optics-art.js';
import {WEST_FOCUS} from '../mountain-optics.js';
import {SCENES} from '../scene-manifest.js';
import {pointInPolygon} from '../world.js';
import {westFramePlate} from '../west-frame-art.js';

const west='west_of_tower',junction='nw_of_tower',paved='tower_nw_road';
async function depart(dir){
  const g=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw','run w','run n','run '+dir])await g.processInput(cmd);
  assert.equal(g.state.room,dir==='nw'?junction:west);
  return g;
}
function action(game,spot,heldItem='binoculars'){
  const s=game.state,options={heldItem};
  const o=getHotspots(s,options).find(o=>o.id===s.room+':'+spot);
  return resolveInteraction(s,o,options);
}
async function focus(game,spot,refocus=true){
  const room=game.state.room;
  const cmd=action(game,spot);
  assert.equal(cmd,'look at '+spot+' through binoculars');
  const lines=[],snap=()=>({...game.state.serialize(),visual:{player:{x:145,y:150}}});
  game.ui.text=text=>lines.push(text);
  const before=snap();
  await go(game,cmd,room,1);
  const after=snap(),motion=mountainLensMotion(before,after,cmd);
  assert.equal(after.counters.binoculars_shore_target,WEST_FOCUS[room][spot]);
  assert.equal(motion.still,!refocus);
  assert.equal(lines[0].includes('调好焦距'),refocus);
  const detail=['framework','barrel'].includes(spot);
  assert.equal(motion.plateURL,detail?westFramePlate:SCENES[room].image);
  const [x,y]=motion.focusAt,min=motion.zoom-motion.zoomTravel;
  assert.ok(Math.min(x,480-x)*min>=146&&y*min>=94&&(288-y)*min>=88);
  if(!detail)assert.ok(pointInPolygon(x,y,SCENES[room].lookouts[spot].points));
  return lines[0];
}

test('钢架两柱、悬筒底部的裸眼动作不受影响，持镜时瞄准同一件实物',async()=>{
  const game=await depart('w');
  for(const [id,bare,subject] of [['upright','climb framework','framework'],['girder','listen to framework','framework'],
    ['underside','look under barrel','barrel']]){
    assert.equal(action(game,id,null),bare);
    assert.equal(action(game,id),'look at '+subject+' through binoculars');
  }
  for(const name of ['framework','barrel','framework']){
    assert.match(await focus(game,name),/It appears much closer now/);
    await game.deserialize(game.serialize());
    await focus(game,name,false);
  }
});

test('塔西的土路保焦至塔西北，铺面公路、仪器线缆和远景各自保焦至下一段',async()=>{
  for(const [dir,target,heading,to] of [['w','trail','n',junction],['nw','lines','nw',paved],
    ['nw','road','nw',paved],['nw','tower','nw',paved],['nw','mountains','nw',paved]]){
    const game=await depart(dir);
    const text=await focus(game,target);
    if(target==='trail')assert.match(text,/the dirt trail/);
    if(target==='road')assert.match(text,/the northwest road/);
    await go(game,'run '+heading,to,10);
    await game.deserialize(game.serialize());
    await focus(game,target,false);
    if(to===junction)await focus(game,'road');
  }
});

test('塔西北能点中线缆，裸眼观察和镜中观察分开',async()=>{
  const game=await depart('nw'),lines=[];
  const o=pointerTarget(getHotspots(game.state),{x:94,y:142});
  assert.equal(o.id,junction+':lines');
  game.ui.text=text=>lines.push(text);
  await go(game,action(game,'lines',null),junction,1);
  assert.match(lines.join(''),/这些线缆看上去没什么特别/);
  const start=game.serialize();
  for(const name of Object.keys(WEST_FOCUS[junction]))await focus(await restore(start),name);
});
