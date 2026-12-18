import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {mountainLensMotion} from '../mountain-optics-art.js';
import {WEST_FOCUS} from '../mountain-optics.js';
import {SCENES} from '../scene-manifest.js';
import {pointInPolygon} from '../world.js';
import {westFramePlate} from '../west-frame-art.js';

const west='west_of_tower',junction='nw_of_tower',paved='tower_nw_road';
const crossing='tower_desert_crossroads',southern='tower_southern_desert';
async function fromSouth(){
  const g=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw','run w','run w'])await g.processInput(cmd);
  assert.equal(g.state.room,'sw_of_tower');
  return g;
}
async function depart(dir){
  const g=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw','run w','run n','run '+dir])await g.processInput(cmd);
  assert.equal(g.state.room,({nw:junction,w:west,sw:'sw_of_tower'})[dir]);
  return g;
}
function action(game,spot,heldItem='binoculars'){
  const s=game.state,options={heldItem};
  const o=getHotspots(s,options).find(o=>o.id===s.room+':'+spot.replaceAll(' ','-'));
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

test('西侧两处荒地可以观察小径，远景、脚下和不可见的铺面路分别计时',async()=>{
  for(const [room,path] of [['highway_western_desert',['run sw']],
    ['junction_western_desert',['run w','run w','se','run s']]]){
    const game=await retrieveGlasses();
    for(const cmd of ['nw','n','run w','run nw','run w',...path])await game.processInput(cmd);
    assert.equal(game.state.room,room);
    const sights=getHotspots(game.state,{heldItem:'binoculars'});
    assert.equal(pointerTarget(sights,{x:204,y:195}).id,room+':path');
    assert.equal(pointerTarget(sights,{x:306,y:211}).id,room+':gravel');
    assert.equal(action(game,'path',null),'examine path');
    const start=game.serialize(),lines=[];
    game.ui.text=line=>lines.push(line);
    await go(game,action(game,'path',null),room,1);
    assert.ok(lines[0].includes(game.currentRoom().desc(game.state).split('\n')[0]));
    for(const noun of ['tower','mountains','path']){
      const copy=await restore(start);
      await focus(copy,noun);
      await copy.deserialize(copy.serialize());
      await focus(copy,noun,false);
    }
    await focus(game,'path');
    for(const name of ['road','trail','小径']){
      const text=name==='小径'?'用望远镜看小径':'look at '+name+' through binoculars';
      assert.equal(game.parser.parse(text).noun,'path');
    }
    const log=[];game.ui.text=line=>log.push(line);
    await go(game,action(game,'gravel'),room,1);
    assert.match(log[0],/这么近/);
    for(const missing of ['lines','paved road','dirt road','dirt trail','south road','foothills','sand']){
      await go(game,'look at '+missing+' through binoculars',room,0);
      assert.ok(log.at(-1).includes("can't see any "+missing));
    }
    assert.equal(game.state.cnt('binoculars_shore_target'),78);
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

test('西南公路上继续观察同一目标保焦，土路向北弯回钢架',async()=>{
  const start=(await depart('sw')).serialize();
  for(const name of ['tower','mountains','trail','lines','road']){
    const game=await restore(start);
    const response=await focus(game,name);
    if(name==='road')assert.match(response,/the southwest road/);
    const trail=name==='trail';
    await go(game,trail?'run n':'run sw',trail?west:'tower_southwest_road',10);
    await game.deserialize(game.serialize());
    await focus(game,name,false);
    if(!trail)assert.equal(action(game,'lines',null),'examine lines');
  }
});

test('经钢架从西南到西北，仅换铺面公路需要重新调焦',async()=>{
  const game=await fromSouth();
  const start=game.serialize();
  for(const name of ['trail','road','lines']){
    const copy=await restore(start);
    await focus(copy,name);
    await go(copy,'run n',west,10);
    await go(copy,'run n',junction,10);
    const text=await focus(copy,name,name==='road');
    if(name==='road')assert.match(text,/the northwest road/);
  }
});

test('从十字路口跑到碉堡外，西南公路、仪器线缆、山与塔四处保焦',async()=>{
  const g=await fromSouth(),wall='desert_blockhouse';
  await go(g,'run w',southern,10);
  await go(g,'se',crossing,1);
  // Reach the junction just before the two-minute call. Examine the
  // chosen landmark here and again on the far side of the road.
  for(let i=0;i<3;i++)await go(g,'look',crossing,1);
  for(const [subject,target,id] of [['southwest road','road',75],['lines','lines',64],['tower','tower',18],['mountains','mountains',10]]){
    const copy=await restore(g.serialize());
    await focus(copy,subject);
    await go(copy,'run sw',wall,10);
    assert.equal(copy.state.cnt('binoculars_shore_target'),id);
    const targets=getHotspots(copy.state,{heldItem:'binoculars'});
    assert.equal(nearbyTarget(targets,{x:268,y:184,face:'left'}).id,wall+':road');
    await copy.deserialize(copy.serialize());
    await focus(copy,target,false);
    await focus(copy,target,false);
    assert.equal(action(copy,target,null),'examine '+target);
    await go(copy,action(copy,target,null),wall,1);
    assert.equal(copy.state.cnt('binoculars_shore_target'),id);
  }
});

test('碉堡外依次对准建筑和灯，近地失焦、缺席物件、读档都不重设焦点',async()=>{
  const g=await fromSouth(),wall='desert_blockhouse';
  await go(g,'run w',southern,10);
  await go(g,'se',crossing,1);
  for(let i=0;i<4;i++)await go(g,'look',crossing,1);
  await go(g,'run sw',wall,10);
  // Both historical landings occupied the same strip as the nearest pole.
  for(const [x,y] of [[339,146],[340,130]]){
    const old=await restore(g.serialize());
    old.state.setCnt('runner_foot_x_'+wall,x);old.state.setCnt('runner_foot_y_'+wall,y);
    const targets=getHotspots(old.state,{heldItem:'binoculars'});
    assert.equal(pointerTarget(targets,{x:338,y:139},{padding:5}).id,wall+':lines');
    const [bx,by]=targets.find(o=>o.kind==='companion_bird').drawAt;
    assert.equal(pointerTarget(targets,{x:bx,y:by-8}).kind,'companion_bird');
  }
  assert.equal(g.parser.parse('用望远镜看屋顶').noun,'blockhouse');
  assert.equal(g.parser.parse('用望远镜看光束').noun,'searchlight');
  assert.equal(g.parser.parse('用望远镜看西南公路').noun,'road');
  assert.equal(g.parser.parse('用望远镜看线缆').noun,'lines');
  assert.match(await focus(g,'blockhouse'),/on the blockhouse/);
  assert.equal(g.state.cnt('binoculars_shore_target'),79);
  await g.deserialize(g.serialize());
  await focus(g,'blockhouse',false);
  assert.match(await focus(g,'searchlight'),/very bright/);
  assert.equal(g.state.cnt('binoculars_shore_target'),69);
  await go(g,action(g,'gravel'),wall,1);
  for(const target of ['dog','dirt road','south road'])await go(g,'look at '+target+' through binoculars',wall,0);
  await focus(g,'searchlight',false);
});

test('南面土路进十字路口只花一拍，三条路分别对焦，泛指道路免费澄清',async()=>{
  const g=await fromSouth();
  await go(g,'run w',southern,10);
  await focus(g,'dirt road');
  await go(g,'se',crossing,1);
  await g.deserialize(g.serialize());
  await focus(g,'dirt road',false);
  for(const [noun,question] of [['road',/Which road/],['paved road',/Which paved road/]]){
    const lines=[];
    g.ui.text=line=>lines.push(line);
    await go(g,'look at '+noun+' through binoculars',crossing,0);
    assert.match(lines.join(''),question);
    assert.equal(g.state.cnt('binoculars_shore_target'),61);
  }
  for(const [target,id] of [['southeast road',76],['southwest road',75],['dirt road',61]]){
    const text=await focus(g,target);
    assert.ok(text.includes('on the '+target+'.'));
    assert.equal(g.state.cnt('binoculars_shore_target'),id);
    await g.deserialize(g.serialize());
    await focus(g,target,false);
  }
});

test('西南公路到十字路口仍认得同一段铺面、线缆和远处地标',async()=>{
  const g=await fromSouth();
  await go(g,'run sw','tower_southwest_road',10);
  const save=g.serialize();
  for(const first of ['road','tower','mountains','lines']){
    const game=await restore(save);
    await focus(game,first);
    await go(game,'run sw',crossing,10);
    await game.deserialize(game.serialize());
    await focus(game,first==='road'?'southwest road':first,false);
    const spots=getHotspots(game.state);
    const post=pointerTarget(spots,{x:302,y:101});
    assert.equal(post.id,crossing+':lines');
    assert.ok(Math.abs(post.x-post.faceAt[0])>10);
    assert.equal(nearbyTarget(spots,{x:144,y:132,face:'down'}).id,crossing+':dirt-road');
  }
});

const bend='tower_crossroads_highway';
test('从十字路口向东南看同一座塔与山仍保焦，抵达铺面路要重新调焦',async()=>{
  const g=await fromSouth();
  await go(g,'run w',southern,10);
  await go(g,'se',crossing,1);
  const save=g.serialize();
  for(const target of ['southeast road','mountains','tower']){
    const copy=await restore(save);
    await focus(copy,target);
    await go(copy,'run se',bend,10);
    await copy.deserialize(copy.serialize());
    const newRoad=target==='southeast road';
    const text=await focus(copy,newRoad?'road':target,newRoad);
    if(newRoad){
      assert.match(text,/the paved road/);
      await focus(copy,'road',false);
      assert.equal(copy.state.cnt('binoculars_shore_target'),77);
    }
  }
});

test('南部岔口西北行时切换路面焦点，无线缆时不耗时，脚下无法调焦仍用一拍',async()=>{
  const game=await retrieveGlasses();
  for(const cmd of ['nw','n','run w','run nw','run w','run s','run s'])await game.processInput(cmd);
  assert.equal(game.state.room,'tower_far_south_highway');
  await game.processInput('look at road through binoculars');
  assert.equal(game.state.cnt('binoculars_shore_target'),62);
  await go(game,'run nw',bend,10);
  for(const noun of ['southeast road','northwest road','southwest road','south road','lines','instrument lines',
    'poles','dirt road','dirt trail','foothills','canyon','sand']){
    const lines=[];
    game.ui.text=line=>lines.push(line);
    await go(game,'look at '+noun+' through binoculars',bend,0);
    assert.ok(lines[0].includes("can't see any "+noun));
  }
  assert.equal(game.state.cnt('binoculars_shore_target'),62);
  await focus(game,'road');
  assert.equal(action(game,'gravel'),'look at ground through binoculars');
  await go(game,action(game,'gravel'),bend,1);
  assert.equal(game.state.cnt('binoculars_shore_target'),77);
  await focus(game,'road',false);
});

test('塔西南和下一段公路均能直接点线缆，裸眼不切焦',async()=>{
  const g=await depart('sw');
  // A click on the mountain approach ends on the nearest walkable grid
  // point, not necessarily at the exact authored position.
  const targets=getHotspots(g.state,{heldItem:'binoculars'});
  for(const face of ['left','right','up','down']){
    assert.equal(nearbyTarget(targets,{x:308,y:148,face}).id,'sw_of_tower:mountains');
    assert.equal(nearbyTarget(targets,{x:276,y:164,face}).id,'sw_of_tower:lines');
  }
  for(const [x,y] of [[301,120],[278,129]]){
    if(x===278)await go(g,'run sw','tower_southwest_road',10);
    const hit=pointerTarget(getHotspots(g.state),{x,y});
    assert.equal(hit.id,g.state.room+':lines');
    const lines=[],previous=g.state.cnt('binoculars_shore_target');
    g.ui.text=text=>lines.push(text);
    await go(g,action(g,'lines',null),g.state.room,1);
    assert.match(lines.join(''),/这些线缆看上去没什么特别/);
    assert.equal(g.state.cnt('binoculars_shore_target'),previous);
  }
});

test('南面荒地土路和塔西小径单独调焦，西南荒漠没有同样的土路',async()=>{
  const southern='tower_southern_desert',sand='tower_southwest_desert';
  for(const [first,second,to] of [['w','sw',southern],['sw','w',southern],['sw','nw',sand],['w','w',sand]]){
    const g=await depart(first);
    await focus(g,'trail');
    await go(g,'run '+second,to,10);
    const save=g.serialize();
    for(const noun of Object.keys(WEST_FOCUS[to])){
      const copy=await restore(save);
      if(noun==='dirt road'){
        assert.equal(action(copy,noun,null),'examine dirt road');
        assert.equal(copy.parser.parse('用望远镜看土路').noun,noun);
        assert.equal(copy.parser.parse('look at road through binoculars').noun,noun);
      }
      const text=await focus(copy,noun);
      if(noun==='dirt road')assert.match(text,/the dirt road/);
      await copy.deserialize(copy.serialize());
      await focus(copy,noun,false);
    }
    for(const missing of to===sand?['lines','dirt road']:['lines']){
      const lines=[];
      g.ui.text=text=>lines.push(text);
      await go(g,'look at '+missing+' through binoculars',to,0);
      assert.ok(lines[0].includes("can't see any "+missing));
      assert.equal(g.state.cnt('binoculars_shore_target'),74);
      assert.ok(!getHotspots(g.state,{heldItem:'binoculars'}).some(o=>o.id===to+':'+missing.replace(' ','-')));
    }
  }
});
