import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {ROOMS} from '../../js/data/desert.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {buildChapterMap} from '../chapter-map.js';
import {illustratedMapNodes, chartConnection} from '../map-geography.js';
import {terrainMarkup} from '../chapter-map-art.js';

const desertIds = Array.from({length:9}, (_,index) => 'desert_' + (index + 1));
const foothillIds = ['foothills_1', 'foothills_2', 'foothills_3'];
const roadIds = Array.from({length:6}, (_,index) => 'paved_road_' + (index + 1));
const rooms = [...desertIds, 'shallow_crater', ...foothillIds];
const scenes = Object.fromEntries([...rooms,...roadIds].map(id => [id,{chapter:'desert'}]));
function chart(visited) {
  const state = {chapter:'desert',room:'shallow_crater',visited};
  const model = buildChapterMap({state,rooms:ROOMS,scenes});
  return {model,nodes:illustratedMapNodes(model)};
}

test('塔西与塔西北逐次揭名，三角路的六个方向与章节地图一致',()=>{
  const stops=['base_of_tower','west_of_tower','nw_of_tower','tower_nw_road','tower_outer_road'];
  const towerScenes=Object.fromEntries(stops.map(id=>[id,{chapter:'desert'}]));
  for(const [i,edgeCount] of [0,2,6,8,10].entries()){
    const visited=stops.slice(0,i+1);
    const model=buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes:towerScenes});
    const nodes=illustratedMapNodes(model);
    assert.deepEqual(new Set(nodes.map(node=>node.id)),new Set(visited));
    assert.equal(model.edges.length,edgeCount);
    for(const edge of model.edges)assert.ok(chartConnection(edge,nodes,'desert',model.edges).road,edge.id);
  }
});

test('坐进车内后地图才揭示吉普，车门与同名旧公路各有各的位置',()=>{
  const road='tower_outer_road',jeep='parked_jeep_interior';
  const scenes=Object.fromEntries([road,jeep].map(id=>[id,{chapter:'desert'}]));
  function openedMap(visited){
    return buildChapterMap({rooms:DESERT_ROOMS,scenes,state:{
      chapter:'desert',room:visited.at(-1),visited,flags:new Set(['tower_outer_jeep_door_open']),
    }});
  }
  assert.equal(illustratedMapNodes(openedMap([road])).length,1);
  const explored=openedMap([road,jeep]),nodes=illustratedMapNodes(explored);
  assert.equal(nodes.length,2);
  assert.ok(nodes[0].x!==nodes[1].x || nodes[0].y!==nodes[1].y);
  assert.deepEqual(explored.edges.map(e=>e.direction).sort(),['in','out']);
});

test('荒漠分岔只列出已经探索的可能目的地，读地图不决定这次行走的落点',()=>{
  const sand='tower_southwest_desert',outer='tower_outer_road',inner='tower_nw_road',junction='nw_of_tower';
  const places=[sand,outer,inner,junction];
  const scenes=Object.fromEntries(places.map(id=>[id,{chapter:'desert'}]));
  function map(visited,origin){
    const state={chapter:'desert',room:sand,visited,counters:{southwest_desert_origin:origin}};
    return buildChapterMap({state,rooms:DESERT_ROOMS,scenes});
  }
  const early=map([outer,sand],2);
  assert.equal(early.edges.some(edge=>edge.from===sand && edge.direction==='e'),false);
  const known=map(places,2),nodes=illustratedMapNodes(known);
  const east=known.edges.filter(edge=>edge.from===sand && edge.direction==='e');
  assert.deepEqual(new Set(east.map(edge=>edge.to)),new Set([inner,junction]));
  for(const edge of east){
    assert.match(edge.label,/可能抵达/);
    assert.equal(chartConnection(edge,nodes,'desert',known.edges).schematic,true);
  }
  assert.deepEqual(map(places,2),known);
  const direct=map(places,1).edges.filter(edge=>edge.from===sand && edge.direction==='e');
  assert.deepEqual(direct.map(edge=>edge.to),[inner]);
  assert.equal(direct[0].label,'东');
});

test('沙漠地形逐地揭名，东西沙路与南北山麓保留方向，折向支路作为示意', () => {
  const {model,nodes} = chart(rooms);
  const at = Object.fromEntries(nodes.map(node => [node.id,node]));
  assert.equal(nodes.length,13);
  const first = chart(['shallow_crater']);
  assert.equal(first.nodes.length,1);
  assert.deepEqual([first.nodes[0].x,first.nodes[0].y],[at.shallow_crater.x,at.shallow_crater.y]);
  assert.equal(first.model.edges.length,0);
  assert.match(terrainMarkup('desert','map-test',first.nodes),/map-desert-foothills/);

  const westToEast = [...desertIds.slice(0,5),'shallow_crater',...desertIds.slice(5)];
  for (let i=1;i<westToEast.length;i++) assert.ok(at[westToEast[i-1]].x < at[westToEast[i]].x);
  assert.ok(at.foothills_1.y < at.foothills_2.y && at.foothills_2.y < at.foothills_3.y);
  for (const edge of model.edges) {
    const folded = [edge.from,edge.to].some(id => ['foothills_2','foothills_3'].includes(id))
      && [edge.from,edge.to].some(id => ['desert_4','desert_7'].includes(id));
    const connection = chartConnection(edge,nodes,'desert',model.edges);
    assert.equal(connection.schematic,folded,edge.id);
  }
});

test('六段公路依次向北，三处山麓连接按各自实际出口与地图方位绘制', () => {
  const {model,nodes} = chart([...rooms,...roadIds]);
  assert.equal(nodes.length,19);
  const edgesFrom = (from,to) => model.edges.filter(edge => edge.from===from && edge.to===to);
  const at = Object.fromEntries(nodes.map(node => [node.id,node]));
  for (const [index,id] of roadIds.entries()) {
    if (index === 0) continue;
    const south = roadIds[index-1];
    assert.ok(at[south].y > at[id].y);
    const [northlink] = edgesFrom(south,id);
    assert.equal(northlink.direction,'n');
    assert.ok(chartConnection(northlink,nodes,'desert',model.edges).road);
  }
  for (const [index,road] of ['paved_road_2','paved_road_4','paved_road_5'].entries()) {
    const foothill = foothillIds[index];
    const [east] = edgesFrom(road,foothill), [west] = edgesFrom(foothill,road);
    assert.equal(east.direction,'e');
    assert.equal(west.direction,'w');
    for (const edge of [east,west]) {
      assert.equal(chartConnection(edge,nodes,'desert',model.edges).road,index===1);
    }
  }
});

test('西南公路连接已探索的两端，北荒地沿来路揭示，随机北口用虚线表示',()=>{
  const road='tower_southwest_road',cross='tower_desert_crossroads',flank='sw_of_tower';
  const north='tower_northern_desert',sand='tower_southwest_desert',outer='tower_outer_road';
  const visited=[road,cross,flank,north,sand,outer];
  const scenes=Object.fromEntries(visited.map(id=>[id,{chapter:'desert'}]));
  const map=buildChapterMap({state:{room:sand,chapter:'desert',visited,counters:{southwest_desert_origin:5}},
    scenes,rooms:DESERT_ROOMS});
  const nodes=illustratedMapNodes(map),connections=map.edges.filter(edge=>edge.from===road&&[flank,cross].includes(edge.to));
  assert.deepEqual(connections.map(edge=>edge.direction).sort(),['ne','sw']);
  for(const edge of connections)assert.ok(chartConnection(edge,nodes,'desert',map.edges).road);
  const branches=map.edges.filter(edge=>edge.from===sand && edge.direction==='n');
  assert.deepEqual(new Set(branches.map(edge=>edge.to)),new Set([north,outer]));
  for(const edge of branches)assert.ok(chartConnection(edge,nodes,'desert',map.edges).schematic);
  const partial=buildChapterMap({state:{room:sand,chapter:'desert',visited:[sand,outer]},scenes,rooms:DESERT_ROOMS});
  assert.ok(!partial.nodes.some(node=>node.id===north));
});

test('东面荒地到山脚逐地揭示，往返方向及两地位置对应地势',()=>{
  const sand='tower_eastern_desert',foot='tower_eastern_foothills',tower='nw_of_tower';
  const scenes=Object.fromEntries([tower,sand,foot].map(id=>[id,{chapter:'desert'}]));
  const chart=visited=>buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes});
  assert.ok(!chart([tower,sand]).nodes.some(node=>node.id===foot));
  const model=chart([tower,sand,foot]),nodes=illustratedMapNodes(model);
  const from=nodes.find(n=>n.id===sand),to=nodes.find(n=>n.id===foot);
  assert.ok(from.x<to.x&&from.y===to.y);
  for(const [a,b,dir] of [[sand,foot,'e'],[foot,sand,'w']]){
    const edge=model.edges.find(e=>e.from===a&&e.to===b);
    assert.equal(edge.direction,dir);
    assert.ok(chartConnection(edge,nodes,'desert',model.edges).road);
  }
});

test('两处塔旁荒地只在抵达后揭名，回塔的三个方向对应地图位置',()=>{
  const base='base_of_tower',north='north_of_tower',east='ne_of_tower';
  const scenes=Object.fromEntries([base,north,east].map(id=>[id,{chapter:'desert'}]));
  const explore=visited=>buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes});
  assert.ok(!explore([base,north]).nodes.some(n=>n.id===east));
  const model=explore([base,north,east]),nodes=illustratedMapNodes(model);
  for(const [from,to,dir] of [[base,north,'n'],[north,east,'e'],[east,base,'sw']]){
    const edge=model.edges.find(e=>e.from===from&&e.to===to);
    assert.equal(edge.direction,dir);assert.ok(chartConnection(edge,nodes,'desert',model.edges).road);
  }
});

test('塔东按到访进度显示，西返塔脚、南下浅坑的标记与路线相符',()=>{
  const base='base_of_tower',east='east_of_tower',crater='shallow_crater';
  const scenes=Object.fromEntries([base,east,crater].map(id=>[id,{chapter:'desert'}]));
  const explore=visited=>buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes});
  assert.ok(!explore([base,crater]).nodes.some(n=>n.id===east));
  const model=explore([base,east,crater]),nodes=illustratedMapNodes(model);
  const at=Object.fromEntries(nodes.map(node=>[node.id,node]));
  assert.ok(at[base].x<at[east].x && at[base].y===at[east].y);
  assert.ok(at[crater].x===at[east].x && at[crater].y>at[east].y);
  for(const [from,to,dir] of [[base,east,'e'],[east,crater,'s'],[crater,east,'n'],[east,base,'w']]){
    assert.ok(model.edges.some(edge=>edge.from===from&&edge.to===to&&edge.direction===dir));
  }
});

test('抵达塔南才绘出南北公路，塔脚在北、浅坑在东',()=>{
  const base='base_of_tower',south='south_of_tower',crater='shallow_crater';
  const scenes=Object.fromEntries([base,south,crater].map(id=>[id,{chapter:'desert'}]));
  const explore=visited=>buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes});
  assert.ok(!explore([base,crater]).nodes.some(node=>node.id===south));
  const model=explore([base,south,crater]),nodes=illustratedMapNodes(model);
  const at=Object.fromEntries(nodes.map(node=>[node.id,node]));
  assert.equal(at[south].icon,'lane');
  assert.ok(at[south].x===at[base].x && at[south].y>at[base].y);
  assert.ok(at[south].x<at[crater].x && at[south].y===at[crater].y);
  for(const [from,to,dir] of [[base,south,'s'],[south,base,'n'],[south,crater,'e']]){
    const edge=model.edges.find(edge=>edge.from===from&&edge.to===to&&edge.direction===dir);
    assert.ok(edge && chartConnection(edge,nodes,'desert',model.edges).road);
  }
});

test('沿塔南公路逐段揭示，走到分岔后两段公路都可在地图上追溯',()=>{
  const stops=['south_of_tower','tower_south_highway','tower_far_south_highway'];
  const scenes=Object.fromEntries(stops.map(id=>[id,{chapter:'desert'}]));
  for(let i=1;i<=stops.length;i++){
    const visited=stops.slice(0,i);
    const model=buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes});
    const nodes=illustratedMapNodes(model);
    assert.deepEqual(new Set(nodes.map(n=>n.id)),new Set(visited));
    assert.equal(model.edges.length,2*(i-1));
    for(const edge of model.edges){
      const from=nodes.find(n=>n.id===edge.from),to=nodes.find(n=>n.id===edge.to);
      assert.equal(from.x,to.x);assert.equal(edge.direction,from.y<to.y?'s':'n');
      assert.ok(chartConnection(edge,nodes,'desert',model.edges).road);
    }
  }
});

test('公路分岔和十字路口分别探索后，走过中间路段才画出连接线',()=>{
  const fork='tower_far_south_highway',road='tower_crossroads_highway',crossing='tower_desert_crossroads';
  const scenes=Object.fromEntries([fork,road,crossing].map(id=>[id,{chapter:'desert'}]));
  const map=visited=>buildChapterMap({state:{chapter:'desert',room:visited.at(-1),visited},rooms:DESERT_ROOMS,scenes});
  assert.equal(map([fork,crossing]).edges.length,0);
  const connected=map([fork,crossing,road]),nodes=illustratedMapNodes(connected);
  assert.equal(connected.edges.length,4);
  for(const edge of connected.edges){
    assert.ok(['nw','se'].includes(edge.direction));
    assert.ok(chartConnection(edge,nodes,'desert',connected.edges).road);
  }
});

test('西侧荒地按来路显示已知方向，查地图不会挑选随机目的地',t=>{
  const flat='highway_western_desert',highway='tower_south_highway',tower='south_of_tower';
  const visited=[highway,tower],scenes=Object.fromEntries([...visited,flat].map(id=>[id,{chapter:'desert'}]));
  function explore(room,visited,origin){
    return buildChapterMap({state:{chapter:'desert',room,visited,counters:{western_highway_desert_origin:origin}},rooms:DESERT_ROOMS,scenes});
  }
  t.mock.method(Math,'random',()=>assert.fail('地图选取了随机落点'));
  assert.ok(!explore(highway,visited,0).nodes.some(node=>node.id===flat));
  const known=[...visited,flat];
  for(const [origin,targets] of [[1,[tower]],[2,[highway]],[3,[highway,tower]]]){
    const map=explore(flat,known,origin),nodes=illustratedMapNodes(map);
    const exits=map.edges.filter(edge=>edge.from===flat && edge.direction==='ne');
    assert.deepEqual(new Set(exits.map(edge=>edge.to)),new Set(targets));
    assert.equal(nodes.find(node=>node.id===flat).icon,'dune');
    for(const edge of exits){
      assert.equal(!!edge.uncertain,targets.length>1);
      if(edge.uncertain)assert.ok(chartConnection(edge,nodes,'desert',map.edges).schematic);
    }
  }
});

test('公路东侧荒地探索后才标出，返程保留来路与随机分岔',t=>{
  const flat='highway_eastern_desert',tower='south_of_tower',road='tower_south_highway',fork='tower_far_south_highway';
  const visited=[tower,road,fork],scenes=Object.fromEntries([...visited,flat].map(id=>[id,{chapter:'desert'}]));
  const map=(room,places,origin)=>buildChapterMap({rooms:DESERT_ROOMS,scenes,state:{
    chapter:'desert',room,visited:places,counters:{eastern_highway_desert_origin:origin},
  }});
  t.mock.method(Math,'random',()=>assert.fail('读地图时抽取了目的地'));
  assert.ok(!map(road,visited,2).nodes.some(node=>node.id===flat));
  for(const [origin,nw,sw] of [[1,[tower],[road,fork]],[2,[road],[road]],[3,[road,tower],[fork]]]){
    const chart=map(flat,[...visited,flat],origin),nodes=illustratedMapNodes(chart);
    assert.ok(nodes.find(n=>n.id===flat).x>nodes.find(n=>n.id===road).x);
    for(const [dir,targets] of [['nw',nw],['sw',sw],['w',[road]]]){
      const edges=chart.edges.filter(edge=>edge.from===flat&&edge.direction===dir);
      assert.deepEqual(new Set(edges.map(edge=>edge.to)),new Set(targets));
      assert.ok(edges.every(edge=>!!edge.uncertain===(targets.length>1)));
    }
  }
});

test('东南土路的地图只显示实际来路对应的西向出口',()=>{
  const road='southern_dirt_road',fork='tower_far_south_highway',shed='tower_roadside_shed',flat='highway_eastern_desert';
  const known=[road,fork,shed,flat],scenes=Object.fromEntries(known.map(id=>[id,{chapter:'desert'}]));
  for(const [source,direction,backTo] of [[fork,'e',fork],[fork,'se',fork],[shed,'se',shed],[flat,'s',fork]]){
    const state=new GameState();state.chapter='desert';state.room=source;
    DESERT_ROOMS[source].exits(state)[direction].act?.(state);
    state.room=road;state.visited=new Set(known);
    const map=buildChapterMap({state,rooms:DESERT_ROOMS,scenes});
    const nodes=illustratedMapNodes(map),edges=map.edges.filter(e=>e.from===road);
    for(const dir of ['w','nw'])assert.deepEqual(edges.filter(e=>e.direction===dir).map(e=>e.to),[backTo]);
    assert.ok(nodes.find(node=>node.id===road).y>nodes.find(node=>node.id===flat).y);
    assert.equal(edges.find(e=>e.direction==='n')?.to,flat);
    assert.ok(!edges.some(e=>['se','s','sw'].includes(e.direction)));
  }
});

test('南部山麓分开显示已走过的荒地和土路，陡坡不会绘成道路',t=>{
  const hill='southern_foothills',flat='highway_eastern_desert',road='southern_dirt_road';
  const scenes=Object.fromEntries([hill,flat,road].map(id=>[id,{chapter:'desert'}]));
  const state=new GameState();state.chapter='desert';state.room=road;state.visited=new Set([road]);
  const map=()=>buildChapterMap({state,rooms:DESERT_ROOMS,scenes});
  t.mock.method(Math,'random',()=>assert.fail('查阅山麓地图不应决定西向的落点'));
  assert.ok(!map().nodes.some(node=>node.id===hill));
  DESERT_ROOMS[road].exits(state).e.act?.(state);state.room=hill;state.visited.add(hill);
  assert.ok(!map().nodes.some(node=>node.id===flat));
  state.visited.add(flat);
  const chart=map(),nodes=illustratedMapNodes(chart),out=chart.edges.filter(edge=>edge.from===hill);
  assert.ok(nodes.find(node=>node.id===hill).x>nodes.find(node=>node.id===road).x);
  assert.ok(!out.some(edge=>['ne','e','se'].includes(edge.direction)));
  const west=out.filter(edge=>edge.direction==='w');
  assert.deepEqual(new Set(west.map(edge=>edge.to)),new Set([flat,road]));
  assert.ok(west.every(edge=>edge.uncertain&&chartConnection(edge,nodes,'desert',chart.edges).schematic));
});

test('浅坑的南缘通道在到访后显形，从浅坑来才有确定的北向返程',()=>{
  const crater='shallow_crater',flat='highway_eastern_desert',road='tower_south_highway';
  const state=new GameState();state.chapter='desert';state.room=crater;state.visited=new Set([crater]);
  const scenes=Object.fromEntries([crater,flat,road].map(id=>[id,{chapter:'desert'}]));
  const chart=()=>buildChapterMap({state,rooms:DESERT_ROOMS,scenes});
  assert.ok(!chart().nodes.some(n=>n.id===flat));
  for(const [from,entry] of [[crater,'s'],[crater,'sw'],[road,'e']]){
    state.room=from;state.visited.add(from);
    DESERT_ROOMS[from].exits(state)[entry].act(state);
    state.room=flat;state.visited.add(flat);
    const map=chart(),back=map.edges.filter(e=>e.from===flat&&e.to===crater);
    assert.deepEqual(back.map(e=>e.direction).sort(),from===crater?['n','ne']:['n']);
    assert.ok(back.every(e=>!!e.uncertain===(from!==crater)));
    assert.ok(map.edges.some(e=>e.from===crater&&e.to===flat&&e.direction==='sw'));
  }
});

test('牧场与荒地的地图页签分别揭示，已知的跨章沙径能在地点详情中找到',()=>{
  const ranch='nw_ranch',flat='highway_eastern_desert',scenes={[ranch]:{chapter:'ranch'},[flat]:{chapter:'desert'}};
  const state=new GameState();state.chapter='ranch';state.room=ranch;state.visited=new Set([ranch]);
  const chart=chapter=>buildChapterMap({state,scenes,chapter});
  assert.ok(!chart('ranch').nodes[0].exits.some(e=>e.to===flat));
  state.visited.add(flat);
  const visited=chart('ranch');
  assert.deepEqual(visited.nodes[0].exits.filter(e=>e.to===flat).map(e=>[e.direction,e.chapterLabel]),[['sw','新墨西哥沙漠'],['w','新墨西哥沙漠']]);
  assert.equal(visited.edges.length,0);
  assert.deepEqual(visited.nodes.map(n=>n.id),[ranch]);
  assert.deepEqual(chart('desert').nodes.map(n=>n.id),[flat]);
});

test('荒地地图仅标出已访问的西南牧场，不提前选择跨章节落点',t=>{
  const flat='highway_eastern_desert',road='tower_south_highway',hill='southern_foothills',corner='sw_ranch';
  const state=new GameState();state.chapter='desert';state.room=road;
  DESERT_ROOMS[road].exits(state).e.act(state);
  state.room=flat;state.visited=new Set([flat,road,hill]);
  const scenes={[flat]:{chapter:'desert'},[road]:{chapter:'desert'},[hill]:{chapter:'desert'},[corner]:{chapter:'ranch'}};
  const chart=()=>buildChapterMap({state,scenes});
  t.mock.method(Math,'random',()=>assert.fail('查看地图时决定了目的地'));
  const exits=()=>chart().nodes.find(n=>n.id===flat).exits.filter(e=>e.direction==='e');
  assert.deepEqual(exits().map(e=>e.to),[hill]);
  state.visited.add(corner);
  assert.deepEqual(new Set(exits().map(e=>e.to)),new Set([hill,corner]));
  assert.ok(exits().every(e=>e.label.includes('可能抵达')));
  assert.equal(exits().find(e=>e.to===corner).chapterLabel,'牧场');
  assert.ok(!chart().edges.some(e=>e.to===corner));
});

test('从牧场西北角发现北麓后，地图记录北、东北两处入口和两条返程',()=>{
  const ranch='nw_ranch', hill='ranch_foothills';
  const scenes={[ranch]:{chapter:'ranch'},[hill]:{chapter:'desert'}};
  const state=new GameState();
  state.chapter='ranch'; state.room=ranch; state.visited=new Set([ranch]);
  const chart=chapter=>buildChapterMap({state,scenes,chapter});
  assert.ok(!chart('ranch').nodes[0].exits.some(e=>e.to===hill));
  RANCH_STORY_ROOMS[ranch].exits(state).n.act(state);
  state.visited.add(hill);
  assert.deepEqual(chart('ranch').nodes[0].exits.filter(e=>e.to===hill).map(e=>e.direction),['n','ne']);
  state.room=hill; state.chapter='desert';
  const map=chart('desert');
  assert.deepEqual(map.nodes.map(n=>n.id),[hill]);
  assert.deepEqual(map.nodes[0].exits.filter(e=>e.to===ranch).map(e=>e.direction),['s','sw']);
});

test('牧场北麓北行连接东面山麓，未走过的南返分支留白，查图不选择终点',t=>{
  const ridge='ranch_foothills', east='tower_eastern_foothills', fork='ne_of_tower';
  const state=new GameState();
  state.chapter='desert';state.room=ridge;state.visited=new Set([ridge]);
  const scenes=Object.fromEntries([ridge,east,fork].map(id=>[id,{chapter:'desert'}]));
  const chart=()=>buildChapterMap({state,scenes,rooms:DESERT_ROOMS});
  assert.equal(chart().edges.length,0);
  DESERT_ROOMS[ridge].exits(state).n.act(state);
  state.room=east;state.visited.add(east);
  t.mock.method(Math,'random',()=>assert.fail('打开地图不应抽取方向'));
  const model=chart(),nodes=illustratedMapNodes(model);
  const north=nodes.find(n=>n.id===east),south=nodes.find(n=>n.id===ridge);
  assert.ok(north.y<south.y && north.x===south.x);
  const returns=map=>map.edges.filter(e=>e.from===east && e.direction==='s');
  assert.deepEqual(returns(model).map(e=>e.to),[ridge]);
  assert.ok(returns(model)[0].uncertain);
  assert.ok(model.edges.every(e=>chartConnection(e,nodes,'desert',model.edges).schematic));
  state.visited.add(fork);
  assert.deepEqual(new Set(returns(chart()).map(e=>e.to)),new Set([ridge,fork]));
});

test('北麓由北侧抵达后，南边两条路只标已访去处，旧牧场北口不再是返程',t=>{
  const ridge='ranch_foothills', hill='southern_foothills', shore='north_reservoir';
  const state=new GameState();
  state.chapter='desert';state.room=ridge;state.setCnt('ranch_foothills_origin',2);
  state.visited=new Set([ridge,'nw_ranch',shore]);
  const scenes=Object.fromEntries([ridge,hill,shore,'nw_ranch','ne_ranch'].map(id=>
    [id,{chapter:[ridge,hill].includes(id)?'desert':'ranch'}]));
  const routes=()=>buildChapterMap({state,scenes}).nodes.find(n=>n.id===ridge).exits;
  t.mock.method(Math,'random',()=>assert.fail('打开地图不应抽取山路去向'));
  assert.deepEqual(routes().map(e=>[e.direction,e.to,e.chapterLabel]),[
    ['s',shore,'牧场'],['sw',shore,'牧场'],
  ]);
  state.visited.add(hill);state.visited.add('ne_ranch');
  const links=routes();
  assert.deepEqual(links.map(e=>[e.direction,e.to]),[
    ['s',hill],['s',shore],['sw',shore],['sw','ne_ranch'],
  ]);
  assert.ok(links.every(e=>e.label.includes('可能抵达')));
});

test('北麓西北岔路按来路更新，地图只披露走过的终点',t=>{
  const ridge='ranch_foothills', crater='shallow_crater', northeast='ne_of_tower';
  const hills='tower_eastern_foothills', east='east_of_tower';
  const scenes=Object.fromEntries([ridge,crater,northeast,hills,east].map(id=>[id,{chapter:'desert'}]));
  const state=new GameState();
  state.chapter='desert';state.visited=new Set([ridge,crater,northeast]);
  function from(room,dir){
    state.room=room;
    DESERT_ROOMS[room].exits(state)[dir].act(state);
    state.room=ridge;
  }
  function paths(){
    const map=buildChapterMap({state,scenes,rooms:DESERT_ROOMS});
    return map.edges.filter(e=>e.from===ridge && e.direction==='nw').map(e=>[e.to,!!e.uncertain]);
  }
  t.mock.method(Math,'random',()=>assert.fail('看图时不选择西北方向的终点'));
  from(crater,'ne');
  assert.deepEqual(paths(),[[northeast,true]]);
  state.visited.add(hills);
  assert.deepEqual(paths(),[[hills,true],[northeast,true]]);
  from(northeast,'se');
  assert.deepEqual(paths(),[[northeast,false]]);
  state.visited.add(east);
  from(east,'e');
  assert.deepEqual(paths(),[[east,false]]);
});

test('南部岔口西侧荒地逐地揭名，查看地图不会提前决定北口或东口去处',t=>{
  const junction='tower_far_south_highway',flat='junction_western_desert';
  const bend='tower_crossroads_highway',crossing='tower_desert_crossroads';
  const places=[junction,flat,bend,crossing,'highway_western_desert','desert_1'];
  const scenes=Object.fromEntries(places.map(id=>[id,{chapter:'desert'}]));
  const state=new GameState();
  state.chapter='desert';state.room=junction;state.visited=new Set([junction]);
  const chart=()=>buildChapterMap({state,rooms:DESERT_ROOMS,scenes});
  function arrive(from,dir){
    state.room=from;
    DESERT_ROOMS[from].exits(state)[dir].act(state);
    state.room=flat;state.visited.add(flat);
  }
  const routes=(model,dir)=>model.edges.filter(e=>e.from===flat&&e.direction===dir).map(e=>e.to).sort();
  t.mock.method(Math,'random',()=>assert.fail('看地图不能抽取目的地'));
  assert.deepEqual(chart().nodes.map(n=>n.id),[junction]);
  arrive(junction,'sw');
  const first=chart();
  assert.deepEqual(first.edges.filter(e=>e.from===junction).map(e=>e.direction).sort(),['sw','w']);
  assert.deepEqual(routes(first,'n'),[]);
  for(const dir of ['ne','e'])assert.deepEqual(routes(first,dir),[junction]);
  state.visited.add(bend);
  assert.deepEqual(routes(chart(),'n'),[bend]);
  assert.ok(chart().edges.find(e=>e.from===flat&&e.direction==='n').uncertain);
  state.visited=new Set(places);
  const full=chart(),nodes=illustratedMapNodes(full);
  const at=Object.fromEntries(nodes.map(n=>[n.id,n]));
  assert.equal(new Set(nodes.map(n=>[n.x,n.y].join(','))).size,places.length);
  assert.ok(at[flat].x<at[junction].x && at[flat].y>at[bend].y && at[flat].y>at[crossing].y);
  assert.deepEqual(routes(full,'n'),[bend,crossing]);
  for(const dir of ['s','sw'])assert.deepEqual(routes(full,dir),[]);
  assert.deepEqual(chart(),full);
  arrive(bend,'w');
  for(const dir of ['n','ne','e'])assert.deepEqual(routes(chart(),dir),[bend]);
  arrive(crossing,'s');
  assert.deepEqual(routes(chart(),'n'),[crossing]);
  for(const dir of ['ne','e'])assert.deepEqual(routes(chart(),dir),[bend,junction]);
});

test('南面荒地的远路不覆盖东南近路，地图只显示探索过的西行候选',t=>{
  const sand='tower_southern_desert',flat='crossroads_southern_desert';
  const junction='junction_western_desert',crossing='tower_desert_crossroads',flank='sw_of_tower';
  const state=new GameState();
  state.chapter='desert';state.room=flank;state.visited=new Set([sand,crossing,flank]);
  const scenes=Object.fromEntries([...state.visited,flat,junction].map(id=>[id,{chapter:'desert'}]));
  const chart=()=>buildChapterMap({state,rooms:DESERT_ROOMS,scenes});
  const outgoing=(from,to)=>chart().edges.filter(e=>e.from===from&&e.to===to);
  DESERT_ROOMS[flank].exits(state).w.act(state);
  state.room=sand;
  t.mock.method(Math,'random',()=>assert.fail('绘图不能选择南行的终点'));
  assert.ok(!chart().nodes.some(n=>n.id===flat));
  const routes=outgoing(sand,crossing);
  assert.deepEqual(routes.filter(e=>e.uncertain).map(e=>e.direction),['s']);
  assert.deepEqual(routes.filter(e=>!e.uncertain).map(e=>e.direction),['se']);
  state.room=flat;state.visited.add(flat);
  assert.deepEqual(outgoing(sand,flat).map(e=>e.direction),['s']);
  assert.deepEqual(outgoing(flat,sand).map(e=>e.direction),['n']);
  assert.ok(!chart().nodes.some(n=>n.id===junction));
  DESERT_ROOMS[flat].exits(state).e.act(state);
  state.room=junction;state.visited.add(junction);
  assert.deepEqual(outgoing(flat,junction).map(e=>e.direction).sort(),['e','ne']);
  assert.deepEqual(outgoing(junction,flat).map(e=>[e.direction,e.uncertain]),[['w',true]]);
  assert.deepEqual(outgoing(junction,'desert_blockhouse'),[]);
  const at=Object.fromEntries(illustratedMapNodes(chart()).map(n=>[n.id,n]));
  assert.ok(at[flat].y>at[sand].y && at[flat].x===at[sand].x);
  assert.ok(at[flat].x<at[junction].x && at[flat].y>at[junction].y);
});
