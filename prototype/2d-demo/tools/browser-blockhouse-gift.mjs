import assert from 'node:assert/strict';

const bunker='desert_blockhouse',beak='roadrunner_beak';
const gifts={ruby:'红宝石',bandage:'绷带'};
const targets={dog:{hit:[158,161],feet:[175,165]},roadrunner:{hit:[153,146],feet:[169,183]}};
export async function playBlockhouseGift({page,touch,entry,load,point,until,state,tick,shot,records,
  finishEnding,menu,click,checkpoint}){
  async function approach([x,y],name){
    await point(x,222);
    await until(s=>!s.navigation.path.length,'走到观察点前');
    for(let i=0;i<45;i++){
      const s=await state(),dx=x-s.player.x,dy=y-s.player.y;
      assert.equal(s.mode,'exploring');assert.equal(s.turns,250);
      if(Math.hypot(dx,dy)<=3){await shot(name+'-near');return;}
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await tick(Math.abs(dx)+Math.abs(dy)>8?42:14);}finally{await page.keyboard.up(key);}
    }
    assert.fail('到不了 '+name);
  }
  async function hold(item){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const button=page.getByRole('button',{name:gifts[item],exact:true});
    if(touch)await button.tap();else await button.click();
    assert.equal((await state()).heldItem,item);
  }
  // Check the painted wing frame as well as the held item in the save.
  async function checkRuby(name,item,receiver){
    const pixels=await page.locator('canvas').evaluate(canvas=>{
      const c=canvas.getContext('2d'),scale=canvas.width/480;
      function ruby(x,y,w,h){
        const rgba=c.getImageData(x*scale,y*scale,w*scale,h*scale).data;
        let red=0;
        for(let i=0;i<rgba.length;i+=4){
          if(rgba[i]>110&&rgba[i]>3*rgba[i+1]&&rgba[i]>1.55*rgba[i+2])red++;
        }
        return red;
      }
      return {bill:ruby(140,128,12,19),ground:ruby(160,161,6,7)};
    });
    records.push({name,...pixels});
    assert.equal(pixels.bill>0,item==='ruby'&&receiver==='roadrunner',name+' 鸟喙处红宝石');
    assert.equal(pixels.ground>0,item==='ruby'&&receiver==='dog',name+' 地面红宝石');
  }
  for(const [receiver,{hit,feet}] of Object.entries(targets))for(const item of Object.keys(gifts)){
    const saved=await load(entry);
    assert.equal(saved.room,bunker);assert.equal(saved.turns,250);
    assert.equal(saved.itemLoc[item],'inventory');
    await tick(540);
    const name=receiver+'-'+item,command='give '+item+' to '+receiver;
    const before=await state();
    await hold(item);
    if(touch)await point(...hit);
    else{await approach(feet,name);await page.keyboard.press('f');}
    let s=await until(s=>s.mode==='dialogue',command);
    assert.equal(s.lastCommand,command);
    const position=s.player,lines=[];
    const bird=s.objects.filter(o=>o.kind==='companion_bird');
    assert.equal(bird.length,1);
    const carrying=bird[0].visualOptions.beakItem;
    const floor=s.objects.filter(o=>o.itemId===item);
    const location=carrying===item?beak:floor.length?bunker:null;
    assert.deepEqual(s.inventory,before.inventory.filter(id=>id!==item));
    const elapsed=async()=>Math.round(1000*((await state()).player.animation.time-position.animation.time));
    const at=async(ms,label)=>{
      await tick(Math.max(0,ms-await elapsed()));
      const time=await elapsed();await shot(name+'-'+label);return time;
    };
    const reach=await at(440,'offer'),close=await at(1300,'close');
    records.push({name,command,hit,position,reach,close,location,drawAt:floor[0]?.drawAt,carrying,lines});
    assert.equal(location,receiver==='dog'?bunker:beak);
    assert.equal(floor.length,receiver==='dog'?1:0);
    if(receiver==='dog')assert.deepEqual(floor[0].drawAt,[162,166]);
    for(let i=0;i<90&&s.mode==='dialogue';i++){
      const {text,page:number}=s.dialogue;
      if(!lines[number-1]){
        lines.push(text);
        if(text.includes('掀起')){
          await tick(330);await shot(name+'-awake');
          await checkRuby(name+'-awake',item,receiver);
          await tick(1500);await shot(name+'-sweep');
          await checkRuby(name+'-sweep',item,receiver);
        }
      }
      if(s.narrative.busy)await tick(140);
      else if(touch)await click('#next');
      else await page.keyboard.press('f');
      s=await until(()=>true,name);
    }
    assert.ok(lines[0].includes(gifts[item]));assert.match(lines[0],receiver==='dog'?/鼻/:/走鹃/);
    assert.match(lines.slice(1).join(''),/栖在头顶的鸟.*站住/s);
    assert.doesNotMatch(lines.join(''),/咔嚓|哈欠/);
    assert.equal(s.mode,'ending');assert.ok(s.flags.includes('blockhouse_terminal_river'));
    assert.equal(s.turns,250);assert.equal(s.score,before.score);
    await finishEnding(s,before,name);
    const back=await state();
    assert.deepEqual(back.inventory,before.inventory);assert.deepEqual(back.roadrunner,before.roadrunner);
    assert.equal(back.score,before.score);
    const data=await checkpoint(name+'-restored');
    for(const id of Object.keys(gifts))assert.equal(data.itemLoc[id],'inventory');
    await shot(name+'-restored');
  }
}
