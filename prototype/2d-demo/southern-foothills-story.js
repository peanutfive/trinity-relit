export const RANCH_FOOTHILLS='ranch_foothills';
export const SOUTHERN_FOOTHILLS='southern_foothills';
const dirt='southern_dirt_road',flat='highway_eastern_desert';
const southeastRanch='se_ranch',mill='under_windmill',southBank='south_reservoir';
const backToMill='You trudge for several minutes.\n\n你跋涉了几分钟。';
const originCounter='southern_foothills_origin',origins=[null,dirt,flat,southeastRanch,RANCH_FOOTHILLS,mill,southBank,'sw_ranch'];
export const southernApproach=s=>origins[s.counters?.[originCounter]];
const steep=['ne','e','se'];
export const steepFoothillText='The foothills are much too steep and rugged to climb.\n\n山坡又陡又崎岖，实在爬不上去。';
const foothillView='The foothills are as rugged and formidable as the mountains beyond them.\n\n眼前的山麓和更远处的群山一样崎岖险峻。';
const foothills=['foothills','hills','slope','山麓','山脚','山坡','丘陵'];
export const southernFoothillEntrance={to:SOUTHERN_FOOTHILLS,walkTurns:30,
  text:'You amble for several minutes.\n\n你缓步走了几分钟。',
  act(s){s.setCnt(originCounter,Math.max(0,origins.indexOf(s.room)));}};

function isSteep(s,direction){
  if(s.room===RANCH_FOOTHILLS){
    if(direction==='se' && southeastRidgeApproaches.has(ridgeApproach(s)))return false;
    return steep.includes(direction);
  }
  if(direction==='ne'){
    const origin=southernApproach(s);
    return Boolean(origin) && origin!==southBank;
  }
  return direction==='e'||direction==='se';
}

export function handleSouthernFoothills(s,e,cmd){
  if((s.room!==SOUTHERN_FOOTHILLS&&s.room!==RANCH_FOOTHILLS)||cmd?.type!=='direction'||!isSteep(s,cmd.dir))return false;
  e.print(steepFoothillText);return true;
}

export function southernFoothillRoom(toFlat,toDirt,horizonEvents){
  const name=SOUTHERN_FOOTHILLS;
  const south={...toDirt,walkTurns:30,text:'You walk for several minutes.\n\n你走了几分钟。'};
  const west={to:flat,possibleTargets:[flat,dirt],walkTurns:30,
    act(s,e,selected){const destination=selected===flat?toFlat:toDirt;destination.act(s,e,selected);}};
  return {name:'Foothills',cn:'南部山麓',
    desc:()=>'A range of foothills slopes up to meet the mountains in the east.\n\n这一带的山麓渐渐抬高，与东方的群山相连。',
    exits(s){
      const origin=southernApproach(s);
      const exits={s:south,sw:south,w:origin?{...west,canRun:true}:west};
      if(origin===southeastRanch || origin===mill || origin===southBank){
        const back={to:origin,chapter:'ranch',walkTurns:30,
          text:origin===mill?backToMill:'You walk for several minutes.\n\n你走了几分钟。'};
        exits.n=back;exits.nw=back;
        if(origin===southBank)exits.ne=back;
      }
      if(origin==='sw_ranch' || origin===RANCH_FOOTHILLS || origin===flat || origin===dirt){
        exits.n={to:RANCH_FOOTHILLS,possibleTargets:[RANCH_FOOTHILLS,southBank],walkTurns:30,canRun:true,
          chapter:to=>to===southBank?'ranch':null,
          act(state,engine,to){if(to===RANCH_FOOTHILLS)towerSideRidgeEntrance.act(state);}};
        if(origin==='sw_ranch')exits.nw={to:origin,chapter:'ranch',walkTurns:30};
        else exits.nw={to:flat,possibleTargets:[flat,'se_yard'],walkTurns:30,canRun:true,
          chapter:to=>to==='se_yard'?'ranch':null,
          act(state,engine,to){if(to===flat)toFlat.act(state,engine,to);}};
      }
      for(const dir of steep)if(isSteep(s,dir))exits[dir]={to:name,when:()=>false,fail:steepFoothillText};
      return exits;
    },
    events:foothillEvents(name,horizonEvents,steep)};
}

const ridgeOrigin='ranch_foothills_origin';
const ridgeApproaches=[null,'nw_ranch','tower_eastern_foothills','east_of_tower','shallow_crater','ne_of_tower',
  'ne_ranch','north_reservoir',mill,SOUTHERN_FOOTHILLS];
const southeastRidgeApproaches=new Set(['ne_ranch','north_reservoir']);
export const ridgeApproach=s=>ridgeApproaches[s.counters?.[ridgeOrigin]];
export const towerSideRidgeEntrance={to:RANCH_FOOTHILLS,walkTurns:20,
  text:'You walk for several minutes.\n\n你走了几分钟。',
  act(s){s.setCnt(ridgeOrigin,ridgeApproaches.indexOf(s.room));}};

export const ranchFoothillEntrance={to:RANCH_FOOTHILLS,chapter:'desert',walkTurns:20,
  text:'You amble for several minutes.\n\n你缓步走了几分钟。',
  act(s){s.setCnt(ridgeOrigin,ridgeApproaches.indexOf(s.room));}};

export const southboundRidge={to:RANCH_FOOTHILLS,walkTurns:30,
  act(s){s.setCnt(ridgeOrigin,2);}};

export function ranchFoothillRoom(horizonEvents,northRoute){
  return {name:'Foothills',cn:'牧场北麓',
    desc:()=>'Rugged foothills slope eastward, away from the desert wasteland.\n\n荒凉的沙漠向东渐渐升高，连上崎岖的山麓。',
    exits(s){
      const origin=ridgeApproach(s);
      const ranchReturn=origin==='nw_ranch' || origin===mill || southeastRidgeApproaches.has(origin);
      const back={to:origin,chapter:'ranch',walkTurns:30};
      if(origin===mill)back.text=backToMill;
      const exits=ranchReturn?{s:back,sw:back}:{};
      if(southeastRidgeApproaches.has(origin))exits.se=back;
      if(origin && !ranchReturn){
        exits.s={to:SOUTHERN_FOOTHILLS,possibleTargets:[SOUTHERN_FOOTHILLS,'north_reservoir'],walkTurns:30,
          chapter:to=>to==='north_reservoir'?'ranch':null,
          act(state,engine,to){if(to===SOUTHERN_FOOTHILLS)southernFoothillEntrance.act(state);}};
      }
      if(origin==='tower_eastern_foothills' || origin==='ne_of_tower' || origin===SOUTHERN_FOOTHILLS){
        exits.sw={to:'north_reservoir',possibleTargets:['north_reservoir','ne_ranch'],walkTurns:30,chapter:'ranch'};
      }
      if(origin===SOUTHERN_FOOTHILLS){
        exits.s.canRun=true;exits.sw.canRun=true;
      }
      const backWest={to:origin,walkTurns:30};
      if(origin==='shallow_crater' || origin==='east_of_tower')exits.sw=backWest;
      if(origin==='east_of_tower' || origin==='shallow_crater' || origin==='ne_of_tower')exits.w=backWest;
      else if(origin==='north_reservoir'||origin===mill)exits.w=back;
      else if(origin)exits.w={to:'east_of_tower',possibleTargets:['east_of_tower','shallow_crater'],walkTurns:30};
      if(origin==='east_of_tower' || origin==='ne_of_tower')exits.nw=backWest;
      else if(origin){
        exits.nw={to:northRoute.to,possibleTargets:[northRoute.to,'ne_of_tower'],walkTurns:30,
          act(state,engine,to){if(to===northRoute.to)northRoute.act(state,engine,to);}};
      }
      exits.n={...northRoute,canRun:Boolean(origin)};
      for(const dir of steep)if(isSteep(s,dir))exits[dir]={to:RANCH_FOOTHILLS,when:()=>false,fail:steepFoothillText};
      return exits;
    },
    events:foothillEvents(RANCH_FOOTHILLS,horizonEvents,['ne','e'])};
}

function foothillEvents(name,horizonEvents,visibleSlopes){
  return [...horizonEvents(name),
      {id:name+'_look_slope',match:{verb:['southern_look_direction'],noun:visibleSlopes},text:'You see foothills that way.\n\n往那边望去，可以看见山麓。'},
      {id:name+'_look_desert',match:{verb:['southern_look_direction']},text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:name+'_examine',match:{verb:['examine'],noun:foothills},text:foothillView},
      {id:name+'_climb',match:{verb:['climb'],noun:foothills},text:steepFoothillText},
      {id:name+'_listen',match:{verb:['highway_desert_listen']},text:"You don't hear anything unusual.\n\n你没有听见什么异样的动静。"},
      {id:name+'_horizon',match:{verb:['examine'],noun:['horizon','地平线']},text:"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"},
      {id:name+'_ground',match:{verb:['examine'],noun:['desert','road','trail','沙漠','荒地','路','小径']},act(s,e){e.describeRoom();},text:''}];
}
