import {cottageDoorView} from './cottage-doors.js';
import {arborLight} from './arbor-light-state.js';

const openFlag = 'cottage_cage_open';
const goneFlag = 'cottage_magpie_escaped';
const scoreFlag = 'cottage_cage_scored';
const version = 'cottage_cage_rules';
const cageNames = ['cage', 'birdcage', 'bird cage', 'wicker', '鸟笼', '笼子'];
export const isCageNoun = noun => cageNames.includes(noun);
const birdNames = ['magpie', 'black magpie', '喜鹊'];
const flag = (s, id) => s.hasFlag?.(id) ?? s.flags?.has?.(id) ?? s.flags?.includes?.(id) ?? false;
const bil = (en, cn) => en + '\n\n' + cn;

export function cageView(s) {
  const location = s.itemLoc?.cage;
  const deadLemming=s.itemLoc?.dead_lemming==='cage';
  const lemming = !deadLemming && (flag(s, 'cage_has_lemming') || s.itemLoc?.lemming === 'cage');
  return {
    location, held: ['inventory', 'pocket', 'worn'].includes(location),
    here: location === s.room || (location==='ranch_basin' && s.room==='bathroom') || (location==='japan_sandpile' && s.room==='playground') ||
      (location==='assembly_paper' && s.room==='assembly_room'),
    open: flag(s, openFlag), magpie: !!location && location !== 'destroyed' && !flag(s, goneFlag) && !lemming && !deadLemming, lemming, deadLemming,
    originalSpot: location === 'cottage' && !flag(s, scoreFlag),
  };
}

export function restoreCage(s, saved) {
  if (flag(s, version)) return;
  const hadSavedPosition = !!saved && Object.hasOwn(saved.itemLoc || {}, 'cage');
  if (!hadSavedPosition) s.placeItem('cage', 'cottage');
  const hasLemming = flag(s, 'cage_has_lemming') || s.itemAt('lemming') === 'cage';
  if (hasLemming || hadSavedPosition) {
    // Earlier 2D builds could hold an empty cage without ever meeting the bird.
    // Such cages accepted a lemming without an additional opening action.
    s.setFlag(goneFlag);
    s.setFlag(scoreFlag);
    if (!hasLemming) s.setFlag(openFlag);
  }
  s.setFlag(version);
}

const occupant = view => view.magpie ? ['a magpie', '一只喜鹊'] : view.lemming ? ['a lemming', '一只旅鼠'] : view.deadLemming ? ['a dead lemming','一只溺死的旅鼠'] : null;

export function cageDescription(s) {
  const view = cageView(s), animal = occupant(view);
  let en = `The ${view.open ? 'open' : 'closed'} birdcage is cunningly woven of brown and yellow wicker.`;
  let cn = `鸟笼用棕黄两色的柳条精巧地编成，笼门${view.open ? '开' : '关'}着。`;
  if (animal) {
    en += ' Peering between the slats, you see ' + animal[0] + '.';
    cn += '透过柳条的缝隙，你看到里面有' + animal[1] + '。';
  }
  return bil(en, cn);
}

export function cageContents(s) {
  const animal = occupant(cageView(s));
  return animal ? bil('Inside the birdcage you see ' + animal[0] + '.', '鸟笼里有' + animal[1] + '。') : '';
}

export function parseCageCommand(input) {
  if (/^put (?:the )?(?:skink|lizard) (?:in|into) (?:the )?(?:bird ?cage|cage)$|^(?:把|将)?(?:石龙子|蜥蜴)(?:放进|放入|放到)(?:鸟笼|笼子)(?:里)?$/.test(input))
    return {type:'simple', verb:'put_skink_in_cage', noun:'cage'};
  const inside = input.match(/^(?:look|peek|peer) (?:in|inside|into) (?:the )?(?:bird ?cage|cage)$|^(?:查看|看|察看)(?:鸟笼|笼子|笼)(?:内|里|里面)$/);
  if (inside) return {type:'simple', verb:'look_in_cage', noun:'cage'};
  const cn = input.match(/^(拿起|拿|拾起|放下|查看|看|观察|打开|合上|关闭|关上)(鸟笼|笼子|喜鹊)$/);
  if (!cn) return null;
  const verbs = {拿起:'take', 拿:'take', 拾起:'take', 放下:'drop', 查看:'examine', 看:'examine', 观察:'examine', 打开:'open', 合上:'close', 关闭:'close', 关上:'close'};
  return {type:'simple', verb:verbs[cn[1]], noun:cn[2]};
}

export function cageAction(s, cmd) {
  if (!cmd || s.chapter === 'prologue') return null;
  if (cmd.type === 'compound') {
    if (cmd.verb !== 'put') return null;
    if (isCageNoun(cmd.noun) && ['pocket','口袋'].includes(cmd.noun2)) return 'pocket';
    return null;
  }
  if (cmd.type !== 'simple') return null;
  if (birdNames.includes(cmd.noun) || (s.room === 'cottage' && ['bird','鸟'].includes(cmd.noun))) {
    return ['examine','take'].includes(cmd.verb) ? cmd.verb + '_magpie' : null;
  }
  if (!isCageNoun(cmd.noun)) return null;
  // Its own container handler keeps the cupboard's item ordering and location consistent.
  if (s.room === 'kitchen' && s.itemAt('cage') === 'cupboard' && cmd.verb === 'take') return null;
  return ['open','close','examine','take','drop','look_in_cage','put_skink_in_cage'].includes(cmd.verb) ? cmd.verb : null;
}

export function freeCageAction(s, action) {
  if (!action) return null;
  const view = cageView(s);
  const available = view.held || view.here || (s.room === 'kitchen' && view.location === 'cupboard');
  if (action === 'put_skink_in_cage' && !s.has('skink'))
    return bil("You're not holding that.", '你没拿着那样东西。');
  if (action.endsWith('_magpie')) return available && view.magpie ? null : bil("You can't see any magpie here.", '这里看不到喜鹊。');
  if (action === 'drop' && !view.held) return available
    ? bil("You're not holding a birdcage.", '你手里没拿着鸟笼。') : bil("You're not holding that.", '你没拿着那样东西。');
  return available ? null : bil("You can't see any cage here.", '这里看不到鸟笼。');
}

export async function handleCageAction(s, eng, action) {
  const view = cageView(s);
  switch (action) {
    case 'put_skink_in_cage':
      if (s.itemAt('skink') === 'pocket') {
        eng.print(bil("You'll have to take it out of your pocket first.", '你得先把它从口袋里拿出来。'));
      } else if (!view.open) {
        eng.print(bil("You'd have to open the birdcage to do that.", '你得先打开鸟笼。'));
      } else {
        eng.print(bil('You put the skink into the birdcage. The skink squeezes out of the cage and scurries out of sight.',
          '你把石龙子放进鸟笼。它从柳条间的缝隙钻了出来，一溜烟跑没了影。'));
        s.destroy('skink');
      }
      break;
    case 'examine': eng.print(cageDescription(s)); break;
    case 'look_in_cage': {
      const animal = occupant(view);
      eng.print(animal ? bil('You see ' + animal[0] + ' in the birdcage.', '你看到鸟笼里有' + animal[1] + '。')
        : bil('You see nothing unusual in the birdcage.', '笼子里没什么特别的。'));
      break;
    }
    case 'examine_magpie': eng.print(bil('Its sharp little eyes stare back at you suspiciously.', '它用一双锐利的小眼睛狐疑地回望着你。')); break;
    case 'take_magpie':
      eng.print(view.open ? bil("The magpie won't let you near.", '喜鹊不让你靠近。')
        : bil("You can't reach into the birdcage. It's closed.", '笼门关着，你的手伸不进去。'));
      break;
    case 'pocket': eng.print(bil('The birdcage is too big to fit in your pocket.', '鸟笼太大，塞不进口袋。')); break;
    case 'take':
      if (s.carrying('cage')) { eng.print(bil("You're already holding the birdcage.", '你已经拿着鸟笼了。')); break; }
      if (s.carryCount() >= 8) { eng.print(bil("You're holding too much already.", '你拿不下更多东西了。')); break; }
      s.take('cage');
      eng.print(bil('You pick up the birdcage.', '你拿起鸟笼。'));
      if (!flag(s, scoreFlag)) {
        s.setFlag(scoreFlag);
        s.addScore(1);
        eng.print(bil(`[Your score just went up by 1 point. The total is now ${s.score} out of 100.]`, `[你得了1分，现在共${s.score}分，满分100分。]`));
      }
      break;
    case 'drop':
      s.drop('cage');
      eng.print(bil('You drop the birdcage.', '你放下了鸟笼。'));
      break;
    case 'open':
    case 'close': {
      const opening = action === 'open';
      if (view.open === opening) {
        eng.print(bil(`It's already ${opening ? 'open' : 'closed'}.`, `笼门已经${opening ? '开' : '关'}着了。`));
        break;
      }
      eng.print(bil(`You ${action} the birdcage.`, `你${opening ? '打开' : '关上'}了鸟笼。`));
      if (opening) s.setFlag(openFlag); else s.clearFlag(openFlag);
      if (opening && view.magpie) await releaseMagpie(s, eng);
      break;
    }
  }
  return true;
}

async function releaseMagpie(s, eng) {
  // The original cage action checks light before allowing the bird to take flight.
  if (s.room === 'top_of_arbor' && !arborLight(s)) return;
  if (s.room === 'barrow') {
    const {barrowView} = await import('./barrow-story.js');
    if (barrowView(s).dark) return;
  }
  if (s.room === 'underwater') {
    const {reservoirBottomLit} = await import('./ranch-story.js');
    if (!reservoirBottomLit(s)) return;
  }

  let enclosure;
  if (s.room === 'cottage') {
    const doors = cottageDoorView(s);
    if (!doors.frontOpen && !doors.backOpen) enclosure = ['cottage','小屋'];
  } else if (s.room === 'closet') {
    const {closetView} = await import('./ranch-closet-story.js');
    const closet = closetView(s);
    if (!closet.lit) return;
    if (!closet.doorOpen) enclosure = ['closet','壁橱'];
  } else if (s.chapter === 'orbit' && s.has('soap_bubble')) {
    enclosure = ['soapy film','肥皂薄膜'];
  }
  if (enclosure) {
    s.clearFlag(openFlag);
    eng.print(bil('The magpie flutters out of the cage and circles around the inside of the '+enclosure[0]+'. After considerable effort, you manage to stuff it back in the cage and slam the door shut.',
      '喜鹊扑翅飞出笼子，在'+enclosure[1]+'里兜起圈来。你费了好大劲，才把它塞回笼里，砰地关上笼门。'));
    return;
  }
  s.setFlag(goneFlag);
  eng.print(s.room === 'cottage'
    ? bil('The magpie flutters out of the cage and soars through the open door.', '喜鹊扑翅飞出笼子，一下子从敞开的屋门飞了出去。')
    : bil('The magpie flutters out of the cage and soars out of sight.', '喜鹊扑翅飞出笼子，越飞越远，消失在视线之外。'));
}
