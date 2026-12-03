import test from 'node:test';
import assert from 'node:assert/strict';
import {activeSceneLayout} from '../scene-manifest.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {findPath} from '../world.js';
import {coconutView} from '../coconut-story.js';
import {coconutMilkHotspot,drawGroundCoconut,drawHeldCoconut,coconutHandPoint,
  COCONUT_SHATTER_SECONDS,drawShatteredCoconut} from '../coconut-presentation.js';

function stateAt(room,loc,remaining,extra=[]){
  return {room,chapter:room==='west_beach'?'pacific':'wabe',itemLoc:{coconut:loc},
    counters:{coconut_milk_remaining:remaining},
    flags:['pacific_coconut_retrieved','mesa_scaffold_crossed','coconut_cracked',...extra],
    hasFlag(k){return this.flags.includes(k);}};
}
function shellAt(room,x,y){
  return {id:room+':item:coconut',kind:'coconut',itemId:'coconut',x,y,radius:18,
    pointerShape:{kind:'ellipse',x,y:y-4,rx:9,ry:7,priority:3},actions:[{command:'examine coconut'}]};
}
function recorder(){
  const calls=[];
  const canvas=new Proxy({globalAlpha:1},{
    get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args]),
  });
  return {canvas,calls};
}
test('西岸和台地按当前落壳位置分别查看椰壳和品尝椰奶',()=>{
  for(const [room,x,y] of [['west_beach',248,148],['wabe_mesa',237,128]]){
    const s=stateAt(room,room,1),floor=activeSceneLayout(room,s),shell=shellAt(room,x,y);
    const milk=coconutMilkHotspot(s,shell,coconutView(s),floor);
    assert.ok(milk);
    assert.deepEqual(milk.visualOptions.source,{x,y});
    assert.ok(findPath(floor,shell,milk).length);
    const objects=[shell,milk];
    assert.equal(pointerTarget(objects,shell.pointerShape),shell);
    assert.equal(pointerTarget(objects,milk.pointerShape),milk);
    assert.equal(nearbyTarget(objects,{x:milk.x,y:milk.y,face:'up'}),milk);
    assert.equal(milk.actions[0].command,'drink milk');
    for(const [loc,remaining,flags] of [[room,0,[]],['inventory',1,[]],['other',1,[]],[room,1,['coconut_shattered']]]){
      const gone=stateAt(room,loc,remaining,flags);
      assert.equal(coconutMilkHotspot(gone,shell,coconutView(gone),floor),null);
    }
  }
});
test('喝干以后裂缝保留，地上与手中只绘各自真实物位',()=>{
  const room='wabe_mesa',shell=shellAt(room,237,128);
  const player={x:231,y:127,face:'left'};
  assert.ok(coconutHandPoint(player).x<player.x);
  for(const loc of [room,'inventory','destroyed']){
    const s=stateAt(room,loc,0,loc==='destroyed'?['coconut_shattered']:[]);
    const view=coconutView(s),ground=recorder(),hand=recorder();
    drawGroundCoconut(ground.canvas,shell,view,.2,()=>({}));
    drawHeldCoconut(hand.canvas,player,view,.2,()=>({}));
    const painted=c=>c.calls.some(([op])=>op==='drawImage');
    assert.equal(painted(ground),loc===room);
    assert.equal(painted(hand),loc==='inventory');
    if(loc===room)assert.ok(ground.calls.some(([op])=>op==='stroke'));
  }
});
test('碎壳和飞溅仅在敲碎时的短动画出现',()=>{
  const p={x:211,y:171},wet=recorder(),dry=recorder();
  assert.ok(drawShatteredCoconut(wet.canvas,.2,p,true));
  assert.ok(drawShatteredCoconut(dry.canvas,.2,p,false));
  assert.ok(wet.calls.length>dry.calls.length);
  for(const age of [-1,COCONUT_SHATTER_SECONDS,Infinity]){
    const out=recorder();
    assert.equal(drawShatteredCoconut(out.canvas,age,p,true),false);
    assert.equal(out.calls.length,0);
  }
});
