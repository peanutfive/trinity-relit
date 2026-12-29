import assert from 'node:assert/strict';

const shed='tower_roadside_shed',go='#shed-continue',enter='#shed-enter-shelter';
export async function playShedChoice({page,touch,entry,late,load,checkpoint,point,until,state,tick,shot,records,click,drain,finishEnding}){
  const next=()=>touch?click('#next'):page.keyboard.press('f');
  function check(s,before,delta=0){
    assert.equal(s.room,shed);assert.equal(s.turns,before.turns+delta);
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,before.desertClock.seconds+delta*15);
  }
  async function choose(id){
    if(touch)return click(id);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(id+':focus').isVisible())return next();
    }
    assert.fail(id);
  }
  async function visibleDialogue(count){
    const buttons=await page.locator('#choices button, #next').evaluateAll(nodes=>nodes.map(node=>{
      const {left,top,width,height}=node.getBoundingClientRect();
      return document.elementFromPoint(left+width/2,top+height/2)===node;
    }));
    assert.equal(buttons.length,count+1);
    assert.ok(buttons.every(Boolean),'选项和继续按钮均可点击');
    const {player}=await state();
    const canvas=await page.locator('canvas').boundingBox(),panel=await page.locator('#dialogue').boundingBox();
    const feet=canvas.y+player.y*canvas.height/288;
    assert.ok(feet<panel.y||feet-36*canvas.height/288>panel.y+panel.height,'对白遮住主角');
    const skip=await page.locator('#skip-event').boundingBox();
    if(skip){
      const number=await page.locator('#page').boundingBox();
      const gap=Math.max(skip.x-number.x-number.width,number.y-skip.y-skip.height,skip.y-number.y-number.height);
      assert.ok(gap>0,'跳过按钮覆盖页码');
      records.push({skipGap:gap,page:number,skip});
    }
  }
  async function shelter(){
    const before=await state();
    await point(404,120);
    let seen=await until(s=>s.mode==='dialogue'&&s.lastCommand==='examine shelter','看掩体');
    check(seen,before,1);
    while(seen.dialogue.page<seen.dialogue.total){await next();seen=await state();}
    assert.ok(await page.locator(enter).isVisible());
    await visibleDialogue(4);
    await shot('shelter-'+seen.turns);
    await choose(enter);
    return seen;
  }
  async function approach(command,label){
    const dir=command.split(' ').at(-1);
    await point(...(dir==='s'?[245,231]:[402,166]));
    const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'靠近 '+dir);
    await shot(label+'-marker');
    const m=near.routeMarker,x=m.left+m.width/2,y=m.top+m.height/2;
    if(command===dir){
      if(!touch&&dir==='s'){
        await page.keyboard.down('s');
        try{
          await until(s=>s.mode==='dialogue','持续向南走');
          await page.keyboard.down('s');await tick(600);
        }finally{await page.keyboard.up('s');}
      }else await point(x,y);
    }else if(touch){
      const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
        await page.waitForTimeout(640);
        assert.equal((await state()).mode,'exploring');
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await cdp.detach();}
    }else{
      await page.keyboard.down('Shift');
      try{await point(x,y);}finally{await page.keyboard.up('Shift');}
    }
    return near;
  }
  async function hints(yes){
    assert.equal(await page.locator(go).innerText(),!touch&&yes?'继续前进 F':'继续前进');
    assert.equal(await page.locator('#next').innerText(),touch||yes?'留在棚后':'留在棚后 F');
    assert.equal(await page.locator(go+':focus').isVisible(),yes);
  }
  for(const [source,turn,score,commands] of [[entry,240,30,['s','run ne','enter shelter']],[late,286,31,['ne','run s','enter shelter']]]){
    for(const command of commands)for(const yes of [false,true]){
      const saved=await load(source);
      assert.equal(saved.room,shed);assert.equal(saved.turns,turn);assert.equal(saved.score,score);
      const active=command==='enter shelter',name=turn+'-'+command.replace(' ','-')+(yes?'-go':'-stay');
      await tick(600);
      const before=active?await shelter():await approach(command,name);
      await until(s=>s.mode==='dialogue','询问 '+command);await tick(830);
      const ask=await state();
      check(ask,before);assert.equal(ask.mode,'dialogue');assert.match(ask.dialogue.text,/你还要继续吗/);
      assert.match(ask.dialogue.text,command.endsWith('s')?/往南走.*望远镜/:/走向掩体.*步枪/);
      assert.equal(ask.dialogue.text.includes('壕沟'),turn===286);
      await shot(name+'-question');await hints(false);await visibleDialogue(1);
      if(yes){
        if(touch)await click(go);
        else{
          await page.keyboard.press(active?'ArrowUp':'ArrowLeft');await hints(true);
          await shot(name+'-focused');await next();
        }
      }else{
        if(!touch&&active){
          await page.keyboard.press('ArrowLeft');await hints(true);
          await page.keyboard.press('ArrowRight');await hints(false);
        }
        await next();
      }
      await until(s=>s.lastCommand===(yes?'yes':'no')&&(s.dead||s.dialogue?.text!==ask.dialogue.text),'回答 '+name);
      await shot(name+'-answer');
      await visibleDialogue(0);
      const {s,lines}=await drain();
      records.push({command,yes,question:ask.dialogue.text,lines,turns:[before.turns,s.turns],score:s.score,mode:s.mode});
      if(!yes){
        assert.equal(s.mode,'exploring');check(s,before,active?1:0);
        assert.match(lines.join(''),/明智/);
        assert.ok(!s.dead);assert.ok(!await page.locator(go).isVisible());
        if(active)await checkpoint(name);
        continue;
      }
      assert.equal(s.mode,'ending');assert.ok(s.dead);
      assert.equal(s.turns,before.turns);assert.equal(s.score,score);
      assert.ok(s.flags.includes('shed_terminal_river'));
      assert.match(lines.join(''),command.startsWith('run ')?/跑了出去/:/走了出去/);
      assert.match(lines.join(''),turn===240?/吉普车/:/壕沟/);
      await finishEnding(s,before,name);
      const restored=await state();check(restored,before);
      assert.equal(restored.mode,'exploring');assert.ok(!await page.locator(go).isVisible());
      await shot(name+'-back');
    }
  }
}
