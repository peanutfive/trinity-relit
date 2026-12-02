import {cauldronEvents,refuseEvents} from './cottage-cauldron.js';
import {projectedShadowText} from './projected-doors.js';
import {gardenGate,gardenAfterReturn,tundraDoorView,tundraWhiteDoorEvents} from './tundra-door.js';
const flags={front:'cottage_front_open',back:'cottage_back_open'};
const names={front:'前门',back:'后门'};
const doorNouns={front:['front door','cottage front door','前门'],back:['back door','garden door','cottage back door','后门','园门']};
const places=['bluff','cottage','herb_garden'];
const bil=(en,cn)=>en+'\n\n'+cn;
const tallFence=bil('The tall fence blocks your path.','高高的围篱挡住了你的去路。');
const cliffDrop=bil("You'd have a long way to fall if you went that way.",'走那边会摔下很深的悬崖。');
const notThatWay=bil("You can't go that way.",'你不能往那个方向走。');
function flag(state, key) {
  return state.hasFlag?.(key) ?? state.flags?.has?.(key) ?? state.flags?.includes?.(key) ?? false;
}

export function cottageDoorView(state) {
  const forward = state.flipped ? 'w' : 'e';
  const back = state.flipped ? 'e' : 'w';
  return {
    frontOpen: flag(state, flags.front),
    backOpen: flag(state, flags.back),
    flipped: !!state.flipped,
    bluffIn: forward, cottageFront: back,
    cottageBack: forward, gardenBack: back,
  };
}

function doorStatus(state, side) {
  const open = flag(state, flags[side]);
  return bil(`It looks as if the ${side} door is ${open ? 'open' : 'closed'}.`, `${names[side]}看起来${open ? '开' : '关'}着。`);
}

function closed(side) {
  return bil(`The ${side} door is closed.`, `${names[side]}关着。`);
}

function exit(state, room, side, other) {
  const key = flags[side];
  if (flag(state, key)) {
    return {to: other, act(s) { s.setFlag(key + '_crossed'); }};
  }
  const locked = {to: room, when: () => false, fail: closed(side)};
  if (flag(state, key + '_crossed')) locked.rememberedTo = other;
  return locked;
}

function sideDirection(room, side, view) {
  if (room === 'bluff') return view.bluffIn;
  if (room === 'herb_garden') return view.gardenBack;
  return side === 'front' ? view.cottageFront : view.cottageBack;
}

function actions(room, side) {
  const nouns = [...doorNouns[side]];
  if (room === 'bluff') nouns.push('door', '门');
  const objects = room === 'cottage' ? nouns : [...nouns, 'cottage', '小屋'];
  const id = `${room}_${side}_`;
  const events = [
    {id: id + 'examine', match: {verb: ['examine'], noun: objects}, text: s => doorStatus(s, side)},
    {id: id + 'push', match: {verb: ['push'], noun: nouns},
      text: bil(`Pushing around the ${side} door wouldn't do anything useful.`, `推${names[side]}没有用。`)},
    {id: id + 'pull', match: {verb: ['pull'], noun: nouns},
      text: bil(`Pulling on the ${side} door would accomplish nothing.`, `拉${names[side]}没什么用。`)},
  ];
  for (const verb of ['open', 'close']) {
    const open = verb === 'open';
    events.push({
      id: id + verb, match: {verb: [verb], noun: nouns}, text: '',
      act(s, eng) {
        if (flag(s, flags[side]) === open) {
          eng.print(bil(`It's already ${open ? 'open' : 'closed'}.`, `门已经${open ? '开' : '关'}着了。`));
          return;
        }
        if (open) s.setFlag(flags[side]);
        else s.clearFlag(flags[side]);
        eng.print(bil(`You ${verb} the ${side} door.`, `你${open ? '打开' : '关上'}了${names[side]}。`));
      },
    });
  }
  // ENTER COTTAGE attempts the building's original compass direction even
  // after reflection. Naming the door always uses its actual direction.
  if (room !== 'cottage') {
    events.push({
      id: id + 'enter_building_mirrored', match: {verb: ['enter'], noun: ['cottage', '小屋']},
      when: s => s.flipped, text: room === 'bluff' ? cliffDrop : tallFence,
    });
  }
  events.push({
    id: id + 'enter', match: {verb: ['enter'], noun: objects}, text: '',
    async act(s, eng) { await eng._handleDirection(sideDirection(room, side, cottageDoorView(s))); },
  });
  return events;
}

function cottageDescription(s){
  const v=cottageDoorView(s);
  const base='An iron cauldron, brown with the crust of years, squats in the middle of this tiny chamber. Coils of steam writhe from its depths, filling the air with a greasy stench that makes your nose wrinkle.';
  const cn='这间小屋正中央蹲着一口铁锅，年深日久，锅身上结了一层褐色的垢。蒸汽从锅底盘旋升起，空气里弥漫着令你皱鼻的油腻臭味。';
  if(v.frontOpen===v.backOpen)return bil(base+(v.frontOpen?' Luckily, the front and back doors are both wide open.':' Unfortunately, the front and back doors are both closed.'),cn+(v.frontOpen?'幸好，前后两扇门都大敞着。':'不巧，前后两扇门都关着。'));
  const toward=v.frontOpen?v.cottageBack:v.cottageFront,side=v.frontOpen?'front':'back';
  return bil(base+` Luckily, the ${side} door is wide open. Another door leading ${toward==='e'?'east':'west'} is closed.`,cn+`幸好，${names[side]}大敞着。另一扇通向${toward==='e'?'东':'西'}方的门关着。`);
}
function bluffDescription(s){
  const {flipped,frontOpen}=cottageDoorView(s);
  return bil(`A spectacular crop of toadstools extends far and wide across the valley below. Narrow trails curve southeast and southwest, away from the edge of the bluff. To the ${flipped?'west':'east'} stands a little cottage, nestled in a shady copse. The front door is ${frontOpen?'open':'closed'}.`,
  `脚下的山谷里长满了壮观的毒菌。两条窄路分别向东南和西南蜿蜒而去，远离崖边。${flipped?'西':'东'}边的树阴里藏着一间小屋，前门${frontOpen?'开':'关'}着。`);
}
function gardenDescription(s){
  const {flipped,backOpen}=cottageDoorView(s),state=backOpen?'open':'closed';
  const door=tundraDoorView(s);
  const enDoor=door.gone?'':door.open?' The white door in its stem is wide open.':' The white door in its stem is closed.';
  const cnDoor=door.gone?'':door.open?'菌柄上的白门敞开着。':'菌柄上的白门关着。';
  // The original garden description hard-codes west even after reflection.
  // In that orientation use its ordinary door observation instead.
  const back=flipped?`It looks as if the back door is ${state}.`:`The only exit is the ${state} back door of the cottage, leading west.`;
  const [enShadow='',cnShadow=''] = door.legacyGround?[]:projectedShadowText(s,'herb_garden',true).split('\n\n');
  return bil(`A tall fence protects the neat rows of herbs from predators. ${back} Another giant toadstool has taken root in a patch of thyme.${enDoor}${enShadow?' '+enShadow:''} A pile of refuse lies in the corner.`,
    `高高的围篱护着排列整齐的药草。${flipped?'小屋的后门':'西面通向小屋的后门'}${backOpen?'开':'关'}着。又一株巨菌扎根在百里香圃中。${cnDoor}${cnShadow}角落里堆着杂物。`);
}
const herbs=['herbs','herb','草药','药草'],thyme=['thyme','百里香'];
function swapReflected(room, left, right) {
  return {...room, exits(s) {
    const exits = room.exits(s);
    if (!s.flipped) return exits;
    const mirrored = {...exits};
    delete mirrored[left];
    delete mirrored[right];
    if (exits[left]) mirrored[right] = exits[left];
    if (exits[right]) mirrored[left] = exits[right];
    return mirrored;
  }};
}

export function withCottageRooms(rooms){
  const {bluff,cottage,herb_garden:garden}=rooms;
  return {...rooms,
    chasms_brink:swapReflected(rooms.chasms_brink,'ne','nw'),craters_edge:swapReflected(rooms.craters_edge,'ne','nw'),
    promontory:swapReflected(rooms.promontory,'se','sw'),
    bluff:{...bluff,desc:bluffDescription,exits(s){const v=cottageDoorView(s),front=exit(s,'bluff','front','cottage');
      return {[v.flipped?'se':'sw']:'chasms_brink',[v.flipped?'sw':'se']:'craters_edge',[v.bluffIn]:front,in:front};
    },events:[...actions('bluff','front'),...bluff.events]},
    cottage:{...cottage,desc:cottageDescription,exits(s){const v=cottageDoorView(s);
      return {[v.cottageFront]:exit(s,'cottage','front','bluff'),[v.cottageBack]:exit(s,'cottage','back','herb_garden')};
    },events:[...actions('cottage','front'),...actions('cottage','back'),
      {id:'inside_examine_cottage',match:{verb:['examine'],noun:['cottage','小屋']},text:cottageDescription},
      {id:'already_in_cottage',match:{verb:['enter'],noun:['cottage','小屋']},text:bil("You're already in the cottage.",'你已经在小屋里了。')},
      {id:'cottage_take_absent_bubble',match:{verb:['take'],noun:['bubble','soap bubble','肥皂泡','泡']},
        when:s=>!s.inRoom('soap_bubble') && !s.has('soap_bubble'),text:bil("That's impossible.",'这办不到。')},
      ...cauldronEvents, ...cottage.events.filter(e=>e.id!=='examine_cauldron')]},
    herb_garden:{...garden,desc:gardenDescription,onEnter:gardenAfterReturn,exits(s){const v=cottageDoorView(s);
      return {[v.gardenBack]:exit(s,'herb_garden','back','cottage'),in:gardenGate(s)};
    },events:[...actions('herb_garden','back'),
      ...refuseEvents, ...tundraWhiteDoorEvents('herb_garden'),
      {id:'garden_shadow',match:{verb:['examine'],noun:['shadow','shadow tip','影子','影尖']},text:s=>projectedShadowText(s,'herb_garden')},
      {id:'garden_look_at_toadstool',match:{verb:['examine'],noun:['toadstool','stem','mushroom','毒菌','菌柄','蘑菇']},
        text(s){
          const door=tundraDoorView(s);
          const en='The toadstool must be at least twelve feet from base to crown.';
          const cn='这株毒菌从根部到菌盖，少说也有十二英尺高。';
          if(door.gone)return bil(en,cn);
          return door.open?bil(en+' An open white door is set into its fleshy stem.',cn+'肥厚的菌柄中嵌着一扇敞开的白门。')
            :bil(en+' A closed white door is set into its fleshy stem.',cn+'肥厚的菌柄中嵌着一扇紧闭的白门。');
        }},
      {id:'examine_thyme',match:{verb:['examine'],noun:thyme},text:bil('The patch of thyme must have looked nice before the toadstool ruined it.','巨菌毁掉这片百里香以前，这里想必很好看。')},
      {id:'take_thyme',match:{verb:['take'],noun:thyme},text:bil("Better not. There isn't much thyme left.",'还是算了。百里香所剩无几。')},
      {id:'take_herbs',match:{verb:['take'],noun:herbs},text:bil("It would be a shame to disturb the rows of herbs. They're so nice and symmetrical.",'这些药草栽得整齐对称，弄乱它们实在可惜。')},
      ...garden.events.filter(e=>e.id!=='examine_thyme'),
    ]},
  };
}
export function parseCottageCommand(room,input){
  if(!places.includes(room))return null;
  const cn=input.match(/^(打开|关上|关闭|进入|走进|查看|观察|看|采摘|摘取|采|摘|拿|推|拉)(前门|后门|园门|门|小屋|白门|菌门|百里香|药草|草药)$/);
  if(cn){const verbs={打开:'open',关上:'close',关闭:'close',进入:'enter',走进:'enter',查看:'examine',观察:'examine',看:'examine',采摘:'take',摘取:'take',采:'take',摘:'take',拿:'take',推:'push',拉:'pull'};return {type:'simple',verb:verbs[cn[1]],noun:cn[2]};}
  const pick=input.match(/^(?:pick|pluck) (?:the )?(herbs?|thyme)$/);
  return pick?{type:'simple',verb:'take',noun:pick[1]}:null;
}
export function freeCottageAction(s,cmd){
  const room=s.room;
  if(!places.includes(room))return null;
  const v=cottageDoorView(s),indoor=room==='cottage';
  if (cmd.type === 'direction') {
    const d = cmd.dir;
    if (d === 'out') return indoor
      ? bil('[Which way do you want to go out?]', '[你想往哪个方向出去？]')
      : bil("You're already outside.", '你已经在户外了。');
    if (indoor) {
      if (d === 'in') return bil("You're already inside.", '你已经在屋里了。');
      if (d === v.cottageFront) return v.frontOpen ? null : closed('front');
      if (d === v.cottageBack) return v.backOpen ? null : closed('back');
      return bil("There's no exit that way.", '那个方向没有出口。');
    }
    if (['u', 'd'].includes(d)) return notThatWay;
    if (room === 'herb_garden') {
      if (d === 'in') return bil('[Which way do you want to go in?]', '[你想往哪个方向进去？]');
      if (d === v.gardenBack) return v.backOpen ? null : closed('back');
      return tallFence;
    }
    if (d === 'in' || d === v.bluffIn) return v.frontOpen ? null : closed('front');
    if (d === 'se' || d === 'sw') return null;
    return d === 's' ? bil('A sudden cliff blocks your path.', '陡崖挡住了你的去路。') : cliffDrop;
  }
  if(!['enter','open','close','examine','push','pull'].includes(cmd.verb))return null;
  if(['door','门'].includes(cmd.noun)&&room!=='bluff')return indoor?
    bil('Which door do you mean, the front door or the back door?','你指的是前门还是后门？'):
    bil('Which door do you mean, the back door or the white door?','你指的是后门还是白门？');
  if(room==='bluff'&&doorNouns.back.includes(cmd.noun))return bil("You can't see any back door here.",'你在这里看不到后门。');
  if(room==='herb_garden'&&doorNouns.front.includes(cmd.noun))return bil("You can't see any front door here.",'你在这里看不到前门。');
  if(room==='herb_garden'&&['gate','栅门'].includes(cmd.noun))return bil("You can't see that here.",'这里看不到那样东西。');
  return null;
}
