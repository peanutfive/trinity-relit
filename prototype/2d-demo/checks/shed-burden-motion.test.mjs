import test from 'node:test';
import assert from 'node:assert/strict';
import {keyJourney,sampleKeyJourney} from '../shed-key-motion.js';
import {steelKey} from '../shed-key.js';

const room='tower_roadside_shed';
function snapshots(id,dropX){
  const bird=(x,y,beakItem)=>({kind:'companion_bird',x,y,visualOptions:{beakItem}});
  const before={room,flags:[],visual:{effects:true,hotspots:[bird(315,155,id)]}};
  const after={room,flags:['shelter_key_delivered'],visual:{effects:true,hotspots:[
    bird(330,161),{itemId:steelKey,x:354,y:161},
    {itemId:id,x:370,y:171,drawAt:[dropX,158]},
  ]}};
  return {before,after};
}
function copies(frame,id){
  return Number(frame.bird?.beakItem===id)+
    frame.props.filter(p=>p.itemId===id).length+Number(!frame.hiddenItems.includes(id));
}
for(const [id,x] of [['bandage',389],['ruby',299],['credit_card',319]]){
  test(id+'：先在实物脚点放下，再空喙进棚，最后带出钥匙',()=>{
    const {before,after}=snapshots(id,x),m=keyJourney(before,after);
    const start=sampleKeyJourney(m,0);
    assert.equal(start.bird.x,315);assert.equal(start.bird.beakItem,id);
    const phases=[];
    let previous,lastDrop;
    for(let n=0;n<=600;n++){
      const fraction=n/600,frame=sampleKeyJourney(m,m.duration*fraction);
      assert.equal(copies(frame,id),1);
      assert.equal(copies(frame,steelKey),fraction>=.62?1:0);
      const dropped=frame.props.find(p=>p.itemId===id);
      const phase=frame.bird?.beakItem===id?'bill':dropped?'fall':
        !frame.bird?'inside':frame.bird.beakItem===steelKey?'return':'empty';
      if(phases.at(-1)!==phase)phases.push(phase);
      if(dropped)lastDrop=dropped;
      if(fraction>=.4&&fraction<.62)assert.equal(frame.bird,null);
      if(previous?.bird&&frame.bird){
        assert.ok(Math.hypot(previous.bird.x-frame.bird.x,previous.bird.y-frame.bird.y)<4,
          '放下、起跑或回到地面时不能跳位');
      }
      previous=frame;
    }
    assert.deepEqual(phases,['bill','fall','empty','inside','return','empty']);
    assert.equal(lastDrop.x,x);assert.ok(Math.abs(lastDrop.y-158)<.4);
    assert.equal(previous.bird.x,m.end.x);assert.equal(previous.bird.y,m.end.y);
    assert.deepEqual(previous.hiddenItems,[]);
    assert.deepEqual(sampleKeyJourney(m,Infinity),previous);
    assert.equal(keyJourney(after,after),null);
  });
}

test('减少动态效果时不播放，缺少旧物的地面位置时也不编造掉落点',()=>{
  const {before,after}=snapshots('bandage',350);
  assert.equal(keyJourney(before,{...after,visual:{...after.visual,effects:false}}),null);
  const empty=snapshots(null,350).before;
  assert.equal(keyJourney(empty,after).duration,5.8);
  after.visual.hotspots.pop();
  assert.equal(keyJourney(before,after),null);
});
