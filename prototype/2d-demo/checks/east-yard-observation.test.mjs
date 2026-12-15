import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';

const south='se_yard',deck='front_deck',north='ne_yard';
async function fromWest(){
  const g=await retrieveGlasses();
  await go(g,'run w','se_ranch',10);
  await go(g,'run w','sw_ranch',10);
  await go(g,'open gate','sw_ranch',1);
  await go(g,'ne','sw_yard',1);
  await go(g,'e',south,1);
  return g;
}
async function see(g,input,pattern,turns=1){
  const lines=[];g.ui.text=t=>lines.push(t);
  await go(g,input,g.state.room,turns);
  assert.match(lines.join(' '),pattern,input);
}
const lens=id=>'look at '+id+' through binoculars';

test('从西南院来回走过同一座平台，方向和屋门随所在位置变化，焦距跨存读不重置',async()=>{
  let g=await fromWest();
  await see(g,'查看房屋',/deck stands to the north/);
  await see(g,'look se',/iron gate that way/);
  await see(g,lens('platform'),/focus the binoculars on the deck/);
  await go(g,'up',deck,1);
  await see(g,'look sw',/left door that way/);
  await see(g,'look nw',/right door that way/);
  await see(g,'look e',/ramp that way/);
  await see(g,'用望远镜看平台',/^It appears much closer/);
  await go(g,'n',north,1);
  g=await restore(g.serialize());
  await see(g,lens('deck'),/^It appears much closer/);
  await see(g,'look w',/outside door that way/);
  await see(g,'examine house',/closed outside door leads west/);
  await see(g,'examine outside door',/express that another way/,0);
  await see(g,lens('outside door'),/focus the binoculars on the outside door/);
  await see(g,'open outside door',/open the outside door/);
  await see(g,'examine house',/open outside door leads west/);
  await see(g,lens('outside door'),/^It appears much closer/);
  await go(g,'s',deck,1);
  await go(g,'s',south,1);
  await go(g,'w','sw_yard',1);
});

test('石墙与不存在的阶梯不耗时，北院上坡和平台下坡各花一拍',async()=>{
  const g=await fromWest();
  await see(g,'climb ramp',/see any ramp/,0);
  await see(g,'enter deck',/Which way/,1);
  await see(g,'examine stairs',/see any stairs/,0);
  for(const dir of ['ne','e','s','sw'])await see(g,dir,/stone wall blocks/,0);
  await see(g,'nw',/any entrances/,0);
  await go(g,'n',deck,1);
  await see(g,'enter deck',/already on the deck/);
  await see(g,'go down stairs',/see any stairs/,0);
  await see(g,'examine gate',/see that here/,0);
  await go(g,'n',north,1);
  for(const dir of ['n','ne','e','se','nw'])await see(g,dir,/stone wall blocks/,0);
  await see(g,'sw',/no entrance/,0);
  await see(g,'examine ramp',/down to the front yard/);
  await go(g,'climb ramp',deck,1);
  await see(g,'climb ramp',/already at the top/);
  await go(g,'go down ramp','front_yard',1);
});

test('东侧院落和平台低头能看到放下的物品，望远镜不能对脚下调焦',async()=>{
  const g=await fromWest();
  for(const room of [south,deck,north]){
    if(room!==south)await go(g,'n',room,1);
    await see(g,lens('path'),/focus the binoculars on the path/);
    await see(g,lens('ground'),/focus that closely/);
    await see(g,lens('path'),/^It appears much closer/);
    await go(g,'drop binoculars',room,1);
    await see(g,'低头看',/a pair of binoculars and a roadrunner on the ground/);
    await see(g,'examine floor',/see any floor/,0);
    await go(g,'take binoculars',room,1);
    await see(g,'look down',/^You see a roadrunner on the ground/);
    await see(g,'look up',/anything unusual/);
    await see(g,lens('wall'),/focus the binoculars on the stone wall/);
  }
});
