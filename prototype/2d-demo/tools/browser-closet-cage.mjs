import assert from 'node:assert/strict';
import {resolve} from 'node:path';

const closet='closet',room='assembly_room',gone='ranch_snake_gone',spent='destroyed';
const animal=s=>s.objects.find(o=>o.id==='ranch:item:lemming');
export async function playClosetCage({start,save,load,state,action,shot,page,click,device,point,until,
  walkWithKeys,crossRooms,menu,clear,walk,approaches,cross,watch,timed}){
  const touch=device==='touch';
  const folder=process.env.PLAYED_CAGE_CRATER_DIR;
  const origin=timed?await start(folder?resolve(folder):'t255-crossing','crater-played','shallow_crater',null,{shared:true}):
    await start('t149-closet-final','front-deck-played','front_deck','windmill',{shared:true});
  const waitedForJeep=timed&&origin.counters.tower_exposure===2;
  const firstTurn=waitedForJeep?229:224;
  assert.equal(origin.turns,timed?firstTurn:232);assert.equal(origin.itemLoc.lemming,'cage');
  assert.equal(origin.itemLoc.cage,'inventory');assert.equal(origin.itemLoc.ruby,'tower_ruby_box');
  // A first ranch reload initializes the still-unvisited windmill.
  const discovered=timed?{binoculars:'windmill'}:{};
  if(timed){
    assert.equal(origin.counters.desert_clock_arrival_turn,201);
    assert.equal(origin.itemLoc.watch,'worn');assert.equal(origin.score,31);
    await watch();
    await cross('se','nw_ranch','nw',[82,71],10,true,[389,256],[[406,267],[422,275]]);
    await cross('e','ne_ranch','w',[57,88],10,true,[426,88],[[446,88],[464,88]]);
    approaches.ne_ranch={s:[[254,201],[249,228],[249,248],[249,275]]};
    await walk('s','front_yard','n',{moves:1});
    await action('w',()=>point(142,113),{to:'front_deck'});
    await save('timed-front-deck');
    await watch();
  }
  function capture(event,times){
    return async()=>{
      const before=await state();
      for(const [elapsed,name] of times){
        const s=await until(s=>s.narrative.currentEvent===event&&s.narrative.elapsed>=elapsed,name);
        assert.equal(s.turns,before.turns);assert.equal(s.score,before.score);
        assert.equal(s.dialogue,null);
        await shot(name);
        if(event==='ranch_closet_escape'&&elapsed>=.6&&elapsed<=1.1){
          const x=s.player.x+(s.narrative.actorVisuals.exchangeHero?.offsetX??0);
          assert.ok(Math.abs(x-239)>=17,'旅鼠通过门口时主角应侧身让开');
        }
      }
    };
  }
  async function check(where,snake){
    const s=await state(),resolved=where===spent;
    assert.equal(s.score,origin.score+(resolved?3:0));
    assert.ok(!s.dead&&!s.flags.includes('ranch_snake_bitten'));
    assert.equal(s.flags.includes(gone),resolved);
    assert.equal(s.cottageCage.lemming,where==='cage');
    assert.equal(s.cottageCage.open,where!=='cage');
    assert.ok(s.cottageCage.held&&!s.cottageCage.deadLemming);
    if(s.closet)assert.equal(s.closet.snake,snake);
    if(resolved)assert.ok(!s.objects.some(o=>o.kind==='ranch_snake'));
    assert.equal(s.roadrunner.visible,s.room!==closet&&(s.room!==room||resolved));
    assert.ok(!s.roadrunner.rubyInBeak);
  }
  async function checkpoint(name,where,snake='absent'){
    await check(where,snake);
    const file=await save(name,{...discovered,lemming:where});
    await check(where,snake);
    return file;
  }
  async function toggle(open,opts={}){
    assert.equal((await state()).closet.doorOpen,!open);
    await action((open?'open':'close')+' closet door',async()=>{
      if(touch)return point(...(open?[225,128]:[259,125]));
      await walkWithKeys(closet,[open?[237,168]:[258,165]]);
      assert.match(await page.locator('#hint').innerText(),open?/推开门/:/合上门/);
      await page.keyboard.press('f');
    },opts);
    assert.equal((await state()).closet.doorOpen,open);
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  const enter=()=>action('n',()=>point(237,58),{to:closet});
  const leave=()=>action('s',()=>point(238,136),{to:room});
  await action('open right door',()=>point(101,76));
  await checkpoint('live-cage-open-right-door','cage');
  await action('nw',()=>point(101,76),{to:room,caption:/走鹃[\s\S]*旅鼠.*发抖/,
    animation:capture('companion_standoff',[[2.1,'bird-without-ruby']])});
  await checkpoint('live-cage-first-warning','cage','warning');
  await action('n',()=>point(237,58),{to:closet,caption:/旅鼠.*捂住脸/});
  await checkpoint('live-cage-inside-closet','cage','atDoor');
  await toggle(false);const closed=await checkpoint('live-cage-behind-shut-door','cage');
  await shot('live-cage-safe-for-now');

  await toggle(true,{caption:/旅鼠.*吱/});await check('cage','atDoor');
  await shot('snake-still-at-open-door');
  await toggle(false);await checkpoint('live-cage-second-close','cage');
  await load(closed,{birdVisible:false});
  await bag();
  const cage=page.getByRole('button',{name:'鸟笼',exact:true});
  if(touch)await cage.tap();else await cage.click();
  assert.equal((await state()).heldItem,'cage');
  await bag();await shot('cage-door-control');
  await action('open cage',()=>click('#inventory-cage-door'),{caption:/旅鼠/,
    animation:capture('ranch_closet_release',[[.3,'lemming-leaves-cage']])});
  await clear();await shot('lemming-on-closet-floor');
  await checkpoint('loose-lemming-in-closet',closet);
  assert.ok(animal(await state()),'壁橱内应能找到从鸟笼跑出的旅鼠');
  await shot('loose-lemming-restored');
  await toggle(true,{score:3,caption:/蛇/,animation:capture('ranch_closet_escape',[
    [.3,'door-starts-to-open'],[.6,'lemming-runs-to-door'],[1.1,'snake-turns'],[1.5,'snake-leaves'],
  ])});
  await checkpoint('closet-safe-and-open',spent);
  assert.ok(!animal(await state()));
  await shot('safe-closet-after-reload');
  await leave();await checkpoint('safe-assembly-with-bird',spent);await shot('safe-assembly-from-closet');
  await crossRooms([['w','nw_room',[73,161],[32,160]]]);
  await checkpoint('northwest-after-encounter',spent);
  await crossRooms([['e',room,[392,146],[426,143]]]);
  await checkpoint('safe-assembly-after-return',spent);
  await enter();await checkpoint('safe-closet-after-return',spent);
  await leave();await checkpoint('safe-assembly-after-second-exit',spent);
  if(timed){
    await watch();
    const end=await state();
    assert.equal(end.turns,firstTurn+33);
    assert.equal(origin.counters.desert_clock_arrival_turn+124-end.turns,waitedForJeep?63:68);
  }
}
