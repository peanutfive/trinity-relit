export const WESTERN_HIGHWAY_DESERT='highway_western_desert';

const southTower='south_of_tower',straight='tower_south_highway',bend='tower_crossroads_highway';
const flank='sw_of_tower',southwestRoad='tower_southwest_road',crossing='tower_desert_crossroads';
const origins=[null,southTower,straight,bend,flank,southwestRoad,crossing];
const counter='western_highway_desert_origin';

export const westernHighwayDesertEntrance={
  to:WESTERN_HIGHWAY_DESERT,walkTurns:20,
  text:'You amble for several minutes.\n\n你缓步走了几分钟。',
  act(s){s.setCnt(counter,Math.max(0,origins.indexOf(s.room)));},
};
const walk='You walk for several minutes.\n\n你走了几分钟。';
function returnRoute(candidates,origin){
  const targets=candidates.includes(origin)?[origin]:candidates;
  const route={to:targets[0],walkTurns:30};
  if(targets.length>1)route.possibleTargets=targets;
  else route.text=walk;
  return route;
}

export function westernHighwayDesertRoom(horizonEvents){
  const id=WESTERN_HIGHWAY_DESERT;
  return {
    name:'Desert',cn:'西侧荒地',
    desc:()=>'The distant tower is the only point of reference in this bleak desert expanse.\n\n这片荒漠空旷萧索，只有远处的高塔能用来辨认方向。',
    exits(s){
      const origin=origins[s.counters?.[counter]];
      const north=returnRoute([southwestRoad,flank],origin);
      const west=origin===bend?returnRoute([bend],origin):returnRoute([southwestRoad,crossing],origin);
      const east=returnRoute([straight],origin),south=returnRoute([bend],origin);
      return {n:north,ne:returnRoute([straight,southTower],origin),e:east,se:east,s:south,sw:south,w:west,nw:north};
    },
    events:[...horizonEvents(id),
      {id:id+'_look_tower',match:{verb:['southern_look_direction'],noun:['ne']},text:'You see the tower that way.\n\n朝那个方向能望见高塔。'},
      {id:id+'_look_desert',match:{verb:['southern_look_direction']},text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:id+'_horizon',match:{verb:['examine'],noun:['horizon','地平线']},text:"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"},
      {id:id+'_ground',match:{verb:['examine'],noun:['desert','road','trail','荒地','沙漠','路','公路','小径']},act(s,e){e.describeRoom();},text:''}],
  };
}
