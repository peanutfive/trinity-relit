import {isRanchRoute,playRanchRunning} from './browser-ranch-running.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pointerCenter,walkCoveredPoint} from './browser-islet-route.mjs';
import {exitDistance} from '../world.js';
import {pointerTarget} from '../interaction-targets.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const outerRoad=process.argv.includes('--outer-road');
const southwestDesert=process.argv.includes('--southwest-desert');
const sand='tower_southwest_desert';
const parkedJeep=process.argv.includes('--parked-jeep');
const southHighway=process.argv.includes('--south-highway');
const crossroadsHighway=process.argv.includes('--crossroads-highway');
const roadsideShed=process.argv.includes('--roadside-shed');
const highwayWesternDesert=process.argv.includes('--western-flat');
const highwayEasternDesert=process.argv.includes('--highway-eastern-flat');
const southernDirt=process.argv.includes('--southern-dirt-road');
const startsAtSouthernFork=crossroadsHighway||roadsideShed||southernDirt;
const southFoothills=process.argv.includes('--south-foothills');
const startsInTowerSouth=southHighway||highwayWesternDesert||highwayEasternDesert||southFoothills;
const cabin='parked_jeep_interior';
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-tower-west');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const base='base_of_tower',west='west_of_tower',northwest='nw_of_tower',road='tower_nw_road',outer='tower_outer_road';
const routes=[
  [['w',west,'e'],['n',northwest,'s'],['se',base,'nw']],
  [['nw',northwest,'se'],['s',west,'n'],['e',base,'w']],
  [['nw',northwest,'se'],['nw',road,'se'],['se',northwest,'nw'],['se',base,'nw']],
];
// Samples taken from the painted 480 × 288 plates, before the active road ends.
const approaches={
  [base]:{w:[[45,179],[32,184],[16,187]],nw:[[46,143],[31,136],[16,131]]},
  [west]:{e:[[431,157],[466,153]],n:[[240,140],[247,131],[243,120]]},
  [northwest]:{s:[[161,244],[156,274]],se:[[422,221],[461,236]],nw:[[72,104],[40,91]]},
  [road]:{se:[[407,237],[451,256]],nw:[[78,122],[58,110],[43,104]],s:[[252,234],[228,254],[217,274]]},
  [sand]:{n:[[225,150],[229,115]],ne:[[316,134],[353,128],[374,116]],e:[[419,177],[461,174]],w:[[57,178],[17,177]],sw:[[143,243],[114,272]],nw:[[74,132],[44,115]]},
  [outer]:{se:[[410,235],[449,252]],nw:[[115,118],[86,106]],sw:[[67,166],[43,172],[20,176]]},
};
const browser=await chromium.launch();
const reports=[],errors=[];
await mkdir(output,{recursive:true});

const tracks={
  '--track-vigil-first':['t725/land','moving','islet'],
  '--track-vigil-missed':['t725/r3/final-last','arrival','islet'],
  '--track-vigil-still':['t737/r3/final-first','dawn','islet'],
  '--track-vigil-cancel':['t737/r3/final-first','dawn','islet'],
  '--track-attention-ask':['t725/land','moving','islet'],
  '--track-attention-point':['t725/land','moving','islet'],
  '--track-attention-cancel':['t725/land','moving','islet'],
  '--track-attention-stone':['t725/land','moving','islet'],
  '--track-sun-first':['t725/r3/final-watch','passing','islet'],
  '--track-sun-still':['t725/r3/final-watch','passing','islet'],
  '--track-sun-repeat':['t725/r3/final-watch','passing','islet'],
  '--track-sun-shoal':['t725/r3/final-watch','passing','islet'],
  '--track-island-ruby-ask':['t725/land','moving','islet'],
  '--track-island-ruby-point':['t725/land','moving','islet'],
  '--track-island-ruby-last':['t725/land','moving','islet'],
  '--track-island-ruby-again':['t725/land','moving','islet'],
  '--track-shadow-late':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-still':['t725/land','moving','islet'],
  '--track-shadow-skip':['t725/land','moving','islet'],
  '--track-shadow-crest-dawn':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-crest-west':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-dish-direct':['t829/r3/final-orbit','magnet','craters_edge'],
  '--track-shadow-dish-reverse':['t829/r3/final-reverse','magnet','craters_edge'],
  '--track-shadow-falls-bank':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-falls-mirror':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-falls-orbit':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-falls-reverse':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-moor-normal':['t817/r3/final-wall','far','moor'],
  '--track-shadow-moor-flip':['t817/r3/final-face','far','moor'],
  '--track-shadow-moor-return':['t102-bird-final','riding-at-white-door','japan_bird_air'],
  '--track-shadow-moor-sixth':['t102-hillside-final','moor-with-secure-cage','moor'],
  '--track-shadow-fen-rim':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-edge':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-wall':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-face':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-trail':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-mirror':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-jaws':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-fen-plant':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-current-bank':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-current-coin':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-current-fog':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-current-watch':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-current-pass':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-current-flip':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-wood-north':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-wood-flip':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-wood-bend':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-wood-lock':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-wood-sweep':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-wood-fork':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-crest-east':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-ridge-normal':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-ridge-mirror':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-ridge-bend':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-pocket-heavy':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-pocket-boat':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-pocket-wear':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-ground-one':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-ground-batch':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-hedge-north':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-hedge-south':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-hedge-circle':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-mirror-sail':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-mirror-loop':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-mirror-plain':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-shoal-bank':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-shoal-edge':['t725/land','moving','islet'],
  '--track-shadow-shoal-back':['t725/land','moving','islet'],
  '--track-shadow-shoal-stay':['t725/land','moving','islet'],
  '--track-shadow-bank':['t68-cemetery-river','river-played','the_river'],
  '--track-shadow-early':['t725/land','moving','islet'],
  '--track-shadow-first':['t725/land','moving','islet'],
  '--track-shadow-last':['t725/land','moving','islet'],
  '--track-shadow-watch':['t725/land','moving','islet'],
  '--track-floor-search':['t707/r3/final-open','arrival','shack'],
  '--track-floor-single':['t707/r3/final-open','arrival','shack'],
  '--track-floor-empty':['t707/r3/final-all','recovered','shack'],
  '--track-floor-book':['t116-dual-accepted','shack-entry','shack'],
  '--track-outbound-open':['t707/r3/final-all','recovered','shack'],
  '--track-outbound-shut':['t707/r3/final-all','recovered','shack'],
  '--track-outbound-one':['t707/r3/final-all','recovered','shack'],
  '--track-parcel-pocket':['t707/islands','aligned-islet-played','islet'],
  '--track-parcel-open':['t707/islands','aligned-islet-played','islet'],
  '--track-parcel-shut':['t707/islands','closed-islet-played','islet'],
  '--track-parcel-all':['t707/islands','aligned-islet-played','islet'],
  '--track-parcel-return':['t707/islands','closed-islet-played','islet'],
  '--track-protect-book':['t659/recheck/final-fold','tower','base_of_tower'],
  '--track-protect-card':['t659/recheck/final-dive','tower','base_of_tower'],
  '--track-page-book':['t665/verified','full-key-ground','tower_roadside_shed'],
  '--track-page-card':['t665/verified','full-key-ground','tower_roadside_shed'],
  '--track-page-road':['t665/verified','full-key-ground','tower_roadside_shed'],
  '--track-handful-pack':['t665/verified','full-key-ground','tower_roadside_shed'],
  '--track-handful-full':['t659/recheck/final-dive','tower','base_of_tower'],
  '--track-pool-lens':['t605/r3/final-direct','early-ladder','under_windmill'],
  '--track-pool-strap':['t605/r3/final-direct','early-ladder','under_windmill'],
  '--track-pool-gather':['t605/r3/final-direct','early-ladder','under_windmill'],
  '--track-vault-call':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-vault-pair':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-vault-gem':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-vault-close':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-vault-direct':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-vault-look':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-clock-early':['t136-south-tower-verified','south-tower-from-base','south_of_tower'],
  '--track-clock-key':['t593/r3/final-key','northbound','tower_south_highway'],
  '--track-clock-inspect':['t593/r3/final-inspect','northbound','tower_south_highway'],
  '--track-glass-slope':['t523/r5/final-glass','back-w','base_of_tower'],
  '--track-stair-immediate':['t434/ferry','river','the_river'],
  '--track-stair-east':['t434/ferry','river','the_river'],
  '--track-stair-west':['t434/ferry','river','the_river'],
  '--track-stair-dial':['t434/ferry','river','the_river'],
  '--track-paper-book':['t116-dual-accepted','shack-entry','shack'],
  '--track-paper-open':['t116-dual-accepted','shack-entry','shack'],
  '--track-paper-slip':['t434/verified-tower','shack','shack'],
  '--track-paper-shut':['t434/verified-tower','shack','shack'],
  '--track-east-open':['t116-dual-accepted','shack-entry','shack'],
  '--track-east-closed':['t434/verified-tower','shack','shack'],
  '--track-shack-dark':['t116-dual-accepted','shack-entry','shack'],
  '--track-shack-lamp':['t434/verified-tower','shack','shack'],
  '--track-shack-cross':['t434/ferry','islet','islet'],
  '--track-leaf-cross':['t434/ferry','islet','islet'],
  '--track-leaf-old':['t434/verified-tower','shack','shack'],
  '--track-leaf-floor':['t434/verified-tower','shack','shack'],
  '--track-leaf-dive':['t116-dual-accepted','shack-entry','shack'],
  '--track-leaf-fold':['t116-dual-accepted','shack-entry','shack'],
  '--track-watch-early':['t271t272-audit-first','base_of_tower-8','base_of_tower'],
  '--track-watch-warn':['t617/r3/final-key','shed','tower_roadside_shed'],
  '--track-watch-zoom':['t617/r3/final-key','shed','tower_roadside_shed'],
  '--track-bill-road':['t623/r3/final-both','recovered','tower_roadside_shed'],
  '--track-bill-swap':['t623/r3/final-both','recovered','tower_roadside_shed'],
  '--track-bill-ruby':['t635/r3/final-call','recovered','tower_roadside_shed'],
  '--track-shore-both':['t611/r3/final-gather','ashore','south_reservoir'],
  '--track-shore-split':['t611/r3/final-gather','ashore','south_reservoir'],
  '--track-shore-lens':['t611/r3/final-lens','ashore','south_reservoir'],
  '--track-shore-pack':['t611/r3/final-gather','ashore','south_reservoir'],
  '--track-shore-key':['t587/r3/final-mill','ashore','south_reservoir'],
  '--track-shore-inspect':['t587/r3/final-mill','ashore','south_reservoir'],
  '--track-saved-light':['t581/r3/final-tower','tower-foot','base_of_tower'],
  '--track-glass-w':['t523/r5/final-glass','back-w','base_of_tower'],
  '--track-glass-s':['t523/r5/final-glass','back-s','base_of_tower'],
  '--track-glass-se':['t523/r5/final-glass','back-se','base_of_tower'],
  '--track-lid-pair':['t563/r3/final-lock','refusal','base_of_tower'],
  '--track-lid-ruby':['t557/r3/final-find','returned','base_of_tower'],
  '--track-lid-stow':['t557/r3/final-find','returned','base_of_tower'],
  '--track-tool-last':['t557/r3/final-find','returned','base_of_tower'],
  '--track-tool-lock':['t557/r3/final-find','returned','base_of_tower'],
  '--track-tool-ground':['t557/r3/final-find','returned','base_of_tower'],
  '--track-tool-pocket':['t557/r3/final-find','returned','base_of_tower'],
  '--track-bench-find':['t550/r3/final-return','ranch','nw_ranch'],
  '--track-bench-items':['t550/r3/final-return','ranch','nw_ranch'],
  '--track-bench-inspect':['t550/r3/final-return','ranch','nw_ranch'],
  '--track-ground-look':['t544/r3/final-early','at-feet','base_of_tower'],
  '--track-ground-ruby':['t544/r3/final-ruby','at-feet','base_of_tower'],
  '--track-ground-return':['t544/r3/final-early','at-feet','base_of_tower'],
  '--track-offer-ruby':['t354-release','ruby-in-beak','base_of_tower'],
  '--track-offer-bandage':['t354-release','bandage-in-beak','base_of_tower'],
  '--track-offer-early':['t535/r3/final-early','back','base_of_tower'],
  '--track-detail-case':['t535/r3/final-early','back','base_of_tower'],
  '--track-detail-lock':['t535/r3/final-early','back','base_of_tower'],
  '--track-detail-lens':['t535/r3/final-s','aimed','base_of_tower'],
  '--track-detail-last':['t535/r3/final-s','aimed','base_of_tower'],
  '--track-rungs-focus':['t523/r5/final-switch','to-tower','base_of_tower'],
  '--track-rungs-last':['t270-accepted','hand-returned','base_of_tower'],
  '--track-rungs-now':['t270-accepted','before-325','base_of_tower'],
  '--track-rungs-early':['t523/r5/final-switch','to-tower','base_of_tower'],
  '--track-rungs-w':['t523/r5/final-glass','back-w','base_of_tower'],
  '--track-rungs-s':['t523/r5/final-glass','back-s','base_of_tower'],
  '--track-rungs-se':['t523/r5/final-glass','back-se','base_of_tower'],
  '--track-ring-crater':['t460/verified-frame','tower','base_of_tower'],
  '--track-ring-south':['t460/verified-frame','tower','base_of_tower'],
  '--track-ring-west':['t460/verified-frame','tower','base_of_tower'],
  '--track-ring-switch':['t434/verified-tower','crater','shallow_crater'],
  '--track-ring-flank':['t434/verified-tower','tower-foot','base_of_tower'],
  '--track-ring-fork':['t434/verified-tower','tower-foot','base_of_tower'],
  '--track-ring-glass':['t372-final','tower-with-glass','base_of_tower'],
  '--track-still-wall':['t512/r12/final-apron','empty-s','desert_blockhouse'],
  '--track-still-road':['t512/r12/final-apron','empty-w','desert_blockhouse'],
  '--track-still-watch':['t512/r12/final-recall','recalled','desert_blockhouse'],
  '--track-dawn-retry':['t502/final-r5-junction','flat-w','junction_western_desert'],
  '--track-dawn-detour':['t460/verified-cut','early-wall','desert_blockhouse'],
  '--track-dawn-apron':['t460/verified-cut','early-wall','desert_blockhouse'],
  '--track-dawn-alarm':['t338-release','sand-after-s','crossroads_southern_desert'],
  '--track-dawn-recall':['t338-release','sand-after-w','crossroads_southern_desert'],
  '--track-dawn-flat':['t502/final-west-draw','crossroads_southern_desert','crossroads_southern_desert'],
  '--track-dawn-sky':['t502/final-west-draw','crossroads_southern_desert','crossroads_southern_desert'],
  '--track-dawn-wall':['t502/final-west-draw','desert_blockhouse','desert_blockhouse'],
  '--track-crossing':['t454/verified-return','early-shed','tower_roadside_shed'],
  '--track-shed':['t449/verified-shed','shed','tower_roadside_shed'],
  '--track-fork':['t449/verified-shed','junction','tower_far_south_highway'],
  '--track-west-junction':['t492/final-r9-shoulder','road','tower_south_highway'],
  '--track-west-rocks':['t502/final-bend','bend','tower_crossroads_highway'],
  '--track-west-south':['t502/final-crossing','origin','tower_desert_crossroads'],
  '--track-west-flank':['t492/final-r9-forks','south','south_of_tower'],
  '--track-west-road':['t492/final-r9-forks','south','south_of_tower'],
  '--track-west-crossing':['t492/final-r9-forks','south','south_of_tower'],
  '--track-west-tower':['t492/final-r9-forks','south','south_of_tower'],
  '--track-west-bend':['t492/final-r9-shoulder','road','tower_south_highway'],
  '--track-west-late':['t492/final-r9-forks','returned-fork','tower_far_south_highway'],
  '--track-west-shoulder':['t492/final-r9-shoulder','road','tower_south_highway'],
  '--track-west-skyline':['t492/final-r9-shoulder','road','tower_south_highway'],
  '--track-east-shoulder':['t434/verified-tower','crater','shallow_crater'],
  '--track-south-bank':['t161-windmill-ridge-final','before-south_reservoir','south_reservoir'],
  '--track-south-loop':['t434/verified-tower','crater','shallow_crater'],
  '--track-road-forks':['t434/verified-tower','crater','shallow_crater'],
  '--track-washes':['t482/final-north-slope','crater','shallow_crater'],
  '--track-hills':['t434/verified-tower','crater','shallow_crater'],
  '--track-return':['t434/verified-tower','crater','shallow_crater'],
  '--track-spur':['t454/verified-crossing','crossroads','tower_desert_crossroads'],
  '--track-wall':['t454/verified-crossing','wall','desert_blockhouse'],
  '--track-beacon':['t454/verified-crossing','crossroads','tower_desert_crossroads'],
  '--track-cut':['t434/verified-tower','crater','shallow_crater'],
  '--track-loop':['t460/verified-cut','early-wall','desert_blockhouse'],
  '--track-frame':['t460/verified-cut','flank','sw_of_tower'],
  '--track-shoulder':['t460/verified-frame','tower','base_of_tower'],
  '--track-east':['t466/verified-lights','lights','tower_outer_road'],
  '--track-bearing':['t460/verified-frame','tower','base_of_tower'],
  '--track-eastward':['t474/verified-bearing','reversed','north_of_tower'],
  '--track-north-slope':['t474/verified-rise','reversed','ne_of_tower'],
  '--track-foothill':['t474/verified-rise','reversed','ne_of_tower'],
  '--track-rise':['t460/verified-frame','tower','base_of_tower'],
  '--track-ridge':['t460/verified-frame','tower','base_of_tower'],
  '--track-spurs':['t460/verified-frame','tower','base_of_tower'],
  '--track-north':['t466/verified-lights','lights','tower_outer_road'],
  '--track-dunes':['t466/verified-lights','lights','tower_outer_road'],
  '--track-retreat':['t466/verified-portrait','departed','tower_nw_road'],
  '--track-lights':['t460/verified-frame','tower','base_of_tower'],
  '--track-risk':['t466/verified-lights','lights','tower_outer_road'],
  '--track-driver':['t466/verified-lights','lights','tower_outer_road'],
  '--track-portrait':['t466/verified-lights','lights','tower_outer_road'],
};

async function play(touch){
  const device=touch?'touch':'desktop',records=[];
  const track=process.argv.find(a=>Object.hasOwn(tracks,a));
  const house=track || process.argv.find(a=>['--house-west','--house-closet','--house-lens','--house-north','--yard-return','--yard-sprint','--yard-shed'].includes(a));
  const lens=house==='--house-lens',north=house==='--house-north';
  const trail=process.argv.includes('--crater-to-mill') || process.argv.includes('--mill-light') || process.argv.includes('--mill-retry');
  const yard=house?.startsWith('--yard-'),early=house==='--yard-shed';
  const trackSource=tracks[track];
  const source=track?join(process.env.PLAYED_TRACK_DIR || join(evidence,trackSource[0]),(track.startsWith('--track-parcel-')||trackSource?.[2]==='the_river'?'':device+'-')+trackSource[1]+'.json'):yard ? join(process.env.PLAYED_HOUSE_DIR || (early?join(evidence,'t439','verified-road'):join(evidence,'t443','verified-north')),
    device+(early?'-ranch-entry.json':'-map.json')) : north ? join(process.env.PLAYED_HOUSE_DIR || join(evidence,'t443','verified-closet'),device+'-tool.json') : house ? join(process.env.PLAYED_HOUSE_DIR || join(evidence,'t439',lens?'verified-lit':'verified-dark'),
    device+(lens?'-recovered.json':'-yard.json')) : trail ? process.argv.includes('--mill-light') ? join(evidence,'t274-crossing','crater-played.json')
    : join(process.env.PLAYED_CRATER_DIR || join(evidence,'t434/verified-tower'),device+'-crater.json')
    :startsAtSouthernFork?join(evidence,'t137t138-highway-accepted',device+'-far-south-junction.json')
    :startsInTowerSouth?join(evidence,'t136-south-tower-verified',device+'-south-tower-from-base.json')
    :parkedJeep?join(process.env.PLAYED_OUTER_ROAD_DIR || join(evidence,'t120t122-accepted'),device+'-outer-road-arrival.json')
    :outerRoad||southwestDesert?join(process.env.PLAYED_INNER_ROAD_DIR || join(evidence,'t117t119-accepted'),device+'-pavement-tower_nw_road-on-nw.json')
    :process.env.PLAYED_TOWER || join(evidence,'t117-source/tower-box-ruby-collected.json');
  const original=JSON.parse(await readFile(source)).engine.state;
  assert.equal(original.room,track?trackSource[2]:yard?(early?'nw_ranch':'spare_room'):north?'assembly_room':house?(lens?'under_windmill':'front_yard'):trail?'shallow_crater':startsAtSouthernFork?'tower_far_south_highway':startsInTowerSouth?'south_of_tower':parkedJeep?outer:outerRoad||southwestDesert?road:base);
  assert.equal(original.itemLoc.watch,'worn');
  const movingShadow=track?.startsWith('--track-vigil-')||track?.startsWith('--track-attention-')||track?.startsWith('--track-sun-')||track?.startsWith('--track-shadow-')||track?.startsWith('--track-island-ruby-');
  if(movingShadow){
    assert.equal(original.itemLoc.gnomon,'vertex_socket');
    assert.ok(original.flags.includes('vertex_gnomon_scored')&&!original.flags.includes('vertex_legacy_controls'));
  }else if(!trail&&!house)assert.equal(original.itemLoc.ruby,'inventory');
  if(movingShadow||track==='--track-leaf-cross'||track==='--track-shack-cross'||track?.startsWith('--track-stair-')||track?.startsWith('--track-parcel-'))assert.equal(original.counters.desert_clock_arrival_turn,undefined);
  else assert.ok(Number.isInteger(original.counters.desert_clock_arrival_turn));
  reports.push({device,source,records});
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  // Keep the mobile device profile active after each two-finger menu gesture.
  const touchSession=touch?await page.context().newCDPSession(page):null;
  if(touchSession)await touchSession.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  page.setDefaultTimeout(5000);
  // Reloading the complete scene bundle can take longer than an interaction
  // while desktop and touch replays share a development machine.
  page.setDefaultNavigationTimeout(30000);
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const press=el=>touch?el.tap():el.click();
  const click=selector=>press(page.locator(selector));
  const handfulShots=new Set(['full-gather','full-key-ground','full-key-refused','failure']);
  const shot=name=>track==='--track-handful-full'&&!handfulShots.has(name)
    ?undefined:page.screenshot({path:join(output,device+'-'+name+'.png')});
  async function until(test,reason){
    for(let i=0;i<240;i++){
      const s=await state();if(!s.processing&&test(s))return s;
      await tick(64);
    }
    const {room,mode,player,nearby,turns,lastCommand}=await state();
    throw Error(reason+' '+JSON.stringify({room,mode,player,nearby,turns,lastCommand}));
  }
  async function drain(){
    const lines=[];
    for(let i=0;i<140;i++){
      const s=await until(()=>true,'等待反馈');
      if(s.narrative.busy)await tick(160);
      else if(s.mode==='dialogue'){
        lines.push(s.dialogue.text);
        if(track==='--track-wall' && /绕过碉堡|一蹦一跳地来到你身旁/.test(s.dialogue.text)){
          await tick(140);
          await shot(s.dialogue.text.includes('绕过')?'glimpse':'caught-up');
        }
        if(track==='--track-crossing' && s.room==='tower_far_south_highway' && /烟斗|消失在掩体/.test(s.dialogue.text)){
          await tick(65);
          await shot(s.dialogue.text.includes('烟斗')?'look-back':'doorway');
        }
        if(touch){
          const center=await page.locator('#next').evaluate(button=>{
            const box=button.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
            return {x,y,hit:document.elementFromPoint(x,y)?.closest('button')?.id};
          });
          assert.equal(center.hit,'next','触屏点击处应为可见的对白按钮');
          await page.touchscreen.tap(center.x,center.y);
        }else await click('#next');
      }
      else return lines;
    }
    throw Error('叙事未收起');
  }
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox();
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+x*b.width,y:b.y+b.height*.45}))});
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function progress(){await menu();await press(page.getByRole('tab',{name:'探索进度'}));}
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox(),coords=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...coords);else await page.mouse.click(...coords);
  }
  async function load(file=source,{birdVisible}={}){
    const saved=JSON.parse(await readFile(file)).engine.state;
    await progress();await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.mode!=='paused'&&s.room===saved.room&&s.turns===saved.turns,'读取已走过的存档');await drain();
    const s=await state();
    assert.equal(s.score,saved.score);
    if(track?.startsWith('--track-stair-')||track?.startsWith('--track-shadow-dish-')||track?.startsWith('--track-shadow-moor-')||trackSource?.[2]==='the_river')assert.equal(s.roadrunner,null);
    else assert.equal(s.roadrunner.visible,birdVisible??(saved.room!==cabin));
    if(saved.counters.desert_clock_arrival_turn==null)assert.equal(s.desertClock,null);
    else assert.equal(s.desertClock.seconds,4*3600+58*60+45+(saved.turns-saved.counters.desert_clock_arrival_turn)*15);
  }
  async function saveReload(name,expectedWallet,discoveredItems={},baseline=original){
    const before=await state();await progress();await click('#save-now');
    assert.match(await page.locator('#save-message').innerText(),/已保存当前探索进度/);
    const download=page.waitForEvent('download');await click('#export-save');
    const file=join(output,device+'-'+name+'.json');await(await download).saveAs(file);
    const saved=JSON.parse(await readFile(file)).engine.state;
    const {wallet,snapshot,...possessions}=saved.itemLoc;
    const {wallet:priorWallet,snapshot:priorSnapshot,...priorPossessions}=baseline.itemLoc;
    assert.deepEqual(possessions,{...priorPossessions,...discoveredItems});
    if(expectedWallet){
      assert.equal(wallet,expectedWallet);
      assert.equal(snapshot,'wallet');
    }else if(priorWallet!==undefined||priorSnapshot!==undefined){
      assert.equal(wallet,priorWallet);assert.equal(snapshot,priorSnapshot);
    }
    assert.equal(saved.room,before.room);assert.equal(saved.turns,before.turns);
    await page.reload();await click('#continue-save');await until(s=>s.room===saved.room&&s.turns===saved.turns,'恢复中');await drain();
    const after=await state();
    assert.deepEqual(after.roadrunner,before.roadrunner);assert.deepEqual(after.desertClock,before.desertClock);
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    assert.deepEqual([after.player.x,after.player.y],[before.player.x,before.player.y]);
    records.push({save:name,room:saved.room,turns:saved.turns});return file;
  }
  async function map(visited,name,sandOrigin,connections=[],detail){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    const opened=await until(s=>s.mode==='map','打开地图');
    assert.equal(opened.map.selected,before.room);assert.equal(opened.map.chapter,'desert');
    const ids=await page.locator('.chapter-map [data-room-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.roomId));
    const edges=await page.locator('.chapter-map [data-from][data-to]').evaluateAll(lines=>lines.map(n=>[n.dataset.from,n.dataset.to].sort().join('|')));
    for(const id of [base,west,northwest,road,outer,sand,'sw_of_tower','tower_southern_desert','tower_desert_crossroads','tower_southwest_road','tower_northern_desert','tower_eastern_desert','tower_eastern_foothills','ranch_foothills','north_of_tower','ne_of_tower','east_of_tower','south_of_tower','tower_south_highway','tower_far_south_highway','tower_crossroads_highway','tower_roadside_shed','behind_shed','highway_western_desert','highway_eastern_desert','southern_dirt_road','southern_foothills','shallow_crater'])assert.equal(ids.includes(id),visited.has(id),id);
    for(const pair of [[base,west],[west,northwest],[base,northwest],[northwest,road],[road,outer]]){
      assert.equal(edges.includes([...pair].sort().join('|')),pair.every(id=>visited.has(id)),pair.join(' ↔ '));
    }
    for(const [from,to] of connections){
      assert.ok(ids.includes(from)&&ids.includes(to)&&edges.includes([from,to].sort().join('|')),from+' ↔ '+to);
    }
    if(sandOrigin){
      assert.ok(edges.includes([sandOrigin,sand].sort().join('|')),'已走过的公路和荒漠在地图上相连');
    }
    assert.ok(!edges.includes([northwest,'paved_road_1'].sort().join('|')));
    if(detail)assert.match(await page.locator('.chapter-map-detail').innerText(),detail);
    await shot(name);await click('.chapter-map-close');
    const closed=await state();assert.equal(closed.turns,before.turns);assert.equal(closed.mode,'exploring');
    assert.deepEqual(closed.desertClock,before.desertClock);records.push({map:name,visible:[...visited]});
  }
  async function watch(){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-time');}else await page.keyboard.press('t');
    await until(s=>s.lastCommand==='time'&&s.mode==='dialogue','查看手表');
    const lines=await drain();
    if(before.desertClock)assert.ok(lines.some(line=>line.includes(before.desertClock.display.split(' ')[0])));
    else assert.match(lines.join(' '),/没有记录沙漠当地时间/);
    assert.equal((await state()).turns,before.turns);records.push({time:before.desertClock?.display??null,room:before.room});
  }
  async function walkWithKeys(room,points){
    const input=new Set();
    for(const [x,y] of points){
      for(let i=0;i<65;i++){
        const s=await state();
        if(s.room!==room||s.processing||s.mode!=='exploring')return [...input];
        const dx=x-s.player.x,dy=y-s.player.y;
        if(Math.hypot(dx,dy)<=3)break;
        const keys=[];
        if(Math.abs(dx)>Math.abs(dy)*.4&&Math.abs(dx)>1)keys.push(dx>0?'d':'a');
        if(Math.abs(dy)>Math.abs(dx)*.4&&Math.abs(dy)>1)keys.push(dy>0?'s':'w');
        input.add(keys.join('+'));
        for(const key of keys)await page.keyboard.down(key);
        try{await tick(32);}finally{for(const key of keys)await page.keyboard.up(key);}
      }
    }
    return [...input];
  }
  async function walk(dir,to,entrance,{moves=20,interrupted=false,arrivesAtDeadline=false,returnExit=true,refused=false,refusalText=/荒漠|荒地|沙漠/,birdFollows=true,arrivalText}={}){
    const before=await state(),targets=[to].flat();
    const exit=before.exits.find(e=>e.dir===dir&&(targets.includes(e.target)||refused));
    assert.ok(exit,before.room+' '+dir+' → '+to);await tick(550);
    const [nearPoint,...rest]=approaches[before.room][dir];
    let [x,y]=nearPoint;
    if(touch){
      // A tap on a nearby sign travels immediately; approach on exposed ground first.
      const {objects,routeMarker}=await state();
      const exposed=([px,py])=>{
        const onMarker=routeMarker && px>=routeMarker.left && px<=routeMarker.left+routeMarker.width
          && py>=routeMarker.top && py<=routeMarker.top+routeMarker.height;
        return !onMarker && !pointerTarget(objects,{x:px,y:py},{padding:10});
      };
      if(!exposed(nearPoint)){
        const clear=rest.find(p=>exitDistance(exit,{x:p[0],y:p[1]})>exit.radius+2&&exposed(p));
        assert.ok(clear,'没有露出地面的接近点 '+before.room+' '+dir);
        [x,y]=clear;
      }
    }
    if(touch||!await walkCoveredPoint({state,tick,keyboard:page.keyboard},before,x,y))await point(x,y);
    const near=await until(s=>!s.navigation.path.length,'靠近画中的路口');
    assert.equal(near.room,before.room);assert.equal(near.turns,before.turns);
    assert.ok(Math.hypot(near.player.x-x,near.player.y-y)<7,'脚点没有抵达绘制的小路 '+[x,y]);
    let after,input;
    const crossed=s=>s.room!==before.room||(interrupted&&s.dead)||(refused&&s.lastCommand===dir&&s.mode==='dialogue');
    if(touch){
      input='touch';
      const flats=['tower_northern_desert','tower_eastern_desert','tower_eastern_foothills','north_of_tower','ne_of_tower','east_of_tower','highway_eastern_desert','highway_western_desert','southern_foothills'];
      const junction=before.room==='junction_western_desert' ||
        (exit.target==='junction_western_desert' && ['tower_far_south_highway','tower_crossroads_highway','tower_desert_crossroads'].includes(before.room));
      const ridge=before.room==='ranch_foothills' || (exit.target==='ranch_foothills' && before.chapter==='desert');
      const northSouth=['base_of_tower','south_of_tower','tower_south_highway','tower_far_south_highway','tower_roadside_shed'];
      const paved=northSouth.includes(before.room)&&northSouth.includes(exit.target)&&before.room!==exit.target;
      if(!refused && exitDistance(exit,near.player)>=55 &&
        (paved || before.room===sand && dir==='ne' || ridge || junction || flats.includes(exit.target) || flats.includes(before.room))){
        assert.equal(near.routeMarker?.exit?.dir===dir,false);
        await point(exit.x,exit.y);
        const preview=await until(s=>s.routeMarker?.exit?.dir===dir&&!s.navigation.path.length,'远点先看路 '+dir);
        assert.equal(preview.room,before.room);
        assert.equal(preview.turns,before.turns);
        assert.deepEqual(preview.inventory,before.inventory);
        assert.deepEqual(preview.desertClock,before.desertClock);
      }
      await point(exit.x,exit.y);after=await until(crossed,'触屏走出 '+dir);
    }else{
      input=await walkWithKeys(before.room,rest);
      after=await until(crossed,'沿绘制道路持键 '+input.join(','));
    }
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    if(refused){
      assert.equal(after.room,before.room);assert.equal(after.turns,before.turns);
      const lines=await drain();assert.match(lines.join(' '),refusalText);
      records.push({refused:dir,lines,turns:after.turns});return;
    }
    if(interrupted){
      if(arrivesAtDeadline)assert.ok(targets.includes(after.room));else assert.equal(after.room,before.room);
      assert.ok(after.dead);
      assert.equal(after.turns,original.counters.desert_clock_arrival_turn+124);
      await drain();assert.equal((await state()).ending.phase,'bank');
      for(const phase of ['bank','boat','aboard']){
        assert.equal((await state()).ending.phase,phase);
        if(touch)await click('#ending-next');else await page.keyboard.press('f');
      }
      await shot('sand-out-of-time');await click('#ending-restore');
      await until(s=>!s.ending&&!s.dead&&s.room===before.room,'沿途到时后恢复');await drain();
      const restored=await state();assert.equal(restored.turns,before.turns);
      assert.deepEqual(restored.inventory,before.inventory);
      records.push({interrupted:dir,room:after.room,turns:after.turns,restored:before.turns});return;
    }
    assert.ok(targets.includes(after.room),after.room+' 应为 '+targets.join('/'));
    assert.equal(after.turns-before.turns,moves);
    if(before.desertClock)assert.equal(after.desertClock.seconds-before.desertClock.seconds,moves*15);
    else assert.equal(after.desertClock,null);
    assert.equal(after.navigation.arrival?.fromRoom,before.room);
    const expectedEntrance=typeof entrance==='object'?entrance[after.room]:entrance;
    if(expectedEntrance)assert.equal(after.navigation.arrival?.entrance,expectedEntrance);
    const expectedReturn=typeof returnExit==='function'?returnExit(after.room):returnExit;
    assert.equal(after.navigation.arrival.matched,expectedReturn);
    assert.ok(after.exits.every(e=>exitDistance(e,after.player)>e.radius),'返程落点落在出口感应范围内');
    assert.ok(after.roadrunner.joined);assert.equal(after.roadrunner.visible,birdFollows);
    assert.equal(after.roadrunner.birdRoom,birdFollows?after.room:before.roadrunner.birdRoom);
    const lines=await drain();
    if(arrivalText)assert.match(lines.join(' '),arrivalText);
    await until(s=>s.art==='loaded'&&s.mode==='exploring','抵达后显示场景');
    records.push({from:before.room,dir,to:after.room,entrance:after.navigation.arrival?.entrance,approach:[x,y],input,feet:[after.player.x,after.player.y],moves:[before.turns,after.turns],time:after.desertClock?.display??null});
    await shot(before.room+'-to-'+after.room);await watch();
  }
  async function inspect(noun,reply,paintedPoint,command='examine '+noun,standingPoint){
    const before=await state(),id=before.room+':'+noun,o=before.objects.find(o=>o.id===id);assert.ok(o,id);
    if(touch)await point(...(paintedPoint||pointerCenter(o)));
    else{
      await point(...(standingPoint||[o.x,o.y]));await until(s=>!s.navigation.path.length,'接近 '+id);
      if(standingPoint)await walkWithKeys(before.room,[[o.x,o.y]]);
      assert.equal((await state()).nearby,o.label);await page.keyboard.press('f');
    }
    const examined=await until(s=>s.lastCommand===command&&s.mode==='dialogue','查 '+id);
    assert.equal(examined.turns,before.turns+1);await shot(before.room+'-'+noun+(outerRoad?'-'+command.split(' ')[0]:''));
    const lines=await drain();assert.match(lines.join(' '),reply);
    records.push({inspect:id,command,lines});
  }
  async function outerEdge(fatal){
    const before=await state(),exit=before.exits.find(e=>e.dir==='nw');
    assert.ok(exit,'画中的公路北端');
    const [[x,y],...last]=approaches[outer].nw;
    await tick(550);
    if(touch&&before.flags.includes('tower_outer_shelters_recognized')){
      const m=(await state()).routeMarker;
      assert.ok(!m?.exit||x<m.left||x>m.left+m.width||y<m.top||y>m.top+m.height,
        '西北路标不能拦截退回公路的触点 '+[x,y]);
    }
    if(touch||!await walkCoveredPoint({state,tick,keyboard:page.keyboard},before,x,y))await point(x,y);
    const ready=await until(s=>!s.navigation.path.length,'走近西北端');
    assert.ok(Math.hypot(ready.player.x-x,ready.player.y-y)<7);assert.ok(!ready.dead);assert.equal(ready.turns,before.turns);
    const hold=last[0][0]>x?'d':'a';
    if(touch)await point(exit.x,exit.y);
    else await page.keyboard.down(hold);
    let lines;
    try{
      await until(s=>s.lastCommand==='nw'&&s.mode==='dialogue','继续走到公路尽头');
      lines=await drain();await tick(950);
      if(!fatal)assert.equal((await state()).mode,'exploring','保持方向键时不能越过刚读到的警告');
    }finally{if(!touch)await page.keyboard.up(hold);}
    const after=await state();
    assert.equal(after.room,outer);assert.equal(after.turns,before.turns);assert.equal(after.score,before.score);
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.dead,fatal);
    if(fatal){assert.equal(after.ending.phase,'bank');assert.ok(after.flags.includes('tower_outer_road_terminal_river'));}
    else{
      assert.match(lines.join(' '),/看看远处.*房舍/);
      assert.ok(after.flags.includes('tower_outer_shelters_recognized'));
    }
    records.push({edge:'nw',fatal,keptTurns:after.turns,lines});
  }
  async function restoreFromRiver(name){
    const endingState=await state();
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);
      if(touch)await click('#ending-next');else await page.keyboard.press('f');
    }
    assert.equal((await state()).ending.phase,'menu');
    await shot('river-'+name);await click('#ending-restore');
    await until(s=>!s.ending&&!s.dead&&s.room===outer,'回到生前的路上');await drain();
    const restored=await state();
    assert.ok(restored.flags.includes('tower_outer_shelters_recognized'));
    assert.equal(restored.turns,endingState.turns);assert.equal(restored.score,endingState.score);
    await watch();records.push({restored:name,room:outer,turns:restored.turns});
  }
  async function doorImage(name){
    // Match the standing position so neither the player nor the bird covers the door.
    await point(298,192);await until(s=>!s.navigation.path.length,'移到同一处路面观察车门');
    await shot('jeep-'+name);
    return page.locator('canvas').evaluate(canvas=>{
      const ctx=canvas.getContext('2d'),scale=canvas.width/480,pixels=[];
      for(let y=127;y<147;y+=2)for(let x=365;x<384;x+=2){
        const rgba=ctx.getImageData(Math.round(x*scale),Math.round(y*scale),1,1).data;
        pixels.push(rgba[0],rgba[1],rgba[2]);
      }
      return pixels;
    });
  }
  async function bag(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
  }
  async function part(suffix,paintedPoint){
    const s=await state(),id=s.room+':'+suffix,target=s.objects.find(o=>o.id===id);
    assert.ok(target,id);
    if(touch){await point(...(paintedPoint||pointerCenter(target)));return;}
    if(s.room===cabin){
      for(let i=0;i<s.objects.length&&((await state()).nearby!==target.label);i++)await page.keyboard.press('ArrowRight');
    }else{
      await point(target.x,target.y);await until(v=>!v.navigation.path.length,'走近 '+id);
    }
    assert.equal((await state()).nearby,target.label);await page.keyboard.press('f');
  }
  async function cabinAction(command,trigger,{moves=1,to,reply,shotName,choice}={}){
    const before=await state();await trigger();
    const after=await until(s=>s.lastCommand===command&&(s.mode==='dialogue'||s.room!==before.room||s.turns!==before.turns),command);
    assert.equal(after.turns,before.turns+moves);
    assert.equal(after.desertClock.seconds,before.desertClock.seconds+15*moves);
    assert.equal(after.score,before.score);assert.equal(after.room,to||before.room);
    if(shotName)await shot(shotName);
    let lines=[];
    if(choice){
      for(let i=0;i<12;i++){
        const s=await state();assert.equal(s.mode,'dialogue');lines.push(s.dialogue.text);
        if(await page.locator(choice).isVisible())break;
        await click('#next');
      }
      assert.ok(await page.locator(choice).isVisible(),choice);
    }else lines=await drain();
    if(reply)assert.match(lines.join(' '),reply);
    records.push({command,room:after.room,turns:[before.turns,after.turns],lines});
    return after;
  }
  async function selectWallet(){
    if((await state()).heldItem==='wallet')return;
    await bag();await press(page.getByRole('button',{name:'钱包',exact:true}));
  }
  async function walletOption(id,command,options={}){
    await selectWallet();await bag();return cabinAction(command,()=>click(id),options);
  }
  async function playParkedJeep(){
    await load();await watch();
    let s=await state();
    assert.ok(!s.flags.includes('tower_outer_jeep_door_open'));assert.ok(s.roadrunner.visible);
    s=await cabinAction('enter jeep',()=>part('jeep-seat'),{to:cabin});
    const entry=records.at(-1).lines.join(' ');
    assert.match(entry,/开车的人走得十分匆忙/);assert.doesNotMatch(entry,/钱包/);
    assert.ok(s.flags.includes('tower_outer_jeep_door_open'));assert.equal(s.roadrunner.visible,false);
    await saveReload('first-inside-jeep',cabin);await shot('cabin-open');await watch();
    await cabinAction('examine seat',()=>part('seat'),{reply:/座|椅/});
    await cabinAction('examine radio',()=>part('radio',[309,167]),{reply:/固定在车厢地板/,shotName:'radio-at-feet'});
    await cabinAction('close door',()=>part('door'),{reply:/关/});
    await cabinAction('out',()=>part('exit'),{moves:0,reply:/关|开/});
    await saveReload('inside-closed-jeep',cabin);await shot('cabin-closed');
    await cabinAction('open door',()=>part('door'),{reply:/开/});
    const beforeWallet=await saveReload('before-first-wallet',cabin);
    await cabinAction('examine wallet',()=>part('wallet',[210,202]),{reply:/钱包/,choice:'#wallet-fold'});
    await cabinAction('open wallet',()=>click('#wallet-fold'),{reply:/照片/});
    await saveReload('opened-floor-wallet',cabin);await shot('photo-visible-on-floor');
    await cabinAction('examine snapshot',()=>part('snapshot',[229,199]),{reply:/男孩.*镜头/});
    await cabinAction('close wallet',()=>part('fold',[191,201]),{reply:/合上/});
    assert.ok(!(await state()).objects.some(o=>o.id===cabin+':snapshot'));
    await load(beforeWallet);
    await cabinAction('examine wallet',()=>part('wallet',[210,202]),{reply:/钱包/,choice:'#wallet-fold'});
    await cabinAction('open wallet',()=>click('#wallet-fold'),{reply:/照片/,choice:'#wallet-fold'});
    s=await cabinAction('close wallet',()=>click('#wallet-fold'),{reply:/合上/});
    assert.ok(!s.inventory.includes('wallet'));assert.ok(s.objects.some(o=>o.id===cabin+':wallet'));
    await cabinAction('examine seat',()=>part('seat'),{reply:/开车的人走得十分匆忙/});
    assert.doesNotMatch(records.at(-1).lines.join(' '),/钱包/);
    await cabinAction('examine wallet',()=>part('wallet'),{choice:'#wallet-pickup'});
    s=await cabinAction('take wallet',()=>click('#wallet-pickup'));
    assert.ok(s.inventory.includes('wallet'),'原有背包能否装下钱包');
    assert.ok(!s.objects.some(o=>o.id===cabin+':wallet'));
    await selectWallet();await cabinAction('examine wallet',()=>click('#held-item'),{reply:/钱包/});
    await walletOption('#inventory-wallet-toggle','open wallet');
    await walletOption('#inventory-wallet-look','look in wallet',{reply:/照片|相片/,choice:'#wallet-see-photo'});
    await cabinAction('examine snapshot',()=>click('#wallet-see-photo'),{reply:/男孩.*镜头/,choice:'#wallet-recognize-boy',shotName:'photo-in-wallet'});
    await cabinAction('examine boy in snapshot',touch?()=>point(240,130):()=>click('#wallet-recognize-boy'),{reply:/泡泡|吹泡/,choice:'#wallet-take-photo',shotName:'recognize-boy'});
    s=await cabinAction('take snapshot',()=>click('#wallet-take-photo'));assert.ok(s.inventory.includes('snapshot'));
    await walletOption('#inventory-wallet-insert','put snapshot in wallet');
    await saveReload('opened-wallet-in-jeep','inventory');
    await walletOption('#inventory-wallet-toggle','close wallet');
    await saveReload('closed-wallet-in-jeep','inventory');
    s=await cabinAction('out',()=>part('exit'),{to:outer});
    assert.ok(s.roadrunner.visible);assert.equal(s.roadrunner.birdRoom,outer);assert.ok(s.inventory.includes('wallet'));
    assert.equal(s.navigation.arrival?.fromRoom,cabin);
    await saveReload('beside-jeep-with-wallet','inventory');await watch();
    if((await state()).heldItem)await click('#clear-hand');
    await walk('se',road,'nw');await saveReload('returned-road-with-wallet','inventory');
  }
  async function playSouthwestDesert(){
    const arrivedOuter=join(process.env.PLAYED_OUTER_ROAD_DIR||join(evidence,'t120t122-accepted'),device+'-outer-road-arrival.json');
    const lateWallet=join(process.env.PLAYED_WALLET_DIR||join(evidence,'t123t125-accepted'),device+'-beside-jeep-with-wallet.json');
    const entrances={[road]:'s',[outer]:'sw',[northwest]:'sw'};
    for(const [origin,file,dir,arrival] of [[road,source,'s','n'],[outer,arrivedOuter,'sw','ne']]){
      await load(file);const prior=JSON.parse(await readFile(file)).engine.state;
      const known=new Set(prior.visited.filter(id=>[base,west,northwest,road,outer,sand].includes(id)));
      await map(known,'before-sand-from-'+origin);
      if(origin===outer){
        await cabinAction('enter jeep',()=>part('jeep-seat'),{to:cabin});
        await cabinAction('examine wallet',()=>part('wallet',[210,202]),{reply:/钱包/,choice:'#wallet-pickup'});
        await cabinAction('take wallet',()=>click('#wallet-pickup'));
        await cabinAction('out',()=>part('exit'),{to:outer});
        assert.ok((await state()).inventory.includes('wallet'));
      }
      await walk(dir,sand,arrival);known.add(sand);
      const wallet=origin===outer?'inventory':undefined;
      const checkpoint=await saveReload('sand-from-'+origin,wallet);
      await map(known,'sand-from-'+origin+'-map',origin);
      const before=await state();
      for(const [x,y] of [[173,185],[281,212]]){
        await point(x,y);const s=await until(v=>!v.navigation.path.length,'走过沙面');
        assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<7);assert.equal(s.turns,before.turns);
      }
      for(const rejected of (origin===road?['w','nw']:['sw'])){
        await walk(rejected,sand,undefined,{refused:true});
      }
      await walk('n',origin,entrances,{moves:30});await saveReload('north-return-'+origin,wallet);
      await load(checkpoint);await walk('ne',origin,entrances,{moves:30});
      const east=origin===outer?[northwest,road]:[road];
      await load(checkpoint);await walk('e',east,entrances,{moves:30});
      await load(checkpoint);await inspect('mountains',/群山/,[410,83]);
      await walk('e',east,entrances,{moves:30});
    }
    await load(lateWallet);await walk('sw',sand,'ne');
    await saveReload('sand-last-live-wallet','inventory');
    await walk('n',outer,'sw',{interrupted:true});await watch();
  }
  async function playOuterRoad(){
    const known=new Set([base,west,northwest,road,outer].filter(id=>original.visited.includes(id)));
    await load();await watch();await map(known,'road-before-exploring');
    await walk('nw',outer,'se');known.add(outer);
    const fresh=await saveReload('outer-road-arrival');await map(known,'outer-road-discovered');
    await inspect('jeep',/泥.*关着/);const closed=await doorImage('closed');
    await inspect('jeep-door',/关着/,undefined,'examine door');
    await inspect('jeep-door',/打开/,undefined,'open door');
    const opened=await doorImage('open');
    const changed=opened.filter((v,i)=>Math.abs(v-closed[i])>12).length;
    assert.ok(changed>20,'开闭画面的车门区域应该有明显变化');
    await saveReload('outer-road-open-door');assert.deepEqual(await doorImage('restored-open'),opened);
    await inspect('jeep',/泥.*开着/);
    await inspect('jeep-door',/关上/,undefined,'close door');
    assert.deepEqual(await doorImage('closed-again'),closed);records.push({doorPixelsChanged:changed});
    await walk('se',road,'nw');await saveReload('returned-inner-road');await map(known,'both-road-stretches');
    await load(fresh);await inspect('jeep',/泥.*关着/);
    assert.ok(!(await state()).flags.includes('tower_outer_shelters_recognized'));
    await outerEdge(false);await saveReload('outer-road-warned');await outerEdge(true);await restoreFromRiver('warned');
    await load(fresh);await inspect('shelters',/照得透亮/);await saveReload('outer-road-examined');
    await outerEdge(true);await restoreFromRiver('examined');
  }
  try{
    await page.goto(url,{timeout:20000});await click('#start');await drain();
    if(house){
      const {playRanchHouse}=await import('./browser-house-encounter.mjs');
      await playRanchHouse({page,load,state,click,menu,until,tick,records,drain,point,shot,source,original,saveReload,touch,touchSession,map},house);
      return;
    }
    if(trail){
      const {playRanchTrail}=await import('./browser-ranch-trail.mjs');
      await playRanchTrail({page,load,state,click,menu,until,tick,records,drain,point,shot,source,original,saveReload,touch,output,touchSession});
      return;
    }
    if(process.argv.includes('--windmill-ridge')){
      const {playWindmillRidge}=await import('./browser-windmill-ridge.mjs');
      await playWindmillRidge({load,walk,saveReload,state,approaches,source,records,device,page,click,menu,until,shot,point,tick,touchSession,walkWithKeys,drain});return;
    }
    if(process.argv.includes('--north-ranch-ridge')){
      const {playNorthRanchRidge}=await import('./browser-north-ranch-ridge.mjs');
      await playNorthRanchRidge({load,walk,saveReload,state,approaches,source,records,device,evidence,page,click,menu,until,shot});return;
    }
    if(process.argv.includes('--ridge-northwest')){
      const {playNorthwestRidge}=await import('./browser-northwest-ridge.mjs');
      await playNorthwestRidge({load,walk,state,saveReload,map,approaches,source,records,page});return;
    }
    if(process.argv.includes('--ridge-west')){
      const {playWesternRidge}=await import('./browser-western-ridge.mjs');
      await playWesternRidge({load,walk,state,saveReload,map,approaches,source,records,device,evidence});return;
    }
    if(isRanchRoute(process.argv)){
      await playRanchRunning({load,saveReload,state,evidence,device,point,until,page,tick,click,menu,records,drain,watch,shot,touchSession,walkWithKeys,walk,approaches,source,map,inspect});return;
    }
    if(process.argv.includes('--ranch-reservoir-time')||process.argv.includes('--north-reservoir-time')){
      const {playReservoirTime,playNorthernReservoirTime}=await import('./browser-ranch-reservoir-time.mjs');
      const playRoute=process.argv.includes('--north-reservoir-time')?playNorthernReservoirTime:playReservoirTime;
      await playRoute({load,walk,saveReload,state,approaches,evidence,device,point,until,page,tick,records});return;
    }
    if(process.argv.includes('--map-controls')){
      const {checkMapControls}=await import('./browser-map-controls.mjs');
      await checkMapControls({load,state,menu,click,page,device,evidence,shot,records});return;
    }
    if(process.argv.includes('--ranch-sand-paths')||process.argv.includes('--southwest-ranch-sand')||process.argv.includes('--southeast-ranch-sand')||process.argv.includes('--ranch-foothills')){
      const {playRanchSandPaths}=await import('./browser-ranch-sand-paths.mjs');
      await playRanchSandPaths({load,walk,saveReload,state,inspect,approaches,source,records,evidence,device,page,menu,click,point,until,drain,shot});return;
    }
    if(process.argv.includes('--crater-washes')){
      const {playCraterWashes}=await import('./browser-crater-washes.mjs');
      await playCraterWashes({load,walk,saveReload,state,map,approaches,source,records,evidence,device,point,until});return;
    }
    if(southFoothills){
      const {playSouthFoothills}=await import('./browser-south-foothills.mjs');
      await playSouthFoothills({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device,page,click,point,until,drain,shot});return;
    }
    if(southernDirt){
      const {playSouthernDirt}=await import('./browser-southern-dirt-road.mjs');
      await playSouthernDirt({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device});return;
    }
    if(highwayEasternDesert){
      const {playHighwayEasternFlat}=await import('./browser-highway-eastern-flat.mjs');
      await playHighwayEasternFlat({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device,page});return;
    }
    if(highwayWesternDesert){
      const {playWesternFlat}=await import('./browser-western-flat.mjs');
      await playWesternFlat({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device});return;
    }
    if(roadsideShed){
      const {playRoadsideShed}=await import('./browser-roadside-shed.mjs');
      await playRoadsideShed({load,walk,saveReload,watch,state,map,inspect,approaches,source,records,page,menu,click});return;
    }
    if(crossroadsHighway){
      const {playCrossroadsHighway}=await import('./browser-south-highway.mjs');
      await playCrossroadsHighway({load,walk,saveReload,inspect,map,approaches,evidence,device,source,records});return;
    }
    if(southHighway){
      const {playSouthHighway}=await import('./browser-south-highway.mjs');
      await playSouthHighway({load,walk,saveReload,watch,state,map,inspect,approaches,source,records});return;
    }
    if(process.argv.includes('--south-tower')){
      const {playSouthTower}=await import('./browser-south-tower.mjs');
      await playSouthTower({load,walk,saveReload,state,map,inspect,approaches,page,menu,click,source,records,evidence,device});return;
    }
    if(process.argv.includes('--east-tower')){
      const {playEastTower}=await import('./browser-east-tower.mjs');
      await playEastTower({load,walk,saveReload,state,map,inspect,approaches,page,source,records});return;
    }
    if(process.argv.includes('--tower-north')||process.argv.includes('--northeast-tower')){
      const options={load,walk,saveReload,watch,state,map,inspect,approaches,device,evidence,records,page,shot,source};
      if(process.argv.includes('--tower-north')){
        const {playTowerNorth}=await import('./browser-tower-north.mjs');
        await playTowerNorth(options);
      }else{
        const {playNortheastTower}=await import('./browser-northeast-tower.mjs');
        await playNortheastTower(options);
      }
      return;
    }
    if(process.argv.includes('--eastern-foothills')){
      const {playEasternFoothills}=await import('./browser-eastern-foothills.mjs');
      await playEasternFoothills({load,walk,saveReload,watch,state,map,inspect,approaches,device,evidence,records});return;
    }
    if(process.argv.includes('--eastern-flat')){
      const {playEasternFlat}=await import('./browser-eastern-flat.mjs');
      await playEasternFlat({load,walk,saveReload,state,map,inspect,approaches,device,evidence,records});return;
    }
    if(process.argv.includes('--northern-flat')){
      const {playNorthernFlat}=await import('./browser-northern-flat.mjs');
      await playNorthernFlat({load,walk,saveReload,state,map,inspect,approaches,device,evidence,records});return;
    }
    if(process.argv.includes('--southwest-highway')){
      const {playSouthwestHighway}=await import('./browser-southwest-highway.mjs');
      await playSouthwestHighway({load,walk,saveReload,state,map,inspect,approaches,device,evidence,records});return;
    }
    if(process.argv.includes('--southern-crossroads')){
      const {playSouthernDesert}=await import('./browser-southern-desert.mjs');
      await playSouthernDesert({load,walk,saveReload,watch,shot,approaches,state,inspect,map,point,until,device,evidence});return;
    }
    if(process.argv.includes('--tower-flank')){
      const {playTowerFlank}=await import('./browser-tower-flank.mjs');
      await playTowerFlank({load,walk,saveReload,watch,shot,approaches,state});return;
    }
    if(southwestDesert){await playSouthwestDesert();return;}
    if(parkedJeep){await playParkedJeep();return;}
    if(outerRoad){
      await playOuterRoad();
      return;
    }
    for(const [i,route] of routes.entries()){
      await load();const visited=new Set([base]);await map(visited,'departure-map-'+i);
      for(const [dir,to,entrance] of route){
        await walk(dir,to,entrance);visited.add(to);
        if(i===0&&to===west){
          await inspect('tower',/灰色.*地平线/);await inspect('framework',/箱形框架/,[150,76]);await inspect('trail',/土路向南北/);
        }
        if(i===1&&to===northwest){await inspect('road',/路/);await inspect('mountains',/山/);}
        if(i===2&&to===road)await inspect('road',/东南.*西北/);
        const stop=to+'-on-'+dir;
        await saveReload(['forward-','reverse-','pavement-'][i]+stop);await map(visited,'map-'+i+'-'+stop);
      }
    }
  }catch(e){await shot('failure');records.push({failure:e.message,state:await state().catch(()=>null)});throw e;}finally{await page.close();}
}
try{
  for(const touch of [false,true])await play(touch);assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
