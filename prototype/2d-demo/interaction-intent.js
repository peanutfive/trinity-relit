import {canDonShroud} from './ferry-exploration.js';
import {canUnfoldInJapan} from './crossing-clues.js';
import {canReadBolt} from './wabe-exploration.js';
import {roadGift,birdGifts,isBirdPage,towerGift,wallGift} from './roadrunner-story.js';
import {pipeCommand} from './kitchen-pipes.js';
import {coconutToolCommand} from './coconut-controls.js';
import {lanternSwitchCommand} from './lantern-story.js';
import {shedParcel} from './shed-key.js';
import { ITEMS } from './exploration-items.js';

// One physical intention at a time. Menus never reveal the puzzle's verb list.
export function resolveInteraction(state,object,{heldItem=null,observed=new Set()}={}) {
  if(!object)return null;
  const actions=object.actions||[],find=prefix=>actions.find(a=>a.command.startsWith(prefix))?.command;
  const seen=observed.has(object.id);
  if(object.kind==='alley_search')return 'look down';
  if(object.trace)return find('take ');
  if(state.room==='underwater'&&(object.itemId==='paperback'||object.itemId==='slip'))return find('take ');
  if(object.offer&&object.id==='islet:gate')return object.offer.command;
  if(object.parcel)return find('take ');
  if(object.kind==='page_pickup')return find('take ');
  if(object.kind==='shack_page_detail')return find('examine ');
  if((roadGift(state,object.itemId)||wallGift(state,object.itemId))&&state.inRoom(object.itemId))return find('take ');
  if(state.room==='desert_blockhouse'&&['ruby','bandage'].includes(heldItem)&&state.has(heldItem)){
    if(object.id==='desert_blockhouse:muzzle')return 'give '+heldItem+' to dog';
    if(object.kind==='companion_bird')return 'give '+heldItem+' to roadrunner';
  }
  if(state.room==='shallow_crater'&&object.itemId==='spade')return find('take ');
  if(object.itemId==='key_padlock'||(object.delivered&&isBirdPage(object.itemId))||shedParcel(state,object.itemId))return find('take ');
  if(heldItem==='binoculars'&&(object.kind==='tower_case'||object.kind==='tower_ruby'||
      object.id==='base_of_tower:passage:u')&&find('look at '))
    return find('look at ');
  if(['shack_bulb','shack_chain','shack_tangle','shack_floor','shack_fixture','tower_view'].includes(object.kind))return actions[0]?.command;
  if(object.id==='ranch:item:screwdriver'||(state.room==='base_of_tower'&&object.id==='desert:item:screwdriver'))return find('take ');
  if(object.kind==='tower_lid_tool'||object.kind==='tower_ruby_grasp')return find('take ');
  if(state.room==='base_of_tower'&&object.delivered)return find('take ');
  if(object.kind==='tower_case')return 'examine box';
  // The only wood on these boards is the piece the player brought in.
  if(state.room==='closet'&&object.id==='ranch:item:splinter')return find('take ');
  if(object.kind==='jeep_boarding')return actions[0].command;
  // A full pack must never lock the player out of the contents on the floor.
  if(object.kind==='jeep_floor_wallet')return find('examine ');
  if(object.kind==='jeep_cabin_part')return actions[0].command;
  if(object.itemId==='wallet'||object.itemId==='snapshot')return (seen && find('take ')) || find('examine ');
  if(object.id==='moor:toadstools')return find('examine ');
  if(object.kind==='giant_paper_bird' || object.kind==='japan_air_threshold')return actions[0]?.command;
  if(object.kind==='skink_feet'||object.kind==='skink_hand')return actions[0]?.command;
  if(object.kind==='desert_landmark')return actions[0]?.command;
  if(['ug_map','tundra_sea','parked_jeep'].includes(object.kind))return find('examine ');
  if(object.kind==='jeep_door')return seen?(find('open ')||find('close ')):find('examine ');
  if(object.kind==='ug_crevice' && heldItem==='splinter' && state.carrying('splinter') && state.hasFlag('underground_skink_in_crevice'))return 'put splinter in crevice';
  if(object.kind==='tide_fruit')return seen?find('point at '):find('examine ');
  if(object.kind==='tide_animal'||object.kind==='tide_tree')return find('examine ');
  if(object.kind==='coconut_milk')return find('drink milk');
  if(object.itemId==='coconut' && heldItem)return coconutToolCommand(state,heldItem);
  if(object.kind==='coast_box')return seen ? (find('open box')||find('close box')) : find('examine box');
  if(object.kind==='coast_button')return find('push red button');
  if(object.kind==='coast_water' || object.kind==='coast_islet')return find('examine ');
  if(object.kind==='scaffold_sliding_doors')return find('examine sliding doors');
  if(object.kind==='mesa_door')return actions[0]?.command;
  if(object.kind==='completion_oak')return (heldItem==='axe' && find('cut ')) || find('examine ');
  if(object.kind==='cliff_metal'){
    if(heldItem==='icicle' && find('put icicle'))return find('put icicle');
    return find('take lump') || (seen && find('touch lump')) || find('examine lump');
  }
  if(object.kind==='mushroom_gate' && object.visualOptions?.gone)return find('examine ');
  if(object.id==='south_bog:log')return seen?find('move log'):find('examine log');
  if(object.kind==='tower_bird_gesture')return actions[0]?.command;
  if(object.kind==='companion_bird'){
    const beakItem=object.visualOptions?.beakItem;
    const gift=isBirdPage(heldItem)||roadGift(state,heldItem)||towerGift(state,heldItem)||wallGift(state,heldItem)||heldItem==='dead_lemming'||(state.chapter==='ranch'&&birdGifts.includes(heldItem)) || ((state.room==='front_deck'||beakItem==='dead_lemming') && ['ruby','credit_card'].includes(heldItem));
    if(gift && ['ranch','desert'].includes(state.chapter) && state.has(heldItem))return 'give '+ITEMS[heldItem].aliases[0]+' to roadrunner';
    if(heldItem==='binoculars')return 'look at roadrunner through binoculars';
    if(isBirdPage(beakItem)||wallGift(state,beakItem)||birdGifts.includes(beakItem)&&state.chapter==='ranch')return 'examine roadrunner';
    if(beakItem)return 'take '+ITEMS[beakItem].aliases[0]+' from roadrunner';
    return 'examine roadrunner';
  }
  if(object.kind==='ranch_snake' && heldItem==='dead_lemming' && state.carrying('dead_lemming'))
    return 'give dead lemming to rattlesnake';
  if(object.kind==='ruby_box_lid')return heldItem==='ruby'?'put ruby on box':null;
  if(object.kind==='tower_ruby' || object.kind==='beak_ruby')return seen?'take ruby':'examine ruby';
  if(object.kind==='shack_door' || object.kind==='sundial_lever')return actions[0]?.command;
  if(object.kind==='paperback' && !object.visualOptions?.onShelf){
    if(heldItem==='slip')return 'put slip in book';
    return seen?find('take '):find('examine ');
  }
  if(object.kind==='slip' && !object.visualOptions?.onShelf)return seen?'take slip':'examine slip';
  if(object.kind==='orbit_membrane'){
    if(heldItem==='spade' && find('pop bubble'))return find('pop bubble');
    return heldItem==='axe'&&state.room==='orbit_satellite'?find('break bubble'):find('examine ');
  }
  if(object.kind==='orbit_return_door')return (seen && find('enter ')) || find('examine ');
  if(['orbit_earth','orbit_stars','orbit_distant_door','orbit_distant_satellite','orbit_attached_hull'].includes(object.kind))
    return find('examine ');
  if(object.kind==='binoculars' && object.physicalHint)return find('take ');
  if(object.kind==='ranch_outside_door')return find('open ')||find('close ');
  if(object.kind==='ranch_window')return (seen && find('look through ')) || actions[0]?.command;
  if(object.kind==='ranch_floor_mark')return actions[0]?.command;
  if(object.kind==='ranch_cold_wall')return find('touch ');
  if(object.kind==='ranch_wall_map')return actions[0]?.command;
  if(object.kind==='cemetery_tomb'){
    if(find('look in crypt'))return 'look in crypt';
    if(heldItem==='spade' && find('open crypt with spade'))return 'open crypt with spade';
    return seen?'open crypt':'examine crypt';
  }
  if(object.kind==='ranch_cupboard'){
    const deposit=heldItem && actions.find(action=>action.itemId===heldItem && action.command.startsWith('put '));
    return deposit?.command||(heldItem && find('put '+heldItem+' in cupboard'))||find('examine ');
  }
  if(object.visualOptions?.onShelf)return find('take ');
  if(object.kind==='ranch_tableware')return find('take ');
  if(object.kind==='ranch_sink')return object.deposit || find('examine ');
  if(object.kind==='ranch_pipes')return pipeCommand(state,heldItem)||(seen&&find('take '))||find('examine ');
  if(state.room==='kitchen'&&['bandage','watch'].includes(object.itemId))return find('take ');
  if(state.room==='nw_room'&&object.itemId==='bandage')return find('take ');
  if(object.kind==='ranch_water_view')return actions[0]?.command;
  if(object.kind==='ranch_yard_view' || object.kind==='ranch_door_writing')return actions[0]?.command;
  if(object.kind==='ranch_view')return actions[0]?.command;
  if(object.kind==='ridge_ground')return actions[0]?.command;
  if(object.kind==='waterfall_spray')return actions[0].command;
  if(object.kind==='cottage_threshold')return find('enter ');
  if(object.kind==='cottage_door')return find('close ') || (seen && find('open ')) || find('examine ');
  if(object.kind==='garden_refuse'){
    if(heldItem==='garlic' && state.has('garlic'))return 'put garlic on pile';
    return seen?'search refuse':'examine refuse';
  }
  if(object.itemId==='garlic' && object.visualOptions?.onPile)return 'take garlic';
  if(object.kind==='ug_cauldron'||object.kind==='cauldron_rim'){
    if(heldItem==='skink' && state.has('skink'))return 'put skink in cauldron';
    if(heldItem==='coconut' && state.has('coconut') && state.hasFlag('pacific_coconut_retrieved'))
      return state.hasFlag('coconut_cracked')?'pour milk into cauldron':'pour coconut into cauldron';
    if(heldItem==='garlic' && state.has('garlic'))return 'put garlic in cauldron';
    if(heldItem==='honey' && state.has('honey'))return 'put honey in cauldron';
    return seen||object.kind==='cauldron_rim'?'look in cauldron':'examine cauldron';
  }
  if(object.kind==='cauldron_steam')return 'examine steam';
  if(object.kind==='cottage_tome')return seen?find('read '):find('examine ');
  if(object.kind==='cottage_tome_leaf'||object.kind==='cottage_pedestal')return actions[0]?.command;
  if(object.kind==='tundra_herd'||object.kind==='tundra_fissure')return actions[0]?.command;
  if(object.kind==='tundra_lemming' && object.visual!==false)return find('take ');
  if(object.kind==='cottage_cage'){
    if(heldItem==='skink' && state.has('skink'))return 'put skink in cage';
    if(heldItem==='dead_lemming' && state.has('dead_lemming'))return 'put dead lemming in cage';
    return find('put lemming ')||find('close cage')||(seen && find('take '))||find('examine ');
  }
  if(object.kind==='cottage_cage_door')return find('open ')||find('close ');
  if(object.kind==='completion_herbs'||object.kind==='completion_thyme')return (seen && find('take '))||find('examine ');
  if(object.id==='herb_garden:mushroom')return (seen && find('enter white door'))||find('examine ')||find('look');
  if(object.kind==='cliff_icicles'){
    const strike=heldItem==='umbrella'?find('hit icicles with umbrella'):heldItem && find('throw '+heldItem+' at icicles');
    return strike || find('examine ');
  }
  if(object.itemId==='icicle')return seen ? find('take ') : find('examine ');
  if(object.kind==='cliff_stone_steps')return seen ? actions[1].command : find('examine ');
  if(object.kind==='ug_bones')return seen ? 'search bones' : 'examine bones';
  if(object.itemId==='key_barrow' && !object.visualOptions?.onShelf)return seen ? find('take ') : find('examine ');
  if(object.kind==='water_edge')return find('enter water');
  if(object.kind==='pacific_gate')return seen?find('in'):find('examine ');
  if(object.kind==='tundra_gate')return seen?find('in'):find('look');
  if (object.kind === 'islet_gate') return (seen||object.revealed) ? find('enter door') : find('examine ') || find('look');
  if (object.kind === 'islet_ferry' || object.kind === 'islet_oarsman') {
    const offering = heldItem && actions.find(action => action.itemId === heldItem && action.command.startsWith('give '));
    if (offering) return offering.command;
    if (find('exit dory')) return 'exit dory';
    if (object.alternate?.id==='shore:inspect')return find('enter dory');
    const observe = find('examine ') || find('look');
    return seen ? find('enter dory') || find('in') || find('out') || find('wait') || observe : observe;
  }
  if (object.kind==='sandbar_water' || object.kind==='completion_river') return (seen && find('wait')) || find('examine ');
  if (object.kind==='sandbar_sand' || object.kind==='islet_crown') return find('examine ');
  if(object.kind==='pacific_box')return seen?find('open box')||find('look'):find('look');
  if(['pacific_switch','pacific_button'].includes(object.kind))return find('push ')||find('look');
  // Doorways are navigation: carrying a prop must not lock the player inside.
  // A forced room recap here used to spend the last breath of the film.
  if(object.id==='waterfall:mushroom'&&object.visualOptions?.open&&state.hasFlag('giant_bubble_wrapped'))
    return actions.find(a=>a.command==='in')?.command;
  if(object.kind==='mushroom_gate')return seen
    ? actions.find(a=>a.command==='in')?.command||find('look') : find('look');
  if(object.kind==='japan_door')return seen?find('enter door')||find('look'):find('look');
  if(object.id==='vertex:hole')return (heldItem==='gnomon' && find('put gnomon in hole')) || find('examine hole');
  if(object.id==='vertex:dial-gnomon')return seen?find('take gnomon'):find('examine gnomon');
  if(object.id==='vertex:fixed-gnomon')return (seen && find('unscrew gnomon')) || find('examine shadow') || find('examine gnomon');
  if(object.kind==='river_sun')return find('examine sun');
  if(object.kind==='islet_shadow')return find('examine shadow');
  if(object.kind==='ring' && state.room==='vertex')return seen ? find('turn ') : find('examine ');
  if(object.kind==='passage')return actions.find(a=>['n','ne','e','se','s','sw','w','nw','in','out','u','d','enter white door'].includes(a.command))?.command||null;
  if(object.kind==='japan_children')return find('wait');
  if(object.kind==='stairs')return find('u')||find('d')||find('look');
  // At the lake's last instant the open doorway is still a usable exit.
  // A first F at its threshold must not spend that instant inspecting it.
  if(object.id==='long_water:door')
    return seen || state.counters?.long_water_phase>=5 ? find('enter water') : find('examine door');
  if(object.id==='wading:door' && state.counters?.long_water_phase===6)return find('enter door');
  if(object.kind==='door'){
    const traverse = seen && (find('enter door') || find('s'));
    return traverse || find('examine ') || find('look');
  }
  if(object.kind==='ug_barrow_door'){
    if(heldItem==='key_barrow' && find('put key'))return find('put key');
    return seen?find('open door'):find('examine ');
  }
  if(object.kind==='ug_hole')return (heldItem==='key_barrow' && find('put key')) || find('examine ');
  if(object.kind==='barrow_fitted_key')return seen ? find('turn key') : find('examine ');
  if(object.kind==='barrow_slope')return seen ? 'd' : find('examine ');
  if(object.kind==='ossuary_opening')return (heldItem && find('put '+heldItem+' in opening')) || (seen ? 's' : find('examine '));
  if(state.chapter==='prologue' && !heldItem){
    if(object.id==='broad_walk:ruby')return find('take ruby');
    if(state.room==='long_water' && object.id?.startsWith('item:') && find('take '))return find('take ');
    if(object.id?.startsWith('item:') && !['gnomon','paper_bird'].includes(object.itemId) && find('take '))return find('take ');
    // A cart in transit has no inspection text. Don't substitute a room recap.
    if(object.kind==='pram' && !find('examine '))return find('exit pram')||find('open pram')||find('enter pram')||find('push pram')||find('look');
    if(object.id==='lancaster_gate:umbrella-tree' && seen)return find('take ');
  }
  if(heldItem){
    if(object.kind==='japan_girl') {
      if(heldItem==='umbrella')return find('give umbrella');
      if(heldItem==='paper_bird'&&state.hasFlag('bird_unfolded'))return find('give paper');
    }
    if(heldItem==='coin'&&object.kind==='woman'&&state.room==='broad_walk')return find('buy ');
    if(heldItem==='bag'&&['birds','pigeons'].includes(object.kind))return find('feed ');
    if(heldItem==='ball'&&['tree','umbrella','umbrella_tree'].includes(object.kind))return find('throw ball');
    if(heldItem==='umbrella'&&object.kind==='pram'&&state.hasFlag('in_pram'))return 'open umbrella';
    return null;
  }
  if(seen){
    if(object.kind==='ring')return find('turn ')||find('examine ');
    if(object.kind==='pram')return find('exit pram')||find('open pram')||find('enter pram')||find('push pram')||find('look');
    if(object.kind==='woman'&&state.room==='lancaster_gate')return find('help ')||find('wait');
    if(object.itemId&&!ITEMS[object.itemId]?.fixed)return find('unscrew ')||find('take ')||find('get ')||find('pick ')||find('examine ');
  }
  return find('examine ')||find('read ')||find('look')||find('wait')||'look';
}
export function resolveHeldSelf(id,state) {
  if(!id||!state.has(id))return null;
  if(canDonShroud(state,id))return 'wear shroud';
  if(id==='paperback')return 'read book';
  if(id==='gnomon'&&canReadBolt(state))return 'examine bolt';
  if(id==='axe'&&state.room==='orbit_satellite')return 'break bubble with axe';
  if(id==='spade' && state.room==='orbit_space' && state.hasFlag('orbit_film_frozen'))return 'pop bubble with spade';
  if(id==='lantern' && state.has('lantern'))return lanternSwitchCommand(state);
  if(id==='paper_bird'&&canUnfoldInJapan(state))return 'open paper bird';
  if(id==='paper_bird'&&state.room==='round_pond')return state.hasFlag('bird_unfolded')?'read paper bird':'open paper bird';
  if(id==='paper_bird'&&state.room==='playground')return state.hasFlag('japan_air_landed')?'examine paper bird':'ride bird';
  if(id==='umbrella'&&['japan_thin_air','moor'].includes(state.room))return state.hasFlag('umbrella_open')?'close umbrella':'open umbrella';
  if(id==='umbrella'&&['lancaster_gate','lancaster_walk'].includes(state.room))return 'open umbrella';
  return `examine ${ITEMS[id]?.aliases?.[0]||id}`;
}
