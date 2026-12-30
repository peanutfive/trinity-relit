import {ferryView} from './ferry-state.js';
import {cemeteryView} from './cemetery-state.js';
import {isletDoorView,vertexShadowView} from './islet-shadow.js';

// Equipping a garment and putting it on are distinct actions. The shore
// shortcut is available before boarding, never while paying the oarsman.
export function canDonShroud(s,held){
  return held==='shroud' && s.room==='the_river' && s.itemLoc?.shroud==='inventory' &&
    !ferryView(s).onboard && !ferryView(s).fixedBerth;
}

export function ferryClue(s,observed,returnAvailable=false){
  const onward=s.flipped?'往西':'往东';
  if(s.room==='cemetery'){
    const tomb=cemeteryView(s);
    if(!tomb.open || !tomb.inspected)return;
    if(tomb.coinSeen)return '那点冷光还在唇间。';
    if(tomb.coinInMouth)return tomb.bandageOnBody?
      '布带紧紧勒住下颌。为什么要把嘴绑起来？':'下颌松了下来。换个角度，看看微张的嘴。';
    if(s.has('silver_coin'))return '石阶通往瀑布。顺着水声'+onward+'，过沼泽，楼梯脚下有条小路通向河岸。';
  }
  if(s.has('silver_coin') && s.hasFlag('herb_door_spent')){
    if(s.room==='waterfall')return '水从瀑布下流入林中。'+onward+'穿过沼泽，就能回到楼梯脚下。';
    if(s.room==='south_bog')return onward+'是楼梯脚下。高处能看见河面，低处的小路能通到岸边。';
    if(s.room==='bottom_of_stairs' && !isletDoorView(s).aligned)
      return (s.flipped?'西南':'东南')+'边有桨声。船过得去，河心小岛上却未必有路。到高处看看长影落在哪儿。';
  }
  if(!['the_river','sand_bar','islet'].includes(s.room))return;
  const boat=ferryView(s);
  if(boat.fixedBerth)return;
  if(s.room==='the_river'){
    if(boat.onboard)return '船夫伸着手，指骨一下一下地敲着船舷。刚才的乘客递了什么给他？';
    if(!boat.visible || boat.phase===5)return '船又离岸了。雾里还有桨声，河边的水纹一圈圈荡开。';
    if(!s.wearing('shroud'))return s.has('shroud')?
      '船夫打量的是你身上的衣服。带在包里的那块灰布，能让你看起来像其他乘客吗？':
      '雾里的人影都披着灰布。你在墓地见过这样的布料吗？';
    if(!s.has('silver_coin'))return '船夫朝乘客摊开手掌。再想想墓地里那条绑住下颌的布带。';
    if(!isletDoorView(s).aligned)return '雾后还有一座岛。楼梯顶端的影子落在岛上了吗？';
    return boat.docked?'船舷已经挨着河岸。船夫的手还伸在船里。':'雾里的船影正慢慢变大，留意它什么时候挨上岸。';
  }
  if(s.room==='sand_bar')return '船夫不肯载人回头。朝南看，沙地在雾里渐渐变宽。';
  if(isletDoorView(s).open)return '长影尽头，巨菌的柄上露出一个窄窄的门洞。';
  if(isletDoorView(s).near){
    const {leverUp,phase}=vertexShadowView(s);
    if(!leverUp)return '影尖停在沙地上，离菌柄还差一截。';
    return phase<5?'影尖正沿着沙地向菌柄靠近。':'影尖已经越过菌柄，正向南移去。';
  }
  if(vertexShadowView(s).leverUp){
    if(s.hasFlag('twin_suns_seen'))return '水面上的光换了一边。太阳又开始走了，那道长影呢？';
    return '雾里的长影还在移动。站在岛上，能看见它的尽头吗？';
  }
  if(returnAvailable && observed.has('islet:gate'))
    return '这里没有影尖。探索进度里可以回到登船前，再到楼梯顶端看看。';
  return '看看菌柄，再想想登船前的影尖落在哪里。';
}
