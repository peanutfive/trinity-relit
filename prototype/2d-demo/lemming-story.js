import {cageView} from './cottage-cage.js';

const version='tundra_lemming_rules';
const identifiedFlag='tundra_lemming_identified';
const gripFlag='tundra_lemming_in_grip';
const cageFlag='cage_has_lemming';
const scored='scored_lemming_tundra';
const flag=(s,key)=>s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;
const bil=(en,cn)=>en+'\n\n'+cn;
const mice=['lemming','lemmings','rodent','rodents','旅鼠','鼠群'];
const cracks=['fissure','crack','crevice','岩缝','裂缝'];
const cages=['cage','birdcage','bird cage','鸟笼','笼子'];
// Only the tundra contains roaming wild groups. Beyond it, the animal the
// player brought back can be seen only while it is physically accessible.
const carriedRoute=new Set(['herb_garden','cottage','bluff','craters_edge','under_cliff','bottom_of_stairs','vertex','the_bend','moor']);
const japanGround=s=>['playground','shelter'].includes(s.room) && flag(s,'japan_air_landed');
const local=s=>s.chapter==='tundra' || carriedRoute.has(s.room) || japanGround(s);
const personal=bil('The lemming looks something like a hamster, with long brown fur and beady eyes that glare at you defiantly.','这只旅鼠有些像仓鼠，长着棕色的长毛，一双小圆眼倔强地瞪着你。');
const groupTake=bil('You manage to grab one of the lemmings, but it relieves itself in your hands and struggles away.','你抓住了其中一只旅鼠，它却在你手上撒了尿，挣脱跑了。');
const notHeld=bil("You're not holding a lemming.",'你手里没有旅鼠。');
const noCage=bil("You can't see any cage here.",'这里看不到鸟笼。');

export function lemmingView(s) {
  const location=s.itemLoc?.lemming;
  const cage=cageView(s);
  const caged=location==='cage';
  return {location,identified:flag(s,identifiedFlag),inFissure:location==='cliff_edge',
    held:['inventory','pocket','worn'].includes(location),caged,secure:caged&&!cage.open,escaped:location==='destroyed'};
}

export function restoreLemming(s) {
  if(s.hasFlag(version))return;
  const where=s.itemAt('lemming');
  if(where==='cage' || (!where && s.hasFlag(cageFlag))) {
    // Before the second capture beat existed, putting the animal in the cage was final.
    s.placeItem('lemming','cage');
    s.setFlag(cageFlag);s.setFlag(scored);s.setFlag('cottage_magpie_escaped');
    s.clearFlag('cottage_cage_open');
  } else if(where) {
    // A later explicit location wins over a stale occupied-cage flag.
    s.clearFlag(cageFlag);
    if(where!=='cliff_edge')s.setFlag(identifiedFlag);
  }
  s.setFlag(version);
}

export function parseLemming(room,input) {
  if(room==='cliff_edge' && /^(examine|take) lemmings$/.test(input))
    return {type:'simple',verb:input.split(' ')[0],noun:'lemmings'};
  if(!carriedRoute.has(room) && !['cliff_edge','platform','under_platform'].includes(room) && !/^tundra_[1-8]$/.test(room??''))return null;
  if(/^(?:look (?:in|into|inside|at)|search|examine) (?:the )?(?:fissure|crack|crevice)$|^(?:查看|观察|察看|搜索|看)(?:裂缝|岩缝)$/.test(input))
    return {type:'simple',verb:'examine',noun:'fissure'};
  if(/^(?:take|get) (?:the )?(?:lemmings?|rodents?) (?:out of|from) (?:the )?(?:crack|crevice|fissure)$|^从(?:裂缝|岩缝)(?:里)?(?:取出|拿出|拿起|抓出)旅鼠$/.test(input))
    return {type:'compound',verb:'take',noun:'lemming',prep:'from',noun2:'fissure'};
  if(/^(?:把|将)旅鼠(?:放入|放进|装入)(?:鸟笼|笼子)$/.test(input))
    return {type:'compound',verb:'put',noun:'lemming',prep:'in',noun2:'cage'};
  return null;
}

export function lemmingAction(s,cmd) {
  if(!cmd || !local(s))return null;
  if(s.room==='cliff_edge' && cracks.includes(cmd.noun) && ['examine','look','search'].includes(cmd.verb))return 'search';
  if(!mice.includes(cmd.noun))return null;
  if(s.room==='cliff_edge' && cmd.noun==='lemmings' && !cmd.noun2){
    if(cmd.verb==='examine')return 'herd';
    if(cmd.verb==='take')return 'grabHerd';
  }
  if(cmd.verb==='put' && ['in','into','inside'].includes(cmd.prep) && cages.includes(cmd.noun2))return 'cage';
  if(cmd.verb==='put' && ['pocket','口袋'].includes(cmd.noun2))return 'pocket';
  if(cmd.verb==='take' && cages.includes(cmd.noun2))return 'takeFromCage';
  if(cmd.verb==='take' && cracks.includes(cmd.noun2) && s.room==='cliff_edge')return 'takeFromFissure';
  if(cmd.noun2 && !cages.includes(cmd.noun2))return null;
  return ['take','drop','examine'].includes(cmd.verb)?cmd.verb:null;
}

export function freeLemmingAction(s,action,cmd) {
  if(!action)return null;
  const view=lemmingView(s),cage=cageView(s);
  const visibleCage=(cage.held || cage.here) && cage.location!=='japan_sandpile';
  if((carriedRoute.has(s.room) || japanGround(s) || s.room==='platform') && !view.held && !(view.caged && visibleCage) && s.itemAt('lemming')!==s.room)
    return ['examine','take'].includes(action)?bil("You can't see any "+(cmd?.noun==='lemmings'?'lemmings':'lemming')+" here.",'这里看不到旅鼠。'):bil("You're not holding that.",'你没拿着那样东西。');
  if(action==='cage' && !cage.held && !cage.here)return noCage;
  if(['drop','cage','pocket'].includes(action) && !view.held)return notHeld;
  return null;
}

function describeGroup(atCliff) {
  const subject=atCliff?'leaping off the cliff':'running past';
  return bil('The lemmings '+subject+' look something like hamsters, with long brown fur and beady eyes. The largest are only five or six inches long.',
    (atCliff?'跃下悬崖的':'跑过的')+'旅鼠有些像仓鼠，棕色的长毛，小圆眼睛。最大的也只有五六英寸长。');
}

function escape(s,e,origin) {
  let en,cn;
  if(origin==='cage'){en='The lemming scrambles out of the cage and ';cn='旅鼠蹿出笼子，';}
  else if(origin==='hand'){en='With a desperate lurch, the lemming wiggles from your grasp and ';cn='旅鼠猛地一扭，从你手中挣脱，';}
  else {en='The lemming ';cn='旅鼠';}
  if(s.room==='cliff_edge'){en+='flings itself joyfully off the cliff.';cn+='欢快地跃下了悬崖。';}
  else if(s.room==='herb_garden' || s.room==='cottage'){
    const front=s.room==='cottage';
    const key=front?'cottage_front_open':'cottage_back_open';
    const door=front?'front door':'back door',name=front?'前门':'后门';
    if(s.hasFlag(key)){
      en+='scurries out the open '+door+'.';cn+='从敞开的'+name+'窜了出去。';
    }else{
      en+='nudges open the '+door+'. Then it scurries out of sight.';
      cn+='用鼻子顶开'+name+'，一溜烟跑没了影。';s.setFlag(key);
    }
  } else {en+='scurries out of sight.';cn+='一溜烟跑没了影。';}
  s.destroy('lemming');s.clearFlag(gripFlag);s.clearFlag(cageFlag);
  e.print(bil(en,cn));
}

export function handleLemming(s,e,action) {
  const v=lemmingView(s),cage=cageView(s);
  const access=cage.held || cage.here;
  const atCliff=s.room==='cliff_edge';
  const knownAnimal=v.held || (v.caged && access) || (v.identified && v.location===s.room);
  switch(action) {
    case 'herd': e.print(describeGroup(true));break;
    case 'grabHerd': e.print(groupTake);break;
    case 'search':
      if(v.inFissure) {
        s.setFlag(identifiedFlag);
        e.print(bil('A trapped lemming glares up at you defiantly.','一只被困的旅鼠昂着头，倔强地瞪着你。'));
      } else e.print(bil('You see nothing unusual in the fissure.','裂缝里没什么特别的。'));
      break;
    case 'examine': e.print(knownAnimal?personal:describeGroup(atCliff));break;
    case 'take':
    case 'takeFromFissure':
    case 'takeFromCage':
      if(action==='takeFromCage' && !v.caged) {
        e.print(knownAnimal?bil("The lemming isn't in the birdcage.",'那只旅鼠没在鸟笼里。'):bil("The lemmings aren't in the birdcage.",'那些旅鼠没在鸟笼里。'));break;
      }
      if(!knownAnimal || (action==='takeFromFissure' && !v.inFissure)) {
        e.print(action==='takeFromFissure'?bil("The lemmings aren't in the fissure.",'那些旅鼠没在裂缝里。'):groupTake);break;
      }
      if(v.held){e.print(bil("You're already holding the lemming.",'你已经抓着这只旅鼠了。'));break;}
      if(v.caged && !cage.open){e.print(bil("You can't reach into the birdcage. It's closed.",'笼门关着，你的手伸不进去。'));break;}
      if(s.carryCount()>=8){e.print(bil("You're holding too much already.",'你已经拿不下更多东西了。'));break;}
      s.take('lemming');s.setFlag(gripFlag);s.clearFlag(cageFlag);
      e.print(v.caged?bil('You take the lemming out of the birdcage.','你从鸟笼里取出了旅鼠。'):
        v.inFissure?bil('You take the lemming out of the fissure.','你从岩缝里取出了旅鼠。'):bil('You pick up the lemming.','你捧起旅鼠。'));
      e.print(bil('The lemming squirms violently in your hand.','旅鼠在你手里拼命扭动。'));break;
    case 'pocket': e.print(bil('The lemming is too big to fit in your pocket.','旅鼠太大，塞不进口袋。'));break;
    case 'cage':
      if(!cage.open){e.print(bil("You'd have to open the birdcage to do that.",'你得先把鸟笼打开。'));break;}
      s.placeItem('lemming','cage');s.clearFlag(gripFlag);s.setFlag(cageFlag);
      e.print(bil('The lemming sinks its teeth into your thumb when it sees the cage. But you jam it inside anyway.','一看见鸟笼，旅鼠就咬住你的拇指。你还是把它塞进了笼里。'));
      if(!s.hasFlag(scored)){
        s.setFlag(scored);s.addScore(1);
        e.print(bil(`[Your score just went up by 1 point. The total is now ${s.score} out of 100.]`,`[你得了1分，现在共${s.score}分，满分100分。]`));
      }
      e.print(bil('The lemming scampers uneasily around the cage.','旅鼠在笼里不安地来回乱窜。'));break;
    case 'drop':
      e.print(bil('You drop the lemming.','你放下了旅鼠。'));
      escape(s,e,'ground');break;
  }
  return true;
}

export function lemmingBeforeMove(s) {
  if(!local(s))return null;
  if(s.hasFlag(gripFlag) && s.has('lemming'))return 'hand';
  const cage=cageView(s);
  if(s.itemAt('lemming')!=='cage')return null;
  if(!cage.held && !cage.here)return 'distantCage';
  return cage.open?'openCage':'closedCage';
}

export function advanceLemming(s,e,before) {
  if(!before || !local(s))return;
  if(before==='hand' && s.has('lemming') && s.hasFlag(gripFlag))escape(s,e,'hand');
  else if(before!=='hand' && s.itemAt('lemming')==='cage') {
    const cage=cageView(s);
    if(cage.open && (cage.held || cage.here))escape(s,e,'cage');
  }
}
