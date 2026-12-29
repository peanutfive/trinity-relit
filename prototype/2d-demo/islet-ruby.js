import {roadrunnerView} from './roadrunner-story.js';
import {isletDoorView} from './islet-shadow.js';

export const crownRuby=s=>s?.room==='islet'&&s.itemLoc?.ruby==='islet_crown';
export const rubyBeyondReach="You can't reach the ruby. The toadstool is too high.\n\n毒菌太高了，你够不着那颗红宝石。";

export function parsePerch(s,text){
  if(s?.room!=='islet'||!s.hasFlag('river_ferry_crossed')||isletDoorView(s).legacy)return;
  const words=text.replace(/\bthe /g,'');
  const from=/^(?:take|get) (?:ruby|gem) from (roadrunner|bird|toadstool)$/.exec(words);
  const action=from?from[1]==='toadstool'?'fromCap':'fromBird':
    /^(?:touch (?:ruby|gem)|摸红宝石)$/.test(words)?'touch':
    /^(?:ask (?:roadrunner|bird) (?:for|about) (?:ruby|gem)|向走鹃(?:索要|要)红宝石)$/.test(words)?'ask':
    /^(?:point (?:at|to) (?:ruby|gem)|指(?:向|着)红宝石)$/.test(words)?'point':
    /^(?:look on (?:toadstool|crown)|查看菌盖上面|看菌盖上)$/.test(words)?'look':null;
  if(action)return {type:'simple',verb:'perch_ruby',action};
}

export function freePerchAction(s,e,cmd){
  if(cmd.verb!=='perch_ruby'||cmd.action==='look')return false;
  const bird=roadrunnerView(s);
  if(['ask','fromBird'].includes(cmd.action)&&!bird.perched){
    e.print("You can't see any roadrunner here.\n\n这里看不到走鹃。");
    return true;
  }
  if(!crownRuby(s)&&!(bird.perched&&bird.rubyInBeak)){
    e.print("You can't see any ruby here.\n\n这里看不到红宝石。");
    return true;
  }
  return cmd.action==='ask'&&respondToPerch(s,e,cmd);
}

export function respondToPerch(s,e,cmd){
  if(cmd.verb!=='perch_ruby')return false;
  if(cmd.action==='look'){
    e.print(crownRuby(s)?'You see a ruby on the toadstool.\n\n菌盖上有一颗红宝石。':
      'You see nothing unusual on the toadstool.\n\n菌盖上没什么特别的。');
  }else if(cmd.action==='fromBird'){
    e.print(crownRuby(s)?"The ruby isn't in the roadrunner.\n\n红宝石不在走鹃嘴里。":
      "You can't reach the roadrunner. The toadstool is too high.\n\n毒菌太高了，你够不着走鹃。");
  }else if(cmd.action==='fromCap'||cmd.action==='touch'){
    e.print(cmd.action==='touch'||crownRuby(s)?rubyBeyondReach:"The ruby isn't on the toadstool.\n\n红宝石不在菌盖上。");
  }else if(!roadrunnerView(s).perched){
    e.print('You point at the ruby, but nothing unusual happens.\n\n你指向红宝石，没发生什么特别的事。');
  }else if(crownRuby(s)){
    e.print('The roadrunner glances at the ruby, turns back to you and cocks its head as if to say, "So?"\n\n走鹃瞥了一眼红宝石，回头望着你，歪了歪脑袋，好像在问：“然后呢？”');
  }else{
    s.placeItem('ruby','islet_crown');
    e.print('The roadrunner drops the ruby.\n\n走鹃松开了嘴，红宝石落在菌盖上。');
  }
  return true;
}

// Keep the last visible resting place while the bird is out of sight.
// The next sighting is the existing handoff on the lid at the foot of the tower.
export function beforeTowerReunion(s){
  if(s.room!=='base_of_tower'||s.itemLoc.ruby!=='islet_crown')return;
  const bird=roadrunnerView(s);
  if(bird.alreadyCrossed&&!bird.joined)s.placeItem('ruby','roadrunner_beak');
}
