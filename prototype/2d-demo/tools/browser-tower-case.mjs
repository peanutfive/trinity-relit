import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const room='base_of_tower',ruby='ruby',lid='tower_ruby_box',hand='inventory';
const box=[[173,183],[175,168]],gem=[[214,180],[190,159]];
export async function playTowerCase({start,save,state,page,device,action,inspect,clear,click,point,
  shot,records,watch,menu,tick,until,drain}){
  async function resume(){
    const origin=await start('t266-final','early-tower',room,'windmill');
    assert.equal(origin.turns,318);assert.equal(origin.score,36);
    assert.equal(origin.counters.desert_flare_count,2);
    records.push({loaded:'t266-final/'+device+'-early-tower.json',turns:origin.turns});
    await check(lid,36);await watch();
  }
  async function check(where,score){
    const s=await state();
    assert.ok(s.roadrunner.visible&&!s.roadrunner.rubyInBeak&&!s.dead);
    assert.equal(s.score,score);
    assert.equal(s.roadrunner.rubyOnBox,where===lid);
    assert.equal(s.inventory.includes(ruby),where===hand);
    const items=s.objects.filter(o=>o.itemId===ruby);
    assert.equal(items.length,Number(where===lid));
    if(items.length)assert.deepEqual(items[0].drawAt,[190,161]);
  }
  async function checkpoint(name,turns,where){
    await check(where,37);
    const {observed}=await state();
    const file=await save(name,{ruby:where,screwdriver:'pocket'});
    const snapshot=JSON.parse(await readFile(file)),saved=snapshot.engine.state;
    assert.deepEqual(snapshot.visual.knowledge.observed,observed);
    assert.deepEqual((await state()).observed,observed,'读档应保留箱体和宝石的观察记录');
    assert.equal(saved.turns,turns);
    assert.equal(saved.counters.desert_flare_count,turns<322?2:3);
    await check(where,37);await shot(name);await watch();
  }
  async function visibleRuby(name){
    const {player}=await state();
    const red=await page.locator('canvas').evaluate(canvas=>{
      const scale=canvas.width/480;
      const pixels=canvas.getContext('2d').getImageData(187*scale,156*scale,6*scale,6*scale).data;
      let count=0;
      for(let i=0;i<pixels.length;i+=4){
        if(pixels[i]>100&&pixels[i]>3*pixels[i+1]&&pixels[i]>1.5*pixels[i+2])count++;
      }
      return count;
    });
    records.push({name,red,feet:[player.x,player.y],facing:player.facing});
    assert.equal(player.facing,'left','站在右侧应朝向箱盖上的宝石');
    assert.ok(Math.abs(player.x-190)>=10,'人物不应挡住箱盖');
    assert.ok(red>0,'箱盖上应能看见红宝石');
  }
  async function thirdFlare(name){
    await click('#next');
    const sky=await until(s=>s.desertFlare===3&&s.desertFlareDrawn,'第三道天光');
    assert.equal(sky.turns,322);assert.match(sky.dialogue.text,/第三道亮光/);
    assert.deepEqual(sky.dialogue.actions,[]);
    assert.equal(await page.locator('#choices button').count(),0,'天光页不保留箱子的操作');
    await tick(680);await shot(name);await drain();
    records.push({flare:3,turns:sky.turns,line:sky.dialogue.text});
  }
  async function bag(){
    if(device==='desktop')return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function hold(name){
    await clear();await bag();
    const button=page.getByRole('button',{name,exact:true});
    if(device==='desktop')await button.click();else await button.tap();
  }
  async function pocket(){
    await hold('螺丝刀');await bag();
    await shot('screwdriver-pocket-control');
    await action('put screwdriver in pocket',()=>click('#inventory-screwdriver-pocket'),{caption:/口袋/});
    assert.match(await page.locator('#held-item').innerText(),/口袋.*螺丝刀/);
    await clear();
  }
  async function replace(){
    await hold('红宝石');
    await action('put ruby on box',()=>point(185,161),{lost:[ruby],caption:/箱盖/});
    await check(lid,37);
  }
  const examineGem=()=>inspect('examine ruby',...gem,{caption:/绯红|火光/,animation:()=>shot('gem-closeup')});
  const take=score=>inspect('take ruby',...gem,{gained:[ruby],score,caption:/红宝石/});

  await resume();
  await inspect('examine box',...box,{next:'#case-lock',caption:/红宝石/});
  await shot('box-before-taking-ruby');
  await action('examine padlock',()=>click('#case-lock'),{caption:/钢/,animation:()=>shot('steel-lock')});
  await examineGem();
  await inspect('take ruby',...gem,{next:'#next',caption:/重|拿不动/});
  assert.notEqual((await state()).player.animation.action,'pickup','过重时不应演出拾取成功');
  await until(s=>s.player.animation.action==='idle','等待拾取动作结束');
  await shot('ruby-too-heavy');
  await visibleRuby('too-heavy');
  await thirdFlare('third-flare');
  await check(lid,36);await pocket();await take(1);await replace();
  await checkpoint('ruby-replaced',325,lid);
  await visibleRuby('replaced');

  await resume();await pocket();await examineGem();await take(1);
  await checkpoint('ruby-in-hand',321,hand);
  await inspect('examine box',...box,{next:'#next',caption:/锁/});
  assert.doesNotMatch(records.at(-1).lines.join(' '),/红宝石/);
  await shot('empty-lid');await thirdFlare('empty-lid-flare');
  await replace();await take(0);
  await checkpoint('ruby-retaken',324,hand);
}
