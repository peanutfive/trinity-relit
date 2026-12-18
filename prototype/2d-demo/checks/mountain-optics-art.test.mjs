import test from 'node:test';
import assert from 'node:assert/strict';
import {MOUNTAIN_FOCUS,TRAIL_FOCUS,FORK_FOCUS,HIGHWAY_FOCUS,WEST_FOCUS} from '../mountain-optics.js';
import {DESERT_ARRIVAL_LAYOUT} from '../desert-arrival-layout.js';
import {pointInPolygon} from '../world.js';

globalThis.Image=class { complete=true; naturalWidth=1280; set src(url){ this.url=url; } };
const {ranchMotion,drawRanchMotion}=await import('../ranch-art.js');

function frame(m,t) {
  const log=[];
  const canvas=new Proxy({},{get:(_,key)=>(...args)=>{
    log.push([key,...args]);
    if(key==='createLinearGradient'||key==='createRadialGradient')return {addColorStop:(...stop)=>log.push(['stop',...stop])};
  }});
  drawRanchMotion(canvas,m,t);
  return log;
}
const horizon=['north_of_tower','ne_of_tower','east_of_tower','tower_eastern_desert','tower_southern_desert','tower_southwest_desert'];
for(const room of [...horizon,'ranch_foothills','southern_foothills','tower_eastern_foothills','highway_eastern_desert','southern_dirt_road','tower_far_south_highway','tower_south_highway','south_of_tower']) {
  const layout=DESERT_ARRIVAL_LAYOUT[room];
  test(room+' 从实景取景，保留已调好的焦距和关闭动效设置',()=>{
    const before={room,chapter:'desert',turns:21,counters:{},flags:[],
      itemLoc:{binoculars:'inventory'},visual:{player:{x:192,y:208},effects:true}};
    const centers=[];
    const subjects=horizon.includes(room)?WEST_FOCUS[room]??{tower:18,mountains:10}
      :['tower_south_highway','south_of_tower'].includes(room)?HIGHWAY_FOCUS:room==='tower_far_south_highway'?FORK_FOCUS:room==='southern_dirt_road'?TRAIL_FOCUS:MOUNTAIN_FOCUS;
    for(const [target,focus] of Object.entries(subjects)){
      const command='look at '+target+' through binoculars';
      const after={...before,turns:22,counters:{binoculars_shore_target:focus}};
      const motion=ranchMotion(before,after,command);
      if(!layout.lookouts[target]){
        assert.equal(motion,null);
        continue;
      }
      assert.equal(motion.kind,'focus');
      assert.equal(motion.plateURL,layout.image);
      const first=frame(motion,0),last=frame(motion,1);
      assert.equal(first.some(call=>call[0]==='createLinearGradient'),target==='tower');
      if(target==='tower'&&room.endsWith('_desert')){
        assert.ok(first.filter(call=>call[0]==='lineTo').length>=30,'镜中应保留塔身钢架与梯子');
      }
      assert.notDeepEqual(first,last);
      const draw=first.find(call=>call[0]==='drawImage');
      assert.ok(draw[1].url.endsWith(layout.image.slice(1)));
      const [cx,cy]=motion.focusAt;
      assert.ok(pointInPolygon(cx,cy,layout.lookouts[target].points),room+' '+target);
      assert.deepEqual(draw.slice(2),[-cx,-cy,480,288]);
      centers.push([cx,cy]);
      const minZoom=first.find(call=>call[0]==='scale')[1];
      // The full double lens spans x=94..386 and y=49..231 around (240,143).
      assert.ok(cx-146/minZoom>=0 && cx+146/minZoom<=480);
      assert.ok(cy-94/minZoom>=0 && cy+88/minZoom<=288);
      for(const previouslyFocused of [false,true]){
        const earlier=previouslyFocused?{...before,counters:{...after.counters}}:before;
        const next={...after,itemLoc:{binoculars:'worn'},visual:{...after.visual,effects:previouslyFocused}};
        assert.deepEqual(frame(ranchMotion(earlier,next,command),0),last);
      }
      const bird={...before,counters:{...after.counters},flags:['binoculars_focused_on_roadrunner']};
      assert.deepEqual(frame(ranchMotion(bird,after,command),0),first);
      assert.equal(ranchMotion(before,before,command),null);
      assert.equal(ranchMotion(before,{...after,itemLoc:{binoculars:'pocket'}},command),null);
      assert.equal(ranchMotion(before,after,'examine '+target),null);
    }
    if(layout.lookouts.foothills)assert.notDeepEqual(centers[0],centers[1]);
  });
}
