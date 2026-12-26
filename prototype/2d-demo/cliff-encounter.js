import {cageView} from './cottage-cage.js';
import {lemmingView} from './lemming-story.js';

export function cliffChoice(state,input){
  if(state.room!=='cliff_edge')return;
  const animal=lemmingView(state),cage=cageView(state);
  if(input==='examine lemmings')
    return {id:'herd-grab',label:'试着抓一只',command:'take lemmings'};
  if(input==='examine fissure' && animal.identified && animal.inFissure)
    return {id:'cliff-reach',label:'伸手轻拿',command:'take lemming'};
  if(!cage.held && !cage.here)return;
  if(input==='take lemming' && animal.held && cage.open && !cage.magpie)
    return {id:'cliff-insert',label:'放进鸟笼',command:'put lemming in cage'};
  if(input==='put lemming in cage' && animal.caged && cage.open)
    return {id:'cliff-latch',label:'合上笼门',command:'close cage'};
}

export function cliffDetail(state,input){
  if(state.room!=='cliff_edge')return;
  if(input==='examine lemmings' || input==='take lemmings')return 'herd';
  const animal=lemmingView(state);
  if(input==='examine fissure')return animal.identified&&animal.inFissure?'trapped':'empty';
  if(input==='take lemming' && animal.held)return 'grip';
}

export function cliffClue(state){
  if(state.room!=='cliff_edge')return;
  const animal=lemmingView(state),cage=cageView(state);
  if(animal.escaped)return '岩缝已经空了。跑过的旅鼠一只也留不住。';
  if(animal.caged && (cage.held || cage.here)){
    if(cage.open)return '它在往敞开的笼门挤。门闩还悬着。';
    return cage.here?'门闩扣紧了。笼子还在脚边。':
      '顺着干河床往回走。钢架下，梯子连着平台。';
  }
  if(animal.held)return '手中的小家伙扭得厉害，不能再分心了。';
  if(!animal.identified)return '留意鼠群分成两股的地方。靠海的那一股跑过右侧岩缝时，雪屑一直在往下掉。';
  if(!cage.held && !cage.here)return '它的块头比石龙子大多了。用什么才能把它带走？';
  return cage.open?'笼门敞着。门闩很轻，一碰就能扣住。':'它在岩缝里暂时出不来。先腾出手，看看笼门。';
}

export function cageStatus(state){
  const cage=cageView(state);
  if(cage.deadLemming)return cage.open?'溺死的旅鼠 · 门开着':'溺死的旅鼠 · 已上闩';
  if(cage.lemming)return cage.open?'旅鼠在笼中 · 门开着':'旅鼠在笼中 · 已上闩';
  return cage.open?'笼门开着':'笼门关着';
}
