import {highwayDesertEntrance,desertReturnRoute,highwayDesertEvents} from './highway-desert-story.js';

export const WESTERN_HIGHWAY_DESERT='highway_western_desert';

const southTower='south_of_tower',straight='tower_south_highway',bend='tower_crossroads_highway';
const flank='sw_of_tower',southwestRoad='tower_southwest_road',crossing='tower_desert_crossroads';
const origins=[null,southTower,straight,bend,flank,southwestRoad,crossing];
const counter='western_highway_desert_origin';

export const westernHighwayOrigin=s=>origins[s.counters?.[counter]];

export const westernHighwayDesertEntrance={
  ...highwayDesertEntrance(WESTERN_HIGHWAY_DESERT,origins,counter),canRun:true,
};

export function westernHighwayDesertRoom(horizonEvents){
  const id=WESTERN_HIGHWAY_DESERT;
  return {
    name:'Desert',cn:'西侧荒地',
    desc:()=>'The distant tower is the only point of reference in this bleak desert expanse.\n\n这片荒漠空旷萧索，只有远处的高塔能用来辨认方向。',
    exits(s){
      const origin=westernHighwayOrigin(s);
      const north=desertReturnRoute([southwestRoad,flank],origin);
      const west=origin===bend?desertReturnRoute([bend],origin):desertReturnRoute([southwestRoad,crossing],origin);
      const east=desertReturnRoute([straight],origin),south=desertReturnRoute([bend],origin);
      return {n:north,ne:desertReturnRoute([straight,southTower],origin),e:east,se:east,s:south,sw:south,w:west,nw:north};
    },
    events:highwayDesertEvents(id,'ne',horizonEvents),
  };
}
