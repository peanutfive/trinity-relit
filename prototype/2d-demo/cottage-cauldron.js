const garden = 'herb_garden';
const hidden = 'cottage_refuse';
const rules = 'garden_garlic_rules';
const searched = 'garden_refuse_searched';
const pile = 'garden_garlic_on_pile';
const taken = 'garden_garlic_taken';
const offered = 'garden_garlic_offered';
const bil = (en, cn) => en + '\n\n' + cn;
const flag = (s, key) => s.hasFlag?.(key) ?? s.flags?.has?.(key) ?? s.flags?.includes?.(key) ?? false;

export const garlicItem = {
  aliases: ['garlic', 'clove', 'clove of garlic', 'rotten garlic', '大蒜', '蒜', '蒜瓣', '腐蒜'],
  cn: '蒜瓣', start: hidden,
  desc: bil('The clove of garlic is at least a year old.', '这瓣蒜至少放了一年。'),
};
const pots = ['cauldron', 'iron cauldron', 'pot', '锅', '大锅', '铁锅'];
const heaps = ['refuse', 'pile', 'pile of refuse', 'heap', '杂物堆', '枯枝堆', '枯茎堆'];
const pockets = ['pocket', 'your pocket', '口袋', '衣袋'];

export function garlicView(s) {
  const location = s.itemLoc?.garlic;
  return {location, searched: flag(s, searched), onPile: location === garden && flag(s, pile),
    held: ['inventory','worn','pocket'].includes(location), offered: flag(s, offered)};
}

export function restoreGarlic(s, saved, observed = [], recentInputs = []) {
  if (s.hasFlag(rules)) return;
  const location = saved?.itemLoc?.garlic;
  if (location && location !== garden && location !== hidden) {
    // A moved clove belonged to this save. Keep its position and original score.
    s.setFlag(searched);
    s.setFlag(taken);
  } else if (location === garden && (observed.includes('completion:item:garlic') || s.hasFlag(taken))) {
    s.setFlag(searched);
    // The original visual save only logged observations. Its separate input
    // history can also document dropping the visible clove back in the garden.
    if (recentInputs.some(input => /^(?:drop (?:the )?(?:clove of )?garlic|放下(?:蒜瓣|大蒜|蒜))$/i.test(input))) s.setFlag(taken);
  } else {
    s.placeItem('garlic', hidden);
  }
  s.setFlag(rules);
}

function roomEvent(id, verb, noun, text) {
  return {id, match: {verb: [verb], noun}, text};
}
export const cauldronEvents = [
  {id:'put_hand_in_cauldron', match:{verb:['immerse_hand'],noun:pots}, text:'', act(s,eng) {
    const coated=s.has('honey');
    const en='You plunge your hand into the boiling liquid. Ouch!';
    const cn='你把手伸进翻滚的锅里。好烫！';
    eng.print(coated?bil(en+' At least you got that honey off your fingers.',cn+' 至少指头上的蜂蜜洗掉了。'):bil(en,cn));
    if(coated){
      s.destroy('honey');
      award(s,eng,'cottage_honey_offered');
    }
  }},
  roomEvent('examine_cauldron', 'examine', pots, bil("White coils of steam writhe mysteriously from the cauldron's depths.", '白色蒸汽从锅底升起，诡异地盘旋着。')),
  roomEvent('look_in_cauldron', 'look_inside', pots, bil('The cauldron is filled to the brim with dark, boiling liquid.', '黑沉沉的液体一直盛到锅沿，正翻腾着。')),
  roomEvent('examine_steam', 'examine', ['steam','coils of steam','蒸汽'], bil('The coils of steam twist in unspeakable shapes as they rise out of the cauldron.', '蒸汽从锅里袅袅升起，扭曲成难以形容的模样。')),
  roomEvent('smell_steam', 'smell', ['steam','蒸汽'], bil('The coils of steam smell hot and greasy.', '蒸汽闻起来又烫又油腻。')),
  roomEvent('smell_cauldron', 'smell', pots, bil('The hot, greasy odor makes your head spin.', '炙热油腻的气味熏得你头晕。')),
  roomEvent('examine_cauldron_liquid', 'examine', ['liquid','dark liquid','液体','锅里的液体'], bil('Little can be seen in the dark water.', '水色黑沉，看不清里面有什么。')),
];

export const refuseEvents = [
  roomEvent('examine_refuse', 'examine', heaps, s => {
    const bare = "It's just a dry heap of discarded stalks and dirt.";
    const cn = '那只是一堆干枯的茎秆和泥土。';
    return garlicView(s).onPile ? bil(bare + ' On it you see a clove of garlic.', cn + '上面有一瓣蒜。') : bil(bare, cn);
  }),
  {id: 'search_refuse', match: {verb: ['search'], noun: heaps}, text: '', act(s, eng) {
    if (s.hasFlag(searched)) {
      eng.print(bil('Further sifting reveals nothing new in the pile of refuse.', '你又在杂物堆里翻了一遍，再没找到别的东西。'));
      return;
    }
    s.setFlag(searched);
    if (s.itemAt('garlic') === hidden) {
      s.placeItem('garlic', garden);
      s.setFlag(pile);
    }
    eng.print(bil('You find nothing in the pile except a rotten clove of garlic.', '你翻遍杂物堆，只找到一瓣腐蒜。'));
  }},
  roomEvent('take_refuse', 'take', heaps, bil('Dirt falls uselessly through your fingers.', '泥土从指缝里漏了下去。')),
];

const simple = (verb, noun) => ({type: 'simple', verb, noun});
export function parseCauldronCommand(room, text) {
  if (room === garden) {
    const search = text.match(/^(?:search|look (?:in|inside|under)) (?:the )?(.+)$/);
    if ((search && heaps.includes(search[1])) || /^(?:搜索|翻找|翻开|翻看)(?:杂物堆|枯枝堆|枯茎堆)$/.test(text)) return simple('search', 'refuse');
  }
  if (room === 'cottage') {
    if (/^(?:put (?:your |my |the )?hand (?:in|into) (?:the )?(?:pot|cauldron)|把手伸进(?:铁锅|锅里))$/.test(text))
      return simple('immerse_hand','cauldron');
    const inner = text.match(/^(?:look|peer) (?:in|into|inside) (?:the )?(.+)$/);
    if ((inner && pots.includes(inner[1])) || /^(?:查看|看|往)(?:铁锅|大锅|锅)(?:里|内|里面)(?:看)?$/.test(text)) return simple('look_inside', 'cauldron');
    if (inner && inner[1] === 'liquid') return simple('examine', 'liquid');
    // The shared Chinese parser folds 放在 and 放进 into the same preposition.
    const put = text.match(/^(?:把|将)?(蒜瓣|大蒜|蒜|腐蒜)(放在|搁在|放进|放入|投入|扔进)(?:铁锅|大锅|锅)(上|里|内)?$/);
    if (put) {
      const surface = put[3] === '上' || (!put[3] && ['放在','搁在'].includes(put[2]));
      return {type:'compound', verb:'put', noun:'garlic', prep:surface?'on':'in', noun2:'cauldron'};
    }
  }
  const smell = text.match(/^闻(?:一闻)?(蒜瓣|蒜|腐蒜|蒸汽|铁锅)$/);
  return smell ? simple('smell', smell[1]) : null;
}

export function garlicAction(s, cmd) {
  if (!garlicItem.aliases.includes(cmd?.noun)) return null;
  // The kitchen shelf owns every item currently stored inside it.
  if (s.room === 'kitchen' && s.itemAt('garlic') === 'cupboard' && cmd.verb === 'take') return null;
  if (cmd.type === 'simple' && ['take','drop','examine','smell'].includes(cmd.verb)) return cmd.verb;
  if (cmd.type !== 'compound') return null;
  if (cmd.verb === 'take' && cmd.prep === 'from') {
    if (pockets.includes(cmd.noun2)) return 'unpocket';
    if (s.room === garden && heaps.includes(cmd.noun2)) return 'fromPile';
  }
  if (!['put','throw'].includes(cmd.verb)) return null;
  if (['in','into'].includes(cmd.prep)) {
    if (pockets.includes(cmd.noun2)) return 'pocket';
    if (s.room === 'cottage' && pots.includes(cmd.noun2)) return 'offer';
  }
  if (s.room === 'cottage' && pots.includes(cmd.noun2) && cmd.prep === 'on') return 'onCauldron';
  if (s.room === garden && heaps.includes(cmd.noun2) && ['in','on','into'].includes(cmd.prep)) return 'onPile';
  return null;
}

export function unavailableGarlic(s, action) {
  if (!action) return null;
  const visible = s.has('garlic') || s.inRoom('garlic');
  if (['offer','drop','onCauldron','onPile','pocket'].includes(action) && !s.has('garlic'))
    return visible ? bil("You're not holding a clove of garlic.", '你手里没有拿着蒜瓣。') : bil("You're not holding that.", '你手里没有那样东西。');
  if (!visible) return bil("You can't see any garlic here.", '你在这里看不到蒜瓣。');
  return null;
}

function award(s, eng, key) {
  if (s.hasFlag(key)) return;
  s.setFlag(key);
  s.addScore(1);
  eng.print(bil(`[Your score just went up by 1 point. The total is now ${s.score} out of 100.]`, `[你得了1分，现在共${s.score}分，满分100分。]`));
}

export function handleGarlic(s, eng, action) {
  const say = (en, cn) => eng.print(bil(en, cn));
  if (s.inPocket('garlic') && ['offer','drop','onPile','onCauldron'].includes(action)) {
    say("You'll have to take it out of your pocket first.", '你得先把蒜瓣从口袋里拿出来。');
    return true;
  }
  switch (action) {
    case 'examine': eng.print(garlicItem.desc); break;
    case 'smell': say('You make out a distinctly rancid odor.', '你闻到一股明显的酸败气味。'); break;
    case 'take':
    case 'fromPile':
    case 'unpocket': {
      if (action === 'fromPile' && !garlicView(s).onPile) {
        say("The clove of garlic isn't on the pile of refuse.", '蒜瓣不在杂物堆上。'); break;
      }
      if (action === 'unpocket' && !s.inPocket('garlic')) {
        say("The clove of garlic isn't in your pocket.", '蒜瓣不在你的口袋里。'); break;
      }
      if (s.carrying('garlic')) { say("You're already holding the clove of garlic.", '你已经拿着这瓣蒜了。'); break; }
      if (s.carryCount() >= 8) { say("You're holding too much already.", '你拿不下更多东西了。'); break; }
      if (s.inPocket('garlic')) say('You take the clove of garlic out of your pocket.', '你从口袋里取出蒜瓣。');
      else if (garlicView(s).onPile) say('You take the clove of garlic off the pile of refuse.', '你从杂物堆上拿起蒜瓣。');
      else say('Taken.', '你拿起了蒜瓣。');
      s.take('garlic');
      s.clearFlag(pile);
      award(s, eng, taken);
      break;
    }
    case 'drop': s.drop('garlic'); say('Dropped.', '你放下了蒜瓣。'); break;
    case 'pocket':
      if (s.inPocket('garlic')) say('The clove of garlic is already in your pocket.', '蒜瓣已经在你的口袋里了。');
      else { s.toPocket('garlic'); say('You put the clove of garlic in your pocket.', '你把蒜瓣放进口袋。'); }
      break;
    case 'onPile':
      s.drop('garlic'); s.setFlag(pile);
      say('You put the clove of garlic on the pile of refuse.', '你把蒜瓣放回杂物堆上。'); break;
    case 'onCauldron': say("There's no good surface on the cauldron.", '锅上没有能放东西的平面。'); break;
    case 'offer':
      s.destroy('garlic');
      say('The clove of garlic disappears into the cauldron in a greasy puff of steam.', '一股油腻的蒸汽腾起，蒜瓣消失在锅里。');
      award(s, eng, offered);
      break;
    default: return false;
  }
  return true;
}
