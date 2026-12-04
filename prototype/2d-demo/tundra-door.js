import {completeProjectedReturn, projectedDoorSector, projectedDoorView} from './islet-shadow.js';

const entryFlag = 'tundra_platform_entry';
const oldGround = 'tundra_legacy_ground';
const spentFlag = 'herb_door_spent';
const closedAway = 'tundra_door_closed_away';
const afterReturn = 'herb_door_fading';
const flag = (s,id) => s.hasFlag?.(id) ?? s.flags?.has?.(id) ?? s.flags?.includes?.(id) ?? false;
const doorNames = ['door','white door','mushroom door','菌门','白门','门'];
const gone = 'The white door you saw here before is gone now.\n\n你先前在这里见过的白门已经消失了。';
const closed = 'The white door is closed.\n\n白门关着。';
const clarify = '[Which way do you want to go in?]\n\n[你想往哪个方向进去？]';
const blocked = (room,fail) => ({to:room,when:()=>false,fail});

export function tundraDoorView(s) {
  const projected = projectedDoorView(s,'herb_garden');
  const legacyGround = flag(s,oldGround);
  const gone = projected.gone;
  const insideClosed = flag(s,closedAway) && !gone;
  const open = !gone && (legacyGround ? s.sundialSymbol === 5 : projected.aligned);
  return {open,gone,insideClosed,insideOpen:!legacyGround && open && !insideClosed,legacyGround};
}

export function restoreTundraRoute(s) {
  // A real pre-platform visit survives even when the player saved on the Wabe side.
  if (!s.hasFlag(entryFlag) && (s.chapter === 'tundra' || s.hasFlag('wabe_to_tundra_used') || s.hasFlag('chapter_tundra_entered')))
    s.setFlag(oldGround);
}

export function gardenGate(s) {
  const view=tundraDoorView(s);
  if (!view.open) return blocked('herb_garden',view.gone ? gone : clarify);
  return {
    to:view.legacyGround ? 'tundra_1' : 'platform',
    text:'The white door opens wider at your touch, drawing you over the threshold.\n\n你一碰，白门开得更大了，把你引过门槛。',
    act(state) {
      state.chapter='tundra';
      state.setFlag('chapter_tundra_entered');
      state.setFlag('wabe_to_tundra_used');
      if (!view.legacyGround) state.setFlag(entryFlag);
    },
  };
}

const returnToGarden = {
  to:'herb_garden',
  text:'You leap across the jamb of the white door.\n\n你跃过白门的门槛。',
  act(s) {
    s.chapter='wabe';
    s.setFlag('chapter_wabe_entered');
    s.setFlag(spentFlag);
    s.setFlag(afterReturn);
    completeProjectedReturn(s);
  },
};

export function gardenAfterReturn(s,e) {
  if (!s.hasFlag(afterReturn)) return;
  s.clearFlag(afterReturn);
  e.print('The white door fades away into the texture of the toadstool.\n\n白门渐渐隐入毒菌的纹理，消失在眼前。');
}

export function platformPortal(s) {
  const view=tundraDoorView(s);
  return view.insideOpen ? returnToGarden : blocked('platform',view.insideClosed ? closed : gone);
}

export function tundraWhiteDoorEvents(room) {
  const isOpen = s => room==='platform' ? tundraDoorView(s).insideOpen : tundraDoorView(s).open;
  // The garden's two doors must still disambiguate a bare "door".
  const nouns = room==='platform' ? doorNames : doorNames.filter(n=>n!=='door' && n!=='门');
  return [
    {id:room+'_inspect_white_door',match:{verb:['examine'],noun:nouns},text:s=>isOpen(s)
      ? 'The open white door is of stately residential design.\n\n敞开的白门带着庄重的宅邸风格。'
      : 'The closed white door is of stately residential design.\n\n紧闭的白门带着庄重的宅邸风格。'},
    {id:room+'_open_white_door',match:{verb:['open'],noun:nouns},text:s=>isOpen(s)
      ? "It's already open.\n\n门已经开着了。" : "The white door won't budge.\n\n白门纹丝不动。"},
    {id:room+'_close_white_door',match:{verb:['close'],noun:nouns},text:s=>isOpen(s)
      ? "That's odd. The white door won't budge.\n\n真奇怪，白门纹丝不动。" : "It's already closed.\n\n门已经关着了。"},
    {id:room+'_enter_white_door',match:{verb:['enter'],noun:nouns},text:'',async act(s,e){await e._handleDirection(room==='platform'?'s':'in');}},
  ];
}

export function parseTundraPassage(room,text) {
  if(room==='cliff_edge' && /^(?:look down|往下看|向下看|俯看海面)$/.test(text))
    return {type:'simple',verb:'examine',noun:'sea'};
  if(!['herb_garden','platform','under_platform'].includes(room))return null;
  if(room!=='under_platform' && /^(?:go through (?:the )?white door|穿过白门)$/.test(text))
    return {type:'simple',verb:'enter',noun:'white door'};
  if(room==='herb_garden')return null;
  if(/^(?:climb down (?:the )?ladder|(?:爬下|下)梯子)$/.test(text))
    return {type:'simple',verb:'climb',noun:'down ladder'};
  if(/^(?:climb up (?:the )?ladder|(?:登上|爬上|上)梯子)$/.test(text))
    return {type:'simple',verb:'climb',noun:'up ladder'};
  return null;
}

export function tundraCrossingChapter(s,dir) {
  const view=tundraDoorView(s);
  if (s.room==='herb_garden' && dir==='in' && view.open) return 'tundra';
  if (s.room==='platform' && ['s','in'].includes(dir) && view.insideOpen) return 'wabe';
  return null;
}

export function freeTundraAction(s,cmd) {
  if (!['platform','herb_garden','tundra_1'].includes(s.room)) return null;
  const view=tundraDoorView(s);
  const missing = view.gone || (s.room==='platform' && view.insideClosed);
  const namedDoor=doorNames.includes(cmd?.noun);
  const ambiguous=s.room==='herb_garden' && ['door','门'].includes(cmd?.noun) && ['examine','enter'].includes(cmd?.verb);
  if (missing && namedDoor && !ambiguous && ['enter','examine','open','close'].includes(cmd?.verb))
    return {text:gone};
  if (s.room==='tundra_1' && !view.legacyGround && cmd?.dir==='out')
    return {text:"You're already outside.\n\n你已经在户外了。"};
  if (s.room!=='platform' || view.legacyGround) return null;
  const dir=cmd?.dir;
  if (dir==='u') return {text:"You can't go that way.\n\n那个方向走不通。"};
  if (dir==='out') return {text:"You're already outside.\n\n你已经在户外了。"};
  if (dir==='s' || dir==='in') return view.insideOpen ? {dir} : {text:view.insideClosed?closed:gone};
  if (['n','ne','e','se','sw','w','nw'].includes(dir))
    return {text:"You'd tumble over the edge of the platform if you went that way.\n\n走那边会从平台边缘摔下去。"};
  return null;
}

export function fadeTundraDoor(s,e,before,moves) {
  if (s.chapter!=='tundra' || !s.hasFlag(entryFlag) || s.hasFlag(spentFlag) || s.hasFlag(closedAway) || !before.leverUp) return;
  const closeTick=projectedDoorSector('herb_garden')*13+7;
  const untilClose=(closeTick-(before.sector*13+before.phase)+169)%169;
  if (untilClose<1 || untilClose>moves) return;
  if (s.room!=='platform') { s.setFlag(closedAway); return; }
  s.setFlag(spentFlag);
  e.print('The door swings shut with a faint creak. You stare in wonder as the door shimmers and fades from view.\n\n白门轻轻吱呀一声合拢。你惊讶地看着它微微闪烁，消失在眼前。');
}
