import {tracklessDesertRefusal} from './south-desert-story.js';

export const EASTERN_FOOTHILLS='tower_eastern_foothills';
const north='north_of_tower',northeast='ne_of_tower';
export const towerWalkText='You walk for several minutes.\n\n你走了几分钟。';
const approaches=[null,north,northeast];
const sourceCounter='eastern_foothills_origin';
export function enterFoothills(from){
  const origin=Math.max(0,approaches.indexOf(from));
  return {to:EASTERN_FOOTHILLS,walkTurns:origin?20:30,
    text:origin?towerWalkText:'You trudge for several minutes.\n\n你在沙地里跋涉了几分钟。',
    act(s){s.setCnt(sourceCounter,origin);}};
}
const trackless=['n','nw'];
const steep=['ne','e','se'];
const steepSlope='The foothills are much too steep and rugged to climb.\n\n山坡又陡又崎岖，实在爬不上去。';
const foothillNouns=['foothills','山麓','山脚'];
const foothillView='The foothills are as rugged and formidable as the mountains beyond them.\n\n眼前的山麓和更远处的群山一样崎岖险峻。';

export function handleFoothillSlope(s,engine,command){
  if(s.room!==EASTERN_FOOTHILLS || command?.type!=='direction')return false;
  if(steep.includes(command.dir)){
    engine.print(steepSlope);
    return true;
  }
  if(!trackless.includes(command.dir))return false;
  engine.print(tracklessDesertRefusal(s));
  s.setCnt('southwest_desert_refusals',(s.cnt('southwest_desert_refusals')+1)%3);
  engine._autosave();
  return true;
}

export function easternFoothillRooms(westward,horizonEvents,southboundRidge){
  return {[EASTERN_FOOTHILLS]:{
    name:'Foothills',cn:'东面山麓',
    desc:()=> 'The trackless desert slopes upward to join the foothills in the east.\n\n荒漠中无路可循。地势向东渐渐升高，一直连到山脚。',
    exits(s){
      const source=s.counters?.[sourceCounter];
      const origin=Number.isInteger(source)?approaches[source]:undefined;
      const exits={w:westward,sw:origin?{to:origin,walkTurns:30}
        :{to:north,possibleTargets:[north,northeast],walkTurns:30}};
      // Only the approach from northeast of the tower fixes the southern return.
      if(origin===northeast)exits.s={to:northeast,walkTurns:30};
      else if(origin!==undefined){
        exits.s={to:southboundRidge.to,possibleTargets:[southboundRidge.to,northeast],walkTurns:30,canRun:source===0,
          act(state,engine,destination){if(destination===southboundRidge.to)southboundRidge.act(state);}};
      }
      // An attempted run also reaches the free refusal in handleFoothillSlope.
      // The route stays locked, so the marker never advertises a journey.
      for(const dir of trackless)exits[dir]={to:EASTERN_FOOTHILLS,when:()=>false,canRun:true,fail:tracklessDesertRefusal};
      for(const dir of steep)exits[dir]={to:EASTERN_FOOTHILLS,when:()=>false,canRun:true,fail:steepSlope};
      return exits;
    },
    events:[...horizonEvents(EASTERN_FOOTHILLS),
      {id:'eastern_foothills_look_slope',match:{verb:['southern_look_direction'],noun:steep},
        text:'You see foothills that way.\n\n往那边望去，可以看见山麓。'},
      {id:'eastern_foothills_look_desert',match:{verb:['southern_look_direction']},
        text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:'eastern_foothills_slope',match:{verb:['examine'],noun:foothillNouns},text:foothillView},
      {id:'eastern_foothills_climb',match:{verb:['climb'],noun:foothillNouns},text:steepSlope},
      {id:'eastern_foothills_ground',match:{verb:['examine'],noun:['desert','荒地','沙漠']},
        act(s,e){e.describeRoom();},text:''}],
  }};
}
