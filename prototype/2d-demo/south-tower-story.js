export const SOUTH_OF_TOWER='south_of_tower';
const crater='shallow_crater',routeCounter='crater_west_route';
const walk=to=>({to,walkTurns:20,text:'You walk for several minutes.\n\n你走了几分钟。'});

export function recordCraterApproach(s,destination){
  if(s.room===destination)return;
  if(destination===crater){
    s.setCnt(routeCounter,legacySand(s.room)?2:1);
  }else if(s.room===crater&&s.counters[routeCounter]===2&&!legacySand(destination)){
    s.setCnt(routeCounter,1);
  }
}

const legacySand=room=>room==='desert_5'||room==='desert_6';

export function westFromCrater(s){
  return s.counters?.[routeCounter]===2?'desert_5':walk(SOUTH_OF_TOWER);
}

export function restoreCraterApproach(s){
  // Only the room saved in the file determines whether its original west path is retained.
  if(s.room===crater&&s.counters[routeCounter]==null)s.setCnt(routeCounter,2);
}

export function southTowerRoom(horizonEvents){
  return {
    name:'South of Tower',cn:'塔南',
    desc:()=>'A paved road bears north towards the tower, and south into the desert.\n\n一条铺面公路向北通往高塔，向南延伸进荒漠。',
    exits:()=>({n:walk('base_of_tower'),ne:walk('east_of_tower'),e:walk(crater),w:walk('sw_of_tower'),nw:walk('west_of_tower')}),
    events:[...horizonEvents(SOUTH_OF_TOWER),
      {id:'tower_south_pavement',match:{verb:['examine'],noun:['road','paved road','south road','公路','南方公路','路','铺面公路']},
        text:'The road leads north towards the tower, and south into the desert.\n\n公路向北通往高塔，向南深入荒漠。'},
      {id:'tower_south_look_tower',match:{verb:['southern_look_direction'],noun:['n']},text:'You see the tower that way.\n\n朝那个方向能望见高塔。'},
      {id:'tower_south_look_road',match:{verb:['southern_look_direction'],noun:['s']},text:'You see the south road that way.\n\n往那边能看见南面的公路。'},
      {id:'tower_south_look_desert',match:{verb:['southern_look_direction']},text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:'tower_south_lines',match:{verb:['examine'],noun:['instrument lines','lines','线缆']},
        text:"You don't see anything unusual about the instrument lines.\n\n这些线缆看上去没什么特别。"},
      {id:'tower_south_ground',match:{verb:['examine'],noun:['desert','trail','荒地','沙漠','土路']},act(s,e){e.describeRoom();},text:''}],
  };
}
