import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const west=['w','nw_room',[73,161],[32,160]],north=['n','spare_room',[232,95],[232,55]];
const kitchen=['s','kitchen',[229,219],[229,255]],back=['n','nw_room',[225,103],[225,67]];
const crater='shallow_crater',tower='base_of_tower';
const signals={
  'late-crater':[[2,3],/远处的光.*提前熄灭.*第二道亮光/s,2],
  'early-crater':[[1],/远处的光.*渐渐暗/s,1],
  'early-tower':[[2],/又一道亮光.*提前熄灭/s,2],
};
export async function playRanchReturn({start,save,state,page,device,action,inspect,clear,click,point,
  shot,records,watch,crossRooms,cross,tick,until,markerAt}){
  async function northwestMarker(key){
    const marker=await markerAt('nw',[43,46]);
    await shot(key+'-northwest-marker');
    const [canvas,card]=await Promise.all(['canvas','.location'].map(id=>page.locator(id).boundingBox()));
    const bounds={left:(card.x-canvas.x)*480/canvas.width,top:(card.y-canvas.y)*288/canvas.height,
      right:(card.x+card.width-canvas.x)*480/canvas.width,bottom:(card.y+card.height-canvas.y)*288/canvas.height};
    records.push({marker:marker.text,location:bounds});
    for(const [x,y] of [[18,29],[30,38],[43,46]]){
      assert.ok(x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom,'地名卡不可挡住西北小路');
    }
    assert.ok(marker.left+marker.width<=bounds.left||marker.left>=bounds.right||
      marker.top+marker.height<=bounds.top||marker.top>=bounds.bottom,'地名卡不可挡住赶路标识');
  }
  const arrivals=name=>async()=>{
    const flares=[],lines=[];
    for(let i=0;i<80;i++){
      const s=await until(()=>true,'等待赶路反馈');
      if(s.narrative.busy){await tick(120);continue;}
      if(s.mode!=='dialogue'){
        records.push({name,flares,lines});
        assert.deepEqual(flares,signals[name][0],name);
        assert.match(lines.join(''),signals[name][1],name);
        return lines;
      }
      lines.push(s.dialogue.text);
      if(s.desertFlare&&s.desertFlare!==flares.at(-1)){
        flares.push(s.desertFlare);
        await until(v=>v.desertFlareDrawn,'照明弹绘制');
        assert.equal(await page.locator('.location').isVisible(),false);
        await tick(680);await shot(name+'-sky-'+flares.length);
      }
      await click('#next');
    }
    assert.fail('赶路对白没有结束');
  };
  async function checkpoint(name,turns,display){
    const s=await state();
    assert.equal(s.turns,turns);assert.equal(s.desertClock.display,display);
    assert.equal(s.score,36);assert.ok(!s.dead&&s.roadrunner.visible&&!s.roadrunner.rubyInBeak);
    for(const id of ['knife','screwdriver','cage','spade','splinter','bandage'])assert.ok(s.inventory.includes(id),id);
    const file=await save(name,{knife:'inventory'});
    const {counters}=JSON.parse(await readFile(file)).engine.state;
    assert.equal(counters.desert_flare_count,signals[name][2]);
    assert.equal(counters.desert_flare_seen,signals[name][0].at(-1));
    assert.equal((await state()).desertFlare,0,'读档不能重放照明弹');
    await shot(name);
  }
  for(const late of [true,false]){
    const key=late?'late':'early',source=late?'t264-final':'t264-through';
    const file=late?'assembly-with-knife':'collected-after-closet';
    const origin=await start(source,file,'assembly_room','windmill');
    assert.equal(origin.turns,late?306:289);assert.equal(origin.score,late?36:35);
    assert.equal(origin.counters.desert_clock_arrival_turn,201);
    records.push({loaded:source+'/'+device+'-'+file+'.json',turns:origin.turns});
    await watch();await crossRooms([west]);
    if(!late){
      await crossRooms([kitchen]);
      const blade=(await state()).objects.find(o=>o.itemId==='knife'&&o.visualOptions?.onShelf);
      await inspect('take knife from cupboard',[blade.x,blade.y],[blade.pointerShape.x,blade.pointerShape.y],
        {gained:['knife'],score:1},[blade.x,blade.y+25]);
      await clear();await crossRooms([back]);
    }
    await crossRooms([north]);
    await action('open screen door',()=>point(52,155));
    await action('w',()=>point(49,146),{to:'back_yard'});
    await shot(key+'-yard');
    await action('open iron gate',()=>point(90,53));
    await action('nw',()=>point(88,54),{to:'nw_ranch'});
    const outside=await state();
    assert.deepEqual([outside.player.x,outside.player.y],[200,110]);
    await shot(key+'-ranch');
    await northwestMarker(key);
    await cross('nw',crater,'se',[388,252],10,true,[43,46],[[30,38],[18,29]],arrivals(key+'-crater'));
    await checkpoint(key+'-crater',late?322:308,late?'5:29:00 am':'5:25:30 am');
    if(late)continue;
    await cross('nw',tower,'se',[382,250],10,true,[43,129],[[50,119],[55,110]],arrivals('early-tower'));
    await checkpoint('early-tower',318,'5:28:00 am');
  }
}
