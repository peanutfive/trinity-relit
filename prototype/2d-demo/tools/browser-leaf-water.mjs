import assert from 'node:assert/strict';

const spots={paperback:[279,111],slip:[318,185]};
const flags=['paperback_open','paperback_bookmark_scored','bookmark_poem_read','bookmark_diagram_read'];

export function checkWaterLeaves(s,{folded,tower},book,card){
  assert.equal(s.itemLoc.paperback,book);
  assert.equal(s.itemLoc.slip,folded?'paperback':card);
  assert.equal(s.counters.bookmark_printing,tower.counters.bookmark_printing,'书签图底短串改变');
  for(const flag of flags)assert.equal(s.flags.includes(flag),tower.flags.includes(flag),flag);
}

export async function trySingleLeaves(ctx,leaves,checkpoint,depth){
  const {state,point,load,saved,shot}=ctx;
  const down=await saved();
  checkWaterLeaves(down,leaves,'underwater','underwater');
  const objects=(await state()).objects;
  for(const [id,xy] of Object.entries(spots)){
    const target=objects.find(o=>o.itemId===id);
    if(id==='slip'&&leaves.folded){
      assert.equal(target,undefined,'合书里的夹页不能单独出现在水底');
      continue;
    }
    assert.ok(target,id);
    assert.deepEqual([target.x,target.y],xy);
    const command=id==='slip'?'take slip':'take book';
    await depth(command,'underwater',()=>point(xy[0],xy[1]-3));
    const picked=await saved();
    assert.equal(picked.score,down.score);
    checkWaterLeaves(picked,leaves,id==='paperback'?'inventory':'underwater',id==='slip'?'inventory':'underwater');
    assert.equal(picked.itemLoc.binoculars,'underwater');
    assert.equal(picked.counters.reservoir_breath,2);
    await shot('picked-'+id);
    // Each direct pickup and the final group pickup start with the same breath.
    await load(checkpoint,{birdVisible:false});
    const restored=await saved();
    assert.equal(restored.turns,down.turns);
    checkWaterLeaves(restored,leaves,'underwater','underwater');
  }
}
