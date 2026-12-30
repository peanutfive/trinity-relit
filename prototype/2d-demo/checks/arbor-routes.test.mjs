import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {SCENES, activeSceneLayout, sceneExits, sceneBoundaries} from '../scene-manifest.js';
import {pointerTarget} from '../interaction-targets.js';
import {getHotspots} from '../interaction-catalog.js';
import {findPath, isBlocked, approachingExit} from '../world.js';
import {roomArrival} from '../arrivals.js';
import {createCliffPassage, sampleCliffPassage} from '../cliff-motion.js';
import {createNarrativeDirector} from '../narrative.js';

// Independent foot-level samples from the delivered PNGs, in 480 x 288 space.
// Do not derive these from a layout polygon: the artwork is the navigation
// promise. Orbit is intentionally absent; vacuum has no painted ground roads.
const PAINTED_ROADS = {
  trellises: {
    n: [[240,155],[237,118],[236,72],[237,16]],
    ne: [[240,155],[325,117],[380,86],[398,60],[436,16]],
    e: [[240,155],[360,147],[464,146]],
    se: [[240,155],[306,177],[369,202],[391,221],[457,273]],
    sw: [[240,155],[174,177],[111,202],[89,221],[28,275]],
    w: [[240,155],[122,146],[16,146]],
    nw: [[240,155],[151,117],[101,86],[75,58],[42,16]],
  },
  south_bog: {
    n: [[240,153],[241,81],[240,16]],
    ne: [[240,153],[301,118],[361,72],[413,16]],
    e: [[240,153],[278,158],[350,164],[420,154],[464,148]],
    se: [[240,153],[307,201],[360,241],[418,275]],
    s: [[240,153],[238,222],[237,275]],
    sw: [[240,153],[181,199],[118,244],[73,275]],
    w: [[240,153],[120,143],[16,135]],
  },
  north_bog: {
    n: [[240,167],[235,83],[231,16]],
    e: [[240,167],[359,141],[464,123]],
    se: [[240,167],[358,215],[464,232]],
    s: [[240,167],[240,227],[240,275]],
    sw: [[240,167],[151,214],[70,258],[27,275]],
  },
  forest_clearing: {
    n: [[240,154],[247,99],[249,16]],
    ne: [[240,154],[315,111],[359,72],[413,16]],
    e: [[240,154],[349,167],[464,144]],
    w: [[240,154],[176,166],[127,171],[61,168],[16,160]],
    nw: [[240,154],[179,101],[121,71],[77,16]],
  },
  arboretum: {
    n: [[240,184],[215,169],[228,153],[212,131],[223,114],[238,107]],
    s: [[188,171],[148,180],[109,198],[92,219],[105,245],[139,264],[187,271],[239,261]],
    e: [[240,184],[295,175],[380,176],[464,171]],
    w: [[240,184],[205,175],[163,168],[94,174],[16,172]],
  },
  top_of_arbor: {
    n: [[251,136],[238,115],[225,93],[247,60],[235,25],[234,16]],
    s: [[251,136],[267,145],[256,165],[235,186],[229,201],[231,217],[260,249],[278,275]],
  },
  north_arbor: {
    d: [[245,171],[226,145],[227,126],[243,112],[254,99]],
    u: [[240,149],[248,174],[268,199],[270,220],[250,255],[231,275]],
  },
  south_arbor: {
    d: [[248,174],[230,191],[211,223],[203,250],[218,267],[267,266]],
    u: [[240,181],[263,142],[271,113],[258,87],[236,38],[242,16]],
  },
  arborvitaes_n: {
    nw: [[253,180],[271,164],[258,145],[226,116],[185,90],[145,67],[111,43],[92,16]],
    w: [[253,180],[222,183],[137,179],[72,176],[16,174]],
  },
  arborvitaes_s: {
    ne: [[238,160],[214,141],[214,123],[234,102],[270,79],[299,48],[306,16]],
    e: [[238,160],[278,173],[363,176],[464,174]],
  },
  waterfall: {
    n: [[330,185],[314,178],[300,166],[311,145],[301,132],[283,119],[262,110],[242,103],[216,95],[229,77],[232,65],[225,54],[210,41],[197,27],[190,20],[178,16]],
    ne: [[330,185],[332,160],[349,143],[360,90],[352,16]],
    e: [[330,185],[350,185],[388,160],[417,150],[464,146]],
    se: [[330,185],[350,223],[372,252],[391,275]],
    in: [[330,185],[315,183],[313,160],[333,142],[350,140]],
  },
};

const VIEW_ROOMS = Object.keys(PAINTED_ROADS);
const PROLOGUE = [
  'e','take ball','nw','unscrew gnomon','take gnomon','n','take paper bird','open paper bird',
  'w','buy crumbs','feed birds','take ruby','n','push pram','push pram','wait','throw ball at tree',
  'take umbrella','push pram','open pram','enter pram','open umbrella','take paper bird','take gnomon',
  'enter water','enter door','n','ne','move log','take splinter','e','s',
];

async function ready() {
  const e = createPrologueSession();
  e.moveTo(e.state.room);
  for (const input of PROLOGUE) {
    await e.processInput(input);
    assert.equal(e.state.dead, false, input);
  }
  assert.equal(e.state.room, 'trellises');
  return e;
}

function view(state, room) {
  return Object.assign(Object.create(state), {room});
}

function densePath(scene, path, receipt, resolution = .25) {
  assert.ok(path.length >= 2, `${receipt}: empty path`);
  for (let index = 1; index < path.length; index++) {
    const a = path[index - 1], b = path[index];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1]) / resolution));
    for (let sample = 0; sample <= steps; sample++) {
      const t = sample / steps, x = a[0] + (b[0]-a[0])*t, y = a[1] + (b[1]-a[1])*t;
      assert.equal(isBlocked(scene, x, y), false,
        `${receipt}: painted/returned path blocked at ${x.toFixed(3)},${y.toFixed(3)}`);
    }
  }
}

function gateScene(state) {
  const scene = SCENES.waterfall;
  const gate = getHotspots(view(state, 'waterfall')).find(object => object.kind === 'mushroom_gate');
  assert.ok(gate);
  // The actual runtime body is 16 x 5 from its centre, in addition to the
  // player's full foot ellipse; checking only the gate's centre misses jams.
  return {...scene, obstacles: [...scene.obstacles,
    {x: gate.x-16, y: gate.y-5, w: 32, h: 10}]};
}

test('11张新制/重制地面图的43条绘画道路逐0.25像素连续可走', () => {
  let roads = 0;
  for (const [room, exits] of Object.entries(PAINTED_ROADS)) {
    assert.equal(SCENES[room].terrain.status, 'art-ground-trace-v2');
    for (const [direction, path] of Object.entries(exits)) {
      densePath(SCENES[room], path, `${room}.${direction}`);
      roads++;
    }
  }
  assert.equal(roads, 43);
});

test('南侧藤架真实卡点的寻路每段逐0.1像素复检，不容许窄接缝被采样跳过', () => {
  const scene = SCENES.south_arbor, start = {x: 248.3118, y: 46.0089}, target = {x: 262, y: 142};
  assert.equal(isBlocked(scene, start.x, start.y), false);
  assert.equal(isBlocked(scene, target.x, target.y), false);
  densePath(scene, findPath(scene, start, target), 'south_arbor: browser corner regression', .1);
});

test('绘画里的水潭、沼水、藤墙、前景和侧藤架尽头拒绝落脚，不生成假路', () => {
  const solid = [
    ['trellises',240,246],['trellises',170,70],['trellises',240,275],
    ['south_bog',140,100],['south_bog',100,200],['south_bog',315,132],
    ['north_bog',170,100],['north_bog',310,235],
    ['forest_clearing',240,235],['forest_clearing',120,150],
    ['arboretum',240,166],['arboretum',240,219],['arboretum',190,110],['arboretum',310,245],['top_of_arbor',97,197],['trellises',340,33],
    ['top_of_arbor',100,120],['top_of_arbor',400,180],
    ['north_arbor',240,80],['south_arbor',240,240],
    ['arborvitaes_n',140,115],['arborvitaes_n',184,115],['arborvitaes_n',250,240],['arborvitaes_n',430,170],
    ['arborvitaes_s',350,120],['arborvitaes_s',190,160],['arborvitaes_s',280,230],
    ['waterfall',200,160],['waterfall',100,100],['waterfall',270,230],['waterfall',430,100],
  ];
  for (const [room,x,y] of solid) assert.equal(isBlocked(SCENES[room],x,y),true,`${room}: ${x},${y}`);
});

test('两种翻转状态下每条画面道路均有出口或制作边界，内部门只由F触发', async () => {
  const e = await ready();
  for (const flipped of [false,true]) {
    if (flipped) for (const input of ['se','w','n','u','s','d']) await e.processInput(input);
    assert.equal(e.state.flipped, flipped);
    const before = e.state.serialize();
    for (const room of VIEW_ROOMS) {
      const s = view(e.state, room), scene = activeSceneLayout(room,s);
      if (room === 'waterfall') {
        // Check every painted threshold in its traversable state.
        s.counters = {...s.counters, vertex_shadow_tick: 32};
        s.itemLoc = {...s.itemLoc, soap_bubble: 'inventory'};
      }
      const exits = sceneExits(room,s,e.rooms), boundaries = sceneBoundaries(room,s,e.rooms);
      const reflected={waterfall:['n','nw','w','sw','in'],north_bog:['n','s','se','sw','w'],south_bog:['n','nw','e','se','s','sw','w'],arborvitaes_n:['ne','e'],arborvitaes_s:['nw','w']};
      assert.deepEqual([...exits,...boundaries].map(exit=>exit.dir).sort(),
        (flipped && reflected[room] || Object.keys(PAINTED_ROADS[room])).sort(), `${room}: all painted roads represented`);
      assert.equal(isBlocked(scene,...scene.spawn), false, `${room}: spawn`);
      for (const exit of [...exits,...boundaries]) {
        assert.equal(isBlocked(scene,exit.x,exit.y), false, `${room}.${exit.dir}: foot anchor`);
        densePath(scene,findPath(scene,scene.spawn,[exit.x,exit.y]),`${room}.${exit.dir}: spawn to opening`);
      }
      for (const exit of exits.filter(exit=>exit.interactionOnly))
        assert.equal(approachingExit(exit,{x:exit.x,y:exit.y+5},{x:exit.x,y:exit.y}),false,
          `${room}.${exit.dir}: walking must not auto-enter an internal door`);
    }
    assert.deepEqual(e.state.serialize(),before);
  }
});

test('全部受影响新旧场景连接按来源落在安全内侧，两态连续寻路不能切过地形', async () => {
  const e = await ready();
  let checked = 0;
  for (const flipped of [false,true]) {
    if (flipped) for (const input of ['se','w','n','u','s','d']) await e.processInput(input);
    assert.equal(e.state.flipped,flipped);
    const before = e.state.serialize();
    for (const room of Object.keys(SCENES)) {
      if (!e.rooms[room]) continue;
      const state = view(e.state,room);
      for (const exit of sceneExits(room,state,e.rooms)) {
        if (exit.target === room || (!VIEW_ROOMS.includes(room) && !VIEW_ROOMS.includes(exit.target))) continue;
        const target = activeSceneLayout(exit.target,state), returns = sceneExits(exit.target,view(e.state,exit.target),e.rooms);
        const landing = roomArrival(target,{fromRoom:room,direction:exit.dir,exits:returns});
        const receipt = `${flipped?'flipped':'normal'} ${room}.${exit.dir} -> ${exit.target}`;
        assert.ok(landing,receipt);
        assert.equal(isBlocked(target,landing.x,landing.y),false,receipt);
        densePath(target,findPath(target,landing,target.spawn),receipt);
        for (const sensor of returns)
          assert.ok(Math.hypot(landing.x-sensor.x,landing.y-sensor.y)>=sensor.radius+8-.001,
            `${receipt}: newly arrived feet must clear ${sensor.dir}'s exit sensor`);
        checked++;
      }
    }
    assert.deepEqual(e.state.serialize(),before);
  }
  assert.ok(checked >= 80,`need incoming old-room connections as well as default exits; got ${checked}`);
});

test('瀑布蘑菇门使用完整实体占地后，三条岸路与观察站位仍可互通', async () => {
  const e = await ready(), scene = gateScene(e.state), start = SCENES.waterfall.spawn;
  assert.equal(isBlocked(scene,350,170),true,'角色不能站进蘑菇门底座');
  for (const destination of [[352,16],[464,146],[391,275],[300,170]])
    densePath(scene,findPath(scene,start,destination),`waterfall bank around 32x10 gate -> ${destination}`);
  // Crossing directly through the gate's foot must be rejected even if both
  // endpoints lie on the broad painted bank.
  let blocked = false;
  for(let x=320;x<=380;x+=.25)if(isBlocked(scene,x,170))blocked=true;
  assert.ok(blocked);
});

test('登藤/越顶/返程短演出逐点接地，冻结/跳过/结束仅改变呈现且不再翻转或提交回合', async () => {
  const e = await ready(), director = createNarrativeDirector();
  const snap = () => ({...e.state.serialize(),visual:{room:e.state.room,
    player:{x:SCENES[e.state.room].spawn[0],y:SCENES[e.state.room].spawn[1]}}});
  for(const input of ['se','w']) await e.processInput(input);
  for(const input of ['n','u','s','d','s','u','n','d']) {
    director.skip();
    const before=snap();
    await e.processInput(input);
    const after=snap(), committed=e.state.serialize(), motion=createCliffPassage(before,after);
    assert.ok(motion,`${before.room}.${input}`);
    if(after.room==='arboretum')assert.notEqual(after.flipped,before.flipped);
    else assert.equal(after.flipped,before.flipped);
    densePath(SCENES[before.room],motion.path,`${before.room}.${input}: ground motion`);
    const steps=Math.max(1,Math.ceil(motion.distance/.25));
    for(let i=0;i<=steps;i++) {
      const {actor}=sampleCliffPassage(motion,motion.walkDuration*i/steps);
      assert.equal(isBlocked(SCENES[before.room],actor.x,actor.y),false,
        `${before.room}.${input}: actor ${actor.x},${actor.y}`);
    }
    director.onCommand(before,after,input);
    assert.equal(director.getState().currentEvent,'cliff_passage');
    assert.equal(director.getState().sceneRoom,before.room);
    assert.equal(director.getState().hidePlayer,true);
    director.update(.12);
    const frozen=director.getState();
    for(let i=0;i<5;i++){director.update(0);assert.deepEqual(director.getState(),frozen);}
    assert.deepEqual(e.state.serialize(),committed);
    director.update(motion.duration);
    assert.equal(director.getState().currentEvent,null);
    director.skip();
    assert.deepEqual(e.state.serialize(),committed);
  }
  assert.equal(e.state.room,'arboretum');
  assert.equal(e.state.flipped,false);
});

test('窄巷留物翻面后仍可从前方裸路走过，只有触碰物件才拿取',async()=>{
  const game=await ready();
  await game.processInput('se');
  const s=game.state;
  assert.equal(s.room,'arborvitaes_n');
  s.placeItem('bandage',s.room);
  s.setCnt('arbor_spot_bandage_x',200);
  s.setCnt('arbor_spot_bandage_y',99);
  for(const command of ['w','n','u','s','d','w'])await game.processInput(command);
  const hits=getHotspots(s);
  assert.equal(s.flipped,true);
  assert.equal(pointerTarget(hits,{x:295,y:90},{padding:10}),undefined);
  assert.equal(pointerTarget(hits,{x:280,y:94},{padding:10}).itemId,'bandage');
});
