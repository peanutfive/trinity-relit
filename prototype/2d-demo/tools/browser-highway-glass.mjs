import assert from 'node:assert/strict';

const room='tower_south_highway';
const sights={
  tower:[[156,99],18,/探照灯仍照在塔身上/,/灰色的手指/],
  road:[[146,230],63,/南北公路/,/向北通往高塔/],
  mountains:[[385,96],10,/远山/,/东方的地平线/],
};

export async function playHighwayGlass({page,touch,entry,load,checkpoint,point,until,state,shot,records,
  click,press,perform,menu,watch}){
  const start=await load(entry);
  assert.equal(start.turns,282);assert.equal(start.room,room);
  async function aim(target,bare=false){
    if(!bare){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'望远镜',exact:true}));
    }
    const before=await state(),o=before.objects.find(obj=>obj.id===room+':'+target);
    const [hit,code,detail,unaided]=sights[target];
    const command=bare?'examine '+target:'look at '+target+' through binoculars';
    const turn=before.turns+1,name=(bare?'bare-':'')+target+'-'+turn;
    assert.equal(o.actions[0].command,command);
    let flareLayout;
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        if(before.nearby!==o.label){
          // The road lies under its own interaction point. Approach the edge on foot.
          await point(target==='road'?175:o.x,o.y);
          await until(v=>!v.navigation.path.length,'走近'+o.label);
          if(target==='road'){
            await page.keyboard.down('a');
            try{await until(v=>v.nearby===o.label,'沿路走近');}finally{await page.keyboard.up('a');}
          }
        }
        const near=await state();
        assert.equal(near.nearby,o.label);assert.equal(near.turns,before.turns);
        records.push({target,turn:near.turns,approach:near.player});
        await page.keyboard.press('f');
      }
      if(!bare){
        await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&
          v.narrative.elapsed>=1.05,'举镜 '+target);
        assert.ok(!await page.locator('.location').isVisible());
        assert.ok(!await page.locator('#hand-kit').isVisible());
        await shot(name);
        if(turn===286)flareLayout=page.waitForFunction(()=>{
          const v=JSON.parse(window.render_game_to_text());
          if(v.desertFlare!==3||!v.desertFlareDrawn)return false;
          const c=document.querySelector('canvas').getBoundingClientRect();
          const d=document.querySelector('#dialogue').getBoundingClientRect();
          return {bird:v.objects.find(o=>o.kind==='companion_bird'),player:v.player,
            left:(d.left-c.left)*480/c.width,right:(d.right-c.left)*480/c.width,top:(d.top-c.top)*288/c.height};
        }).then(handle=>handle.jsonValue());
      }
    },{to:room,delta:1});
    assert.equal(s.score,38);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,19740+(turn-286)*15);
    const text=lines.join('');
    assert.equal(text.includes('调好焦距'),!bare&&turn!==284);
    assert.match(text,bare?unaided:detail);
    if(bare)return;
    if(flareLayout){
      const view=await flareLayout;
      records.push({flareLayout:view});
      for(const p of [view.player,view.bird])
        assert.ok(p.y+4<view.top||p.x+14<view.left||p.x-14>view.right,'照明弹对白未避开人物或走鹃');
    }
    assert.equal(text.match(/第三道亮光/g)?.length??0,turn===286?1:0);
    const saved=await checkpoint(name);
    for(const id of ['binoculars','key_padlock'])assert.equal(saved.itemLoc[id],'inventory');
    assert.equal(saved.counters.binoculars_shore_target,code);
    assert.equal(saved.counters.desert_flare_count,turn<286?2:3);
    records.push({target,turn,code,flare:saved.counters.desert_flare_count});
  }
  for(const target of ['tower','tower','road','mountains','tower'])await aim(target);
  await watch(19755);
  await load(entry);
  for(const target of Object.keys(sights))await aim(target,true);
}
