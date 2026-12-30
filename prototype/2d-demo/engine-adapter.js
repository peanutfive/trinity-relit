import {openTurnFlag,leavesTurnOpen} from './ranch-open-turn.js';
import {parseBankContact,freeBankContact,handleBankContact} from './reservoir-entry.js';
import {parseHallwayView,freeHallwayView,handleHallwayView} from './hallway-observation.js';
import {parseIcehouse} from './icehouse-observation.js';
import {parseMillFoot,handleMillFoot} from './windmill-foot.js';
import {parseKitchenPipes,handleKitchenPipes} from './kitchen-pipes.js';
import {noteSoutheastCrossing,southeastPassage} from './southeast-gate.js';
import {handleSalvage} from './reservoir-salvage.js';
import {parseWaterCargo,handleWaterCargo} from './reservoir-cargo.js';
import {parseSlopePack,handleSlopePack} from './slope-pack.js';
import {parseSkinkCauldron,freeSkinkCauldron,handleSkinkCauldron} from './cottage-skink-cauldron.js';
import {parseSouthDesert,freeSouthDesertObservation} from './south-desert-story.js';
import {ROADSIDE_SHED} from './roadside-shed-story.js';
import {freeShedKey,handleShedKey,parseShedKey} from './shed-key.js';
import {shedQuestion,answerShed,interruptShedObservation} from './shed-choice.js';
import {BLOCKHOUSE,parseBlockhouse,blockhouseRefusal,handleDogVoice,departingDog,finishBlockhouse} from './blockhouse-story.js';
import {parseBankObservation,freeBankObservation} from './reservoir-observation.js';
import {parseLandingObservation,missingLandingView} from './windmill-landing-observation.js';
import {handleTowerOuterApproach} from './tower-west-story.js';
import {parseWestFrame} from './west-frame.js';
import {trackTowerBird,birdWaitLimit,birdWaitReply} from './tower-bird-wait.js';
import {recordCraterApproach,restoreCraterApproach} from './south-tower-story.js';
import {parseParkedJeep,freeParkedJeep,handleParkedWallet} from './parked-jeep-story.js';
import {advanceSkinkCapture,freeSkinkCapture,handleSkinkCapture,parseSkinkCapture,skinkCaptureView,skinkWaitMoves} from './skink-capture.js';
import {darkTunnel,freeSkinkAction,parseSkinkAction} from './underground-skink.js';
import {advanceFlytrap,freeFlytrapAction,handleFlytrapAction,northBogTrapView,parseFlytrapAction} from './north-bog-flytrap.js';
import {advanceHiveBee,freeHiveOpening,handleHiveOpening,HIVE_ENDING,hiveOpeningView,parseHiveOpening} from './hive-opening.js';
import {parseHiveObservation,freeHiveObservation,handleHiveObservation} from './hive-observation.js';
import {parseGardenHerbs,freeGardenHerbs,handleGardenHerbs} from './garden-herbs.js';
import {parseCottageMap,freeCottageMap,handleCottageMap,noteCottageMapRoom,restoreCottageMap} from './cottage-wall-map.js';
import {parseCottageMilk,freeCottageMilk,handleCottageMilk} from './cottage-coconut-milk.js';
import {advanceCoconut,coconutView,freeCoconutAction,handleCoconutAction,parseCoconut} from './coconut-story.js';
import {freeCraterMetal,handleCraterMetal,parseCraterMetal,reportCraterMagnet,restoreCraterMetal} from './crater-metal.js';
import {advanceChasmOak,chasmBridgeView,fadeMesaDoor,freeChasmAction,handleChasmAction,mesaDoorView,parseChasmBridge,WABE_MESA} from './chasm-bridge.js';
import {advancePacificTide,freePacificTideAction,handlePacificTideAction,parsePacificTide,restorePacificTide,waitAtPacificShore} from './pacific-tide.js';
import {atModernScaffoldLanding} from './pacific-shore-story.js';
import {atModernPacificBeach,freePacificCoastAction,parsePacificCoast} from './pacific-coast.js';
import {initializePacificWatch,freePacificWatchAction,handlePacificWatchAction} from './pacific-watch.js';
import {freeOrbitReturn,handleOrbitReturn,orbitReturnView,parseOrbitReturn} from './orbit-return.js';
import {advanceOrbit,freeOrbitAction,orbitView,restoreOrbit,waterfallOrbitExit} from './orbit-story.js';
import {advanceGiantFilm,giantFilmView,handleDishAction,parseDishCommand} from './promontory-film.js';
import {restoreGarlic,parseCauldronCommand,garlicAction,unavailableGarlic,handleGarlic} from './cottage-cauldron.js';
import {handleTome,parseTomeCommand,tomeInputs} from './cottage-tome.js';
import {advanceLemming,freeLemmingAction,handleLemming,lemmingAction,lemmingBeforeMove,parseLemming,restoreLemming} from './lemming-story.js';
import {fadeTundraDoor,freeTundraAction,parseTundraPassage,restoreTundraRoute,tundraCrossingChapter,tundraDoorView} from './tundra-door.js';
import {cageAction,cageContents,freeCageAction,handleCageAction,parseCageCommand,restoreCage} from './cottage-cage.js';
import {freeCottageAction,parseCottageCommand} from './cottage-doors.js';
import {advanceIcicle,freeIcicleAction,icicleAction,icicleWaitMoves,parseIcicleCommand,performIcicleAction,restoreIcicle} from './icicle-story.js';
import {advanceBarrow,barrowDirection,barrowView,BARROW_ENDING,freeBarrowAction,initializeBarrow,parseBarrowCommand,restoreBarrow} from './barrow-story.js';
import {parseWaterfallObservation,freeWaterfallObservation} from './waterfall-discovery.js';
import {parseFallsSteps,freeFallsDirection} from './waterfall-stairs.js';
import {initializeOssuaryKey,restoreOssuaryKey,parseOssuaryBones,freeMissingSkeletonKey,handleSkeletonKey} from './ossuary-key.js';
import {freeBogAction,initializeBogLog,parseBogAction,restoreBogLog} from './bog-log-story.js';
import {burnLantern, freeLanternAction, handleLantern, lanternAction, lanternWaitMoves, parseLanternCommand,
  initializeUndergroundItems, restoreLantern} from './lantern-story.js';
import { advanceShadow, completeProjectedReturn, initializeShadow, restoreShadow, initializeVertexInstallation, vertexShadowView, waterfallDoorView,
  restoreVertexInstallation, recordVertexMirrorCrossing,legacyJapanPassage,moorDoorOpen } from './islet-shadow.js';
import {freeProjectedAction, projectedWaitMoves, reportProjectedMotion} from './projected-doors.js';
import {reservoirBottomLit,tickBreath} from './ranch-story.js';
import {departingRanchRoad} from './ranch-road-time.js';
import {canRunRanchDirection, runningHeading, runningText} from './ranch-running.js';
import {beginDesertClock,desertWaitMoves,finishDesertClock,freeDesertWatch,handleDesertWatch,interruptDesertRoad} from './desert-clock.js';
import {parseTowerLadder,freeTowerDirection,startTowerClimb,finishTowerTurn,restoreTowerExposure,towerWaitMoves,descentDeclined} from './tower-ladder.js';
import {parseTowerWatch,reportTowerWatch} from './tower-watch.js';
import {parseBulb,handleBulb} from './shack-bulb.js';
import {reportTwinSuns,solarView,untilDusk} from './river-sun.js';
import {bankObstacle} from './wabe-reflection.js';
import {blockedBog,breezeWait,reportBreeze} from './north-bog-air.js';
import {hitsCliff,parseWoodShade,reportWoodShade,inWood,woodWait} from './wood-shadow.js';
import {parseSummitView,reportSummitShade,summitWait} from './summit-story.js';
import {waitNotice} from './islet-vigil.js';
import {parseAttention} from './islet-attention.js';
import {beforeTowerReunion,crownRuby,freePerchAction,parsePerch,respondToPerch,rubyBeyondReach} from './islet-ruby.js';
import {readTrailPocket,handleTrailPocket} from './arbor-pocket.js';
import {readAlley,handleAlley} from './arbor-ground.js';
import {parseDoorThrow,handleDoorThrow,parseParcelPickup,handleParcelPickup,parseShackInspection,shackFloorDescription,noteShackDrops} from './shack-throw.js';
import {freeShackDoor,parseShackDoor,shackDoorOpen} from './shack-door.js';
import {parseShackFixture,firstSphereLook} from './shack-fixture-story.js';
import {parseShackRope} from './shack-rope.js';
import {parseTowerView} from './tower-landing.js';
import {towerRoadView} from './tower-roads.js';
import {parseCrater} from './shallow-crater.js';
import {parseRanchBedroomObservation,freeRanchBedroomObservation,handleRanchBedroomObservation,floorDescription} from './ranch-bedroom-observation.js';
import {parseRanchScreenObservation,freeRanchScreenObservation,handleRanchScreenObservation} from './ranch-screen-observation.js';
import {parseBasin,freeBasin,handleBasin} from './ranch-basin.js';
import {beforeSurfaceAction,noteSurfaceAction} from './bathroom-objects.js';
import {parseRanchYardObservation,freeRanchYardObservation,handleRanchYardObservation} from './ranch-yard-observation.js';
import {requestFromBird,parseRanchBirdOffer,freeRanchBirdOffer,handleRanchBirdOffer} from './ranch-bird-offer.js';
import {parseClosedCloset,closetFreeResponse} from './ranch-closet-story.js';
import {parseAssemblyView,freeAssemblyView} from './ranch-sealed-window.js';
import {parseWorkbench,freeWorkbench,handleWorkbench} from './ranch-workbench.js';
import {paperListing} from './ranch-paper-items.js';
import {parseCupboard,handleCupboard} from './ranch-cupboard.js';
import {handleLidTool,rubyReplaced} from './tower-lid.js';
import {parseTowerCase,caseDescription} from './tower-case.js';
import {parseClosetLemming,handleClosetLemming} from './closet-lemming.js';
import {advanceRanchCarry,darkCageTurn,freeRanchCarry,handleRanchCarry,parseRanchCarry,restoreRanchCarry} from './ranch-carry-story.js';
import {JAPAN_AIR,AIR_ENDING,advanceJapanAir,freeJapanAirAction,handleJapanAirAction,parseJapanAir} from './japan-air-story.js';
import {JAPAN_BIRD_AIR,BIRD_ENDING,advanceJapanBird,freeJapanBird,parseJapanBird,waitJapanBird} from './japan-bird-return.js';
import {fadeUndergroundDoor} from './underground-story.js';
import { GameEngine } from '../js/engine.js';
import { ferryView, startFerry } from './ferry-state.js';
import { advanceFerry, leaveFerry, waitForFerry } from './ferry-voyage.js';
import { blockedBank, unseenFerryTarget } from './ferry-shore.js';
import {reportSandbarShade,parseShadowTrail,trailReply,seesRiverShadow} from './sandbar-shadow.js';
import { missingSandbarFeature } from './sandbar-ground.js';
import { initializeRoadrunner, restoreRoadrunner, birdAtOpenDoor, advanceRoadrunner, roadrunnerAction,
  missingRoadrunnerTarget, performRoadrunnerAction, roadrunnerWait } from './roadrunner-story.js';
import { ranchCollapseDue, RANCH_RIVER_ENDING } from './river-ending-story.js';
import { beginPrologueTurn, finishPrologueTurn, restoreGardenMoves } from './prologue-ending-story.js';
import {arborLight} from './arbor-light-state.js';
import {freeArborAction,unlitArbor} from './arbor-story.js';
import { Parser } from '../js/parser.js';
import {parseCardDetail,setPrinting,freeCardDetail,readCardDetail} from './bookmark-story.js';
import { ITEMS, restorePaperback, paperbackAction, unavailablePaperback, handlePaperback } from './exploration-items.js';
import { gardenRooms } from './garden-rooms.js';
import { ROOMS, TIMERS } from '../js/data/prologue.js';

const VISUAL_CHAPTER_LOADERS = Object.freeze({
  wabe: () => import('./cemetery-story.js'),
  japan: () => import('./japan-story.js'),
  underground: () => import('./underground-story.js'),
  orbit: () => import('./orbit-story.js'),
  pacific: () => import('./pacific-mesa-story.js'),
  tundra: () => import('./tundra-story.js'),
  islet: async () => {
    const [islet, cemetery] = await Promise.all([import('./ferry-islet.js'),import('./cemetery-story.js')]);
    return {ROOMS:cemetery.withCemeteryItems(islet.ISLET_ROOMS)};
  },
  desert: () => import('./shack-story.js'),
  ranch: async () => {
    const [{ROOMS},{garments}]=await Promise.all([import('./ranch-story.js'),import('./cemetery-story.js')]);
    return {ROOMS:{...ROOMS,kitchen:{...ROOMS.kitchen,events:[...ROOMS.kitchen.events,...garments]}}};
  },
});

class ExplorationParser extends Parser {
  constructor(currentState){
    super();
    this.currentState=currentState;
    this.currentRoom=()=>currentState()?.room;
  }
  parse(input){
    const text=input.trim().toLowerCase();
    const state=this.currentState();
    if(state?.room==='lancaster_walk' && text==='walk on the grass' && !state.hasFlag('in_pram'))
      return {type:'simple',verb:'walk',noun:'grass'};
    if(state.room==='islet'&&/^go through (?:the )?(?:white )?door$/.test(text))
      return {type:'simple',verb:'enter',noun:'door'};
    // Up and the visible trail represent the same climb. Keep one road
    // on the chapter map and in the arrival solver.
    if(['forest_clearing','south_bog','meadow'].includes(state.room)&&
      /^(?:u|up|go up|climb|上|向上|上山)$/.test(text)){
      const dir=state.room==='meadow'?'n':state.room==='south_bog'?(state.flipped?'se':'sw'):(state.flipped?'e':'w');
      return {type:'direction',dir};
    }
    const trail=readTrailPocket(state,text)||readAlley(state,text)||parseShadowTrail(state,text);
    if(trail)return trail;
    const observationAtLocation=parseWoodShade(state,text)||parseSummitView(state,text)||solarView(state,text);
    if(observationAtLocation)return observationAtLocation;
    const doorOrInspection=parseAttention(state,text)||parsePerch(state,text)||parseDoorThrow(state,text)||parseShackInspection(state,text);
    if(doorOrInspection)return doorOrInspection;
    const card=parseCardDetail(state,text);
    if(card)return card;
    const keyAction=parseShedKey(state,text);
    if(keyAction)return keyAction;
    const waterCargo=parseWaterCargo(state,text);
    if(waterCargo)return waterCargo;
    const pack=parseSlopePack(state,text);
    if(pack)return pack;
    const millView=parseMillFoot(state,text);
    if(millView)return millView;
    const fixture=parseKitchenPipes(state,text)||parseCrater(state,text)||parseTowerView(state,text)||parseBulb(state,text)||parseShackDoor(state,text)||parseShackFixture(state,text)||parseShackRope(state,text)||parseTowerWatch(state,text)||parseTowerLadder(state,text)
      ||parseTowerCase(state,text)||parseCupboard(state,text)||parseWorkbench(state,text);
    if(fixture)return fixture;
    const heading = runningHeading(text);
    if (heading) {
      const command = super.parse(heading);
      return command?.type === 'direction' ? {...command, running:true} : null;
    }
    if(state.chapter==='ranch'||state.chapter==='desert'){
      const walk=/^(?:walk\s+([a-z]+)|步行(?:向|往)?([东西南北]{1,2}))$/.exec(text);
      if(walk){
        const command=super.parse(walk[1]||walk[2]);
        if(command?.type==='direction'&&/^(?:[ns][ew]?|[ew])$/.test(command.dir))return command;
      }
    }
    if(state.room==='windmill'){
      const view=parseLandingObservation(text,state);
      if(view)return view;
    }
    const contact=parseBankContact(state,text);
    if(contact)return contact;
    const interior=parseIcehouse(state,text)||parseHallwayView(state,text)||parseBankObservation(state,text)||parseBasin(state,text)||parseRanchBedroomObservation(state,text)||parseRanchScreenObservation(state,text);
    if(interior)return interior;
    const closet=parseClosetLemming(state,text)||parseClosedCloset(state,text)||parseAssemblyView(state,text);
    if(closet)return closet;
    const offer=parseRanchBirdOffer(state,text);
    if(offer)return offer;
    const yard=parseRanchYardObservation(state,text);
    if(yard)return yard;
    const ranchCarry=parseRanchCarry(state,text);
    if(ranchCarry)return ranchCarry;
    const birdReturn=parseJapanBird(state,text);
    if(birdReturn)return birdReturn;
    const desertRoad=parseBlockhouse(state,text)||parseWestFrame(state,text)||parseSouthDesert(state,text);
    if(desertRoad)return desertRoad;
    const jeep=parseParkedJeep(state,text);
    if(jeep)return jeep;
    const parcel=parseParcelPickup(state,text);
    if(parcel)return parcel;
    const air=parseJapanAir(state,text);
    if(air)return air;
    const herbs=parseGardenHerbs(state,text);
    if(herbs)return herbs;
    const wallMap=parseCottageMap(state,text);
    if(wallMap)return wallMap;
    const skink=parseSkinkCauldron(state,text) || parseSkinkCapture(state,text) || parseSkinkAction(state,text);
    if(skink)return skink;
    const observation=parseFlytrapAction(state,text) || parseHiveOpening(state,text) || parseHiveObservation(state,text);
    if(observation)return observation;
    const coconut=parseCottageMilk(state,text) || parseCoconut(state,text);
    if(coconut)return coconut;
    const coast=parsePacificTide(state,text) || parsePacificCoast(state,text);
    if(coast)return coast;
    const chasm=parseChasmBridge(this.currentState(),text);
    if(chasm)return chasm;
    const film=parseOrbitReturn(this.currentState(),text);
    if(film)return film;
    const dish=parseDishCommand(this.currentState(),text);
    if(dish)return dish;
    const tome=parseTomeCommand(this.currentState(),text);
    if(tome)return tome;
    const cauldron=parseCauldronCommand(this.currentRoom(),text);
    if(cauldron)return cauldron;
    const mouse=parseLemming(this.currentRoom(),text);
    if(mouse)return mouse;
    const cage=parseCageCommand(text);
    if(cage)return cage;
    const travel=parseTundraPassage(this.currentRoom(),text);
    if(travel)return travel;
    const cottage=parseCottageCommand(this.currentRoom(),text);
    if(cottage)return cottage;
    const metal=parseCraterMetal(this.currentRoom(),text);
    if(metal)return metal;
    const ice=parseIcicleCommand(this.currentRoom(),text);
    if(ice)return ice;
    const passage=parseBarrowCommand(this.currentRoom(),text);
    if(passage)return passage;
    const bones=parseOssuaryBones(this.currentRoom(),text);
    if(bones)return bones;
    const stairs=parseFallsSteps(this.currentRoom(),text);
    if(stairs)return stairs;
    const waterfall = parseWaterfallObservation(text);
    if (waterfall) return waterfall;
    const lamp=parseLanternCommand(text);
    if(lamp)return lamp;
    const birdOptics=text.match(/^observe (?:the )?(roadrunner|bird) (with|through) (?:the )?(?:pair of )?binoculars$/);
    if(birdOptics)return super.parse('look at '+birdOptics[1]+' '+birdOptics[2]+' binoculars');
    if(/^用(?:双筒)?望远镜(?:看|观察)(?:那只)?(?:走鹃|鸟)$/.test(text))
      return super.parse('look at roadrunner through binoculars');
    if (/^用(?:小)?(?:铲子?|铁铲|锹)(?:撬开|打开)(?:石棺|棺盖)$/.test(text))
      return super.parse('open crypt with spade');
    if (/^(?:untie (?:the )?bandage|解开(?:绷带|布条))$/.test(text))return super.parse('take bandage');
    const clothing=text.match(/^(put on|take off) (?:the )?((?:burial )?shroud|bandage)$/);
    if (clothing)return super.parse((clothing[1]==='put on'?'wear ':'remove ')+clothing[2]);
    if (/^脱下裹尸布$/.test(text))return super.parse('remove shroud');
    if (/^(?:board (?:the )?(?:dory|boat)|登艇|登船|上船)$/.test(text))return super.parse('enter dory');
    if (/^(?:get out of (?:the )?(?:dory|boat)|离艇|下船)$/.test(text))return super.parse('exit dory');
    if(/^(?:(?:turn|rotate) (?:the )?(?:brass )?ring to (?:the )?mars symbol|(?:把)?(?:铜环|符号环)(?:转至|转到|对准)火星符号)$/.test(text))
      return {type:'compound',verb:'turn',noun:'ring',prep:'to',noun2:'sixth symbol'};
    const symbol=text.match(/^(?:turn|rotate) (?:the )?(?:brass )?ring to (?:the )?(first|second|third|fourth|fifth|sixth|seventh) symbol$/);
    if(symbol)return {type:'compound',verb:'turn',noun:'ring',prep:'to',noun2:symbol[1]+' symbol'};
    const cnSymbol=text.match(/^(?:把)?(?:铜环|符号环)(?:转至|转到|对准)第([一二三四五六七])个?符号$/);
    if(cnSymbol)return {type:'compound',verb:'turn',noun:'ring',prep:'to',noun2:'第'+cnSymbol[1]+'个符号'};
    if(['压下拉杆','压下杆'].includes(text))return super.parse('push lever');
    if(['抬起拉杆','抬杆'].includes(text))return super.parse('pull lever');
    if (/^(?:put|insert|screw) (?:the )?gnomon (?:in|into) (?:the )?(?:sundial|dial|hole|socket)$/.test(text)
      || /^(?:把|将)?(?:日晷)?指针(?:装入|拧入|插入)(?:盘心|螺孔|孔中)$/.test(text)) return super.parse('put gnomon in hole');
    if (/^(?:拧下|旋下)(?:日晷)?指针$/.test(text)) return super.parse('unscrew gnomon');
    const command=super.parse(input);
    if(command)return command;
    const bog=parseBogAction(text);
    if(bog)return bog;
    if(/^(?:(?:touch|feel) (?:the )?walls?|(?:摸|触摸)(?:墙|墙壁|墙面))$/i.test(input.trim()))
      return {type:'simple',verb:'touch',noun:'wall'};
    return null;
  }
}

class ExplorationEngine extends GameEngine {
  tomeInputs = [];

  recordTomeInput(raw) {
    if (!this._inputBusy && !this.state.dead && raw.trim()) this.tomeInputs=tomeInputs([...this.tomeInputs,raw]);
  }

  async processInput(raw) {
    this.recordTomeInput(raw);
    if(!this._inputBusy&&this.shedQuestion&&raw.trim()&&await answerShed(this,raw.trim().toLowerCase()))return;
    return super.processInput(raw);
  }

  serialize() {
    const save=super.serialize();
    if(this.tomeInputs.length)save.tomeInputs=[...this.tomeInputs];
    return save;
  }

  moveTo(roomId,silent,passage) {
    if(roomId==='crossroads_southern_desert'&&this.state.room!==roomId){
      // Remember the actual arrival, never the last map preview or a road
      // interrupted by the clock. Legacy saves retain the ordinary exits.
      this.state.setCnt('southern_flat_from_blockhouse',this.state.room===BLOCKHOUSE?1:0);
    }
    if(this.rooms[roomId])recordCraterApproach(this.state,roomId);
    const backFromOrbit=this._inputBusy && roomId==='waterfall' && this.rooms[roomId]
      && (this.state.room==='orbit_satellite' || orbitReturnView(this.state).spentFilm);
    if(backFromOrbit){
      this.state.setFlag('waterfall_door_spent');
      completeProjectedReturn(this.state);
    }
    if(passage!=='wall')noteSoutheastCrossing(this.state,roomId);
    super.moveTo(roomId,silent);
    if(roomId==='reservoir' || roomId==='underwater')restoreRanchCarry(this.state);
    if(backFromOrbit && !silent)this.print('The white door fades away into the texture of the toadstool.\n\n白门渐渐隐入毒菌的纹理，消失了。');
  }

  describeRoom() {
    if(darkTunnel(this.state)){
      this.ui.location('Darkness','黑暗');
      this.print("It's completely dark.\n\n四周一片漆黑。");
      return;
    }
    if(this.state.room==='barrow' && barrowView(this.state).dark && !this.state.hasFlag('barrow_gate_falling')){
      this.ui.location('Darkness','黑暗');
      this.print("It's too dark to see.\n\n四下漆黑，什么也看不见。");
      return;
    }
    if (this.state.room==='top_of_arbor' && !arborLight(this.state)) {
      this.ui.location('Darkness','黑暗');
      this.print(unlitArbor);
      return;
    }
    noteCottageMapRoom(this.state);
    super.describeRoom();
  }

  async deserialize(save, {observed = []} = {}) {
    await super.deserialize(save);
    this.shedQuestion=null;
    restoreCraterApproach(this.state);
    restoreCottageMap(this.state,observed);
    this.tomeInputs=tomeInputs(save.tomeInputs);
    restoreGarlic(this.state,save.state,observed,this.tomeInputs);
    restoreOrbit(this.state,save.state,observed,this.tomeInputs);
    restoreTundraRoute(this.state);
    restoreCage(this.state,save.state);
    restoreLemming(this.state);
    restoreRanchCarry(this.state);
    restoreLantern(this.state);
    // Before this flag existed, escaping orbit was the only action that
    // destroyed the bubble. A player still in orbit keeps their return route.
    if(this.state.chapter!=='orbit' && this.state.hasFlag('wabe_to_orbit_used') && this.state.itemAt('soap_bubble')==='destroyed')
      this.state.setFlag('waterfall_door_spent');
    if(this.state.chapter==='underground')initializeUndergroundItems(this.state);
    restoreBogLog(this.state,save.state);
    restoreOssuaryKey(this.state,save.state);
    restoreBarrow(this.state);
    restoreIcicle(this.state);
    restoreCraterMetal(this.state);
    restoreGardenMoves(this.state);
    restorePaperback(this.state,save.state);
    restoreVertexInstallation(this.state,save.state);
    restoreShadow(this.state);
    initializePacificWatch(this.state,{restored:true});
    restorePacificTide(this.state);
    restoreRoadrunner(this.state);
    restoreTowerExposure(this.state);
    if (['the_river','sand_bar'].includes(this.state.room)) startFerry(this.state);
    return true;
  }

  async _runCommandTurn(command) {
    if(!command)return false;
    this.shedQuestion=shedQuestion(this.state,command);
    if(this.shedQuestion){this.print(this.shedQuestion.text);return true;}
    // Darkness also applies to the free first reading. Feeling in a
    // pocket or sweeping blindly costs breath, even when nothing comes up.
    const darkDive=this.state.room==='underwater'&&!reservoirBottomLit(this.state);
    const byHand=darkDive&&paperbackAction(command,this.state);
    const blindSweep=darkDive&&command.verb==='take'&&['all','全部'].includes(command.noun)&&!command.noun2;
    if(darkDive&&(command.verb==='card_detail'||(byHand&&
       (['read','examine'].includes(byHand.verb)||!this.state.has(byHand.itemId))))){
      this.print(this.currentRoom().desc(this.state));
      return true;
    }
    if(command.verb==='trail_pocket'&&command.mode==='missing'){handleTrailPocket(this.state,this,command);return true;}
    if(command.verb==='shadow_trail'&&command.free){this.print(trailReply(this.state,command));return true;}
    if(command.verb==='islet_attention'&&command.free){this.print(command.reply);return true;}
    if(freePerchAction(this.state,this,command)){this._autosave();return true;}
    if(freeShackDoor(this.state,this,command))return true;
    if(firstSphereLook(this.state,this,command))return true;
    if(freeCardDetail(this.state,this,command))return true;
    if(interruptShedObservation(this.state,this,command))return true;
    if(freeShedKey(this.state,this,command)){this._autosave();return true;}
    if(['tower_missing','crater_missing','ice_missing','pipe_missing'].includes(command.verb)){this.print(command.reply);return true;}
    const state = this.state;
    const obstacle=command.type==='direction'&&(blockedBog(state,command.dir)||bankObstacle(state,command.dir));
    if(obstacle){this.print(obstacle);return true;}
    const dogWarning=blockhouseRefusal(state,command);
    if(dogWarning){this.print(dogWarning);return true;}
    if(handleDogVoice(state,this,command))return true;
    const missingTool=freeWorkbench(state,command);
    if(command.verb==='cupboard_action'&&command.action==='missing'){
      this.print("You're not holding a screwdriver.\n\n你手里没有螺丝刀。");return true;
    }
    if(missingTool){this.print(missingTool);return true;}
    if (command.running && !canRunRanchDirection(state, this.currentRoom(), command.dir)) return false;
    this._shadowTurnStart=state.turns;
    this._turnStartRoom=state.room;
    this._darkCageTurn=false;
    if(handleTowerOuterApproach(state,this,command))return true;
    const floorBefore=command.verb==='ranch_request'?beforeSurfaceAction(state):null;
    if(requestFromBird(state,this,command)){
      if(floorBefore)noteSurfaceAction(floorBefore,state,command);
      this._autosave();return true;
    }
    const observationRefusal=(state.room==='windmill'&&missingLandingView(command,state))
      ||freeBankContact(command)||freeBankObservation(state,command,this.currentRoom())
      ||freeTowerDirection(state,command)||freeSouthDesertObservation(state,command)||freeParkedJeep(state,command);
    if(observationRefusal){this.print(observationRefusal);return true;}
    if(state.room==='underwater'&&!reservoirBottomLit(state)&&command.verb==='time'){
      this.print(this.currentRoom().desc(state));
      return true;
    }
    const clockReply=freeDesertWatch(state,command);
    if(clockReply){this.print(clockReply);return true;}
    if(state.room==='windmill' && command.verb==='take'){
      const reach=this.currentRoom().events.find(event=>event.id==='windmill_reach_binoculars');
      if(reach && reach.when(state) && this._matchCommand(command,reach.match)){
        await this._executeEvent(reach);
        this._autosave();
        return true;
      }
    }
    const skyRefusal=freeJapanBird(state,command)||freeJapanAirAction(state,command);
    if(skyRefusal){this.print(skyRefusal);return true;}
    if(darkTunnel(state) && (command.cmd==='look' || ['examine','look','take','reach','inspect_skink','take_skink','listen_skink'].includes(command.verb)
      || (command.noun==='lantern' && !state.has('lantern') && command.verb?.startsWith('lantern_')))){
      this.print("It's too dark to see.\n\n四下漆黑，什么也看不见。");
      return true;
    }
    const skinkRefusal=freeSkinkCauldron(state,command) || freeSkinkCapture(state,command) || freeSkinkAction(state,command);
    if(skinkRefusal){this.print(skinkRefusal);return true;}
    const hiveRefusal=freeHiveOpening(state,command) || freeHiveObservation(state,command);
    if(hiveRefusal){
      this.print(hiveRefusal);
      if(state.room==='under_cliff' && command.noun==='honey'){
        state.setFlag('hive_honey_unseen');this._autosave();
      }
      return true;
    }
    const freeResponse=freeGardenHerbs(state,command) || freeFlytrapAction(state,command) || freeCottageMilk(state,command) || freeCoconutAction(state,command) || freeChasmAction(state,command) || freePacificTideAction(state,command) || freePacificCoastAction(state,command,()=>this._autosave()) || freePacificWatchAction(state,command);
    if(freeResponse){this.print(freeResponse);return true;}
    if(state.room==='scaffold' && command.dir==='in' && mesaDoorView(state).insideOpen){
      await this._handleDirection('in');this._autosave();return true;
    }
    this._lemmingBeforeMove=state.room==='closet'&&state.has('lemming')?'hand':lemmingBeforeMove(state);
    const filmRefusal=freeOrbitReturn(state,command);
    if(filmRefusal){this.print(filmRefusal);return true;}
    const metalRefusal=orbitReturnView(state).attached?null:freeCraterMetal(state,command,this.currentRoom());
    if(metalRefusal){this.print(metalRefusal);return true;}
    const orbitRefusal=freeOrbitAction(state,command);
    if(orbitRefusal){this.print(orbitRefusal);return true;}
    if(state.room==='waterfall' && command.dir==='in' && waterfallDoorView(state).open && waterfallOrbitExit(state).to==='orbit_space'){
      await this._handleDirection('in');
      this._autosave();
      return true;
    }
    if(state.room==='promontory' && command.verb==='dish_talk'){
      this.print('The boy snaps his fingers to the headphone music, but pays no attention.\n\n男孩和着耳机里的乐声打响指，没理会你。');
      return true;
    }
    if(state.room==='promontory' && command.type==='direction' && !giantFilmView(state).inDish
      && !['in','s',state.flipped?'sw':'se'].includes(command.dir)){
      if(command.dir==='out')this.print('[Which way do you want to go out?]\n\n[你想从哪个方向出去？]');
      else if(['u','d'].includes(command.dir))this.print("You can't go that way.\n\n那边走不通。");
      else this.print("You'd fall over the edge if you went that way.\n\n往那边走会摔下悬崖。");
      return true;
    }
    if(state.room==='promontory' && command.dir==='in' && !giantFilmView(state).inDish){
      handleDishAction(state,this,{verb:'dish_enter'});
      this._autosave();
      return true;
    }
    if(giantFilmView(state).inDish && command.dir==='out'){
      handleDishAction(state,this,{verb:'dish_exit'});
      this._autosave();
      return true;
    }
    const carryRefusal=freeHallwayView(state,command)||southeastPassage(state,command)||freeRanchScreenObservation(state,command)||freeBasin(state,command)||freeRanchBedroomObservation(state,command)||freeRanchBirdOffer(state,command)||freeRanchYardObservation(state,command)||(!byHand&&!blindSweep&&freeRanchCarry(state,command));
    if(carryRefusal){
      if(leavesTurnOpen(state.room,command)){
        state.setFlag(openTurnFlag(state.room));
        this._autosave();
      }
      this.print(carryRefusal);return true;
    }
    this._darkCageTurn=Boolean(byHand||darkCageTurn(state,command));
    const missingGarlic=unavailableGarlic(state,garlicAction(state,command));
    if(missingGarlic){this.print(missingGarlic);return true;}
    const missingMouse=freeLemmingAction(state,lemmingAction(state,command),command);
    if(missingMouse){this.print(missingMouse);return true;}
    this._birdDoorOpenAtStart=birdAtOpenDoor(state);
    this._barrowWasDark=state.room==='barrow'?barrowView(state).dark:null;
    if (state.room==='herb_garden' && (command?.dir==='in' || (command?.verb==='enter' && ['door','门'].includes(command.noun))) && tundraDoorView(state).gone) {
      command={type:'direction', dir:state.flipped?'e':'w'};
    }
    const tundra=freeTundraAction(state,command);
    if (tundra?.text) {this.print(tundra.text);return true;}
    if (tundra?.dir) {await this._handleDirection(tundra.dir);this._autosave();return true;}
    const missingCage=freeCageAction(state,cageAction(state,command));
    if(missingCage){this.print(missingCage);return true;}
    const cottage=freeCottageMap(state,command) || freeCottageAction(state,command);
    if(cottage){this.print(cottage);return true;}
    const passage=freeBarrowAction(state,command);
    if(passage){this.print(passage);return true;}
    const ice=freeIcicleAction(state,icicleAction(state,command));
    if(ice){this.print(ice);return true;}
    const missingKey=freeMissingSkeletonKey(state,command);
    if(missingKey){this.print(missingKey);return true;}
    const water = freeFallsDirection(state.room,command?.dir) || freeWaterfallObservation(state,command);
    if (water) { this.print(water); return true; }
    const invisible=freeProjectedAction(state,command);
    if(invisible){this.print(invisible);return true;}
    if(['ossuary','underground_3','underground_1'].includes(state.room)) {
      const {freeUndergroundAction}=await import('./underground-story.js');
      const free=freeUndergroundAction(state,command);
      if(free?.text){this.print(free.text);return true;}
      if(free?.dir){await this._handleDirection(free.dir);this._autosave();return true;}
    }
    const bog=freeBogAction(state,command);
    if(bog){this.print(bog);return true;}
    if(['summit_view','wood_shadow'].includes(command.verb)&&command.free){this.print(command.reply);return true;}
    const arbor=freeArborAction(state,command,this.items);
    if (arbor) {
      this.print(arbor.text);
      if (arbor.save) this._autosave();
      return true;
    }
    const lampRefusal=freeLanternAction(state,lanternAction(state,command));
    if(lampRefusal){this.print(lampRefusal);return true;}
    if (state.room==='assembly_room' || state.room==='closet') {
      const notice=freeAssemblyView(state,command)||closetFreeResponse(state,command);
      if(notice){this.print(notice);return true;}
    }
    const action=paperbackAction(command,state);
    if (action) {
      const absent=unavailablePaperback(state,action);
      if (absent) { this.print(absent); return true; }
    }
    const birdAction=roadrunnerAction(state,command);
    const birdRefusal=missingRoadrunnerTarget(state,birdAction,command);
    const visibleOnCrown=crownRuby(state)&&(birdAction==='gem'||birdAction==='take'&&
      (command.type!=='compound'||['pocket','my pocket','口袋'].includes(command.noun2)));
    if(birdRefusal&&!visibleOnCrown) {this.print(birdRefusal);return true;}
    if (command?.type==='direction' && command.dir==='out' && state.room==='shack') {
      if(shackDoorOpen(state)){
        this.print('[Which way do you want to go out?]\n\n[你想往哪个方向出去？]');
        return true;
      }
      command={...command,dir:'w'};
    }
    if (command && (state.room === 'the_river' || state.room === 'sand_bar')) {
      const view = ferryView(state);
      if (state.room === 'sand_bar' && !view.fixedBerth) {
        const missing = missingSandbarFeature(command,state);
        if (missing) { this.print(missing); return true; }
      }
      if (command.type === 'direction') {
        const direction = command.dir;
        if(state.room==='the_river'&&!view.onboard){
          const refusal=blockedBank(state,direction);
          if(refusal){this.print(refusal);return true;}
        }
        // The Z-machine's bare IN/OUT are direction routines. They can change
        // the player's seat without spending the move that ENTER/EXIT DORY uses.
        if (direction === 'out' && !(state.room === 'sand_bar' && view.legacyPaid)) {
          if (view.onboard) { leaveFerry(state,this); this._autosave(); }
          else this.print('[Which way do you want to go out?]\n\n[你想往哪个方向出去？]');
          return true;
        }
        if (direction === 'in' && !(state.room === 'the_river' && view.legacyPaid)) {
          if (!view.visible) this.print('[Which way do you want to go in?]\n\n[你想往哪个方向进去？]');
          else {
            this.print('[into the dory]\n\n[进入平底船]');
            await this._handleAction({type:'simple',verb:'enter',noun:'dory'});
            if (!view.onboard && ferryView(state).onboard) state.setCnt('river_ferry_patience',3);
            this._autosave();
          }
          return true;
        }
      } else if (!view.visible) {
        const target = unseenFerryTarget(command);
        if (target) {
          this.print("You can't see any "+target+" here.\n\n你在这里看不见"+(target==='dory'?'平底船':'船夫')+'。');
          return true;
        }
      }
    }
    if(state.hasFlag('hive_honey_unseen')){
      state.clearFlag('hive_honey_unseen');
      if(state.room==='under_cliff'){
        // The original can leave or inspect the hive on the same move after
        // looking for unseen honey. A normal arrival has no such pending move.
        if(command.type==='direction' && command.dir==='w'){
          await this._handleDirection('w');this._autosave();return true;
        }
        if(command.verb==='examine' && command.noun==='hive'){
          handleHiveObservation(state,this,command);this._autosave();return true;
        }
      }
    }
    this._prologueTurn=beginPrologueTurn(state);
    try { return await super._runCommandTurn(command); }
    finally { this._prologueTurn=null; }
  }

  _autosave() {
    // The room and timer have settled by this point. The auto-save and the
    // visible state must include the same number of completed clock cycles.
    finishPrologueTurn(this.state,this._prologueTurn);
    super._autosave();
  }

  async _handleAction(command) {
    if(command.verb==='trail_pocket'){handleTrailPocket(this.state,this,command);return true;}
    if(command.verb==='alley_floor'){handleAlley(this.state,this,command);return true;}
    if(command.verb==='shack_floor'){this.print(shackFloorDescription(this.state));return true;}
    if(command.verb==='wood_shadow'){
      this.print(command.reply);
      // A direct compass refusal is free. Following a visible band spends
      // the observation even when a hedge or the boat prevents travel.
      if(!command.trailDir)return true;
      if(hitsCliff(this.state,command.trailDir)){
        this.print('The cliff blocks your path.\n\n峭壁挡住了去路。');
        return true;
      }
      const thicket=blockedBog(this.state,command.trailDir);
      if(thicket){this.print(thicket);return true;}
      if(this.state.room==='the_river'&&!ferryView(this.state).onboard){
        this.print(blockedBank(this.state,command.trailDir));
        return true;
      }
      return this._handleDirection(command.trailDir);
    }
    if(command.verb==='shadow_trail'){
      this.print(trailReply(this.state,command));
      if(seesRiverShadow(this.state)&&vertexShadowView(this.state).leverUp){
        if(this.state.room==='sand_bar')return this._handleDirection('s');
        this.print('The misty waters block your path.\n\n雾中的河水挡住了去路。');
      }
      return true;
    }
    if(command.verb==='islet_attention'){this.print(command.reply);return true;}
    if(respondToPerch(this.state,this,command))return true;
    if(handleDoorThrow(this.state,this,command))return true;
    if(['parcel_gather','parcel_pickup','parcel_pocket'].includes(command.verb)){
      await handleParcelPickup(this.state,this,command);
      return true;
    }
    if(handleShedKey(this.state,this,command))return true;
    if(command.verb==='shed_decline'){this.print(descentDeclined);return true;}
    if(handleSlopePack(this.state,this,command))return true;
    if(handleWaterCargo(this.state,this,command)){
      if(this.state.room==='underwater'&&!reservoirBottomLit(this.state))tickBreath(this.state,this);
      return true;
    }
    if(handleMillFoot(this.state,this,command))return true;
    if(command.verb==='crater_ground'||command.verb==='tower_ground'){this.print(floorDescription(this.state,true));return true;}
    if(handleBulb(this.state,this,command))return true;
    if(['tower_view','crater_view','ice_view','river_sun','summit_view'].includes(command.verb)){this.print(command.reply);return true;}
    if(command.verb==='tower_lid'){handleLidTool(this.state,this,command);return true;}
    if(command.verb==='case_view'){this.print(caseDescription(this.state,command.action));return true;}
    if(handleCupboard(this.state,this,command))return true;
    if(handleWorkbench(this.state,this,command))return true;
    if(handleClosetLemming(this.state,this,command))return true;
    if(handleBankContact(this.state,this,command)){
      if(this.state.room==='underwater'&&!reservoirBottomLit(this.state))tickBreath(this.state,this);
      return true;
    }
    if(handleHallwayView(this.state,this,command))return true;
    if(handleParkedWallet(this.state,this,command))return true;
    if(handleDesertWatch(this.state,this,command))return true;
    if(handleBasin(this.state,this,command)||handleRanchBedroomObservation(this.state,this,command))return true;
    if(handleRanchScreenObservation(this.state,this,command))return true;
    if(handleRanchBirdOffer(this.state,this,command))return true;
    if(handleRanchYardObservation(this.state,this,command))return true;
    if(this.state.room==='underwater'&&reservoirBottomLit(this.state)&&handleSalvage(this.state,this,command))return true;
    if(handleRanchCarry(this.state,this,command))return true;
    if(handleJapanAirAction(this.state,this,command))return true;
    if(handleSkinkCauldron(this.state,this,command))return true;
    if(handleSkinkCapture(this.state,this,command) || handleFlytrapAction(this.state,this,command))return true;
    if(handleGardenHerbs(this.state,this,command))return true;
    if(handleCottageMap(this.state,this,command))return true;
    if(handleHiveOpening(this.state,this,command) || handleHiveObservation(this.state,this,command) || handleCottageMilk(this.state,this,command) || handleCoconutAction(this.state,this,command) || handlePacificWatchAction(this.state,this,command) || handlePacificTideAction(this.state,this,command))return true;
    if(handleChasmAction(this.state,this,command))return true;
    if(await handleOrbitReturn(this.state,this,command))return true;
    if(handleCraterMetal(this.state,this,command))return true;
    if(handleKitchenPipes(this.state,this,command))return true;
    if(handleDishAction(this.state,this,command))return true;
    if(this.state.room==='cottage' && command.verb==='cottage_tome')return handleTome(this,command.noun);
    const garlic=garlicAction(this.state,command);
    if(garlic)return handleGarlic(this.state,this,garlic);
    const mouse=lemmingAction(this.state,command);
    if(mouse)return handleLemming(this.state,this,mouse);
    const cage=cageAction(this.state,command);
    if(cage)return handleCageAction(this.state,this,cage);
    const ice=icicleAction(this.state,command);
    if(ice)return performIcicleAction(this.state,this,ice);
    if(handleSkeletonKey(this.state,this,command))return true;
    const lamp=lanternAction(this.state,command);
    if(lamp){
      const wasDark=darkTunnel(this.state);
      const handled=handleLantern(this.state,this,lamp);
      if(handled && wasDark && !darkTunnel(this.state))this.describeRoom();
      return handled;
    }
    const birdAction=roadrunnerAction(this.state,command);
    if(birdAction) {
      if(birdAction==='take'&&command.type!=='compound'&&crownRuby(this.state)){this.print(rubyBeyondReach);return true;}
      performRoadrunnerAction(this.state,this,birdAction,command);
      if(birdAction==='replace')rubyReplaced(this.state);
      return true;
    }
    if(command.verb==='card_detail')return readCardDetail(this.state,this,command);
    const action=paperbackAction(command,this.state);
    if (action) {
      handlePaperback(this.state,this,action);
      return true;
    }
    const upstairs=this.state.room==='top_of_arbor';
    const oldAxeLocation=upstairs && this.state.itemAt('axe');
    const handled=await super._handleAction(command);
    if (upstairs && this.state.itemAt('axe')!==oldAxeLocation) this.state.setFlag('arbor_axe_moved');
    return handled;
  }

  _handleMetaCmd(command) {
    if(command==='look'&&this.state.room==='base_of_tower'){
      this.describeRoom();
      this.print(towerRoadView);
      return true;
    }
    if(command==='look'&&this.state.room==='assembly_room'){
      const room=this.currentRoom();
      this.ui.location(room.name,room.cn);
      this.print(room.desc(this.state));
      this.print(paperListing(this.state,'room'));
      const loose=floorDescription(this.state,false,true);
      if(loose)this.print(loose);
      return true;
    }
    if(command==='look' && this.state.room==='closet' && this.state.hasFlag('closet_door_closed')){
      this.describeRoom();
      const loose=floorDescription(this.state,false,true);
      if(loose)this.print(loose);
      if(this.state.inRoom('cage')){
        const contents=cageContents(this.state);
        if(contents)this.print(contents);
      }
      return true;
    }
    if(command==='wait' && waitJapanBird(this.state,this))return true;
    if(command==='wait' && (this.state.room===JAPAN_AIR || coconutView(this.state).milk || hiveOpeningView(this.state).beeVisible)){
      this.print('Time passes.\n\n时间流逝。');return true;
    }
    if(command==='wait' && waitAtPacificShore(this.state,this))return true;
    if(command==='wait' && (chasmBridgeView(this.state).phase==='teetering' || orbitView(this.state).modern || this.state.room==='promontory' || giantFilmView(this.state).wrapped || ['hand','openCage'].includes(this._lemmingBeforeMove) || (this.state.room==='barrow' && barrowView(this.state).dark))){
      this.print('Time passes.\n\n时间流逝。');
      return true;
    }
    // Both banks already advance WAIT in their room hook. Let that hook
    // stop at the first disturbance instead of charging two overlapping waits.
    if(command==='wait' && this.currentRoom().onWait===waitForFerry)
      return super._handleMetaCmd(command);
    if(command==='wait'){
      const projected=projectedWaitMoves(this.state);
      const lamp=lanternWaitMoves(this.state);
      const trap=northBogTrapView(this.state);
      const waitingAtTrap=trap.here && !trap.open;
      const skinkWait=skinkWaitMoves(this.state);
      const quietWait=inWood(this.state) || this.state.room==='summit' || waitingAtTrap || skinkWait!==null || atModernScaffoldLanding(this.state) || darkTunnel(this.state);
      let moves=projected ?? (quietWait?4:lamp);
      if(projected!==null && this.state.hasFlag('lantern_on') && !['waterfall','islet'].includes(this.state.room))moves=Math.min(moves,lamp);
      if(!this.currentRoom().onWait && roadrunnerWait(this.state))moves++;
      const ice=icicleWaitMoves(this.state);
      if(ice!==null){
        const quietWabe=this.state.chapter==='wabe' && !this.currentRoom().onWait
          && !['barrow','the_river'].includes(this.state.room) && projected===null;
        moves=Math.min(quietWabe ? 4 : moves,ice);
      }
      if(skinkWait!==null){
        moves=Math.min(moves,skinkWait);
        if(this.state.hasFlag('lantern_on') && ['underground_1','underground_2','underground_3','ossuary'].includes(this.state.room))
          moves=Math.min(moves,lamp);
      }
      if(waitingAtTrap)moves=Math.min(moves,trap.remaining+1);
      moves=Math.min(moves,untilDusk(this.state),summitWait(this.state),woodWait(this.state),breezeWait(this.state));
      const duration=towerWaitMoves(this.state,this._shadowTurnStart,birdWaitLimit(this.state,moves));
      this.state.turns+=desertWaitMoves(this.state,this._shadowTurnStart,duration)-1;
      const birdReply=birdWaitReply(this.state,this.state.turns-this._shadowTurnStart);
      if(birdReply){this.print(birdReply);return true;}
      if(['shack','tower_platform','tower_landing'].includes(this.state.room)||(this.state.room==='islet'&&projected!==null)){
        this.print(waitNotice);
        return true;
      }
      if(this.state.room==='closet' && this.state.hasFlag('closet_door_closed')){
        this.print('Time passes.\n\n时间流逝。');
        this.currentRoom().onWait(this.state,this);
        return true;
      }
    }
    return super._handleMetaCmd(command);
  }

  _showInventory() {
    super._showInventory();
    if (this.state.has('cage')) {
      const contents = cageContents(this.state);
      if (contents) this.print(contents);
    }
  }

  _handleMeta(input) {
    // The shared text entry point precharges raw meta commands. On the
    // recorded bird route, checking one's score or pockets costs no move.
    const birdRoute=this.state.hasFlag('river_ferry_crossed') && ['islet','desert','ranch'].includes(this.state.chapter);
    const awaitingRanchEnding=this.state.chapter==='ranch' && this.state.hasFlag('ranch_snake_bitten');
    const inArbor=this.state.chapter==='wabe' && ['arboretum','north_arbor','south_arbor','top_of_arbor','trellises'].includes(this.state.room);
    const lampRoute=this.state.itemAt('lantern') && this.state.itemAt('lantern')!=='destroyed';
    const localFreeChecks=this.state.hasFlag('japan_air_entered') && this.state.chapter==='japan' || skinkCaptureView(this.state).active || ['under_cliff','north_bog'].includes(this.state.room) || hiveOpeningView(this.state).disturbed || coconutView(this.state).remaining>0 || atModernScaffoldLanding(this.state) || atModernPacificBeach(this.state) || ['ice_cavern','barrow','ossuary','waterfall','underground_3','cemetery','cottage','bluff','herb_garden','chasms_brink',WABE_MESA,'scaffold'].includes(this.state.room);
    const trackingIce=this.state.itemAt('icicle') && this.state.itemAt('icicle')!=='destroyed';
    if(this.state.chapter==='prologue' || ((orbitView(this.state).modern || this.state.room==='promontory' || giantFilmView(this.state).wrapped || this.state.chapter==='tundra' || birdRoute || awaitingRanchEnding || inArbor || lampRoute || trackingIce || this.state.has('cage') || localFreeChecks)
      && ['i','inventory','score','物品','背包','分数'].includes(input.toLowerCase()))) this.state.turns--;
    return super._handleMeta(input);
  }

  async _handleParsed(command) {
    const shackBefore=this.state.room==='shack'?new Set(this.state.roomItems()):null;
    const assembly=this.state.room==='assembly_room'?new Set(this.state.roomItems()):null;
    const floorBefore=beforeSurfaceAction(this.state);
    const inCloset=this.state.room==='closet'&&command.verb==='drop'?new Set(this.state.roomItems()):null;
    const key=openTurnFlag(this.state.room);
    const pending=key&&this.state.hasFlag(key);
    const sameTurn=pending&&command.cmd!=='wait';
    if(pending)this.state.clearFlag(key);
    if(sameTurn)this.state.turns--;
    const handled=command.type==='direction'&&command.running
      ?await this._handleDirection(command.dir,true):await super._handleParsed(command);
    if(handled)noteSurfaceAction(floorBefore,this.state,command);
    if(handled&&shackBefore)noteShackDrops(this.state,shackBefore);
    if(handled&&assembly&&this.state.room==='assembly_room'){
      for(const id of this.state.roomItems())if(!assembly.has(id))this.state.setCnt('assembly_drop_'+id,this.state.turns+1);
    }
    if(handled&&inCloset){
      for(const id of this.state.roomItems())if(!inCloset.has(id))this.state.setCnt('closet_drop_'+id,this.state.turns);
    }
    if(pending&&!handled){
      if(sameTurn)this.state.turns++;
      this.state.setFlag(key);
    }
    return handled;
  }

  async _handleDirection(dir, running = false) {
    if(startTowerClimb(this.state,this,dir,this._shadowTurnStart))return true;
    if(this.state.room===JAPAN_BIRD_AIR && dir==='in' && !(await this.activateChapter('wabe')))return false;
    if(this.state.room==='moor' && dir==='in' && !legacyJapanPassage(this.state) && moorDoorOpen(this.state) && !(await this.activateChapter('japan')))return false;
    if(dir==='in' && this.state.room===WABE_MESA && mesaDoorView(this.state).open && !(await this.activateChapter('pacific')))return false;
    if(dir==='in' && this.state.room==='scaffold' && mesaDoorView(this.state).insideOpen && !(await this.activateChapter('wabe')))return false;
    if(giantFilmView(this.state).inDish){
      this.print("You'd have to get out of the dish to do that.\n\n你得先从碟子里出来。");
      return true;
    }
    if (this.state.room==='herb_garden' || this.state.room==='platform') {
      const chapter=tundraCrossingChapter(this.state,dir);
      if (chapter && !(await this.activateChapter(chapter))) return false;
    }
    if(barrowDirection(this.state,this,dir))return true;
    if(this.state.room==='orbit_satellite' && dir==='out' && this.state.has('axe') && !(await this.activateChapter('wabe')))return false;
    if(this.state.room==='waterfall' && dir==='in' && waterfallDoorView(this.state).open){
      if(!(await this.activateChapter('orbit')))return false;
    }
    if(this.state.room==='ossuary' || this.state.room==='underground_3') {
      const {undergroundCrossingChapter}=await import('./underground-story.js');
      const to=undergroundCrossingChapter(this.state,dir);
      if(to && !(await this.activateChapter(to)))return false;
    }
    if (this.state.room==='shack' && dir==='e') {
      const {approachShackDoor}=await import('./shack-story.js');
      approachShackDoor(this.state,this);
      return true;
    }
    if (this.state.room==='islet' && dir==='in') return this._handleAction({type:'simple',verb:'enter',noun:'door'});
    const view = ferryView(this.state);
    if (view.legacyPaid && this.state.room === 'the_river' && dir === 'in') {
      return this.transitionChapter({to:'islet',roomCandidates:['islet']});
    }
    if (view.legacyPaid && this.state.room === 'sand_bar' && dir === 'out') {
      return this.transitionChapter({to:'wabe',roomCandidates:['the_river']});
    }
    if (view.onboard) {
      this.print("You couldn't do that while you're in the dory.\n\n你还在船上，没法往那里走。");
      return true;
    }
    const flipped=this.state.flipped, carried=this.state.has('gnomon');
    const descendingWithIce=this.state.room==='vertex' && dir==='d' && this.state.has('icicle');
    const road=departingRanchRoad(this.state,this.currentRoom(),dir);
    if(road){
      const travelTurns = running ? road.turns - 10 : road.turns;
      this.print(running ? runningText : road.text);
      const elapsed=this.state.turns-this._shadowTurnStart+travelTurns-1;
      if(interruptDesertRoad(this.state,this,elapsed,this._shadowTurnStart))return true;
      departingDog(this.state,this,travelTurns);
      if(road.chapter&&!(await this.activateChapter(road.chapter)))return false;
      if(road.act)await road.act(this.state,this,road.to);
      this.state.turns+=travelTurns-1;
      if(road.to===ROADSIDE_SHED)this.print(running?
        'You dodge into hiding at the sound of a nearby voice.\n\n近处传来人声，你闪身躲了起来。':
        'You run for cover at the sight of people nearby.\n\n看见附近有人，你赶紧找地方藏身。');
      if(road.chapter){
        this.state.chapter=road.chapter;
        this.state.setFlag('chapter_'+road.chapter+'_entered');
      }
      this.moveTo(road.to);
      return true;
    }
    const moved=await super._handleDirection(dir);
    // The drawn descent crosses both original flights in a single move.
    if(descendingWithIce && this.state.room==='bottom_of_stairs')advanceIcicle(this.state,this,1);
    recordVertexMirrorCrossing(this.state,flipped,carried);
    return moved;
  }

  _postTurn() {
    beginDesertClock(this.state,this._turnStartRoom);
    if(this._turnStartRoom==='islet'&&this.state.room==='shack')setPrinting(this.state);
    // At the wall the bird and the shepherd act before the loudspeaker.
    // Roadside warnings during travel have already run, up to the last step.
    const atWall=this.state.room===BLOCKHOUSE;
    if(!atWall&&finishDesertClock(this.state,this,this._shadowTurnStart,this._turnStartRoom))return;
    if(finishTowerTurn(this.state,this,this._turnStartRoom,this._shadowTurnStart))return;
    reportTowerWatch(this.state,this,this._shadowTurnStart);
    if (this.state.chapter==='wabe') initializeShadow(this.state);
    const islandWasOpen=this._birdDoorOpenAtStart || birdAtOpenDoor(this.state);
    // On arrival the bird can already see an open doorway before this move
    // advances the shadow. When today's first opening happens on the move,
    // the ordinary end-of-turn bird event follows the opening instead.
    const birdOnArrival=this._turnStartRoom==='sand_bar'&&birdAtOpenDoor(this.state);
    if(birdOnArrival)advanceRoadrunner(this.state,this,true);
    const before=vertexShadowView(this.state), moves=Math.max(1,this.state.turns-this._shadowTurnStart);
    advanceShadow(this.state,moves);
    fadeMesaDoor(this.state,this,before,moves);
    advanceChasmOak(this.state,this);
    fadeTundraDoor(this.state,this,before,moves);
    fadeUndergroundDoor(this.state,this,before,moves);
    reportProjectedMotion(this.state,this,before,moves);
    advanceLemming(this.state,this,this._lemmingBeforeMove);
    advanceFerry(this.state,this);
    reportSummitShade(this.state,this,before,moves);
    reportSandbarShade(this.state,this,before,moves);
    reportTwinSuns(this.state,this,before,moves);
    reportBreeze(this.state,this,moves,this._turnStartRoom!==this.state.room);
    reportWoodShade(this.state,this,before,moves);
    advanceCoconut(this.state,this);
    advancePacificTide(this.state,this);
    advanceSkinkCapture(this.state,this);
    advanceHiveBee(this.state,this);
    advanceFlytrap(this.state,this);
    beforeTowerReunion(this.state);
    if(!birdOnArrival)advanceRoadrunner(this.state,this,islandWasOpen);
    trackTowerBird(this.state,this._turnStartRoom,this._shadowTurnStart);
    if(finishBlockhouse(this.state,this,this._turnStartRoom,this._shadowTurnStart))return;
    if(atWall&&finishDesertClock(this.state,this,this._shadowTurnStart,this._turnStartRoom))return;
    burnLantern(this.state,this,Math.max(0,this.state.turns-this._shadowTurnStart));
    advanceBarrow(this.state,this,this._barrowWasDark);
    reportCraterMagnet(this.state,this);
    advanceGiantFilm(this.state,this);
    advanceOrbit(this.state,this);
    advanceJapanAir(this.state,this,this._turnStartRoom);
    advanceJapanBird(this.state,this,this._turnStartRoom);
    if(this.state.dead && (this.state.hasFlag(BIRD_ENDING) || this.state.hasFlag(AIR_ENDING) || this.state.hasFlag(BARROW_ENDING) || this.state.hasFlag(HIVE_ENDING) || this.state.hasFlag('orbit_terminal_river')))this.state.turns=this._shadowTurnStart;
    // The original ends inside this room's turn handler, before posting the
    // pending move. Keep normal living turns and unrelated endings intact.
    const pendingRanchEnding=ranchCollapseDue(this.state);
    if(!this.state.dead && !pendingRanchEnding)advanceIcicle(this.state,this,Math.max(0,this.state.turns-this._shadowTurnStart));
    advanceRanchCarry(this.state,this,this._turnStartRoom);
    if(this._darkCageTurn && this.state.room==='underwater' && !reservoirBottomLit(this.state))tickBreath(this.state,this);
    super._postTurn();
    if(pendingRanchEnding && this.state.dead) {
      this.state.setFlag(RANCH_RIVER_ENDING);
      this.state.turns=this._shadowTurnStart;
    }
  }
}

// The visual entry point has its own room dictionary. Lazy loading must not mutate
// the chapter module's exported ROOMS object or share state between sessions.
export function createPrologueSession({ ui, onAutosave } = {}) {
  const quietUi = Object.fromEntries(['text', 'system', 'inventory', 'location', 'userInput'].map(name => [name, () => {}]));
  let engine;
  engine = new ExplorationEngine({
    rooms: gardenRooms(ROOMS), items: ITEMS, parser: new ExplorationParser(()=>engine?.state), embedding: null,
    ui: ui || quietUi, onAutosave, preloadedChapters: ['prologue'],
    chapterLoader: async chapterId => {
      // Keep chapter imports lazy and register timer callbacks before exposing
      // rooms. Restoring a cross-chapter save follows this same engine path.
      if (!Object.hasOwn(VISUAL_CHAPTER_LOADERS, chapterId)) return null;
      const chapter = await VISUAL_CHAPTER_LOADERS[chapterId]();
      engine.registerTimerHandlers(chapter.TIMERS);
      return chapter.ROOMS;
    },
  });
  engine.registerTimerHandlers(TIMERS);
  restoreGarlic(engine.state);
  restoreOrbit(engine.state);
  restoreCraterMetal(engine.state);
  restoreCage(engine.state);
  restoreLemming(engine.state);
  restoreLantern(engine.state);
  initializeBogLog(engine.state);
  initializeOssuaryKey(engine.state);
  initializeBarrow(engine.state);
  initializeVertexInstallation(engine.state);
  initializeRoadrunner(engine.state);
  return engine;
}
