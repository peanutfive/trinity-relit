import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GameState } from '../../js/engine.js';
import { RANCH_STORY_ROOMS as ROOMS } from '../ranch-story.js';
import { DESERT_ROOMS } from '../shack-story.js';
import { RANCH_PERIMETER_LAYOUT } from '../ranch-perimeter-layout.js';
import { DESERT_ARRIVAL_LAYOUT } from '../desert-arrival-layout.js';
import { SCENES, sceneExits, sceneBoundaries } from '../scene-manifest.js';
import { roomArrival } from '../arrivals.js';
import { approachingExit, findPath, isBlocked, isSegmentWalkable } from '../world.js';

const ring = ['nw_ranch', 'ne_ranch', 'front_yard', 'se_ranch', 'sw_ranch'];
const directions = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

function roomState(room,chapter='ranch'){
  const state=new GameState();state.chapter=chapter;state.room=room;
  const gate=RANCH_PERIMETER_LAYOUT[room]?.doorPlacement;
  if(gate)state.setFlag(gate.flag);
  return state;
}

test('浅坑与牧场的跨章入口各自落在来路内侧，离开路口不会立即折返', () => {
  const crater = DESERT_ARRIVAL_LAYOUT.shallow_crater;
  const corner = RANCH_PERIMETER_LAYOUT.nw_ranch;
  for (const [from, source, rooms, dir, to, destination, back] of [
    ['shallow_crater', crater, DESERT_ROOMS, 'se', 'nw_ranch', corner, 'nw'],
    ['nw_ranch', corner, ROOMS, 'nw', 'shallow_crater', crater, 'se'],
  ]) {
    const rule = rooms[from].exits(roomState(from,source.chapter))[dir];
    assert.equal(rule?.to, to, from);
    const [x, y] = source.exitAnchors[dir];
    const route = {dir, x, y, radius:17, approach:source.exitApproaches[dir]};
    const [dx, dy] = route.approach;
    assert.ok(findPath(source, source.spawn, route).length, from);
    const inside = {x:x - 2 * dx, y:y - 2 * dy};
    assert.equal(isSegmentWalkable(source, inside, route), true);
    assert.equal(approachingExit(route, inside, route), true);
    assert.equal(approachingExit(route, route, inside), false);
    const [rx, ry] = destination.exitAnchors[back];
    const arrival = roomArrival(destination, {fromRoom:from, direction:dir, exits:[{dir:back,target:from,x:rx,y:ry,radius:17}]});
    assert.equal(arrival?.entrance, back, to);
    assert.equal(arrival.matched, true);
    assert.ok(Math.hypot(arrival.x - rx, arrival.y - ry) > 25);
    assert.equal(isSegmentWalkable(destination, arrival, [rx,ry]), true);
    assert.ok(findPath(destination, arrival, destination.spawn).length);
  }
});

test('浅坑东南切口与牧场西北铺装路可以沿图走完，岩沿不可横穿', () => {
  const crater = DESERT_ARRIVAL_LAYOUT.shallow_crater;
  for (const [scene, points] of [
    [crater, [[232,169],[286,194],[307,210],[339,219],[362,234],[386,250],[410,266],[422,275]]],
    [RANCH_PERIMETER_LAYOUT.nw_ranch, [[157,113],[124,99],[94,79],[64,59],[40,44],[18,29]]],
  ]) {
    for (let i = 1; i < points.length; i++) {
      assert.ok(isSegmentWalkable(scene, points[i-1], points[i]), points[i].join(','));
    }
  }
  for (const edge of [[385,227],[365,261],[424,237]]) {
    assert.equal(isBlocked(crater, ...edge), true, edge.join(','));
  }
});

test('牧场西面两条沙径沿画中路面通往荒地，四种折返落在实际肩口',()=>{
  const corner='nw_ranch',flat='highway_eastern_desert';
  for(const [leave,entrance,path,landing] of [
    ['w','e',[[138,162],[99,160],[54,155],[18,155]],[425,178]],
    ['sw','ne',[[142,189],[112,194],[84,208],[56,225],[19,242]],[364,148]],
  ]){
    const scene=SCENES[corner];
    for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
    const state=roomState(corner);
    ROOMS[corner].exits(state)[leave].act(state);
    state.chapter='desert';state.room=flat;
    const exits=sceneExits(flat,state),bounds=sceneBoundaries(flat,state);
    const arrival=roomArrival(SCENES[flat],{fromRoom:corner,direction:leave,exits});
    assert.equal(arrival.entrance,entrance);assert.ok(arrival.matched);
    assert.deepEqual([arrival.x,arrival.y],landing);
    assert.deepEqual(findPath(SCENES[flat],arrival,SCENES[flat].spawn).at(-1),SCENES[flat].spawn);
    for(const [back,edge,point] of [['e','w',[58,155]],['ne','sw',[56,225]]]){
      assert.equal(exits.find(e=>e.dir===back)?.target,corner);
      assert.ok(!bounds.some(boundary=>boundary.dir===back));
      const routes=sceneExits(corner,roomState(corner));
      const dest=roomArrival(scene,{fromRoom:flat,direction:back,exits:routes});
      assert.equal(dest.entrance,edge);assert.ok(dest.matched);
      assert.deepEqual([dest.x,dest.y],point);
      assert.ok(routes.every(e=>Math.hypot(dest.x-e.x,dest.y-e.y)>e.radius+7));
      assert.deepEqual(findPath(scene,dest,scene.spawn).at(-1),scene.spawn);
    }
  }
  for(const point of [[47,188],[89,183],[59,245]])assert.ok(isBlocked(SCENES[corner],...point));
});

function exits(roomId) {
  const rules = ROOMS[roomId].exits(roomState(roomId));
  const scene = RANCH_PERIMETER_LAYOUT[roomId];
  return Object.entries(scene.exitAnchors).map(([dir, [x, y]]) => ({
    dir, target: rules[dir]?.to || rules[dir], x, y, radius: 17, approach: scene.exitApproaches?.[dir],
  }));
}

test('牧场外围主环遵循章节的十个行走方向，后续支路和门另留位置', () => {
  assert.deepEqual(Object.keys(RANCH_PERIMETER_LAYOUT).sort(), [...ring].sort());
  for (const [index, id] of ring.entries()) {
    const scene = RANCH_PERIMETER_LAYOUT[id];
    const routes = exits(id);
    const neighbours = [ring[(index + 1) % ring.length], ring[(index + ring.length - 1) % ring.length]];
    assert.deepEqual(routes.map(route => route.target).filter(target => ring.includes(target)).sort(), neighbours.sort(), id);
    const rules = ROOMS[id].exits(roomState(id));
    const shown = Object.keys(rules).filter(dir => !scene.hiddenExitDirs.includes(dir));
    assert.deepEqual(shown.sort(), routes.map(route => route.dir).sort(), id);
    const image = readFileSync(new URL(scene.image, new URL('../', import.meta.url)));
    let width,height;
    if(scene.image.endsWith('.webp')){
      assert.equal(image.toString('ascii',12,16),'VP8L');
      const packed=image.readUInt32LE(21);
      width=(packed & 0x3fff)+1;height=((packed >>> 14) & 0x3fff)+1;
    }else{
      width=image.readUInt32BE(16);height=image.readUInt32BE(20);
    }
    const ratio = width / height;
    assert.ok(Math.abs(ratio - 5 / 3) < 0.01, id);
    for (const feature of scene.reservedFeatures) {
      assert.ok(!routes.some(route => route.target === feature.target), id);
      for (const dir of feature.dirs) {
        const rule = rules[dir];
        assert.equal(typeof rule === 'string' ? rule : rule?.to, feature.target, id + ' ' + dir);
      }
    }
  }
});

test('主环各去向和真实来向的足底都能通行，走回场内不会触发折返', () => {
  for (const fromRoom of ring) {
    const scene = RANCH_PERIMETER_LAYOUT[fromRoom];
    assert.equal(isBlocked(scene, ...scene.spawn), false, fromRoom);
    for (const route of exits(fromRoom).filter(exit => ring.includes(exit.target))) {
      const mark = fromRoom + ' ' + route.dir;
      assert.ok(findPath(scene, scene.spawn, route).length > 0, mark);
      const next = RANCH_PERIMETER_LAYOUT[route.target];
      const returns = exits(route.target);
      const reverse = returns.find(exit => exit.target === fromRoom);
      const arrival = roomArrival(next, { fromRoom, direction: route.dir, exits: returns });
      assert.ok(arrival?.matched, mark);
      assert.equal(arrival.entrance, reverse.dir, mark);
      const authored = next.sourceArrivals[fromRoom];
      assert.deepEqual([arrival.x, arrival.y, arrival.face], [authored.x, authored.y, authored.face], mark);
      assert.equal(isBlocked(next, arrival.x, arrival.y), false, mark);
      assert.ok(findPath(next, arrival, next.spawn).length > 0, mark);
      assert.ok(Math.hypot(arrival.x - reverse.x, arrival.y - reverse.y) > reverse.radius + 8, mark);
      const [dx, dy] = directions[reverse.dir];
      const outward = { x: reverse.x - dx * 2, y: reverse.y - dy * 2 };
      assert.equal(isSegmentWalkable(next, outward, reverse), true, mark);
      assert.equal(approachingExit(reverse, outward, reverse), true, mark);
      assert.equal(approachingExit(reverse, reverse, outward), false, mark);
    }
  }
});

test('沿成图路心连续行走，院墙、闭门和蓄水池墙挡住脚底', () => {
  const samples = {
    nw_ranch: {
      path:[[150,275],[149,228],[143,180],[145,152],[158,121],[179,106],[205,96],[270,86],[395,88],[464,88]],
      blocked:[[228,134],[338,120],[350,193]],
    },
    ne_ranch: {
      path:[[16,88],[135,92],[188,100],[216,112],[239,127],[253,153],[259,182],[255,235],[249,275]],
      blocked:[[202,153],[382,164],[350,219]],
    },
    front_yard: {
      path:[[209,16],[201,52],[205,89],[217,125],[222,152],[218,185],[207,229],[199,275]],
      blocked:[[338,155],[154,157],[423,130]],
    },
    se_ranch: {
      path:[[16,163],[110,160],[157,155],[193,146],[226,132],[250,112],[268,91],[276,65],[275,16]],
      blocked:[[182,94],[363,75],[122,119]],
    },
    sw_ranch: {
      path:[[160,16],[155,52],[152,94],[153,124],[164,149],[182,163],[206,178],[246,185],[331,189],[464,188]],
      blocked:[[245,109],[325,129],[206,65]],
    },
  };
  for (const [id, {path, blocked}] of Object.entries(samples)) {
    const scene = RANCH_PERIMETER_LAYOUT[id];
    for (let i = 1; i < path.length; i++) {
      assert.equal(isSegmentWalkable(scene, path[i-1], path[i]), true, `${id} ${path[i-1]} → ${path[i]}`);
    }
    const closed = scene.doorPlacement ? {...scene,obstacles:scene.doorPlacement.closedObstacles} : scene;
    for (const point of blocked) {
      assert.equal(isBlocked(closed, ...point), true, `${id} ${point}`);
    }
    if (scene.doorPlacement) {
      const door = scene.doorPlacement;
      const opened = {...scene,obstacles:door.openObstacles};
      assert.equal(isBlocked(closed, ...door.at), true, id+' 关门');
      assert.equal(isBlocked(closed, ...door.approach), false, id+' 门前');
      assert.ok(findPath(opened, scene.spawn, door.at).length, id+' 开门');
      assert.ok(findPath(opened, scene.spawn, door.openLeafApproach).length, id+' 打开的门扇旁可站');
      assert.equal(isBlocked(closed,...door.openLeafApproach),false,id+' 合门后仍有落脚处');
    }
  }
});

test('图上支路能走到近端，关闭的门止步、敞开的门可走到门槛', () => {
  const northwest = RANCH_PERIMETER_LAYOUT.nw_ranch;
  const gate = northwest.doorPlacement;
  for (const obstacles of [gate.closedObstacles,gate.openObstacles]) {
    const ground = {...northwest,obstacles};
    const arrival = northwest.sourceArrivals.back_yard;
    assert.ok(isSegmentWalkable(ground,arrival,[209,124]));
    assert.ok(isSegmentWalkable(ground,[209,124],gate.approach));
    assert.ok(isSegmentWalkable(ground,arrival,gate.openLeafApproach));
  }
  for (const [id, scene] of Object.entries(RANCH_PERIMETER_LAYOUT)) {
    for (const feature of scene.reservedFeatures) {
      if (feature.kind === 'unresolved') {
        assert.equal(feature.at, undefined, id);
        continue;
      }
      if (feature.kind === 'closed-gate') {
        assert.equal(isBlocked(scene, ...feature.at), true, id);
      }
      const near = feature.approach || feature.at;
      assert.equal(isBlocked(scene, ...near), false, id);
      assert.ok(findPath(scene, scene.spawn, near).length, id + ' ' + feature.kind);
    }
    for (let i = 0; i < 8; i++) {
      const [x, y] = scene.looseAnchor;
      const slot = [x + (i % 3 - 1) * 9, y + Math.floor(i / 3) * 7];
      assert.equal(isBlocked(scene, ...slot), false, id + ' ' + slot);
    }
  }
});

test('前院每条来路都能经石墙缺口到同一坡道，回前院时落在坡脚右侧', () => {
  const yard = RANCH_PERIMETER_LAYOUT.front_yard;
  const ramp = exits('front_yard').filter(exit => exit.target === 'front_deck');
  assert.equal(ramp.length, 1);
  assert.equal(ramp[0].dir, 'w');
  assert.deepEqual(yard.interactionExitDirs, ['w']);
  const landing = roomArrival(yard, {fromRoom:'front_deck',direction:'e',exits:ramp});
  assert.deepEqual([landing.x,landing.y,landing.face], [183,124,'right']);
  assert.ok(Math.hypot(landing.x - ramp[0].x, landing.y - ramp[0].y) > yard.passageVisuals.w.radius);
  assert.ok(isSegmentWalkable(yard, landing, [203,126]));
  for (const arrival of Object.values(yard.sourceArrivals)) {
    assert.ok(findPath(yard, arrival, ramp[0]).length);
  }
});

test('牧场东南的敞开铁门只有一个穿门口，回外墙时向场内走不会折返', () => {
  const scene = RANCH_PERIMETER_LAYOUT.se_ranch;
  const routes = exits('se_ranch');
  const gates = routes.filter(exit => exit.target === 'se_yard');
  assert.equal(gates.length, 1);
  const gate = gates[0];
  assert.equal(gate.dir, 'nw');
  const landing = roomArrival(scene, {fromRoom:'se_yard',direction:'se',exits:routes});
  assert.deepEqual([landing.x,landing.y,landing.face], [230,119,'down']);
  assert.ok(Math.hypot(landing.x - gate.x, landing.y - gate.y) > gate.radius + 8);
  assert.ok(isSegmentWalkable(scene, landing, gate));
  assert.equal(approachingExit(gate, {x:209,y:91}, gate), true);
  assert.equal(approachingExit(gate, gate, {x:209,y:91}), false);
  for (const post of [[190,103],[222,76]]) assert.equal(isBlocked(scene, ...post), true);
});

test('西北角的北向岔路与原西北斜路分开，两条山麓回程都在岔路内侧落脚',()=>{
  const ranch=SCENES.nw_ranch,hills=SCENES.ranch_foothills;
  const north=[[161,121],[147,113],[136,104],[123,92],[115,80],[111,66],[113,49],[117,32],[120,16]];
  for(let i=1;i<north.length;i++)assert.ok(isSegmentWalkable(ranch,north[i-1],north[i]),north[i]);
  for(const point of [[74,49],[85,64],[151,55],[391,206]])assert.ok(isBlocked(ranch,...point));
  for(const [heading,entrance,feet] of [['s','n',[113,54]],['sw','ne',[239,39]]]){
    const returning=roomArrival(ranch,{fromRoom:'ranch_foothills',direction:heading,exits:ranch.exits});
    assert.equal(returning.entrance,entrance);assert.ok(returning.matched);
    assert.deepEqual([returning.x,returning.y],feet);
    assert.deepEqual(findPath(ranch,returning,ranch.spawn).at(-1),ranch.spawn);
  }
  for(const point of Object.values(hills.exitAnchors))
    assert.deepEqual(findPath(hills,hills.spawn,point).at(-1),point);
  for(const landmark of Object.values(hills.lookouts))
    assert.deepEqual(findPath(hills,hills.spawn,landmark.approach).at(-1),landmark.approach);
  for(const point of [[452,265],[401,248],[320,110],[150,82]])assert.ok(isBlocked(hills,...point));
});

test('北麓北口通向东面山麓的南口，南返两种目的地分别落在对应来路',()=>{
  const south='ranch_foothills',east='tower_eastern_foothills',tower='ne_of_tower';
  const state=roomState(south,'desert');
  const northRoute=DESERT_ROOMS[south].exits(state).n;
  const oldEast=roomState(east,'desert');
  assert.ok(!sceneExits(east,oldEast).some(exit=>exit.dir==='s'));
  northRoute.act(state);state.room=east;
  const eastExits=sceneExits(east,state);
  const southExit=eastExits.find(exit=>exit.dir==='s');
  assert.deepEqual(southExit.possibleTargets,[south,tower]);
  assert.ok(!sceneBoundaries(east,state).some(exit=>exit.dir==='s'));
  const crossings=[
    [south,'n',east,'s',[235,237],eastExits,[[235,253],[235,265],[235,274]]],
    [east,'s',south,'n',[130,177],sceneExits(south,roomState(south,'desert')),[[142,160],[134,149],[128,139]]],
    [east,'s',tower,'n',[227,234],SCENES[tower].exits,[[225,252],SCENES[tower].exitAnchors.n]],
  ];
  for(const [from,heading,to,entrance,feet,exits,path] of crossings){
    const scene=SCENES[to],arrival=roomArrival(scene,{fromRoom:from,direction:heading,exits});
    assert.ok(arrival.matched);assert.equal(arrival.entrance,entrance);assert.deepEqual([arrival.x,arrival.y],feet);
    assert.ok(exits.every(exit=>Math.hypot(arrival.x-exit.x,arrival.y-exit.y)>exit.radius+7));
    const samples=[feet,...path];
    for(let i=1;i<samples.length;i++)assert.ok(isSegmentWalkable(scene,samples[i-1],samples[i]),to);
    assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
  }
});

test('从东面山麓进入北麓后，南与西南的每个目的地都在画中的山脚或路肩落地',()=>{
  const ridge='ranch_foothills';
  const state=roomState(ridge,'desert');state.setCnt('ranch_foothills_origin',2);
  const routes=sceneExits(ridge,state);
  for(const [heading,destination,entry,point,ground] of [
    ['s','southern_foothills','n',[179,209],[198,220]],
    ['s','north_reservoir','n',[242,100],[215,105]],
    ['sw','north_reservoir','ne',[345,108],[294,105]],
    ['sw','ne_ranch','ne',[333,99],[289,103]],
  ]){
    const route=routes.find(exit=>exit.dir===heading);
    assert.ok(route.possibleTargets.includes(destination));
    const scene=SCENES[destination],next=roomState(ridge,'desert');
    DESERT_ROOMS[ridge].exits(state)[heading].act?.(next,undefined,destination);
    next.room=destination;next.chapter=scene.chapter;
    const exits=sceneExits(destination,next);
    const arrival=roomArrival(scene,{fromRoom:ridge,direction:heading,exits});
    assert.deepEqual([arrival.x,arrival.y],point);assert.equal(arrival.entrance,entry);
    assert.ok(arrival.matched);
    assert.ok(exits.every(exit=>Math.hypot(arrival.x-exit.x,arrival.y-exit.y)>exit.radius+7));
    assert.ok(sceneBoundaries(destination,next).every(edge=>Math.hypot(arrival.x-edge.x,arrival.y-edge.y)>=49));
    assert.ok(isSegmentWalkable(scene,arrival,ground),destination);
    assert.deepEqual(findPath(scene,arrival,scene.spawn).at(-1),scene.spawn);
  }
});

test('牧场东北角和北岸各条山路能从原有环道踏入，折返可沿对应肩口走回环道',()=>{
  const ridge='ranch_foothills';
  const paths={
    n:[[248,108],[246,91],[239,73],[237,56],[234,41]],
    nw:[[125,92],[110,78],[87,68],[72,59],[61,48]],
    ne:[[335,99],[342,78],[356,69],[373,56]],
    e:[[360,106],[389,99],[421,88],[446,81],[465,80]],
  };
  for(const from of ['ne_ranch','north_reservoir']){
    const scene=SCENES[from];
    for(const point of [[102,45],[303,61],[454,28],[320,189]])assert.ok(isBlocked(scene,...point));
    const outbound=from==='north_reservoir'?['nw','n','ne','e']:['nw','n','ne'];
    for(const dir of outbound){
      const state=roomState(from),path=paths[dir];
      assert.deepEqual(findPath(scene,scene.spawn,path[0]).at(-1),path[0]);
      for(let i=1;i<path.length;i++)assert.ok(isSegmentWalkable(scene,path[i-1],path[i]));
      const exit=sceneExits(from,state).find(edge=>edge.dir===dir);
      assert.equal(exit.target,ridge);assert.deepEqual([exit.x,exit.y],path.at(-1));
      assert.ok(approachingExit(exit,{x:path.at(-2)[0],y:path.at(-2)[1]},exit));
      ROOMS[from].exits(state)[dir].act(state);state.room=ridge;state.chapter='desert';
      const edges=sceneExits(ridge,state);
      const entry=roomArrival(SCENES[ridge],{fromRoom:from,direction:dir,exits:edges});
      const expected={n:['s',228,236],ne:['sw',111,238],nw:['se',415,202],e:['w',61,185]}[dir];
      assert.deepEqual([entry.entrance,entry.x,entry.y],expected);assert.ok(entry.matched);
      assert.ok(edges.every(edge=>Math.hypot(entry.x-edge.x,entry.y-edge.y)>edge.radius+7));
      assert.ok(isSegmentWalkable(SCENES[ridge],entry,SCENES[ridge].exitAnchors[entry.entrance]));
      for(const edge of edges.filter(edge=>edge.target===from)){
        const returns=sceneExits(from,roomState(from));
        const landing=roomArrival(scene,{fromRoom:ridge,direction:edge.dir,exits:returns});
        const returnSide={se:'nw',s:'n',sw:'ne',w:'e'}[edge.dir];
        assert.equal(landing.entrance,returnSide);assert.ok(landing.matched);
        assert.ok(returns.every(exit=>Math.hypot(landing.x-exit.x,landing.y-exit.y)>exit.radius+7));
        assert.deepEqual(findPath(scene,landing,scene.spawn).at(-1),scene.spawn);
      }
    }
  }
});
