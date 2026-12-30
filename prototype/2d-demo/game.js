import {atEncounterEntrance,canRewindEncounter,encounterClue,encounterPages,cageLatchInHand,snakeFeedback} from './ranch-encounter.js';
import {houseMarkerObstacles,houseClue,housePages,houseExit,openedPassage} from './ranch-house-exploration.js';
import {birdChoices,gestureChoices} from './ranch-bird-offer.js';
import {standoffMotion} from './roadrunner-standoff.js';
import {drawRanchWindow} from './ranch-window-art.js';
import {stairChoices} from './reservoir-stairs.js';
import {hallwayChoices} from './hallway-observation.js';
import {icehouseChoices} from './icehouse-observation.js';
import {canLowerGlasses} from './ranch-carry-story.js';
import {waterCast,drawWaterCast} from './reservoir-cast.js';
import {skinkCaptureView} from './skink-capture.js';
import {drawNorthBankWindmill,drawShoreDetail} from './north-bank-art.js';
import {drawHighwayDetails,drawLooseScree} from './mountain-optics-art.js';
import {shoreChoices} from './reservoir-observation.js';
import {millFootChoices,drawMillFoot} from './windmill-foot.js';
import {millDeckChoices,landingDetail,landingPoint,drawLandingDetail} from './landing-glass.js';
import {drawSoutheastScrub} from './southeast-ranch-art.js';
import {drawHallwayAir,drawStairDetail} from './hallway-art.js';
import {pipeChoices,pipeFall,slidePose,drawPipeDetail,drawSlidingItem} from './kitchen-pipes.js';
import {deckChoices,drawRampDetail,wipePose} from './deck-steps.js';
import {atYardPool,drawYardDetail,tiptoe,yardEdgeChoices,yardRampSlope} from './front-yard-edge.js';
import {drawSoutheastGate,southeastGateFraction,southeastGateSwing} from './southeast-gate-art.js';
import {skinkGripCut,drawSkinkGrip,SKINK_POCKET_SECONDS,captureBeat,captureCue,capturePose,circlePose,heldSkinkPose,paintCaptureSkink,skinkBodyTarget} from './skink-capture-art.js';
import {skinkView,darkTunnel} from './underground-skink.js';
import {skinkMotion,skinkPose,flightPage,drawTunnelSkink,drawSkinkDetail} from './underground-skink-art.js';
import {northBogTrapView,northBogTrapChoices} from './north-bog-flytrap.js';
import {isBubblePage,blockedBog,passingBubbles} from './north-bog-air.js';
import {drawPassingBubble} from './north-bog-bubble-art.js';
import {trapRoot,flytrapTarget,trapMotion,flytrapPose,drawNorthBogFlytrap} from './north-bog-flytrap-art.js';
import {drawHoneyDip,HONEY_DIP_SECONDS} from './cottage-honey-hand-art.js';
import {hiveOpeningView,hiveOpeningChoices} from './hive-opening.js';
import {beePoint,beeTarget,hiveSwarmPoint,drawHoneyHand,drawHiveReach,HIVE_REACH_SECONDS} from './hive-encounter-art.js';
import {hiveObservationChoices,hiveObservationView} from './hive-observation.js';
import {cottageMilkView} from './cottage-coconut-milk.js';
import {drawCauldronMilk,drawMilkRipple,CAULDRON_MILK_SECONDS} from './cottage-coconut-milk-art.js';
import {drawGroundCoconut,drawHeldCoconut,drawShatteredCoconut,coconutHandPoint,COCONUT_SHATTER_SECONDS} from './coconut-presentation.js';
import {coconutView} from './coconut-story.js';
import {coconutChoices,coconutToolCommand} from './coconut-controls.js';
import {drawCoconutToss,drawPacificTide,tideChoices,TIDE_TOSS_SECONDS} from './pacific-tide-presentation.js';
import {pacificTideView} from './pacific-tide.js';
import {toolOnLid} from './tower-lid.js';
import {rememberTowerTool} from './tower-tool-ground.js';
import {rememberPossessionDrop} from './loose-items.js';
import {drawPacificShoreDoor} from './pacific-shore-door-art.js';
import {pacificCoastView} from './pacific-coast.js';
import {pacificWatchView} from './pacific-watch.js';
import {brinkShadowBeat,chasmBridgeView,mesaDoorView} from './chasm-bridge.js';
import {drawChasmMesaDoor,drawChasmScaffoldDoor} from './chasm-mesa-art.js';
import {drawChasmOak} from './chasm-oak-art.js';
import {CHASM_BRIDGE_FLOOR} from './wabe-completion-layout.js';
import {drawOssuaryToadstool} from './ossuary-toadstool-art.js';
import {drawTravellingLamp,travellingLamp} from './travel-lantern.js';
import {lanternSwitchCommand,lanternView} from './lantern-story.js';
import {arborLight} from './arbor-light-state.js';
import {drawArborCrystal,drawArborTopLight,drawInscription,readingInscription} from './arbor-light-art.js';
import {ARBOR_POINTS} from './arbor-points.js';
import { createCryptInspection, tombArtView } from './cemetery-inspection.js';
import { drawCemeteryTomb, renderCemeteryItem, cemeteryShroudAtlas } from './cemetery-art.js';
import { ranchMotion, drawRanchMotion, drawSwimmer, drawBottomVisibility, drawRanchProp, warmWindmillArt, drawClosetThreshold, drawClosetLight, drawCupboardDetail } from './ranch-art.js';
import { closetView,closetChoices } from './ranch-closet-story.js';
import {parseClosetLemming} from './closet-lemming.js';
import {sealedWindowChoices} from './ranch-sealed-window.js';
import {benchChoices} from './ranch-workbench.js';
import {paintTable,drawPaperDetail} from './ranch-workbench-art.js';
import {benchView,benchHit,paperProps} from './workbench-detail.js';
import {cupboardChoices} from './ranch-cupboard.js';
import {bookmarkDetail,bookmarkChoices,cardFace,versePages} from './bookmark-story.js';
import {trailPocketControl} from './arbor-pocket.js';
import {alleyView,gatherChoices} from './arbor-ground.js';
import {floorChoices,boardView,boardHit,boardStep,floorReceipt} from './shack-floor.js';
import {drawBoardView,drawJoint} from './shack-floor-art.js';
import {bookmarkDetailHit,drawBookmarkDetail} from './bookmark-art.js';
import {caseChoices,lockDetail,resumeCase} from './tower-case.js';
import {caseHit,caseLensHit} from './tower-case-view.js';
import {ladderChoices,TOWER_ENDING,guardedDescent,descentQuestion,descentDeclined,descendPastGuard} from './tower-ladder.js';
import {landingPlate,headlightsPage,drawHeadlights} from './tower-lights-art.js';
import {towerWatch,towerClue,watchChoices} from './tower-watch.js';
import {towerCue,drawTowerWatch} from './tower-watch-art.js';
import {drawWestFrame} from './west-frame-art.js';
import {bulbChoices} from './shack-bulb.js';
import {ropeChoices} from './shack-rope.js';
import {landingChoices} from './tower-landing.js';
import {towerRoadChoices} from './tower-roads.js';
import {craterChoices,craterSlope,craterNorthBend,craterReturnMarker,rememberCraterSpade} from './shallow-crater.js';
import {drawShallowCrater,craterSearchPose} from './shallow-crater-art.js';
import {drawLanding} from './tower-landing-art.js';
import {drawFrame,towerGroundView} from './tower-frame-art.js';
import {birdWaitPose} from './tower-bird-wait.js';
import {drawShackFixture,fixtureShadow,drawFixtureView,fixtureHit,fixtureView} from './shack-fixture-art.js';
import {fixtureChoices} from './shack-fixture-story.js';
import {drawTangle,ropeMotion} from './shack-rope-art.js';
import {bulbMotion,bulbFrame,drawBulb} from './shack-bulb-art.js';
import { positionWaterTarget, ranchDoorOpen, ranchDoors } from './ranch-actions.js';
import {basinChoices,porcelainDetail} from './ranch-basin.js';
import {drawBasinContents,drawBasinDetail} from './ranch-basin-art.js';
import {drawBedroomMarkDetail,drawRanchMapDetail} from './ranch-bedroom-layout.js';
import {bankChoices} from './reservoir-entry.js';
import {wallChoice,wallTargets} from './ranch-wall.js';
import {cornerChoices} from './ranch-yard-observation.js';
import {wallArrival} from './ranch-wall-motion.js';
import {ranchDoorDetailNoun,ranchDoorObservationChoices,drawRanchDoorDetail,doorDetailPosition} from './ranch-door-inspection.js';
import {desertClockView,desertFlarePageStage,shepherdPresent} from './desert-clock.js';
import {drawCraterDawn,drawDesertFlare,desertSkyPlate,skyFrame} from './desert-flare-art.js';
import {drawDoorMarks,drawDoorWritingDetail} from './ranch-door-writing.js';
import { rememberIndoorDrops } from './ranch-floor-items.js';
import {rememberSkeletonKeyDrop} from './ossuary-key-layout.js';
import { restoreKitchenState, restoreWindmillState, reservoirBottomLit, reservoirLanternLit } from './ranch-story.js';
import {inspectDial,inspectionLabel,stepMark,confirmMark,dialBox,markAt} from './dial-inspection.js';
import {drawFissure,drawBendLight,drawFissureDetail} from './fissure-art.js';
import {tunnelClue,fissureFeedback,fissureScene,fissurePages} from './tunnel-exploration.js';
import {canUnfoldInJapan,crossingClue,crossingFeedback} from './crossing-clues.js';
import {canReadBolt,shadowLandmark,thresholdMark,wabeFeedback,canSelectNearby,wabeClue,dialFocus,meadowGustLine,threadDetail} from './wabe-exploration.js';
import {drawThreadDetail} from './wabe-thread-art.js';
import {gardenClue,gardenPassage,facesRoad} from './garden-clues.js';
import {keyboardInteraction,chapterObjective} from './interaction-context.js';
import {createNavigationSceneCache} from './navigation-scene.js';
import {renderCompletionSprite,completionArtStatus,completionBoyMotion} from './wabe-completion-art.js';
import {renderPacificSprite,pacificArtStatus,pacificControlState} from './pacific-art.js';
import {animateBookmark,resetBookmarkMotion,renderIsletSprite,renderFerryAboard,isletArtStatus} from './islet-art.js';
import {ferryView} from './ferry-state.js';
import {canKeepWatch,offerVigil,nextVigil,vigilTrail} from './islet-vigil.js';
import {attentionTargets,attentionInput,attentionChoice,attentionBeat,attentionFrame} from './islet-attention.js';
import {drawCapGem,drawPerch} from './islet-perch-art.js';
import {perchChoices,perchDetail,perchFrame,perchHit,perchMotion} from './islet-perch.js';
import {woodShadow,inWood,hitsCliff} from './wood-shadow.js';
import {woodContact,woodMotion,drawWoodShade} from './wood-shadow-art.js';
import {shoreLight,solarPosition,sunPage} from './river-sun.js';
import {drawSunTrail,drawTwinSuns,solarFrame} from './river-sun-art.js';
import {seesRiverShadow,sandbarMotion,sandbarFrame,drawSandbarShade} from './sandbar-shadow.js';
import {gateMotion,gateFrame} from './islet-gate.js';
import {isletDoorView,vertexShadowView,projectedDoorSector} from './islet-shadow.js';
import {shackDoorOpen,eastDoorChoices} from './shack-door.js';
import {SHACK_CLOSED_ART} from './shack-route-art.js';
import {isletParcelDoor} from './shack-throw.js';
import {isParcel,parcelHeld,landParcel,parcelFlight} from './islet-parcel.js';
import {parcelFrame,drawParcel} from './islet-parcel-art.js';
import {sillDrop,castPaper,paperFrame,drawCast} from './shack-paper-flight.js';
import {slamAt,slamFrame,doorDetail,doorHit,drawDoorDetail} from './shack-door-art.js';
import {shoreReunion,stepShoreRunner} from './shore-runner.js';
import { keyRoad,roadrunnerView,wallBirdArea } from './roadrunner-story.js';
import { clearBirdSightline, recordCompanionArrival, rememberCompanionDrops, settleAfterExchange, TOWER_BOX } from './roadrunner-layout.js';
import { sampleRoadrunnerBeat, drawExchangeItem, drawBirdThroughOptics, drawRoadrunner, drawRoadrunnerRuby, drawTowerBox, drawCaseDetail } from './roadrunner-art.js';
import {riverEndingResult,riverEndingLead} from './river-ending-story.js';
import {createRiverEndingView} from './river-ending-view.js';
import {drawRiverEnding,warmRiverEndingArt} from './river-ending-art.js';
import {rememberDesertBookDrop,rememberBookmarkDrop} from './shack-route-actions.js';
import {shackRouteCharacterScale,platformSlope,towerFootSlope} from './shack-route-layout.js';
import {ferryClue,canDonShroud} from './ferry-exploration.js';
import {cliffChoice,cliffDetail,cageStatus} from './cliff-encounter.js';
import {renderTundraSprite,tundraArtStatus,cliffColony,drawCliffHerdMember,herdTarget,drawCliffDetail,drawCliffTracks,drawCliffGrip} from './tundra-art.js';
import {renderArborOrbitSprite,renderOrbitPlayer,renderTravelFilm,arborOrbitArtStatus} from './arbor-orbit-art.js';
import {beginWandBeat,wandBeat,flightFoot,stirDish} from './wand-motion.js';
import {giantFilmView} from './promontory-film.js';
import {craterMetalView} from './crater-metal.js';
import {rememberMetalDrop} from './cliff-actions.js';
import {orbitView} from './orbit-story.js';
import {drawJapanFall,drawJapanLanding} from './japan-air-art.js';
import {JAPAN_AIR} from './japan-air-story.js';
import {JAPAN_BIRD_AIR} from './japan-bird-return.js';
import {drawJapanBirdAir,drawJapanBirdTakeoff} from './japan-bird-air-art.js';
import {orbitReturnView} from './orbit-return.js';
import {hullContact} from './orbit-return-layout.js';
import {COMPLETION_POINTS} from './wabe-completion-points.js';
import {filterVisualPresence} from './visual-text-policy.js';
import {renderNotice,noticeArtStatus} from './notice-art.js';
import { tryHandle } from './garden-cart.js';
import { wadingWake, lakeBank, lakePages } from './garden-lake.js';
import { drawGardenHero } from './garden-acting.js';
import { leavingAfterTheft,trailSpent,drawTrail } from './garden-trail.js';
import { frameGarden,finishGardenShot } from './garden-camera.js';
import { drawGardenBreeze } from './garden-breeze.js';
import { drawGardenDoorWash, gardenFrameObjects } from './garden-cinematic.js';
import { drawPondRoad } from './garden-approach.js';
import { drawLancasterLawn, lancasterSlope } from './lancaster-paths.js';
import { drawLawnRebuff, cycleGardenTarget, gardenTargets, gardenFeedback, drawGardenFocus } from './garden-interaction.js';
import { nearbyTarget, pointerTarget, withinReach } from './interaction-targets.js';
import {JEEP_CABIN,SNAPSHOT_ART,cabinFocus,drawCabinFocus,drawSnapshot,snapshotLayout,snapshotContains,
  jeepClue,jeepStep,drawDriverSide,driverSideContains,walletChoices,walletPart,drawWallet} from './jeep-interior-view.js';
import {outerJeepDoorOpen,parkedWalletOpen} from './parked-jeep-story.js';
import { createChapterMapView } from './chapter-map.js';
import { renderStorySprite, drawStoryPortrait, spriteArtStatus } from './story-atlas.js';
import { animateMeadowGust, animateVertexMount, renderWabeSprite, resetWabeArt, wabeArtStatus, drawDialInspection, drawThresholdLight } from './wabe-art.js';
import { heroArtStatus } from './character.js';
import {prologueClock} from '../js/prologue-time.js';
import {renderJapanSprite,japanArtStatus} from './japan-art.js';
import {beginBarrowArrival,beginBarrowTurn,drawKeyInspection,pointedKeyBow,drawBarrowFloor,stepAside,drawOssuaryMouth,drawBarrowObject,drawBarrowLight} from './barrow-art.js';
import {barrowObstacles} from './underground-route-layout.js';
import {drawWaterCurtain} from './waterfall-art.js';
import {recordIceLanding} from './icicle-layout.js';
import {beginIceStrike,drawIceItem,drawCeilingIce,drawIceStrike} from './icicle-art.js';
import {icicleView,icicleAction} from './icicle-story.js';
import {tundraDoorView} from './tundra-story.js';
import {cottageDoorView} from './cottage-doors.js';
import {closedCottageBodies,visibleCottagePanels,doorImage as cottagePanelImage} from './cottage-door-layout.js';
import {cageView,cageAction,parseCageCommand} from './cottage-cage.js';
import {drawCauldronSurface,rememberGarlicDrop} from './cottage-cauldron-layout.js';
import {garlicView} from './cottage-cauldron.js';
import {tomeView} from './cottage-tome.js';
import {gardenHerbChoices} from './garden-herbs.js';
import {drawCottageWallMap,drawCottageMapDetail} from './cottage-wall-map-art.js';
import {drawCottageTome} from './cottage-tome-layout.js';
import {beginGardenLemmingFlight,gardenLemmingPose,drawGardenLemming} from './garden-lemming-flight.js';
import {lemmingAction} from './lemming-story.js';
import {parseRanchCarry} from './ranch-carry-story.js';
import {drawCageInspection,cageDetailLatch,beginCageFlight,beginCageSkinkExit,cageSkinkPose,drawCageSkinkExit,cageDoorControl,cageFlightView,drawCageFlight,drawCageObject,drawCageWall,drawHeldCage,lemmingCageControl,rememberCageDrop,resetCageFlight} from './cottage-cage-layout.js';
import {barrowView} from './barrow-story.js';
import {renderUndergroundSprite,drawUndergroundAtmosphere,undergroundLighting,tunnelEmitters,undergroundArtStatus} from './underground-art.js';
import {renderCliffSprite,drawGiantBee,cliffArtStatus,drawMetalCoolingSteam,METAL_COOLING_SECONDS} from './cliff-art.js';
import { createPrologueSession } from './engine-adapter.js';
import { GameState } from '../js/engine.js';
import { getHotspots } from './interaction-catalog.js';
import { createDiscovery, PAPER_CRAFT_ID } from './discovery.js';
import { resolveInteraction, resolveHeldSelf } from './interaction-intent.js';
import { roomArrival } from './arrivals.js';
import { createVisualSaveStore, VISUAL_SAVE_VERSION, canRevisitGarden, portalRoute } from './save.js';
import { createNarrativeDirector, drawStoryProp, setStorySpriteRenderer } from './narrative.js';
import { isRepeatedItemDescription } from './text-output.js';
import { screenBearing, isBlocked, findPath, nearestWalkable, approachingExit, leavingBoundaryExit, nearestExitPoint, exitDistance, pointInPolygon } from './world.js';
import { SCENES, LOGICAL_SIZE, activeSceneLayout, sceneExits, sceneBoundaries } from './scene-manifest.js';
import { approachBoxes, placeRouteMarker, narrowMarkerLines } from './route-marker.js';
import {bankEntry,bankRetryLabel,canRewindBank,waterLoss} from './reservoir-return.js';
import {hedgeStride} from './arbor-tracks.js';
import {canLeaveTrace,recordTrace} from './arbor-traces.js';
import {hedgeLane,paintedFeet} from './wabe-reflection.js';
import {stairForkSlope} from './cliff-route-layout.js';
import {highwaySlope} from './south-highway-layout.js';
import {shortOnRoadTime,northBend,flatObstacle,canRestCage,isRanchTrail,sandTrail,sandApproach,sandForecast,ranchClue,reservoirPages,trailControl,trailTime,exposedRoad,needsSprint} from './ranch-exploration.js';
import {createFlatTracks} from './flat-tracks.js';
import {drawRoadLights} from './road-lights.js';
import { canRunRanchDirection, runningHeading } from './ranch-running.js';
import { heldRouteGesture,objectHoldLabel } from './ranch-run-controls.js';
import { DEFAULT_BINDINGS, loadPreferences, savePreferences, keyLabel } from './settings.js';
import { createAudio } from './audio.js';
import {ROADSIDE_SHED,parseShedAction,shedChoices} from './roadside-shed-story.js';
import {sentryPlate,sentryView,drawSentries,takingCover} from './shed-sentries.js';
import {shedDetailAction,drawShedEntrance,drawShedApproach,drawPassingJeep,drawShedDetail,jeepPassingPage} from './shed-art.js';
import {shedView,shedDisplayTurn,passingShedTurn} from './shed-clock.js';
import {shelterView} from './shed-optics.js';
import {placeShedKey} from './shed-key-motion.js';
import {packingMoves,handStatus,blockedPickup} from './travel-pack.js';
import {steelKey,onKeyRoute,shedParcel} from './shed-key.js';
import {drawShelterGlass,drawKeyContact,lensPage,shelterChoicePages,shelterKeyHit,shelterBirdPose,shelterPlate} from './shed-optics-art.js';
import {drawBlockhouse,drawBlockhouseInspection,perchedPose,crossingBeam,drawCrossingBeam,wallGlimpse,drawWallGlimpse} from './blockhouse-art.js';
import {BLOCKHOUSE} from './blockhouse-story.js';
import { drawScene, drawActor, drawOcclusion, artStatus, ensureSceneArt, requestedSceneArt, currentPlate, propImage } from './art.js';
import { ITEMS } from './exploration-items.js';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
// Art-route review removes both painted labels and their pointer targets, so
// walkthroughs must follow the scene itself. This never changes game rules.
const reviewRoutes = new URLSearchParams(location.search).get('reviewRoutes') === '1';
const bookIsOpen=s=>s.hasFlag?.('paperback_open')??s.flags?.includes('paperback_open');
setStorySpriteRenderer((ctx,object,state,time)=>{
  if(object.parcel || object.trace && isParcel(object.itemId)){
    const cloth=object.trace && object.itemId==='bandage';
    if(cloth){ctx.save();ctx.filter='brightness(1.45)';}
    drawParcel(ctx,{id:object.itemId,x:object.x,y:object.y-4,shadow:object.y,trace:object.trace,scale:cloth?1.18:1},propImage);
    if(cloth)ctx.restore();
    return true;
  }
  if(object.itemId==='key_padlock')return drawExchangeItem(ctx,object,propImage);
  if(state.room==='shallow_crater'&&object.itemId==='spade'){
    ctx.save();ctx.translate(object.x-11,object.y);
    ctx.fillStyle='#2d1c1866';ctx.beginPath();ctx.ellipse(10,0,13,2,-.09,0,2*Math.PI);ctx.fill();
    ctx.rotate(.83);
    const drawn=renderJapanSprite(ctx,{kind:'spade',x:0,y:0,visualOptions:{flying:true}},state,time);
    ctx.restore();return drawn;
  }
  if(['wallet','snapshot'].includes(object.itemId)){
    const src=object.itemId==='wallet'?scenes[JEEP_CABIN].cabin.wallet.image:SNAPSHOT_ART;
    const sprite=propImage(src);
    if(sprite){
      const [x,y]=object.drawAt||[object.x,object.y],width=object.itemId==='wallet'?14:11;
      const height=width*sprite.naturalHeight/sprite.naturalWidth;
      ctx.drawImage(sprite,x-width/2,y-height,width,height);
      return true;
    }
  }
  if((object.itemId==='coconut'||object.kind==='coconut_milk') && coconutView(state).retrieved)
    return drawGroundCoconut(ctx,object,coconutView(state),time,propImage);
  if(object.kind==='mushroom_gate' && object.visualOptions?.gone){
    return drawOssuaryToadstool(ctx,object.x,object.y,propImage);
  }
  if(object.id==='playground:giant-bird'){
    const growth=preferences.video.effects?Math.max(0,Math.min(1,(time-japanGrowthTime)/1.25)):1;
    const scale=.16+.84*growth*growth*(3-2*growth);
    return renderJapanSprite(ctx,{...object,visualOptions:{scale,flap:growth>.35&&growth<.75}},state,time);
  }
  if(object.id==='islet:crown-ruby'){
    drawCapGem(ctx,currentPerchPose(),propImage,preferences.video.effects?time:null);return true;
  }
  if(object.kind==='companion_bird'){
    const [x,y]=object.drawAt||[object.x,object.y];
    const pose=state.room===BLOCKHOUSE&&shepherdPresent(state)?perchedPose(preferences.video.effects?clock-dogHop:1,
      preferences.video.effects?clock-dogWake:dogWake===Infinity?-1:2):{x,y};
    const waiting=state.room==='base_of_tower'&&preferences.video.effects&&pages.length
      ?birdWaitPose(pages[pageIndex],clock-towerWaitStart):null;
    const peering=state.room===ROADSIDE_SHED&&lastCommand===shelterView&&lensPage(pages[pageIndex])==='bird'
      ?shelterBirdPose(preferences.video.effects?clock-shedLookStart:Infinity):null;
    const answering=state.room==='islet'?currentPerchPose()?.bird:null;
    drawRoadrunner(ctx,{...pose,...object.visualOptions,...waiting,...peering,...answering,bookOpen:bookIsOpen(state)},time,!preferences.video.effects,propImage);return true;
  }
  if(state.room===ROADSIDE_SHED && object.kind===object.itemId && ['credit_card','dead_lemming'].includes(object.itemId))
    return drawExchangeItem(ctx,object,propImage);
  if(object.kind==='bandage'&&object.itemId==='bandage'&&(wallBirdArea(state)||state.room===ROADSIDE_SHED))
    return drawExchangeItem(ctx,{...object,width:14,groundY:object.y},propImage);
  if(state.room==='base_of_tower'&&object.itemId==='bandage')
    return drawExchangeItem(ctx,{width:15,groundY:object.y,...object},propImage);
  if(state.room===BLOCKHOUSE&&['ruby','bandage'].includes(object.itemId))
    return drawExchangeItem(ctx,{...object,width:object.itemId==='ruby'?3.4:5,groundY:object.y},propImage);
  if(object.kind==='companion_item'||(state.chapter==='ranch'&&state.room!=='underwater'&&
      ['bandage','credit_card'].includes(object.kind)&&object.kind===object.itemId&&!object.visualOptions?.onShelf)){
    drawExchangeItem(ctx,{...object,bookOpen:object.bookOpen??bookIsOpen(state)},propImage);return true;
  }
  if(object.kind==='tower_ruby' || object.itemId==='ruby' && object.kind==='ruby' && (state.chapter==='desert'||state.chapter==='ranch'||state.chapter==='islet') && !object.visualOptions?.onShelf){
    const [x,y]=object.drawAt||[object.x,object.y];
    drawRoadrunnerRuby(ctx,{x,y,groundY:object.groundY??y,width:4.7,
      facet:true,time:preferences.video.effects?time:null},propImage);return true;
  }
  if(object.kind==='cottage_tome'){drawCottageTome(ctx,propImage);return true;}
  if(object.kind==='orbit_distant_door'){
    const drift=preferences.video.effects?Math.min(1,Math.max(0,(time-orbitArrivalTime)/2.4)):1;
    return renderJapanSprite(ctx,{...object,kind:'japan_door',y:object.y-drift*3,
      visualOptions:{scale:.63-drift*.19,flying:true}},state,time);
  }
  if(object.kind==='orbit_return_door')return renderJapanSprite(ctx,{...object,kind:'japan_door',
    visualOptions:{scale:object.visualOptions.scale,flying:true}},state,time);
  if(object.kind==='cemetery_tomb'){drawCemeteryTomb(ctx,tombArtView(state));return true;}
  if(renderCemeteryItem(ctx,object))return true;
  return drawCageObject(ctx,object,state,time,preferences.video.effects,propImage)||drawIceItem(ctx,object,state,time)||drawBarrowObject(ctx,object,state,time)||drawRanchProp(ctx,object,preferences.video.effects?clock:0)||renderIsletSprite(ctx,object,state,time)||renderTundraSprite(ctx,object,state,time)||renderPacificSprite(ctx,object,state,time)||renderCompletionSprite(ctx,object,state,preferences.video.effects?clock:0)||renderArborOrbitSprite(ctx,object,state,time)||renderUndergroundSprite(ctx,object,state,time)||renderCliffSprite(ctx,object,state,time)||renderJapanSprite(ctx,object,state,time)||renderNotice(ctx,object)||renderWabeSprite(ctx,object,state,clock,preferences.video.effects)||renderStorySprite(ctx,object,state,time);
});
const cryptInspection = createCryptInspection($('#crypt-inspection'), input => {
  if (!busy && !paused && !pages.length) command(input);
}, leaveCrypt);
function leaveCrypt() {
  cryptInspection.hide();
  closeDialog();
  render();
}
const keys = new Set();
const chapterMap = createChapterMapView({host:$('.stage'),onClose:()=>{stopMovement();sound.setPaused(paused);canvas.focus({preventScroll:true});}});
const scenes = SCENES;
const cachedNavigationScene=createNavigationSceneCache();
let browserStorage;
try { browserStorage = window.localStorage; } catch { browserStorage = null; }
const saveStore = createVisualSaveStore({ storage: browserStorage, scenes, prepareRoom: ensureSceneArt });
const ending=createRiverEndingView($('#river-ending'),{
  onRestore(){
    if(busy)return;
    const saved=saveStore.read();
    if(saved.ok && saved.save)restoreProgress(saved.save);
    else ending.showError('未找到可读取的探索进度。');
  },
  onPortal:retryPortal,
  onRestart(){if(!busy)reset();},
  onQuit(){
    if(busy)return;
    started=false;
    $('#overlay').hidden=false;
    sound.setPaused(true);
    reset();
    ($('#continue-save').hidden?$('#start'):$('#continue-save')).focus({preventScroll:true});
  },
});
let ferryDeparture = null;
let gardenDeparture = null;
let portalDeparture = null;
let bankDeparture = null;
let encounterDeparture = null;
function localRetryLabel(){
  if(encounterDeparture?.engine.state.room==='junction_western_desert')return '回到岔口西侧荒地';
  if(encounterDeparture)return encounterDeparture.engine.state.chapter==='desert'?'回到十字路口':'回到遭遇前';
  if(bankDeparture)return bankRetryLabel(bankDeparture.engine.state);
  return '回到穿门前';
}
let waterNote = null;

let engine;
let director = createNarrativeDirector();
let portrait = null;
let exitLock = 0;
let player;
let gardenFlight=null;
let hiveMoment=null, honeyDip=null, flytrapMoment=null, tunnelMoment=null, gripMoment=null;
let motion;
let started = false;
let discovery = createDiscovery();
let observedObjects = new Set();
let heldItem = null;
let gardenFocus=null;
let threadStart=0, dialView=null, fissureMoment=null;
let responseUntil=0;
function clearResponse(){
  responseUntil=0;
  $('#hand-status').textContent='';
}
function stow(){
  heldItem=null;
  clearResponse();
  if(cryptInspection.open)cryptInspection.update(engine.state,null);
  updateHud();
  canvas.focus({preventScroll:true});
}
let boatSelection = 'oarsman';
let cabinSelection=null;
const wallMapPortrait=window.matchMedia('(max-aspect-ratio: 3/4)');
let focusedItem = null;
let basinDrain=null;
let desertFlare=null;
let headlights=null;
let towerMoment=null,caseLens=null;
function viewingCaseLens(){
  return caseLens && engine.state.room==='base_of_tower' && pages.length && !inventoryOpen &&
    !desertFlare && !headlights && !ending.pending && !ending.open;
}
let lampMotion=null;
let tangleMotion=null,eastDoorMotion=null;
let islandAim=null,vigil=null,shoalMotion=null;
let paperAim=null,paperCast=null,islandMotion=null,perchBeat=null;
let skyShot=null,crestLook=null,woodSlide=null,bubbleStart=null;
let bubbleOverAction=false;
function riverSkyFrame(){
  if(!skyShot||!pages.length||inventoryOpen||ending.open||engine.state.room!==skyShot.room)return;
  return solarFrame(skyShot.stage,clock-skyShot.start,engine.state.flipped,!preferences.video.effects);
}
function currentPerchPose(){
  if(!preferences.video.effects)return null;
  return perchBeat?.gaze?attentionFrame(perchBeat.gaze,clock):perchFrame(perchBeat,clock);
}
function currentPaper(){
  const cast=preferences.video.effects?paperCast:null;
  if(isParcel((paperAim||cast)?.id))return parcelFrame(paperAim,cast,player,clock);
  if(engine.state.room==='shack')return paperFrame(paperAim,cast,player,clock);
}
function currentSlam(){
  return preferences.video.effects?slamFrame(eastDoorMotion,clock):null;
}
function currentBulb(s){
  return bulbFrame(s,preferences.video.effects?lampMotion:null,clock);
}
const sceneDetails=new Set(['cottage-wall-map','ranch-wall-map','ranch-door-writing','bedroom-mark','ranch-basin','screen door','iron gate','outer door','front door','left door','right door','snapshot']);
let walkPath = [];
let walkTarget = null;
let walkExit = null;
let runToExit = false;
let pendingTouch = null;
let previousScene = null;
const flatTracks=createFlatTracks();
let sandRebuff=null;
function clearTracks(){
  flatTracks.reset();
  sandRebuff=null;
}
let lastArrival = null;
let orbitArrivalTime = -Infinity;
let japanAirTime = -Infinity;
let japanLandingTime = -Infinity;
let japanTakeoffTime = -Infinity;
let japanGrowthTime = -Infinity;
let japanTakeoffOrigin = null;
let orbitContactTime = -Infinity;
let busy = false;
let applyingCommand = false;
let lastCommand = null, lastDoorPush = null;
let language = 'cn';
let pages = [];
let pageIndex = 0;
let dialogSource = '';
let dialogActions = [];
let inventoryOpen = false;
let clock = 0;
let castIntoPool=null;
let pipeDrop=null;
let craterSearchStart=-Infinity;
let westLookStart=0;
let towerWaitStart=0,fixtureStart=0;
let paperLookStart=0,paperFrom=null;
let shedLookStart=0, screeStart=-Infinity;
let wipeStart=-Infinity;
let yardLookStart=0;
let jeepStart=-Infinity;
let dogHop=-Infinity,dogWake=Infinity,keeperCall=Infinity,blockhouseLook=0;
let roadBeam=null;
let eastGateSwing = null;
let coconutBreak=null;
let coconutTossTime=-Infinity;
let coastPressTime=-Infinity;
let cauldronPourTime = -Infinity, milkPourTime = -Infinity;
function oakPushChoices(){
  return ['north','south'].map((direction,index)=>({id:'oak-push-'+direction,label:['向北推','向南推'][index],run:()=>command('push oak '+direction)}));
}
let oakCutTime=-Infinity;
let metalCoolingTime = -Infinity;
let paused = false;
let captureBinding = null;
const preferences = loadPreferences();
const sound = createAudio();
sound.configure(preferences.audio);
sound.setPaused(true);
let output = [];
let climbArrivalText = null;
let roomDescription = null;
let roomItemDescriptions = [];
let roomDescriptionPending=false,removedPresence=[];
const displayedDescriptions = new Set();
let showInspectionDetails = false;
function beginOutput(inspecting = false) {
  output = [];
  displayedDescriptions.clear();
  showInspectionDetails = inspecting;
  roomDescription = null;
  roomItemDescriptions = [];roomDescriptionPending=false;removedPresence=[];
}
const ui = {
  text(text) {
    const isRoom=roomDescriptionPending;roomDescriptionPending=false;
    const itemAnnotation=roomItemDescriptions.some(description=>String(description).trim()===String(text).trim());
    text = discovery.filterOutput(text, engine?.state || {});
    if(isRoom)roomDescription=text;
    else if(isRepeatedItemDescription(text, roomDescription, roomItemDescriptions))return;
    const source = isRoom ? 'room' : itemAnnotation ? 'item-annotation' : 'event';
    if(itemAnnotation && engine.state.room==='underwater' && !reservoirBottomLit(engine.state))return;
    if (source !== 'event') {
      // A conditional exit may describe its destination both while activating
      // the new chapter and again when the enclosing movement command finishes.
      const entry = JSON.stringify([engine.state.room, source, text]);
      if (displayedDescriptions.has(entry)) return;
      displayedDescriptions.add(entry);
    }
    const adapted=filterVisualPresence(text,{room:engine?.state.room,objects:engine?getHotspots(engine.state):[],lanternLit:engine?.state.room==='underwater'&&reservoirLanternLit(engine.state),source:showInspectionDetails?'event':source});
    removedPresence.push(...adapted.removed);text=adapted.text;
    if (!String(text).trim()) return;
    output.push(text);
  },
  system: text => output.push(text), inventory: text => output.push(text), userInput() {},
  location() {
    roomDescriptionPending=true;
    roomDescription = null;
    roomItemDescriptions = engine.state.roomItems().map(id => engine.items[id]?.roomDesc)
      .filter(description => typeof description === 'string' && description.trim());
  },
};

function reset() {
  if (busy) return;
  ending.close();shoalMotion=null;woodSlide=null;
  engine = createPrologueSession({ ui });
  director = createNarrativeDirector();
  resetWabeArt();
  resetBookmarkMotion();paperAim=null;paperCast=null;islandMotion=null;perchBeat=null;
  lampMotion=null;tangleMotion=null;eastDoorMotion=null;
  eastGateSwing=null;
  gardenFlight=null;
  resetCageFlight();
  japanLandingTime=japanAirTime=japanTakeoffTime=japanGrowthTime=-Infinity;
  coconutBreak=null;
  hiveMoment=null;honeyDip=null;flytrapMoment=null;tunnelMoment=null;gripMoment=null;
  coconutTossTime=-Infinity;
  coastPressTime = -Infinity;
  cauldronPourTime = milkPourTime = -Infinity;
  metalCoolingTime = -Infinity;
  orbitContactTime = -Infinity;
  cryptInspection.hide();
  discovery = createDiscovery(); observedObjects = new Set(); heldItem = null;gardenFocus=null;clearResponse();
  pipeDrop=null;
  previousScene = null;
  ferryDeparture = null;
  gardenDeparture = null;
  portalDeparture = null;
  bankDeparture = null;
  encounterDeparture = null;
  lastCommand = null;
  waterNote = null;
  climbArrivalText = null;
  clearTracks();
  lastArrival = null;
  portrait = null;
  // New games enter the first room once, matching the current text entry point.
  player = { x: 238, y: 218, face: 'down', walk: 0 };
  motion = { moving: false, blend: 0, action: 'idle', elapsed: 0, duration: 0 };
  closeQuest();
  closeDialog();
  updateLabels();
  $('#objective').textContent = '沿着小径走走。观察周围，再试试手中物品能做什么。';
  if (started) enterOpening();
  updateHud();
  paintSaveState();
  render();
}

function updateLabels(roomId=engine.state.room) {
  $('.stage').classList.toggle('at-cliff',roomId==='cliff_edge');
  $('.stage').classList.toggle('at-sand-shoulder',roomId==='tower_nw_road');
  $('.location').classList.toggle('clear-left-landmark',roomId==='bedroom');
  $('.location').classList.toggle('clear-northwest-road',['back_yard','nw_ranch','base_of_tower'].includes(roomId));
  const room = engine.rooms[roomId];
  const labelState=previousScene?.room===roomId && engine.state.room!==roomId ? previousScene : engine.state;
  const aboard=roomId==='the_river' && ferryView(labelState).onboard;
  const dark = (roomId === 'top_of_arbor' && !arborLight(labelState)) || darkTunnel(labelState);
  const name = dark ? '黑暗' : aboard ? '河流 · 平底船上' : scenes[roomId]?.mapLabel || room.cn;
  const english = dark ? 'Darkness' : aboard ? 'The River, in the dory' : room.name;
  if ($('#room').textContent !== name) $('#room').textContent = name;
  if($('#room-en').textContent!==english)$('#room-en').textContent = english;
  const compass=$('.compass'),southView=Boolean(scenes[roomId]?.northAtBottom);
  if(compass.classList.contains('south-view')!==southView){
    compass.classList.toggle('south-view',southView);
    compass.setAttribute('aria-label',southView?'北在下方':'北在上方');
    compass.querySelector('text').setAttribute('y',southView?'46':'9');
  }
}

function hasLocalWatchControls(state) {
  return state.chapter==='desert' || state.chapter==='ranch' || Boolean(pacificWatchView(state));
}

// Render can run between HUD updates. It must not put a location label
// back over the corner of a paper, an inspection or a lens close-up.
function hideLocation(lensOpen){
  return atGardenThreshold() || Boolean(visibleFixture()) || lensOpen || Boolean(shelterFocus()) || inspectingWorkbench() || viewingCaseLens() || (pages.length>0 &&
    (Boolean(desertFlare||headlights)||(engine.state.room==='base_of_tower'&&!inventoryOpen&&
      (lastCommand==='look down'||lastCommand==='examine box'||lockDetail(lastCommand)||
        (lastCommand==='examine ruby'&&roadrunnerView(engine.state).rubyOnBox)))||focusedItem==='bedroom-mark'||focusedItem==='ranch-wall-map'));
}

function updateHud() {
  if (applyingCommand) return;
  if(responseUntil && clock>=responseUntil)clearResponse();
  const reading = pages.length > 0;
  const frame=director.getState();
  const lensOpen=['ranch_focus','bird_optics'].includes(frame.currentEvent);
  $('.location').hidden = hideLocation(lensOpen);
  const hintOpen = !$('#quest').hidden;
  $('.game-shell').classList.toggle('is-reading', reading);
  $('.game-shell').classList.toggle('is-title', !started);
  $('.game-shell').classList.toggle('is-paused', paused);
  $('#menu-bag').disabled = !started || busy;
  $('#menu-look').disabled = !started || busy || !!pages.length || frame.busy || cryptInspection.open;
  $('#menu-help').disabled = !started || busy;
  $('#menu-map').disabled = !started || busy;
  const watchMenu=started && paused && hasLocalWatchControls(engine.state);
  for(const id of ['menu-time','menu-wait']){
    const button=document.getElementById(id);
    const shoreWait=id==='menu-wait' && started && paused && engine.state.room==='the_river' && !aboard();
    const onIsland=id==='menu-wait'&&started&&paused&&['islet','sand_bar'].includes(engine.state.room)&&
      projectedDoorSector('islet',engine.state)!==undefined;
    const hillWait=id==='menu-wait'&&started&&paused&&(inWood(engine.state)||engine.state.room==='summit');
    button.hidden=!(watchMenu || shoreWait || onIsland || hillWait);
    button.disabled=busy || !!pages.length || frame.busy;
  }
  $('#return-to-garden').hidden = !(started && gardenDeparture && engine.state.room!=='lancaster_walk');
  $('#return-to-garden').disabled = busy;
  const retry=$('#return-to-portal');
  retry.hidden=!(started && (portalDeparture||bankDeparture||encounterDeparture));
  const retryLabel=localRetryLabel();
  if(retry.textContent!==retryLabel)retry.textContent=retryLabel;
  $('#return-to-portal').disabled = busy;
  $('#return-to-ferry-shore').hidden = !(started && ferryDeparture && engine.state.room==='islet'
    && observedObjects.has('islet:gate') && !isletDoorView(engine.state).open);
  $('#replay-umbrella').hidden = !started || engine.state.room!=='lancaster_gate'||!engine.state.hasFlag('umbrella_woman_done');
  const near = started && !cryptInspection.open && !reading && !hintOpen && !paused && !frame.busy ? nearby() : null;
  $('#skip-event').textContent=frame.busy&&gardenBeat(frame)&&!matchMedia('(pointer: coarse)').matches?'跳过演出 · '+keyLabel(preferences.bindings.interact):'跳过演出';
  $('#skip-event').hidden = !frame.busy || paused || Boolean(headlights);
  $('#skip-event').classList.toggle('clear-canopy',frame.busy&&engine.state.room==='islet');
  $('#skip-event').classList.toggle('crossing-wall',frame.busy && lastCommand==='jump over wall');
  const decision=started&&!reading&&!hintOpen&&!paused&&!frame.busy?keyboardInteraction(engine.state,near,{heldItem,observed:observedObjects}):null;
  const darkTouch=decision?.command==='u' && engine.state.room==='underwater'
    && navigator.maxTouchPoints>0 && !reservoirBottomLit(engine.state);
  $('#surface-water').hidden=!darkTouch;
  updateDarkRoutes();
  const control=matchMedia('(pointer: coarse)').matches
    ? near?.actorRelative?'轻触人物':decision?.type==='self'?(heldItem?'轻触手中物品':null):'轻触'
    : keyLabel(preferences.bindings.interact);
  $('#hint').textContent=control&&decision&&!darkTouch?`${control} · ${decision.hint}`:'';
  if(near?.alternate && decision && matchMedia('(pointer: coarse)').matches)
    $('#hint').textContent='轻触 · '+decision.hint+'　长按 · '+near.alternate.label;
  const hold=objectHoldLabel(pendingTouch?.dir);
  if(hold && canMovePlayer()){
    const elapsed=performance.now()-pendingTouch.time;
    if(elapsed>120)$('#hint').textContent=(elapsed>=500?'松开 · ':'按住 · ')+hold;
  }
  if(near?.id==='southern_dirt_road:road' && decision?.command==='nw' && !heldItem){
    const sign=exits().find(e=>e.dir==='nw');
    const touch=matchMedia('(pointer: coarse)').matches;
    const time=sandForecast(engine.state,sign,keys.has('Shift'),touch);
    const action=touch?'轻触':keys.has('Shift')?'Shift + '+control:control;
    $('#hint').textContent=action+' · 沿土路走'+(time?' · '+time:'');
  }
  if(canSelectNearby(engine.state) && near && decision?.type==='target' &&
      !matchMedia('(pointer: coarse)').matches && gardenTargets(objects(),player).length>1)
    $('#hint').textContent+=objectHoldLabel(near.alternate?.id)
      ?'　Tab · '+near.alternate.label:'　Tab 切换';
  if(decision?.command==='open closet door' && unlitCloset())
    $('#hint').textContent=navigator.maxTouchPoints>0?'':`${control} · 推开门　${keyLabel(preferences.bindings.look)} · 摸索四周`;
  if(engine.state.room===JEEP_CABIN && decision)
    $('#hint').textContent=matchMedia('(pointer: coarse)').matches?'':`← → 环顾 · ${control} ${decision.hint}`;
  if(near?.kind==='jeep_door' && decision?.command==='close door' && !heldItem)
    $('#hint').textContent=matchMedia('(pointer: coarse)').matches?'轻触车座上车':`${control} · 关门　右侧是车座`;
  if(islandAim){
    const target=attentionTargets(objects()).find(o=>o.id===islandAim.id);
    $('#hint').textContent=matchMedia('(pointer: coarse)').matches
      ?'轻触景物问它 · 长按指向 · 点空处退出'
      :'← →  '+(target?.label||'')+'　'+keyLabel(preferences.bindings.interact)+(islandAim.point?' 指向':' 问它')+'　Tab 切换';
  }
  if(vigil)$('#hint').textContent=matchMedia('(pointer: coarse)').matches
    ?'守候中 · 轻触停止':'守候中 · '+keyLabel(preferences.bindings.interact)+' 停止';
  $('#hand-kit').hidden = !!vigil || !!islandAim || frame.busy || !heldItem || !started || paused || reading || cryptInspection.open || lensOpen;
  const watchPlace=heldItem==='watch' && hasLocalWatchControls(engine.state) && engine.state.itemAt('watch');
  const inPocket=heldItem && engine.state.inPocket(heldItem);
  const clothing=heldItem&&engine.state.wearing(heldItem)&&({bandage:'头上',shroud:'身上',binoculars:'颈上'})[heldItem];
  const equippedLabel=(heldItem==='skink'||heldItem==='lemming') && !inPocket?'挣扎中':
    watchPlace==='worn'?'腕上':clothing||(inPocket?'口袋':'手中');
  const putDown=$('#put-down');
  putDown.hidden=!canSetDown();
  if(!putDown.hidden)putDown.textContent=matchMedia('(pointer: coarse)').matches||Object.values(preferences.bindings).includes('g')?'放下':'G · 放下';
  const latch=cageLatchInHand(engine.state,heldItem);
  const lamp=heldItem==='lantern'?travellingLamp(engine.state,heldItem):null;
  const selfHint=lamp?lamp.label:latch?'拨开笼闩':canDonShroud(engine.state,heldItem)?'披上裹尸布':heldItem==='lantern'?'拨动灯的开关':heldItem==='umbrella' && ['lancaster_walk','lancaster_gate'].includes(engine.state.room)?'撑开雨伞':'近看手中物品';
  $('#held-item').title=selfHint;
  $('#held-item').setAttribute('aria-label',selfHint);
  $('#clear-hand').title=Object.values(preferences.bindings).includes('x')?'收起':'收起 · X';
  $('#held-item').textContent = lamp?'灯笼 · '+lamp.status+' · '+lamp.label:latch&&navigator.maxTouchPoints>0?'鸟笼 · 拨开笼闩':heldItem ? equippedLabel+' · '+ITEMS[heldItem].cn : '';
}

function paginate(text) {
  const lines = String(text).split(/\n+/).filter(Boolean).filter(block => block.startsWith('>') || language === 'both'
    || (language === 'cn' ? /[\u3400-\u9fff]/.test(block) : !/[\u3400-\u9fff]/.test(block)));
  const blocks = [];
  for (const line of lines) {
    if (line.startsWith('>') && blocks.at(-1)?.startsWith('>')) blocks[blocks.length-1] += '\n' + line;
    else if(engine.state.chapter==='prologue' && /^\[\+\d+分\]$/.test(line)
        && blocks.length && blocks.at(-1).length+line.length<105) blocks[blocks.length-1]+='　'+line;
    else blocks.push(line);
  }
  const result = [];
  for (const block of blocks) {
    let rest = block;
    const max = language === 'cn' ? 105 : 270;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(language === 'cn' ? '。' : ' ', max);
      cut = cut < max / 3 ? max : cut + 1;
      // Give the last scene change its own sentence break instead of leaving
      // the final place name alone on a new page.
      if(ending.pending && language!=='cn'){
        const lastStop=Array.from(rest.slice(0,max).matchAll(/[.!?](?=\s)/g)).at(-1);
        if(lastStop)cut=lastStop.index+1;
      }
      result.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    if (rest) result.push(rest);
  }
  return result.length ? result : ['（此条信息没有所选语言的文本。）'];
}

function stopMovement() {
  keys.clear();
  pendingTouch = null;
  motion.moving = false;
  walkPath = []; walkTarget = null; walkExit = null; runToExit = false;
}

function show(text, actions = [],inspection=null) {
  if(inspection && dialView!==inspection)inspection.since=clock;
  dialView=inspection;
  $('.stage').classList.toggle('watching-lemming',Boolean(gardenFlight));
  const besidePool=engine.state.room==='front_yard'&&atYardPool(lastCommand);
  $('.stage').classList.toggle('watching-companion',player.y>185&&(besidePool||actions.some(a=>a.id?.startsWith('bird-'))));
  closeQuest();
  dialogSource = text;
  dialogActions = actions;
  const eastDoor=paperAim||(['islet','shack'].includes(engine.state.room)&&/^throw .+ through door$/.test(lastCommand))||
    (engine.state.room==='shack'&&['e','open door','examine door','listen to door','look through door','look under door'].includes(lastCommand));
  $('#dialogue').classList.toggle('east-threshold',eastDoor);
  pages = paginate(text);
  // A passing bubble shouldn't separate the plant or the shadow from
  // its controls. With effects off keep the observation in text too.
  bubbleOverAction=false;
  if(passingBubbles(engine.state)&&actions.length){
    const air=pages.filter(isBubblePage);
    if(air.length&&air.length<pages.length){
      const subject=pages.filter(page=>!isBubblePage(page));
      bubbleOverAction=preferences.video.effects;
      pages=bubbleOverAction?subject:[...air,...subject];
    }
  }
  if(passingBubbles(engine.state)&&lastCommand==='wait'&&pages.length>1&&
     ['时间流逝。','Time passes.'].includes(pages[0]))pages.shift();
  // If the same turn scoops the traveller up, show the whirlpool at
  // lift-off. Keep the complete account for reduced motion and the log.
  if(engine.state.room==='promontory' && preferences.video.effects &&
     ['wait','enter dish'].includes(lastCommand) && giantFilmView(engine.state).wrapped){
    const lift=pages.findIndex(line=>/^(?:男孩把泡泡棒浸进碟子里|The boy dips the bubble wand)/.test(line));
    if(lift>0 && pages.slice(0,lift).every(line=>/^(?:时间流逝。|Time passes\.|你翻过碟沿|You clamber over the edge of the dish)/.test(line)))
      pages=pages.slice(lift);
  }
  if(lastCommand==='read poem')pages=versePages(pages,canvas.clientWidth);
  if(language==='cn'&&lastCommand==='take all'&&(engine.state.room==='shack'||hedgeLane(engine.state.room)))
    pages=floorReceipt(pages);
  if(language==='cn' && engine.state.chapter==='ranch'){
    pages=reservoirPages(pages,engine.state.room,lastCommand,preferences.video.effects);
    pages=housePages(pages,engine.state,preferences.video.effects,lastCommand);
    pages=encounterPages(pages,engine.state,preferences.video.effects);
  }
  if(language==='cn'&&engine.state.room===ROADSIDE_SHED&&actions.some(a=>a.id==='shed-key-ask'))
    pages=shelterChoicePages(pages);
  // A pocket rustle can otherwise separate the close-up from its action.
  const cliffAction=engine.state.room==='cliff_edge' &&
    ['take lemmings','take lemming','put lemming in cage','close cage'].includes(lastCommand);
  const jeepAction=actions.some(a=>a.id==='jeep-continue'||a.id?.startsWith('wallet-')) &&
    !pages.some(p=>desertFlarePageStage(p));
  // A handful of three objects includes two short score notices. Read
  // them alongside the card, keeping the ordering and both score changes.
  const newSlip=lastCommand==='take all'&&engine.state.room===ROADSIDE_SHED&&
    actions.some(a=>a.id==='leaf-poem');
  const shackDetail=(eastDoor||actions.some(a=>a.id?.startsWith('fixture-'))) &&
    !pages.some(p=>towerCue(p)||desertFlarePageStage(p));
  if((cliffAction||jeepAction||newSlip||shackDetail) && language!=='both'){
    const together=pages.join('　');
    const limit=shackDetail&&canvas.clientWidth<800?(language==='cn'?63:145):(language==='cn'?105:270);
    if(together.length<=limit)pages=[together];
  }
  if(engine.state.room==='underground_1' && (tunnelMoment?.capture || lastCommand==='take skink'))
    pages=fissurePages(pages,language,lastCommand==='take skink');
  // If a flare interrupts the last line, finish the sky cutaway first.
  // Return to the bird with its actions, without repeating the inspection
  // or charging the player for another look.
  if(!ending.pending&&desertFlarePageStage(pages.at(-1))&&engine.state.room==='base_of_tower'){
    const focus=resumeCase(lastCommand,actions,language);
    if(focus)pages.push(focus);
  }
  if(!ending.pending&&desertFlarePageStage(pages.at(-1))&&actions.some(a=>a.id?.startsWith('bird-'))){
    pages.push(language==='en'?'roadrunner':language==='both'?'走鹃 · roadrunner':'走鹃');
  }
  pageIndex = 0;
  inventoryOpen = false;
  $('#dialogue').classList.remove('bag-open');
  stopMovement();
  paintDialog();
  canvas.focus({ preventScroll: true });
}

function atGardenThreshold(){
  return previousScene?.room==='wading' && engine.state.chapter==='wabe' &&
    pages.slice(pageIndex).some(page=>/序章完|End of Prologue/.test(page));
}
function paintDialog() {
  const airCue=passingBubbles(engine.state)&&(bubbleOverAction||isBubblePage(pages[pageIndex]));
  bubbleStart=airCue?(bubbleStart??clock):null;
  const stage=sunPage(engine.state,pages[pageIndex]);
  if(stage<0)skyShot=null;
  else if(skyShot?.stage!==stage)skyShot={stage,room:engine.state.room,start:clock};
  $('#dialogue').style.removeProperty('left');
  $('#dialogue').style.removeProperty('right');
  if(engine.state.room==='meadow' && preferences.video.effects && meadowGustLine(pages[pageIndex]))
    animateMeadowGust(clock);
  if(engine.state.room===ROADSIDE_SHED)shedLookStart=clock;
  if((cardFace(lastCommand)||lastCommand==='take all'&&dialogActions.some(a=>a.id==='leaf-poem'))&&
     (pageIndex===0||pageIndex===pages.length-1))paperLookStart=clock;
  if(engine.state.room==='southern_foothills' && pageIndex===0 && lastCommand==='climb foothills')
    screeStart=clock;
  if(engine.state.room==='base_of_tower')towerWaitStart=clock;
  if(engine.state.room==='shack'&&pageIndex===0)fixtureStart=clock;
  if(engine.state.room==='west_of_tower'&&pageIndex===0)westLookStart=clock;
  const sweep=engine.state.room==='tower_desert_crossroads'&&crossingBeam(pages[pageIndex]);
  roadBeam=sweep?{start:clock,direction:sweep}:null;
  if(engine.state.room===BLOCKHOUSE){
    const line=pages[pageIndex];
    if(pageIndex===0)blockhouseLook=clock;
    if(dogHop===Infinity&&/走鹃发现了德国牧羊犬|走鹃惦记着|roadrunner (notices|remembers)/.test(line))dogHop=clock;
    if(dogWake===Infinity&&/牧羊犬掀起|shepherd lifts an eyelid|咔嚓！两排|CLICK\. A set/.test(line))dogWake=clock;
    if(keeperCall===Infinity&&/碉堡另一头的门轴|A hinge squeaks on the far side/.test(line))keeperCall=clock;
  }
  if(jeepStart===null&&jeepPassingPage(pages[pageIndex]))jeepStart=clock;
  let cue=towerCue(pages[pageIndex]);
  if(!cue&&towerWatch(engine.state)?.beat===4&&pages.slice(pageIndex+1).some(p=>towerCue(p)==='beam'))cue='before';
  if(!cue) towerMoment=null;
  else if(towerMoment?.cue!==cue)towerMoment={cue,start:clock};
  if(!engine.state.hasFlag(TOWER_ENDING)||!headlightsPage(pages[pageIndex]))headlights=null;
  else if(!headlights){
    propImage(landingPlate);
    headlights={start:null};
  }
  const flareStage=desertFlarePageStage(pages[pageIndex]);
  if(headlights||flareStage)director.closeLens();
  if(!flareStage)desertFlare=null;
  else if(desertFlare?.stage!==flareStage){
    propImage(desertSkyPlate);
    desertFlare={stage:flareStage,start:null};
  }
  $('#dialogue').hidden = false;
  $('#speaker').textContent = atGardenThreshold()?'序章':engine.rooms[engine.state.room].cn;
  $('#page').textContent = `${pageIndex + 1} / ${pages.length}`;
  $('#text').textContent = pages[pageIndex];
  $('#choices').replaceChildren();
  const last = pageIndex === pages.length - 1;
  if(last && engine.state.room==='reservoir' && waterNote){
    const note=document.createElement('span');
    note.className='sunk-items';
    const {sunk,drowned}=waterNote;
    const missing=sunk.map(id=>ITEMS[id]?.cn||'随身物品').join('、');
    note.textContent=[missing&&'沉入水底 · '+missing,drowned&&'笼里的旅鼠淹死了。'].filter(Boolean).join('　');
    $('#text').append(note);
  }
  const stayLabel=paperAim?'收回手':engine.shedQuestion?'留在棚后':'先不下去';
  const detail=fissureScene(engine.state,lastCommand,pages[pageIndex],tunnelMoment?.kind);
  fissureMoment=detail?{mode:detail,start:clock}:null;
  if(tunnelMoment && tunnelMoment.time===null && (tunnelMoment.capture?captureCue:flightPage)(tunnelMoment.kind,pages[pageIndex],last))
    tunnelMoment.time=clock;
  // A sky event can interrupt an inspection on its last page. The object
  // choices no longer refer to anything visible in that cutaway.
  if (last&&!flareStage&&!ending.pending) for (const action of dialogActions) {
    const button = document.createElement('button');
    if(action.id)button.id=action.id;
    button.textContent = action.label;
    if(action.id==='tower-descend-now'||action.id==='shed-continue'||action.id==='east-throw'){
      button.onfocus=()=>{button.textContent=confirmLabel(action.label);$('#next').textContent=stayLabel;};
      button.onblur=()=>{button.textContent=action.label;$('#next').textContent=confirmLabel(stayLabel);};
    }
    button.onclick = action.run;
    if(action.id?.startsWith('leaf-')||action.id?.startsWith('perch-')){
      button.onfocus=()=>{button.textContent=confirmLabel(action.label);$('#next').textContent='收起';};
      button.onblur=()=>{
        button.dataset.item='';button.textContent=action.label;
        $('#next').textContent=confirmLabel('收起');
      };
    }
    if(action.id==='leaf-gather'){
      button.onclick=()=>{
        const single=visibleBoards()?.items.find(o=>o.id===button.dataset.item);
        if(!single)return action.run();
        closeDialog();command(single.command);
      };
    }
    $('#choices').append(button);
  }
  const stay=last&&(paperAim||dialogSource===descentQuestion||engine.shedQuestion);
  const label=stay?stayLabel:ending.pending&&language==='en'?'→':last&&!ending.pending?'收起':'继续';
  $('#next').textContent = confirmLabel(label);
  updateHud();
  // The bird can stay by the entrance when the player returns for a tool.
  // Measure the actual panel: on portrait screens it usually clears the scene.
  if(inspectingRing())selectMark(dialView.selection);
  const checkCrater=engine.state.room==='shallow_crater'&&['look down','take spade','drop spade'].includes(lastCommand);
  const checkTowerGround=engine.state.room==='base_of_tower'&&
    (lastCommand==='look down'||lastCommand==='look at ground through binoculars'||
     lastCommand==='roadrunner, take ruby'||lastCommand==='point at ruby'||
     /^show (ruby|bandage) to roadrunner$/.test(lastCommand)||
     /^drop /.test(lastCommand)||['take screwdriver','examine screwdriver','take binoculars'].includes(lastCommand)||
     (['examine bandage','examine ruby','take bandage','take ruby'].includes(lastCommand)&&
      !(lastCommand==='examine ruby'&&roadrunnerView(engine.state).rubyOnBox)));
  const checkMill=engine.state.room==='under_windmill'&&player.y>135&&/^(?:look |examine |touch |listen |push |pull )/.test(lastCommand);
  const checkSwimmer=engine.state.room==='underwater'&&player.y>160;
  // At the southern edge a refused crossing leaves the player at the marker.
  const arrivingBird=engine.state.room==='tower_southern_desert'&&
    director.getState().groundActors?.find(o=>o.id==='companion:arrival');
  const checkSand=arrivingBird||(['junction_western_desert','tower_desert_crossroads','tower_southern_desert',ROADSIDE_SHED,BLOCKHOUSE].includes(engine.state.room)&&player.y>175);
  const desertRefusal = !ending.pending && lastCommand && engine.state.chapter==='desert'
    && exits().some(exit=>flatObstacle(engine.state.room,exit) && (lastCommand===exit.dir || lastCommand==='run '+exit.dir));
  sandRebuff=desertRefusal && !inventoryOpen && pageIndex===0 ? {dir:lastCommand.replace(/^run /,''),start:clock} : null;
  if(flareStage || desertRefusal){
    // Measure this page independently. The previous page may have moved
    // the dialogue above the traveller and their companion.
    $('.stage').classList.remove('watching-companion');
    const pane=$('#dialogue'),rect=canvas.getBoundingClientRect(),top=pane.getBoundingClientRect().top;
    const low=[player,...objects().filter(o=>o.kind==='companion_bird')]
      .filter(p=>rect.top+(p.y+4)*rect.height/288>top);
    if(low.length&&low.every(p=>p.x<150||p.x>330)){
      const bounds=pane.parentElement.getBoundingClientRect();
      const left=Math.max(0,...low.filter(p=>p.x<150).map(p=>p.x+24));
      const right=Math.max(0,...low.filter(p=>p.x>330).map(p=>480-p.x+24));
      if(left)pane.style.left=100*(rect.left-bounds.left+rect.width*left/480)/bounds.width+'%';
      if(right)pane.style.right=100*(bounds.right-rect.right+rect.width*right/480)/bounds.width+'%';
    }else if(low.length){
      $('.stage').classList.add('watching-companion');
    }
  }else if(!ending.pending&&!inventoryOpen&&inWood(engine.state)&&!skyShot){
    const shade=woodShadow(engine.state);
    if(player.y>130||shade?.y>184)clearTravelPanel(shade,15);
  }else if(!ending.pending&&!inventoryOpen&&engine.state.room==='summit'&&!skyShot){
    if(vertexShadowView(engine.state).sector===1&&player.y>133)clearTravelPanel({y:240},9);
  }else if(!ending.pending&&!inventoryOpen&&engine.state.room==='sand_bar'){
    const shade=sandbarFrame(engine.state,null,clock);
    if(player.y>121||!shade)clearTravelPanel(shade,9);
  }else if(engine.state.room==='islet'&&lastCommand==='follow shadow'&&player.y>175&&!inventoryOpen){
    clearTravelPanel(null,6);
  }else if(!flareStage&&(checkSand||(!ending.pending&&(checkCrater||checkTowerGround||checkMill||checkSwimmer)))){
    clearTravelPanel(arrivingBird,checkSwimmer?15:4);
  }else if(!flareStage&&!ending.pending&&onKeyRoute(engine.state)&&player.y>175&&engine.state.room!=='base_of_tower'){
    clearTravelPanel();
  }
}

function clearTravelPanel(arrival=null,padding=4){
  const stage=$('.stage');
  stage.classList.remove('watching-companion');
  const rect=canvas.getBoundingClientRect(),panel=$('#dialogue').getBoundingClientRect();
  const feet=[player.y,arrival?.y??0,...objects().filter(o=>o.kind==='companion_bird'||o.itemId).map(o=>o.y)];
  if(rect.top+(Math.max(...feet)+padding)*rect.height/288>panel.top)
    stage.classList.add('watching-companion');
}

function examiningMechanism(){
  if(!pages.length || inventoryOpen || ending.pending || pageIndex!==pages.length-1)return;
  if(engine.state.room==='barrow' && lastCommand==='examine key' && $('#barrow-turn'))return 'key';
  if(['cottage','herb_garden'].includes(engine.state.room) && $('#cage-door') &&
    ['examine cage','examine birdcage','look in cage','examine magpie'].includes(lastCommand))return 'cage';
}
function inspectingRing(){
  return dialView && !inventoryOpen && pageIndex===pages.length-1;
}
function dialBounds(){
  const rect=canvas.getBoundingClientRect();
  return dialBox(288*($('#dialogue').getBoundingClientRect().top-rect.top)/rect.height,dialView?.flipped);
}
function confirmLabel(label){
  return matchMedia('(pointer: coarse)').matches?label:label+' '+keyLabel(preferences.bindings.interact);
}
function selectMark(selection){
  dialView.selection=selection;
  $('#page').textContent=inspectionLabel(dialView,matchMedia('(pointer: coarse)').matches);
  $('#next').textContent=confirmLabel(selection?'转到这里':'收起');
}
function closeDialog() {
  skyShot=null;bubbleStart=null;crestLook=null;islandAim=null;shoalMotion=null;
  // Dismissing a throw skips its remaining frames. The first frame with
  // input enabled must already show the same floor item that F can reach.
  paperAim=null;paperCast=null;islandMotion=null;perchBeat=null;
  if(caseLens)director.closeLens();
  caseLens=null;
  dialView=null;
  fissureMoment=null;
  $('#dialogue').style.removeProperty('left');
  $('#dialogue').style.removeProperty('right');
  roadBeam=null;
  if(dogHop===Infinity)dogHop=-Infinity;
  $('.stage').classList.remove('watching-lemming','watching-companion');
  $('#dialogue').classList.remove('east-threshold','bag-open');
  focusedItem = null;basinDrain=null;desertFlare=null;headlights=null;towerMoment=null;
  if(gripMoment?.kind==='hold')gripMoment=null;
  if(tunnelMoment && tunnelMoment.time===null)tunnelMoment.time=clock;
  $('#dialogue').hidden = true;
  pages = [];
  dialogActions = [];
  inventoryOpen = false;
  portrait = null;
  stopMovement();
  canvas.focus({ preventScroll: true });
  updateHud();
}

function closeQuest() {
  $('#quest').hidden = true;
}

function toggleQuest() {
  if (!started || busy || paused) return;
  if (!$('#quest').hidden) closeQuest();
  else {
    closeDialog();
    const s=engine.state;
    const shore=s.room==='the_river'&&!aboard()||
      ['islet','sand_bar'].includes(s.room)&&solarPosition(s)!==undefined;
    $('#quest').classList.toggle('at-landing',shore);
    const touch=matchMedia('(pointer: coarse)').matches;
    const clue=s.chapter==='prologue'?gardenClue(s,{observed:observedObjects}):tunnelClue(s)||ferryClue(s,observedObjects,Boolean(ferryDeparture))||towerClue(s)||encounterClue(s,player)||houseClue(s,observedObjects,touch)||jeepClue(s,touch)||ranchClue(s)||crossingClue(s)||wabeClue(s,observedObjects,Boolean(gardenDeparture));
    $('#objective').textContent=clue||chapterObjective(s.chapter);
    if(encounterDeparture)$('#objective').textContent+=' 探索进度里可以'+localRetryLabel()+'。';
    if(bankDeparture && ['reservoir','underwater','edge_reservoir','south_reservoir'].includes(s.room))
      $('#objective').textContent+=' 探索进度里可以'+bankRetryLabel(bankDeparture.engine.state)+'。';
    const key=id=>keyLabel(preferences.bindings[id]);
    const trail=trailControl(s.room,touch);
    $('.quest-note').textContent=touch
      ? (shore?'菜单里可以打开背包，也可以等候片刻。':trail?'点路面行走，'+trail+'。双指轻触打开菜单。':'点路面行走，点物件靠近。可从菜单打开背包。')
      : [key('interact')+' 互动',key('inventory')+' 背包',key('look')+' 环顾',
         ...(trail?[trail]:[]),...(shore?[key('wait')+' 等候']:[]),...(canSelectNearby(s)?['Tab 切换目标']:[]),key('hint')+' 收起'].join(' · ');
    $('#quest').hidden = false;
  }
  stopMovement();
  updateHud();
  canvas.focus({ preventScroll: true });
}

function back() {
  closeQuest();
  closeDialog();
}

function next() {
  if (!pages.length) return;
  if (inventoryOpen) { closeDialog(); return; }
  if(inspectingRing() && dialView.selection){
    if(busy)return;
    const input=confirmMark(dialView);
    closeDialog();
    command(input,[],'vertex:ring');
    return;
  }
  if (pageIndex < pages.length - 1) { pageIndex++; paintDialog(); }
  else if(engine.shedQuestion){closeDialog();command('no');}
  else if(dialogSource===descentQuestion){show(descentDeclined);}
  else {
    closeDialog();
    if(ending.pending){director.skip();ending.advance();}
  }
}

function animateAction(action) {
  motion.action = action;
  motion.elapsed = 0;
  motion.duration = action === 'pickup' ? 0.68 : 0.45;
  stopMovement();
}

function faceObject(object) {
  const [x,y]=object.faceAt??(object.sideApproaches ? object.drawAt : [object.x,object.y]);
  const dx = x - player.x;
  const dy = y - player.y;
  if (Math.hypot(dx, dy) > 1) player.face = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

function gameSnapshot() {
  return { ...engine.state.serialize(), visual: { room: engine.state.room, trailSpent:observedObjects.has(trailSpent), effects:preferences.video.effects, player: { ...player }, hotspots: objects(), paperIdentified:discovery.snapshot().identified.includes(PAPER_CRAFT_ID) } };
}
function visualSavePosition() {
  return {room:engine.state.room,...paintedFeet(engine.state,player),
    knowledge:{observed:[...observedObjects],paper:discovery.snapshot()}};
}
async function command(input, actions = [], observedId = null, confirmedDescent = false) {
  if (busy || paused || ending.active) return;
  const watching=vigil&&input==='wait';
  if(!watching)vigil=null;
  if(input==='d'&&guardedDescent(engine.state)&&!confirmedDescent){
    show(descentQuestion,[{id:'tower-descend-now',label:'现在下梯',run:()=>{
      if(dialogSource!==descentQuestion||!guardedDescent(engine.state))return;
      closeDialog();command('d',[],null,true);
    }}]);
    return;
  }
  const travelDirection = input==='follow shadow' ? woodShadow(engine.state)?.dir??input : runningHeading(input) ? engine.parser.parse(input)?.dir : input;
  clearResponse();
  // Keep an explicit selection while the player stands still. Movement,
  // travel and a disappearing target invalidate it independently.
  // A wall selection lasts for one action. An opened gate must still give
  // priority to stepping through the opening, not to its moving leaf.
  if(wallTargets[engine.state.room] || orbitView(engine.state).modern ||
    (engine.state.room==='assembly_room'&&input==='look under paper'))gardenFocus=null;
  else if(canSelectNearby(engine.state) && observedId)gardenFocus=observedId;
  paperFrom=cardFace(lastCommand);
  lastCommand=input;
  lastDoorPush=null;
  if(['front_yard','north_reservoir','south_reservoir'].includes(engine.state.room))yardLookStart=clock;
  if(engine.state.room==='front_deck'&&input==='wipe feet')wipeStart=clock;
  if(engine.state.room==='shallow_crater'&&input==='search crater'){
    craterSearchStart=clock;
    animateAction('inspect');
  }
  busy = true;
  const before = gameSnapshot();
  // Keep the bearing actually examined through the first line. Notices
  // on later pages show the result of the same turn, never a second tick.
  crestLook=before.room==='summit' && /^examine (sun|triangle|mushroom|shadow)$/.test(input)
    ? {state:before,target:before.visual.hotspots.find(o=>o.id==='summit:'+input.slice(8))}:null;
  const iceAction=before.room==='ice_cavern'?icicleAction(engine.state,engine.parser.parse(input)):null;
  const cageOpening=/^(open |打开)/.test(input) && cageAction(engine.state,parseCageCommand(input)||engine.parser.parse(input))==='open';
  const boarding = before.room==='the_river' && !ferryView(before).onboard
    && (input==='enter dory' || input==='in');
  const boardingPram = before.room==='lancaster_walk' && input==='enter pram' && !engine.state.hasFlag('in_pram');
  const crossingPortal=(input==='in'||input==='enter white door'||input==='enter door') && portalRoute(before);
  const atBank=['edge_reservoir','south_reservoir','under_windmill'].includes(before.room);
  const atEncounter=atEncounterEntrance(before);
  const departure = boarding || boardingPram || crossingPortal || atBank || atEncounter
    ? {version:VISUAL_SAVE_VERSION,engine:engine.serialize(),visual:visualSavePosition()} : null;
  const timerCallback = engine.state.timer?.perTurn;
  const inspectCorner=before.room==='bedroom' && ['examine corner','search corner','look in corner'].includes(input);
  beginOutput(inspectCorner || (engine.state.chapter==='islet' && input==='look' && Boolean(observedId)));
  updateHud();
  try {
    // A command can move the engine before the current animation frame ends.
    applyingCommand = true;
    if(confirmedDescent)descendPastGuard(engine);
    else await engine.processInput(input);
    const destination = engine.state;
    const moved = before.room !== destination.room;
    if(moved){dogHop=destination.room===BLOCKHOUSE?Infinity:-Infinity;dogWake=keeperCall=Infinity;}
    if(moved)jeepStart=destination.room===ROADSIDE_SHED&&preferences.video.effects&&
      !before.flags.includes('shed_jeep_departed')&&destination.hasFlag('shed_jeep_departed')?null:-Infinity;
    if(input==='take ruby'&&before.room==='base_of_tower'&&roadrunnerView(destination).rubyOnBox)
      animateAction('inspect');
    if(moved){cabinSelection=null;sound.stopAmbienceCue();}
    gardenFlight=null;
    if(preferences.video.effects && !moved && ['herb_garden','cottage'].includes(destination.room)
      && before.itemLoc.lemming==='cage' && destination.itemAt('lemming')==='destroyed'){
      gardenFlight=beginGardenLemmingFlight(before,destination,navigationScene(),clock);
    }
    if(sceneDetails.has(focusedItem))focusedItem=null;
    basinDrain=null;
    if(destination.room==='bathroom' && /^put .+ in sink$/.test(input)){
      const lost=Object.keys(before.itemLoc).find(id=>['inventory','worn'].includes(before.itemLoc[id]) && destination.itemAt(id)==='destroyed');
      if(lost){focusedItem='ranch-basin';if(preferences.video.effects)basinDrain={id:lost,start:clock};}
    }
    const hiveBefore=hiveOpeningView(before),hiveAfter=hiveOpeningView(destination);
    if(moved){hiveMoment=null;honeyDip=null;flytrapMoment=null;tunnelMoment=null;gripMoment=null;}
    if(!moved && destination.room==='cottage' && input==='put hand in cauldron' && destination.turns===before.turns+1)
      honeyDip={time:clock,coated:hiveBefore.honeyHeld};
    if(hiveAfter.ending && !hiveBefore.ending)hiveMoment={kind:hiveAfter.ending,time:clock};
    else if(!hiveBefore.disturbed && hiveAfter.disturbed)hiveMoment={kind:'first-sting',time:clock};
    else if(!hiveBefore.honeyTaken && hiveAfter.honeyTaken)hiveMoment={kind:'honey',time:clock};
    if(before.room==='under_cliff' && destination.turns>before.turns
      && ['listen','listen to hive','listen to bees'].includes(input))sound.playHiveBuzz();
    if(before.room===ROADSIDE_SHED && !moved && !destination.dead && destination.turns>before.turns
      && parseShedAction(before,input.trim().toLowerCase())?.noun==='outside')sound.playIdlingEngines();
    if(!moved && ['bottom_scaffold','south_beach'].includes(destination.room)
      && pacificCoastView(before).doorsOpen!==pacificCoastView(destination).doorsOpen)coastPressTime=clock;
    const shell=coconutView(before);
    if(shell.local && !shell.shattered && coconutView(destination).shattered){
      const point=shell.held?coconutHandPoint(player):before.visual.hotspots.find(o=>o.itemId==='coconut');
      coconutBreak={time:clock,point,wet:shell.milk};
    }
    if(moved){coconutBreak=null;coastPressTime=-Infinity;coconutTossTime=-Infinity;}
    if(destination.room==='chasms_brink' && chasmBridgeView(destination).phase==='teetering'){
      if(chasmBridgeView(before).phase!=='teetering')oakCutTime=clock;
      actions=oakPushChoices();
    }
    if(moved && orbitView(destination).modern)orbitArrivalTime=clock;
    if(moved && destination.room===JAPAN_AIR)japanAirTime=clock;
    if(moved && destination.room===JAPAN_BIRD_AIR){
      japanTakeoffTime=clock;
      japanTakeoffOrigin=before.visual.hotspots.find(o=>o.id==='playground:giant-bird')||before.visual.player;
    }
    if(moved)japanLandingTime=before.room===JAPAN_AIR && destination.room==='playground'?clock:-Infinity;
    if(!moved && orbitReturnView(destination).attached && !orbitReturnView(before).attached){
      orbitContactTime=clock;
      Object.assign(player,hullContact);
      stopMovement();
    }
    if(before.room==='cottage' && !cottageMilkView(before).offered && cottageMilkView(destination).offered)
      milkPourTime=clock;
    if(before.room==='cottage' && !garlicView(before).offered && garlicView(destination).offered)
      cauldronPourTime=clock;
    if(input==='put skink in cauldron' && before.room==='cottage' &&
      before.itemLoc.skink==='inventory' && destination.itemAt('skink')==='destroyed')cauldronPourTime=clock;
    if(before.room==='crater' && !craterMetalView(before).cooled && craterMetalView(destination).cooled)
      metalCoolingTime=clock;
    if(!moved && (destination.room==='ice_cavern'||before.itemLoc.icicle!==destination.itemAt('icicle')))
      recordIceLanding(before,destination,navigationScene(),iceAction);
    beginIceStrike(before,destination,clock,iceAction);
    beginWandBeat(before,destination,clock);
    if(destination.room==='the_river' && ferryView(destination).onboard && !ferryView(before).onboard) {
      if (departure) ferryDeparture = departure;
      boatSelection='oarsman';
      stopMovement();
    }
    castIntoPool=!moved&&preferences.video.effects?waterCast(before,destination,clock):null;
    if(!moved && hedgeLane(destination.room) && input.startsWith('drop '))recordTrace(before,destination,navigationScene());
    if(!moved && ['ranch','desert'].includes(destination.chapter))rememberIndoorDrops(before,destination,navigationScene());
    if(!moved && destination.room==='shallow_crater')rememberCraterSpade(before,destination,navigationScene());
    if(!moved && before.itemLoc.coconut!==destination.itemAt('coconut')
      && destination.inRoom('coconut') && destination.hasFlag('pacific_coconut_retrieved')){
      coconutTossTime=before.itemLoc.coconut==='pacific_floating_coconut'?clock:-Infinity;
      rememberPossessionDrop(before,destination,navigationScene(),'coconut','coast_coconut',['pacific_floating_coconut']);
    }
    if(!moved && before.itemLoc.key_barrow!==destination.itemAt('key_barrow'))
      rememberSkeletonKeyDrop(before,destination,navigationScene());
    if(!moved && destination.room==='south_reservoir' && destination.inRoom('binoculars'))
      rememberPossessionDrop(before,destination,navigationScene(),'binoculars','shore_glasses');
    if(!moved && destination.room==='base_of_tower')
      rememberTowerTool(before,destination,navigationScene());
    if(!moved && destination.inRoom('watch') && before.itemLoc.watch!==destination.room
      && hasLocalWatchControls(destination))
      rememberPossessionDrop(before,destination,navigationScene(),'watch','watch_floor');
    if(!moved && before.itemLoc.garlic!==destination.itemAt('garlic'))rememberGarlicDrop(before,destination,navigationScene());
    if(!moved && before.itemLoc.lump!==destination.itemAt('lump'))rememberMetalDrop(before,destination,navigationScene());
    if(!moved && before.itemLoc.cage!==destination.itemAt('cage'))rememberCageDrop(before,destination,navigationScene());
    if(cageOpening && preferences.video.effects)beginCageFlight(before,destination,clock);
    if(input==='put skink in cage' && before.itemLoc.skink==='inventory' && cageView(before).open
      && destination.itemAt('skink')==='destroyed' && preferences.video.effects)beginCageSkinkExit(before,clock);
    if(!moved && destination.chapter==='desert')rememberDesertBookDrop(before,destination,navigationScene());
    if(!moved && ['ranch','desert','islet'].includes(destination.chapter)&&
      !(destination.room===BLOCKHOUSE&&/^give (ruby|bandage) to dog$/.test(input)))
      rememberCompanionDrops(before,destination,navigationScene());
    if(!moved&&destination.room===ROADSIDE_SHED)placeShedKey(before,destination,navigationScene());
    else if(!moved&&destination.inRoom(steelKey))rememberPossessionDrop(before,destination,navigationScene(),steelKey,'steel_key');
    pipeDrop=pipeFall(before,destination,input,clock);
    if(!moved && before.itemLoc.slip!==destination.itemAt('slip') && destination.inRoom('slip'))
      rememberBookmarkDrop(before,destination,navigationScene());
    const sill=sillDrop(before,destination,input)??(!moved&&['islet','shack'].includes(destination.room)
      ?landParcel(before,destination,input,navigationScene()):null);
    const viaRim=before.room==='south_reservoir'&&destination.room==='reservoir'&&input==='jump in water';
    if (moved) {
      cryptInspection.hide();
      if(desertClockView(destination))propImage(desertSkyPlate);
      // Keep the source room and live timer available while its destination loads.
      const source = GameState.deserialize(before);
      if (source.timer) source.timer.perTurn = timerCallback;
      engine.state = source;
      applyingCommand = false;
      const plates=[ensureSceneArt(destination.room,destination)];
      if(viaRim&&preferences.video.effects)plates.push(ensureSceneArt('edge_reservoir',destination));
      await Promise.all(plates);
      engine.state = destination;
      previousScene = before;
      beginBarrowArrival(destination,before.room);
    }
    if(bankDeparture && !canRewindBank(bankDeparture.engine.state,destination))bankDeparture=null;
    if(atBank && !bankDeparture && bankEntry(before.room,destination.room) && canRewindBank(before,destination))
      bankDeparture=departure;
    if(encounterDeparture && !canRewindEncounter(encounterDeparture.engine.state,destination))encounterDeparture=null;
    if(atEncounter && (destination.room==='assembly_room'||destination.room===BLOCKHOUSE) && canRewindEncounter(before,destination))
      encounterDeparture=departure;
    waterNote=waterLoss(before,destination);
    if(crossingPortal && destination.room===crossingPortal.arrival && destination.hasFlag(crossingPortal.flag))
      portalDeparture=departure;
    if(portalDeparture && portalRoute(portalDeparture.engine.state)?.chapter!==destination.chapter)portalDeparture=null;
    if (boardingPram && destination.hasFlag('in_pram')) gardenDeparture=departure;
    if (gardenDeparture && !canRevisitGarden(destination)) gardenDeparture=null;
    if (!['sand_bar','islet'].includes(destination.room) && !ferryView(destination).onboard) ferryDeparture=null;
    if(['inventory','pocket','worn'].includes(before.itemLoc.lemming)&&engine.state.inRoom('lemming'))observedObjects.add('tundra:item:lemming');
    const revelation=discovery.inspect(engine.state,{command:input,success:!engine.state.dead});
    if(revelation.text)output.push(revelation.text);
    if(observedId&&!engine.state.dead)observedObjects.add(observedId);
    // A long-press pickup records the gesture rather than the floor label.
    // Watching the object bounce back is enough to recognise it on return.
    if(sill&&!engine.state.dead){
      gardenFocus=sill.id==='paperback'?'shack:paperback':destination.chapter+':item:'+sill.id;
      observedObjects.add(gardenFocus);
    }
    // After reaching down, the next press can surface without having to
    // swim away from the other cargo. Movement or Tab releases this focus.
    if(!moved&&destination.room==='shack'&&before.itemLoc.slip==='paperback'&&
       destination.inRoom('slip')&&input==='turn page')gardenFocus='desert:item:slip';
    if(!moved && destination.room==='underwater' && input.startsWith('take ') &&
      Object.keys(before.itemLoc).some(id=>before.itemLoc[id]==='underwater' && destination.carrying(id)))
      gardenFocus='underwater:passage:u';
    // The glasses may still be selected. Keep F on the delivery, not
    // on the distant shelter behind it. Movement releases the focus.
    if(!moved && destination.room===ROADSIDE_SHED){
      if(destination.inRoom(steelKey)&&!before.flags.includes('shelter_key_delivered')&&
         destination.hasFlag('shelter_key_delivered'))gardenFocus='desert:item:'+steelKey;
      if(input==='open book'&&before.itemLoc.slip==='paperback'&&destination.inRoom('slip'))
        gardenFocus='desert:item:slip';
      if(input.startsWith('take ') && before.itemLoc[steelKey]===ROADSIDE_SHED){
        const next=destination.roomItems().find(id=>id===steelKey||shedParcel(destination,id));
        if(next)gardenFocus='desert:item:'+next;
      }
    }
    // A live passenger gives the player a new reason to inspect the cage.
    if(moved && destination.room==='cottage' && destination.inPocket('skink') && cageView(destination).originalSpot)
      observedObjects.delete('cottage:cage');
    if(destination.room==='barrow'){
      const v=barrowView(destination);
      if(input==='turn key' && v.slopeOpen && !barrowView(before).slopeOpen){
        beginBarrowTurn(destination,clock,player);
        gardenFocus='barrow:slope';
      }
      if(v.keyFitted && !v.slopeOpen && (moved || input==='put key in hole'))
        observedObjects.delete('barrow:fitted-key');
      if(v.keyFitted && !v.dark && (input==='examine key' ||
         (input==='look' && !moved && nearby()?.kind==='barrow_fitted_key'))){
        actions.push({id:'barrow-turn',label:'转动钥匙',run:()=>command('turn key')},
          {id:'barrow-withdraw',label:'拔出钥匙',run:()=>command('take key')});
      }
    }
    if(destination.room==='cliff_edge' && input==='examine fissure' && destination.inRoom('lemming') &&
       destination.hasFlag('tundra_lemming_identified'))gardenFocus='tundra:item:lemming';
    if(threadDetail(destination,input)){
      threadStart=clock;
      if(input==='put gnomon in hole')observedObjects.add('vertex:threads-mismatch');
    }
    if(input==='read paper bird' && destination.room==='round_pond' && destination.hasFlag('bird_unfolded'))
      observedObjects.add('round_pond:paper-read');
    // The same paperback uses a different hotspot once moved off the
    // shack floor. Re-examining it on the lit platform costs a vital turn.
    if(observedId==='shack:paperback'&&!engine.state.dead)observedObjects.add('desert:item:paperback');
    if(heldItem&&!engine.state.has(heldItem))heldItem=null;
    if(input==='put silver coin in pocket'&&heldItem==='silver_coin'&&destination.inPocket(heldItem))heldItem=null;
    if(input==='put bandage in pocket'&&heldItem==='bandage'&&destination.inPocket(heldItem))heldItem=null;
    if(input==='wear shroud' && heldItem==='shroud' && destination.room==='the_river' && destination.wearing('shroud'))heldItem=null;
    if(input==='take lemming' && destination.room==='cliff_edge' && destination.hasFlag('tundra_lemming_in_grip'))
      heldItem='lemming';
    if(input==='take lantern' && destination.chapter==='underground' && !heldItem &&
       before.itemLoc.lantern===before.room && destination.carrying('lantern'))heldItem='lantern';
    // Crossing back with an auto-selected light should not turn a tap on
    // the only exit into throwing that light down the tunnel.
    if(destination.room==='ossuary' && before.chapter==='underground' && heldItem==='lantern')heldItem=null;
    if(heldItem==='umbrella' && destination.room==='long_water' && before.room==='lancaster_walk')
      heldItem=null;
    if (moved) {
      gardenFocus=null;
      const scene = activeSceneLayout(engine.state.room,engine.state);
      if (scene) [player.x, player.y] = scene.spawn;
      const arrivalDirection=before.chapter==='japan'&&engine.state.room==='moor'?'out':travelDirection;
      const wallLanding=input==='jump over wall'?wallArrival(destination.room):null;
      clearTracks();
      lastArrival=wallLanding?{...wallLanding,matched:true,fromRoom:before.room}:roomArrival(navigationScene(),{fromRoom:viaRim?'edge_reservoir':before.room,direction:arrivalDirection,exits:exits()});
      const crossedDoor=ranchDoors(scene).find(door=>door.dir && door.dir===lastArrival?.entrance);
      if(crossedDoor && lastArrival.matched)engine.state.setFlag(crossedDoor.flag+'_crossed');
      if(lastArrival){player.x=lastArrival.x;player.y=lastArrival.y;player.face=lastArrival.face;}
      if (['reservoir','underwater'].includes(before.room) && ['reservoir','underwater'].includes(destination.room)) {
        const {x,y,face}=before.visual.player;
        const inside=solid(x,y)?nearestWalkable(navigationScene(),{x,y}):{x,y};
        if(inside){
          lastArrival={...inside,face,fromRoom:before.room};
          player.x=inside.x;player.y=inside.y;player.face=face;
        }
      }
      stopMovement(); motion.blend = 0; player.walk = 0; exitLock = 0.5;
    }
    if(destination.room==='playground' && destination.itemAt('paper_bird')==='japan_giant_bird' && before.itemLoc.paper_bird!=='japan_giant_bird'){
      const point=nearestWalkable(navigationScene(),{x:player.x+(player.x>240?-17:17),y:player.y+2},{from:player})||player;
      japanGrowthTime=clock;
      destination.setCnt('japan_giant_x',Math.round(point.x));destination.setCnt('japan_giant_y',Math.round(point.y));
    }
    normalizePlayerLocation();
    // A newly swung gate may itself displace the traveller. Remember the
    // safe feet, not a point inside the new obstacle.
    if(!moved && input.startsWith('open ') && ['ranch','desert'].includes(destination.chapter))
      lastDoorPush={x:player.x,y:player.y,face:player.face};
    const now=skinkCaptureView(destination),prior=skinkCaptureView(before);
    const grip=skinkGripCut(prior,now);
    gripMoment=grip?{kind:grip,time:clock,room:destination.room}:null;
    const usedAtCottage=(input==='put skink in cage' && cageView(before).open) || input==='put skink in cauldron';
    const beat=usedAtCottage?null:captureBeat(prior,now,destination.room);
    if(beat)tunnelMoment={kind:beat,time:null,room:destination.room,capture:true};
    else if(tunnelMoment?.capture)tunnelMoment=null;
    const sighting=beat?null:skinkMotion(before,destination);
    if(sighting)tunnelMoment={kind:sighting,time:null,room:destination.room};
    const bogMotion=trapMotion(northBogTrapView(before),northBogTrapView(destination));
    if(bogMotion)flytrapMoment={kind:bogMotion,time:clock,from:beePoint(player,clock)};
    let companion=null;
    if(['desert','ranch','islet'].includes(destination.chapter)){
      if(!moved&&(destination.chapter==='ranch'||destination.room==='base_of_tower'||wallBirdArea(destination)||keyRoad(before)))
        settleAfterExchange(before,destination,navigationScene(),player,objects(),
          destination.turns>before.turns&&(input==='show bandage to roadrunner'||
            destination.room==='base_of_tower'&&input==='show ruby to roadrunner'||
            input==='point at bandage'&&destination.itemAt('bandage')==='ranch_basin'));
      const priorBird=roadrunnerView(before),currentBird=roadrunnerView(destination);
      if(!moved&&input==='examine roadrunner'&&destination.turns>before.turns)
        companion=clearBirdSightline(destination,navigationScene(),player,objects());
      if(moved&&destination.room==='assembly_room')
        companion=standoffMotion(before,destination,navigationScene());
      // The bird leaves sight to enter the standoff. Its ordinary arrival
      // would return null here and erase the whole encounter.
      if(priorBird.visible!==currentBird.visible || priorBird.birdRoom!==currentBird.birdRoom ||
          priorBird.joined!==currentBird.joined || priorBird.alreadyCrossed!==currentBird.alreadyCrossed){
        const scene=navigationScene(),targets=objects();
        companion??=shoreReunion(before,destination,scene,player,targets)??
          recordCompanionArrival(before,destination,scene,player,moved?lastArrival?.entrance:null,targets);
      }
      if(input==='look at roadrunner through binoculars' && currentBird.visible && destination.hasFlag('binoculars_focused_on_roadrunner')
        && (destination.carrying('binoculars') || destination.wearing('binoculars')) && destination.turns>before.turns)
        companion={kind:'optics'};
    }
    if(leavingAfterTheft(before,destination))observedObjects.add(trailSpent);
    const after = gameSnapshot();
    lampMotion=preferences.video.effects?bulbMotion(before,after,input,clock):null;
    eastDoorMotion=preferences.video.effects?slamAt(before,after,clock):null;
    tangleMotion=preferences.video.effects?ropeMotion(after,input,clock):null;
    eastGateSwing=preferences.video.effects?southeastGateSwing(before,after,clock):null;
    paperCast=preferences.video.effects
      ?castPaper(before,after,input,sill,clock)??parcelFlight(before,after,input,sill,clock):null;
    woodSlide=preferences.video.effects?woodMotion(before,after,clock):null;
    shoalMotion=preferences.video.effects?sandbarMotion(before,after,clock):null;
    islandMotion=preferences.video.effects?gateMotion(before,after,clock,paperCast):null;
    perchBeat=preferences.video.effects?perchMotion(before,after,input,clock):null;
    const gaze=preferences.video.effects&&attentionBeat(before,input,clock,player.x);
    if(gaze)perchBeat={gaze,duration:gaze.duration};
    if(islandMotion&&perchBeat)islandMotion.delay=perchBeat.duration;
    if(companion?.kind==='door'&&islandMotion){
      // On the last open beat a newly arrived traveller sees the bird
      // go inside first. On an opening throw the parcel lands first.
      if(before.room==='sand_bar'&&isletDoorView(before).open)
        islandMotion.delay=sampleRoadrunnerBeat('door',0,companion).duration;
      else companion.delay=islandMotion.delay;
    }
    if(paperCast)resetBookmarkMotion();
    else if(preferences.video.effects)animateBookmark(before,after,clock);
    if(preferences.video.effects) animateVertexMount(before,after,clock);
    director.onCommand(before, after, input,preferences.video.effects?companion:null);
    // Once the animation settles, keep the actual lens view on screen
    // while the player reads. Never put it over a flare or an ending.
    caseLens=before.room==='base_of_tower' && /^look at (box|padlock|ruby) through binoculars$/.test(input)
      ?ranchMotion(before,after,input):null;
    const landing=director.getState(engine.state).playerLanding;
    if(landing){player.x=landing.x;player.y=landing.y;player.face=landing.face;stopMovement();}
    if (input==='look in crypt' && destination.room==='cemetery' && tombArtView(destination).open) {
      cryptInspection.show(destination,heldItem);
    } else if (cryptInspection.open) {
      cryptInspection.update(destination,heldItem);
    }
    updateLabels();
    const conclusion=riverEndingResult(before,destination);
    if(conclusion){
      ending.prepare(conclusion,{language,binding:keyLabel(preferences.bindings.interact),canRestore:Boolean(saveStore.read().save),canRetry:Boolean(portalDeparture||bankDeparture||encounterDeparture),retryLabel:localRetryLabel()});
      warmRiverEndingArt();
      output=riverEndingLead(output,conclusion);
    }
    if(watching&&vigil)vigil=nextVigil(before,destination,output,clock);
    if (output.length&&!vigil) {
      if(['examine shadow','point at shadow'].includes(input)&&visibleShade(destination))
        actions.push({id:'follow-shade',label:'跟着影子走',run:followShade});
      if(offerVigil(destination,input))actions.push({
        id:'keep-watch',label:input==='wait'?'继续守候':'守候片刻',run:beginVigil,
      });
      if(engine.shedQuestion){
        const pending=engine.shedQuestion;
        actions.push({id:'shed-continue',label:'继续前进',run:()=>{
          if(busy||pending!==engine.shedQuestion)return;
          closeDialog();command('yes');
        }});
      }
      const step=jeepStep(destination,input);
      if(step)actions.push({id:'jeep-continue',label:step.label,run:()=>{
        closeDialog();command(step.command,[],step.command==='open door'?'tower_outer_road:jeep-door':null);
      }});
      const walletHere=destination.carrying('wallet') || destination.inRoom('wallet');
      const photoInside=walletHere && parkedWalletOpen(destination) && destination.itemAt('snapshot')==='wallet';
      for(const choice of walletChoices(destination,input))
        actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
      if(['examine snapshot','examine boy in snapshot'].includes(input) && (photoInside || destination.carrying('snapshot') || destination.inRoom('snapshot'))){
        focusedItem='snapshot';
        if(input==='examine snapshot')actions.push({id:'wallet-recognize-boy',label:'细看男孩',run:()=>command('examine boy in snapshot')});
        if(photoInside)actions.push({id:'wallet-take-photo',label:'取出照片',run:()=>command('take snapshot')});
      }
      const contextChoices=[bankChoices,stairChoices,shoreChoices,millFootChoices,millDeckChoices,hallwayChoices,icehouseChoices,pipeChoices,deckChoices,yardEdgeChoices,perchChoices,attentionChoice,birdChoices,gestureChoices,closetChoices,sealedWindowChoices,
        (s,cmd)=>bookmarkChoices(s,cmd,before),(s,cmd)=>floorChoices(s,cmd,before),gatherChoices,benchChoices,cupboardChoices,(s,cmd)=>caseChoices(s,cmd,heldItem),ladderChoices,watchChoices,bulbChoices,eastDoorChoices,fixtureChoices,ropeChoices,landingChoices,towerRoadChoices,craterChoices,cornerChoices,shedChoices];
      for(const choice of contextChoices.flatMap(choices=>choices(destination,input))){
        actions.push({id:choice.id,label:choice.label,run:()=>{
          closeDialog();
          if(choice.id==='perch-focus'){
            islandAim={id:'islet:gate',point:false};
            updateHud();return;
          }
          if(!choice.approach)return command(choice.command,[],choice.observe);
          // Looking at the lid from the lock is free of movement. Picking
          // something up still uses the walkable approach on the far side.
          const target=objects().find(o=>o.kind===choice.approach);
          if(!target)return;
          if(withinReach(player,target))return interactWith(target);
          approachPoint(target,target);
        }});
      }
      if(wallChoice(destination,input))
        actions.push({id:'wall-vault',label:'翻到墙另一边',run:()=>{closeDialog();command('jump over wall');}});
      const doorDetail=ranchDoorDetailNoun(destination,input);
      if(doorDetail)focusedItem=doorDetail;
      for(const choice of ranchDoorObservationChoices(destination,input)){
        actions.push({id:choice.id,label:choice.label,run:()=>{
          if(choice.id!=='room-push-door')return command(choice.command);
          // Inspecting the top panel can leave us a step away from the handle.
          const handle=objects().find(o=>o.kind==='ranch_outside_door' && o.actions[0].command===choice.command);
          if(!handle)return;
          closeDialog();
          if(withinReach(player,handle))return interactWith(handle);
          walkPath=findPath(navigationScene(),player,handle);
          walkTarget=walkPath.length?handle:null;
        }});
      }
      if(destination.room==='bathroom' && /^put .+ in sink$/.test(input) && heldItem && destination.inPocket(heldItem)){
        const noun=ITEMS[heldItem].aliases[0];
        actions.push({id:'basin-unpocket',label:'从口袋取出',run:()=>command('take '+noun+' from pocket')});
      }
      if(destination.room==='icehouse'&&input==='touch wall'){
        actions.push({id:'room-check-ice',label:'找找冰',run:()=>{closeDialog();command('examine ice');}},
          {id:'room-listen-ceiling',label:'听听头顶',run:()=>{closeDialog();command('listen to ceiling');}});
      }
      const basinActions=basinChoices(destination,input);
      if(basinActions.length){
        if(input!=='examine floor')focusedItem='ranch-basin';
        // The previous panel already listed everything in the bowl.
        if(input==='examine mildew'&&output[0]?.startsWith(porcelainDetail.split('\n')[0]))
          output[0]=porcelainDetail;
        for(const choice of basinActions)
          actions.push({id:choice.id,label:choice.label,run:()=>{closeDialog();command(choice.command);}});
      }
      if(['ne_yard','bedroom'].includes(destination.room) && /^(?:open|close|examine) (?:outside )?door$/.test(input)){
        actions.push({id:'outside-listen',label:'贴门听听',run:()=>command('listen to door')});
        actions.push({id:'outside-peek',label:'往门里看',run:()=>command('look through door')});
      }
      if(destination.room==='bedroom' && (input==='examine corner'||input==='search corner')){
        focusedItem='bedroom-mark';
        actions.push({id:'bedroom-floor',label:'查看周围地板',run:()=>command('examine floor')});
        actions.push({id:'bedroom-listen',label:'静听角落',run:()=>command('listen to corner')});
        actions.push({id:'bedroom-approach',label:'再走近些',run:()=>command('enter corner')});
        if(heldItem==='ruby'&&destination.carrying('ruby'))
          actions.push({id:'bedroom-place',label:'把红宝石放进角落',run:()=>command('put ruby in corner')});
      }
      if(destination.room==='front_deck'){
        const door=/^(read|examine|open|close) (right|left) door$/.exec(input);
        if(door){
          const side=door[2],isReading=side==='right' && ['read','examine'].includes(door[1]);
          if(isReading)focusedItem='ranch-door-writing';
          if(side==='right' && !isReading)actions.push({id:'yard-read',label:'辨认门上的字',run:()=>command('read right door')});
          if(side==='right')actions.push({id:'yard-listen',label:'贴门听听',run:()=>command('listen to '+side+' door')});
        }
      }
      if(destination.room==='spare_room' && ['examine map','read map'].includes(input)){
        focusedItem='ranch-wall-map';
        actions.push({id:'ranch-map-behind',label:'看看背面',run:()=>command('look behind map')},
          {id:'ranch-map-under',label:'查看下方',run:()=>command('look under map')},
          {id:'ranch-map-take',label:'试着取下',run:()=>command('take map')});
      }
      if(destination.room==='cottage' && ['examine map','read map'].includes(input) && destination.hasFlag('cottage_wall_map_studied')){
        focusedItem='cottage-wall-map';
        actions.push({id:'wall-map-behind',label:'看看背面',run:()=>command('look behind map')});
        actions.push({id:'wall-map-take',label:'试着取下',run:()=>command('take map')});
      }
      const tooHeavy=destination.room==='cottage' && prior.pocketed && now.pocketed && input==='take skink';
      const fullHands=destination.chapter==='underground' && (
        (input==='take lantern' && destination.inRoom('lantern') && destination.carryCount()>=8) ||
        (input==='take skink' && now.canTake && !now.held));
      const cliffAction=cliffChoice(destination,input);
      if(cliffAction)actions.push({...cliffAction,run:()=>command(cliffAction.command)});
      const cliffFull=input==='take lemming' && destination.room==='cliff_edge' &&
        destination.inRoom('lemming') && destination.carryCount()>=8;
      if(tooHeavy || fullHands || cliffFull)
        actions.push({id:'free-hands',label:'腾出手',run:()=>inventory(true)});
      if(blockedPickup(destination,input)){
        actions.push({id:'travel-pack',label:'整理行囊',run:()=>{
          closeDialog();
          inventory(packingMoves(engine.state,engine.currentRoom()).length?'pack':false);
        }});
      }
      if(input==='take skink' && now.held){
        if(prior.pocketed && destination.room==='cottage'){
          heldItem='skink';
          if(destination.has('cage'))
            actions.push({id:'skink-to-cage',label:'放进鸟笼',run:()=>command('put skink in cage')});
        }
        actions.push({id:'skink-pocket',label:'收进口袋',run:()=>command('put skink in pocket')});
        actions.push({id:'skink-inspect',label:'仔细端详',run:()=>command('examine skink')});
      }
      if(now.pocketed && ['examine skink','put skink in cage','put skink in cauldron'].includes(input))
        actions.push({id:'skink-unpocket',label:'从口袋取出',run:()=>command('take skink')});
      if(destination.room==='promontory'){
        if(giantFilmView(destination).inDish){
          actions=[{id:'dish-wait',label:'静候片刻',run:()=>command('wait')},{id:'dish-exit',label:'爬出碟子',run:()=>command('exit dish')}];
        }else if(input==='examine dish'){
          actions=[{id:'dish-enter',label:'翻过碟沿',run:()=>command('enter dish')}];
        }
      }
      if(/^(?:examine (?:cage|birdcage|magpie)|look in cage)$/.test(input))
        actions=[...actions,...cageControls(destination)];
      const cage=cageView(destination);
      if(cage.lemming && cage.location!=='japan_sandpile' && (cage.held || cage.here)
        && (lemmingAction(destination,{verb:'examine',noun:'lemming'}) || parseRanchCarry(destination,'examine lemming') || parseClosetLemming(destination,'examine lemming'))){
        if(input==='look in cage')actions.push({id:'cage-observe-lemming',label:'仔细看看旅鼠',run:()=>command('examine lemming')});
        if(input==='examine lemming')actions.push({id:'cage-reach-lemming',label:'伸手去拿',run:()=>command('take lemming')});
      }
      if(input==='examine lemming'&&parseClosetLemming(destination,input))
        actions.push({id:'closet-listen-lemming',label:'听听动静',run:()=>command('listen to lemming')});
      const seeContents=destination.room!=='underwater' || reservoirBottomLit(destination);
      if(seeContents && cage.deadLemming && (cage.held || cage.here)){
        if(input==='look in cage')actions.push({id:'cage-observe-lemming',label:'仔细看看旅鼠',run:()=>command('examine dead lemming')});
        if(cage.open && input==='examine dead lemming')actions.push({id:'cage-reach-lemming',label:'从笼中取出',run:()=>command('take dead lemming')});
      }
      if(destination.room==='north_bog' && /\bflytrap$/.test(input)){
        for(const choice of northBogTrapChoices(destination))
          actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
      }
      if(destination.room==='under_cliff' && input==='examine hive'){
        for(const choice of hiveObservationChoices(destination))
          actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
      }
      if(destination.room==='under_cliff' && ['examine hive','look in opening','examine opening','reach into hive'].includes(input)){
        for(const choice of hiveOpeningChoices(destination))
          actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
      }
      if(input==='examine magpie' && hiveObservationView(destination).magpieAudible)
        actions.push({id:'magpie-listen',label:'听它说话',run:()=>command('listen to magpie')});
      for(const choice of gardenHerbChoices(destination,input))
        actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
      for(const choice of coconutChoices(destination,input)){
        actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
      }
      const raw=output.join('\n\n');
      const text=destination.room==='long_water'?lakePages(raw):raw;
      if(input==='examine honey' && destination.has('honey'))
        actions.push({id:'honey-taste',label:'舔一舔手指',run:()=>command('eat honey')});
      if(waitForArrivalBeat()) climbArrivalText={text,actions};
      else show(text,actions,inspectDial(destination,input));
    }
    $('#objective').textContent=chapterObjective(engine.state.chapter);
    persistProgress({force:true});
  } catch(error){
    vigil=null;
    if(error.name!=='SceneArtError')throw error;
    beginOutput();
    show(error.message||'画面未能载入，请刷新后继续。');
  } finally {
    applyingCommand = false;
    busy = false;
    updateHud();
    render();
  }
}

function visibleShade(s){
  return s.room==='summit'?vertexShadowView(s).sector===1:Boolean(woodShadow(s))||seesRiverShadow(s);
}
function followShade(){
  const s=engine.state;
  if(busy||paused||!visibleShade(s))return;
  closeDialog();
  if(aboard()||!vertexShadowView(s).leverUp)return command('follow shadow');
  const band=woodShadow(s);
  // The hedge terminates a pursuit on this bank. Do not make a south
  // exit or interpret a click on the boat as part of the walk.
  const limit=band&&blockedBog(s,band.dir)?{x:s.flipped?154:326,y:140}:
    hitsCliff(s,band?.dir)?{x:s.flipped?139:341,y:170}:
    s.room==='moor'?{x:s.flipped?154:326,y:207}:
    s.room==='the_river'?{x:s.flipped?255:225,y:163}:
    band?exits().find(e=>e.dir===band.dir):s.room==='summit'?{x:s.flipped?256:224,y:86}:
    s.room==='sand_bar'?exits().find(e=>e.dir==='s'):{x:246,y:215};
  if(!limit)return;
  // On the hill the tip drifts north towards the brink, not the trail
  // to the bog. Cancelling the walk never spends a turn.
  const scene=navigationScene();
  const end=nearestWalkable(scene,limit,{from:player});
  if(!end)return;
  const spot={...end,id:s.room+':follow',kind:'follow_shadow',radius:4,room:s.room,turn:s.turns,
    actions:[{command:'follow shadow'}]};
  if(withinReach(player,spot))return interactWith(spot);
  walkPath=findPath(scene,player,spot);
  walkTarget=walkPath.length?spot:null;
}

function beginVigil(){
  if(busy||paused||!canKeepWatch(engine.state)||!$('#keep-watch'))return;
  closeDialog();
  vigil={next:clock+.45};
  updateHud();
}
function endVigil(){
  if(!vigil)return;
  vigil=null;stopMovement();updateHud();
}

function describe() {
  if (!started || busy || paused) return;
  command('look');
}

function enterOpening() {
  beginOutput();
  engine.moveTo(engine.state.room);
  show(output.join('\n\n'));
  persistProgress();
}

function persistProgress({force=false}={}) {
  if (!started || engine.state.dead || (busy&&!force)) return {ok:false,skipped:true};
  // The bite gives one final turn. Keep the most recent playable position for Continue.
  if (engine.state.chapter==='ranch' && closetView(engine.state).snake==='bitten')return {ok:false,skipped:true};
  const result = saveStore.write(engine,visualSavePosition(),ferryDeparture,gardenDeparture,portalDeparture,bankDeparture,encounterDeparture);
  if (!result.ok && !result.skipped) $('#save-message').textContent = '进度未能保存：' + result.error.message;
  return result;
}

function paintSaveState() {
  const result = saveStore.read();
  const hasSave = result.ok && Boolean(result.save);
  const savedScene = hasSave ? scenes[result.save.engine.state.room] : null;
  const savedName = savedScene?.mapLabel || savedScene?.label;
  $('#continue-save').hidden = !hasSave;
  $('#continue-save').textContent = hasSave ? '继续探索 · ' + savedName : '继续上次探索';
  $('#start').textContent = hasSave ? '重新开始' : '走进花园 →';
  $('#load-save').disabled = !hasSave || busy;
  $('#export-save').disabled = !hasSave;
  $('#save-now').disabled = !started || busy || engine.state.dead;
  $('#save-summary').textContent = hasSave ? `已保存：${savedName} · 第${result.save.engine.state.turns}回合` : result.error ? '存档暂不可读取：' + result.error.message : '尚无探索进度。进入游戏后，每次操作都会自动保存。';
}

async function restoreProgress(input) {
  if (busy) return;
  busy = true;
  updateHud();
  try {
    const restored = await saveStore.restore(engine, input);
    if (!restored.ok) throw restored.error;
    jeepStart=-Infinity;
    dogHop=-Infinity;dogWake=keeperCall=Infinity;
    if(desertClockView(engine.state))propImage(desertSkyPlate);
    coconutBreak=null;
    hiveMoment=null;honeyDip=null;flytrapMoment=null;tunnelMoment=null;gripMoment=null;
    coconutTossTime=-Infinity;
    coastPressTime=-Infinity;
    ending.close();
    if(engine.state.chapter==='ranch'){
      restoreWindmillState(engine.state);
      if(engine.state.room==='kitchen')restoreKitchenState(engine.state);
    }
    $('#save-message').textContent = restored.repositioned ? '已恢复进度，角色已移至附近安全位置。' : '已恢复探索进度。';
    $('#title-save-message').textContent = '';
    started = true; director = createNarrativeDirector(engine.state); portrait = null; resetWabeArt();shoalMotion=null;woodSlide=null;
    japanLandingTime=japanAirTime=japanTakeoffTime=japanGrowthTime=-Infinity;
    resetBookmarkMotion();paperAim=null;paperCast=null;islandMotion=null;perchBeat=null;
    lampMotion=null;tangleMotion=null;eastDoorMotion=null;
    eastGateSwing=null;
    gardenFlight=null;
    resetCageFlight();
    cauldronPourTime = milkPourTime = -Infinity;
    metalCoolingTime = -Infinity;
    orbitContactTime = -Infinity;
    ferryDeparture=restored.save.ferryDeparture || null;
    gardenDeparture=restored.save.gardenDeparture || null;
    portalDeparture=restored.save.portalDeparture || null;
    bankDeparture=restored.save.bankDeparture || null;
    encounterDeparture=restored.save.encounterDeparture || null;
    lastCommand=null;
    waterNote=null;
    climbArrivalText=null;
    boatSelection='oarsman';
    previousScene=null;
    cabinSelection=null;
    clearTracks();
    lastArrival=null;
    cryptInspection.hide();
    discovery=createDiscovery(restored.visual.knowledge.paper);observedObjects=new Set(restored.visual.knowledge.observed);heldItem=null;gardenFocus=null;clearResponse();
    if(engine.state.room==='cliff_edge' && engine.state.hasFlag('tundra_lemming_in_grip') && engine.state.has('lemming'))
      heldItem='lemming';
    pipeDrop=null;
    if(observedObjects.has('shack:paperback'))observedObjects.add('desert:item:paperback');
    player = {...paintedFeet(engine.state,restored.visual),walk:0};
    motion = {moving:false,blend:0,action:'idle',elapsed:0,duration:0};
    // Restore has no movement to carry over. A fresh press at a saved
    // road edge can cross the entire sensor during the arrival cooldown.
    exitLock = 0;
    normalizePlayerLocation();
    closeQuest(); closeDialog(); setPaused(false);
    $('#overlay').hidden = true;
    updateLabels();
    $('#objective').textContent=chapterObjective(engine.state.chapter);
    beginOutput(); engine.describeRoom(); show(output.join('\n\n'));
    persistProgress({force:true}); sound.setPaused(false); sound.unlock().catch(()=>{});
  } catch (error) {
    const message='无法读取这份存档：'+error.message;
    if(ending.open)ending.showError(message);
    $('#save-message').textContent=message; $('#title-save-message').textContent=message;
  } finally { busy=false; paintSaveState(); updateHud(); render(); }
}

function loadSavedProgress() {
  const result=saveStore.read();
  if(result.ok&&result.save) restoreProgress(result.save);
}

function hullApproachProgress(state){
  if(!preferences.video.effects || !orbitReturnView(state).attached)return 1;
  const t=Math.min(1,Math.max(0,(clock-orbitContactTime)/1.15));
  return t*t*(3-2*t);
}
function orbitalPose(progress){
  if(progress===1)return player;
  return {...player,x:240+(player.x-240)*progress,y:160+(player.y-160)*progress};
}
function skinkAge(){
  return tunnelMoment?.time==null ? 0 : clock-tunnelMoment.time;
}
function currentBeePoint(){
  const effects=preferences.video.effects;
  const emerging=hiveMoment?.kind==='first-sting' && effects?clock-hiveMoment.time:Infinity;
  return beePoint(player,effects?clock:0,emerging);
}
function objects() {
  if(darkTunnel(engine.state))return [];
  const listed=discovery.mapHotspots(engine.state,getHotspots(engine.state,{observed:observedObjects,heldItem,scene:activeSceneLayout(engine.state.room,engine.state)}));
  if(northBogTrapView(engine.state).here && !engine.state.dead)listed.push(flytrapTarget(engine.state.flipped));
  const hive=hiveOpeningView(engine.state);
  if(hive.beeVisible){
    const point=currentBeePoint();
    listed.push(beeTarget(engine.state.room,player,point));
  }
  if(engine.state.room==='under_cliff' && !engine.state.dead){
    listed.push({id:'under_cliff:hive-opening',kind:'hive_opening',label:hive.disturbed?'探入巢口':'巢口',x:337,y:161,radius:hive.disturbed?16:44,
      baked:true,pointerOnly:!hive.disturbed,pointerShape:{kind:'ellipse',x:341.8,y:87.9,rx:3.5,ry:3,priority:5},
      actions:[hive.disturbed?{label:'伸手探进洞里',command:'reach into hive'}:{label:'察看巢口',command:'examine opening'}]});
  }
  const animal=skinkBodyTarget(engine.state.room,skinkCaptureView(engine.state),player,preferences.video.effects?clock:0);
  if(animal)listed.push(animal);
  const ids=new Set(listed.map(object=>object.id));
  const persistent=director.getState(engine.state).persistentActors.filter(object=>object.room===engine.state.room&&!ids.has(object.id));
  return [...listed,...persistent].map(object=>{
    if(woodSlide&&preferences.video.effects&&object.id===engine.state.room+':shadow')
      return woodContact(engine.state,object,clock,woodSlide);
    if(object.kind==='skink_feet'||object.kind==='skink_hand')return object;
    if(object.kind==='orbit_membrane'){
      const {x,y}=orbitalPose(hullApproachProgress(engine.state));
      return {...object,x:player.x,y:player.y,pointerShape:{...object.pointerShape,x,y:y-17}};
    }
    if(object.id==='long_water:water')return lakeBank(object,player);
    if(object.kind==='barrow_slope' && player.y<145)
      return {...object,x:257,y:128,radius:37,faceAt:[241,166]};
    return object.id==='palace_gate:self'?{...object,visual:false}:positionWaterTarget(object,player);
  });
}
function aboard() { return engine.state.room==='the_river' && ferryView(engine.state).onboard; }
function exits() { return aboard() ? [] : sceneExits(engine.state.room, engine.state, engine.rooms); }
function pendingObject(){
  if(walkTarget?.kind==='follow_shadow')return walkTarget.room===engine.state.room&&
    walkTarget.turn===engine.state.turns&&visibleShade(engine.state)?walkTarget:null;
  if(walkTarget?.kind==='tundra_herd' && engine.state.room==='cliff_edge')return walkTarget;
  const choices=objects();
  const current=choices.find(object=>object.id===walkTarget?.id) ||
    choices.find(object=>object.alternate?.id===walkTarget?.id)?.alternate;
  return current && (current.approachSpan||current.shoreline) ? positionWaterTarget(current,walkTarget) : current;
}

function nearby() {
  const targets=objects();
  if(canSelectNearby(engine.state)){
    if(engine.state.hasFlag('in_pram'))return targets.find(o=>o.kind==='pram');
    const selected=gardenFocus && (targets.find(o=>o.id===gardenFocus && withinReach(player,o)) ||
      targets.find(o=>o.alternate?.id===gardenFocus && withinReach(player,o))?.alternate);
    if(selected)return selected;
    if(engine.state.room==='islet'||engine.state.room==='shack'){
      const gate=targets.find(o=>o.offer&&withinReach(player,o));
      if(gate)return gate;
      const parcel=nearbyTarget(targets.filter(o=>o.parcel),player);
      if(!heldItem&&parcel)return parcel;
    }
    if(!heldItem&&engine.state.room==='shack'){
      // The handle and a returned item can be within reach together.
      // Don't spend a turn pushing the door when reaching for the paper.
      const floor=targets.filter(o=>['slip','paperback'].includes(o.itemId)&&
        engine.state.inRoom(o.itemId)&&observedObjects.has(o.id)&&withinReach(player,o));
      const pick=nearbyTarget(floor,player);
      if(pick&&targets.some(o=>o.id==='shack:white-door'&&withinReach(player,o)))return pick;
    }
    if(!heldItem&&engine.state.room==='base_of_tower'){
      const delivered=targets.filter(o=>o.delivered&&withinReach(player,o));
      if(delivered.length)return delivered.find(o=>o.itemId==='ruby')??delivered[0];
    }
    if(engine.state.room===ROADSIDE_SHED){
      const pair=targets.filter(o=>o.alternate?.id.startsWith('pair:') && withinReach(player,o));
      const keyInPair=pair.find(o=>o.itemId===steelKey);
      if(keyInPair)return keyInPair;
      if((!heldItem||heldItem==='binoculars')&&!engine.state.hasFlag('shelter_key_collected')){
        const key=targets.find(o=>o.itemId===steelKey&&!o.alternate&&withinReach(player,o));
        if(key)return key;
      }
    }
    if(orbitView(engine.state).frozen && heldItem==='spade')
      return targets.find(o=>o.kind==='orbit_membrane');
  }
  if(engine.state.room===JEEP_CABIN)return cabinFocus(targets,cabinSelection);
  if(engine.state.room===JAPAN_BIRD_AIR)return targets.find(o=>o.kind==='japan_air_threshold');
  if(giantFilmView(engine.state).inDish)return targets.find(object=>object.kind==='completion_dish');
  if(aboard()){
    const focus=boatSelection==='shadow'&&(!woodShadow(engine.state)||heldItem==='silver_coin')?'oarsman':boatSelection;
    return targets.find(object=>object.id==='the_river:'+focus);
  }
  const skink=targets.find(object=>object.kind==='skink_feet' || (object.kind==='skink_hand' && !heldItem));
  if(engine.state.room==='assembly_room' && !heldItem && lastCommand==='look under paper'){
    const tool=targets.find(o=>o.id==='ranch:item:screwdriver');
    if(tool && withinReach(player,tool))return tool;
  }
  const onward=!heldItem && openedPassage(engine.state.room,targets,player,lastCommand,lastDoorPush);
  const near=skink || onward || nearbyTarget(targets.filter(object=>!object.actorRelative),player) || targets.find(object=>object.actorRelative);
  if(!near && engine.state.room==='cliff_edge'){
    const herd=herdTarget(preferences.video.effects?clock:0,player,0,true);
    if(herd && withinReach(player,herd))return herd;
  }
  return near;
}

function interact() {
  if (!started || busy || paused) return;
  if (pages.length) { next(); return; }
  if (director.getState().busy) {
    if(gardenBeat())$('#skip-event').click();
    return;
  }
  if (cryptInspection.open) { cryptInspection.interact(); return; }
  if (!$('#quest').hidden) { back(); return; }
  // Shift explicitly selects the sign. A lateral approach need not leave
  // the traveller facing straight down the road, especially after a tap.
  if(!exitLock && keys.has('Shift')){
    const exit=visibleRouteMarker()?.exit;
    if(isRanchTrail(engine.state.room,exit) && runnableExit(exit))return walkToRoad(exit,player,true);
  }
  const object = nearby();
  const decision=keyboardInteraction(engine.state,object,{heldItem,observed:observedObjects});
  if(!decision){
    if(!heldItem && !exitLock){
      const exit=visibleRouteMarker()?.exit;
      if(followsRoad(exit))walkToRoad(exit,player,keys.has('Shift'));
    }
    return;
  }
  if(decision.type==='self'){
    if(heldItem==='paper_bird' && (engine.state.room==='round_pond'||decision.command==='open paper bird'))focusedItem=heldItem;
    if(decision.command)command(decision.command);else useHeldItem();
    return;
  }
  if(decision.target.followThrough){
    const exit=exits().find(e=>e.dir===decision.command);
    if(houseExit(engine.state.room,exit))walkToRoad(exit,player);
    return;
  }
  interactWith(decision.target);
}

function interactWith(object,runTrack=false) {
  if(busy||paused||director.getState().busy)return;
  if(giantFilmView(engine.state).inDish){
    if(object.kind==='completion_dish')command('wait');
    return;
  }
  if(engine.state.room===JEEP_CABIN){
    cabinSelection=object.id;
  }else if(aboard()){
    boatSelection=object.kind==='islet_ferry'?'ferry':'oarsman';
  }else{
    if(!withinReach(player,object))return;
    faceObject(object);
  }
  if(object.kind==='follow_shadow'){
    const dir=woodShadow(engine.state)?.dir;
    player.face=hitsCliff(engine.state,dir)?'up':dir==='e'?'right':dir==='w'?'left':engine.state.room==='summit'||dir?.startsWith('n')?'up':'down';
    command('follow shadow');return;
  }
  if(object.kind==='completion_oak' && chasmBridgeView(engine.state).phase==='teetering'){
    show('The oak tree is falling!\n\n橡树就要倒了！',oakPushChoices());
    return;
  }
  if(object.id==='shack:white-door'||object.id==='islet:gate'){
    const offer=object.offer;
    if(offer){
      // Pointing at the door only raises the item. F on the canvas, Esc
      // and backing away must not send the player's only copy through it.
      paperAim=offer;
      show(offer.focus,[{id:'east-throw',label:offer.action,run:()=>{
        if(paperAim!==offer||heldItem!==offer.id)return;
        if(isParcel(offer.id)?!parcelHeld(engine.state,offer.id):!engine.state.carrying(offer.id))return;
        closeDialog();
        command(offer.command);
      }}]);
      return;
    }
  }
  const input=['hive_bee','hive_opening'].includes(object.kind)?object.actions[0].command
    :resolveInteraction(engine.state,object,{heldItem,observed:observedObjects});
  if(!input){
    sound.playUi('click');
    if(engine.state.chapter==='prologue'){
      gardenFocus=object.id;
      animateAction('inspect');
      $('#hand-status').textContent=gardenFeedback(heldItem,object,engine.state);
    }else $('#hand-status').textContent=snakeFeedback(engine.state,heldItem,object)||wabeFeedback(engine.state,heldItem,object)||crossingFeedback(engine.state,heldItem,object)||fissureFeedback(engine.state,heldItem,object)||'没有反应。';
    responseUntil=clock+3;
    return;
  }
  // Follow the bend the player just examined. The normal walking loop can
  // be interrupted, and only arrival at the road exit advances the clock.
  if(object.id==='southern_dirt_road:road'&&input==='nw'){
    const exit=exits().find(candidate=>candidate.dir===input);
    if(!exit)return;
    const scene=navigationScene(),bend={x:92,y:144};
    const approach=findPath(scene,player,bend);
    const onward=findPath(scene,bend,nearestExitPoint(exit,bend));
    if(!onward.length)return;
    walkTarget=null;walkExit=exit.dir;runToExit=(keys.has('Shift') || runTrack) && runnableExit(exit);
    walkPath=[...approach,...onward];
    return;
  }
  portrait=object.kind==='woman'?(engine.state.room==='broad_walk'?'bird_woman':'umbrella_woman'):null;
  animateAction(/^(take|get|pick)/.test(input)?'pickup':'inspect');
  const actions=[];
  if(object.kind==='desert_landmark' && input===object.actions[0]?.command){
    for(const choice of object.actions.slice(1))
      actions.push({id:choice.id,label:choice.label,run:()=>command(choice.command)});
  }
  const shadowInReach=engine.state.room==='chasms_brink' ? brinkShadowBeat(engine.state)!==null
    :engine.state.room==='wabe_mesa' && vertexShadowView(engine.state).sector===6;
  if(shadowInReach && input!=='examine shadow' && input.startsWith('examine ') && object.kind!=='completion_oak'){
    actions.push({id:'mesa-inspect-shadow',label:'细看影子',run:()=>command('examine shadow')});
  }
  if(input.startsWith('examine ') && object.kind.startsWith('tide_')){
    for(const {id,label,command:next} of tideChoices(object))actions.push({id,label,run:()=>command(next)});
  }
  if(object.kind==='coast_water'){
    const seaward={south_beach:'s',east_beach:'e',north_beach:'n',west_beach:'w'}[engine.state.room];
    for(const [id,label,input] of [
      ['listen','听海浪','listen to lagoon'],['smell','闻海风','smell lagoon'],
      ['reflection','看水中倒影','look in lagoon'],['wade','试着涉水',seaward],
    ])actions.push({id:'coast-'+id,label,run:()=>command(input)});
  }
  if(object.kind==='scaffold_sliding_doors'){
    actions.push({id:'scaffold-try-door',label:'试着推开',run:()=>command('open sliding doors')});
  }
  if(object.itemId==='lantern' && input==='examine lantern'){
    actions.push({label:'拨动开关',run:()=>command(lanternSwitchCommand(engine.state))});
  }
  if(object.kind==='ug_crevice' && input==='examine crevice'){
    for(const choice of object.actions.slice(1))
      actions.push({id:choice.command==='take splinter'?'skink-wood-reach':choice.command==='take skink'?'skink-reach':'skink-listen',
        label:choice.label,run:()=>command(choice.command)});
  }
  if(object.kind==='ug_cauldron'||object.kind==='cauldron_rim'){
    if(input==='put honey in cauldron' || ((input==='look in cauldron'||input==='examine cauldron') &&
      (engine.state.has('honey')||engine.state.hasFlag('cottage_honey_offered'))))
      actions.push({id:'cauldron-hand',label:'把手伸进锅里',run:()=>command('put hand in cauldron')});
    if(input==='examine cauldron'||input==='look in cauldron')
      actions.push({id:'inspect-steam',label:'观察蒸汽',run:()=>command('examine steam')});
  }
  if(object.kind==='cottage_tome' || object.kind==='cottage_tome_leaf'){
    actions.push({id:'tome-leaf',label:'翻一页',run:()=>command('turn page')});
  }
  if(object.kind==='paperback' && input==='examine book' && !object.visualOptions?.onShelf){
    const open=engine.state.hasFlag('paperback_open');
    actions.push({label:open?'合上书':'翻开书',run:()=>command(open?'close book':'open book')});
  }
  command(input,actions,object.id);
}

function useHeldItem() {
  if(cageLatchInHand(engine.state,heldItem))return command('open cage');
  const paper=heldItem==='paper_bird';
  const unfold=paper&&canUnfoldInJapan(engine.state);
  const detail=paper&&(unfold||engine.state.room!=='playground');
  const input=detail&&!unfold?'examine paper bird':resolveHeldSelf(heldItem,engine.state);
  focusedItem=detail?heldItem:null;
  if(input&&!paused&&!busy)command(input);
}

function cageControls(state,inventoryPanel=false){
  const view=cageView(state);
  if(!(view.held||view.here))return [];
  const prefix=inventoryPanel?'inventory-cage-':'cage-';
  const door=cageDoorControl(view);
  const controls=[{id:prefix+'door',...door},
    {id:prefix+(inventoryPanel?'look':'look-in'),label:'查看笼内',command:'look in cage'}];
  const handling=lemmingCageControl(state,view);
  if(handling?.command==='put lemming in cage')controls.unshift({id:prefix+'insert',...handling});
  if(state.carrying('dead_lemming') && view.open)
    controls.unshift({id:prefix+'return-lemming',label:'放回鸟笼',command:'put dead lemming in cage'});
  if(inventoryPanel && heldItem==='skink' && state.carrying('skink'))
    controls.unshift({id:prefix+'skink',label:'放进鸟笼',command:'put skink in cage'});
  if(view.magpie&&!inventoryPanel)controls.push({id:'cage-magpie',label:'观察喜鹊',command:'examine magpie'});
  return controls.map(({id,label,command:input})=>({id,label,run:()=>{
    if(inventoryPanel)closeDialog();
    command(input);
  }}));
}

function canSetDown(){
  const s=engine.state;
  if(canLeaveTrace(s,heldItem)||canRestCage(s,heldItem))return true;
  return s.chapter==='underground' && !darkTunnel(s) && !!heldItem && heldItem!=='skink' &&
    s.carrying(heldItem) && !ITEMS[heldItem]?.fixed;
}

function dropCarriedItem(id){
  closeDialog();
  command(`drop ${ITEMS[id].aliases?.[0]||id}`);
}

function travelItemStatus(state,id){
  if(trailPocketControl(state,id))return state.inPocket(id)?'口袋里':state.wearing(id)?'已缠上':'';
  if(id==='shroud' && state.wearing(id))return '已披上';
  if(id==='skink')return state.inPocket(id)?'口袋里':'挣扎中';
  if(id==='lantern'){
    const lamp=lanternView(state);
    if(!lamp.remaining)return '电量耗尽';
    if(!lamp.lit)return '未点亮';
    return lamp.remaining<=4?'即将熄灭':lamp.remaining<=9?'光线微弱':'亮着';
  }
  if(id==='cage')return cageStatus(state);
  if(id==='lemming' && state.hasFlag('tundra_lemming_in_grip'))return '挣扎中';
  return '';
}

function inventory(unload=false) {
  if (!started || busy || paused || director.getState().busy || climbArrivalText) return;
  if (inventoryOpen) { closeDialog(); return; }
  closeQuest();
  stopMovement();
  engine.recordTomeInput('inventory');
  persistProgress();
  dialView=null;
  fissureMoment=null;
  inventoryOpen = true;
  $('#dialogue').classList.add('bag-open');
  pages = ['背包'];
  pageIndex = 0;
  dialogActions = [];
  $('#dialogue').hidden = false;
  if(unload==='pack'){
    $('#speaker').textContent='整理行囊';
    $('#page').textContent=handStatus(engine.state);
    $('#text').textContent='选择要收好的物品。';
    $('#choices').replaceChildren();
    for(const move of packingMoves(engine.state,engine.currentRoom())){
      const button=document.createElement('button');
      button.id='pack-'+move.id;button.textContent=move.label;
      button.onclick=()=>{closeDialog();command(move.command);};
      $('#choices').append(button);
    }
    $('#next').textContent='取消';
    updateHud();
    clearTravelPanel();
    ($('#choices button')||$('#next')).focus({preventScroll:true});
    return;
  }
  if(unload===true){
    $('#speaker').textContent='腾出手';
    $('#text').textContent='选一件物品暂时放在这里。';
    $('#page').textContent='';
    $('#choices').replaceChildren();
    for(const {id} of engine.state.inventoryList()){
      if(!engine.state.carrying(id)||ITEMS[id]?.fixed)continue;
      const button=document.createElement('button');
      button.textContent='放下 · '+ITEMS[id].cn;
      button.onclick=()=>dropCarriedItem(id);
      $('#choices').append(button);
    }
    $('#next').textContent='取消';
    updateHud();
    ($('#choices button')||canvas).focus({preventScroll:true});
    return;
  }
  $('#speaker').textContent = '随身物品';
  $('#page').textContent = handStatus(engine.state);
  $('#text').textContent = matchMedia('(pointer: coarse)').matches
    ? '选中物品后轻触目标。轻触手中物品可单独使用，× 收起。'
    : '方向键选择，'+keyLabel(preferences.bindings.interact)+' 确认。'+(Object.values(preferences.bindings).includes('x')?'':'X 收起。')+
      (canSelectNearby(engine.state)?'靠近多个目标时按 Tab 切换。':'');
  $('#choices').replaceChildren();
  for (const { id } of engine.state.inventoryList()) {
    const button = document.createElement('button');
    button.textContent = ITEMS[id].cn;
    const status=travelItemStatus(engine.state,id);
    if(status){
      const note=document.createElement('small');
      note.textContent=' · '+status;note.setAttribute('aria-hidden','true');
      button.setAttribute('aria-description',status);button.append(note);
    }
    button.onclick = () => {heldItem=id;if(orbitView(engine.state).modern || gardenFocus==='cottage:cage-door'||['islet','shack'].includes(engine.state.room))gardenFocus=null;clearResponse();closeDialog();if(cryptInspection.open)cryptInspection.update(engine.state,heldItem);updateHud();};
    $('#choices').append(button);
  }
  if(engine.state.carryCount()>=8&&packingMoves(engine.state,engine.currentRoom()).length){
    const button=document.createElement('button');
    button.id='inventory-pack';button.textContent='整理行囊';
    button.onclick=()=>{closeDialog();inventory('pack');};
    $('#choices').append(button);
  }
  const lamp=travellingLamp(engine.state,heldItem);
  if(lamp){
    const button=document.createElement('button');
    button.id='inventory-lantern';
    button.textContent=lamp.label;
    button.onclick=()=>{closeDialog();command(lamp.action);};
    $('#choices').append(button);
  }
  if(canUnfoldInJapan(engine.state)){
    const button=document.createElement('button');
    button.id='inventory-paper-unfold';button.textContent='展开纸鸟';
    button.onclick=()=>{closeDialog();focusedItem='paper_bird';command('open paper bird');};
    $('#choices').append(button);
  }
  if(canReadBolt(engine.state)){
    const button=document.createElement('button');
    button.id='inventory-gnomon-inspect';button.textContent='细看指针底端';
    button.onclick=()=>{closeDialog();command('examine bolt');};
    $('#choices').append(button);
  }
  const trailPocket=trailPocketControl(engine.state,heldItem);
  const pocketCloth=heldItem==='bandage'&&(
    (['islet','desert','ranch'].includes(engine.state.chapter)&&engine.state.inPocket(heldItem))||
    ((isletParcelDoor(engine.state)||engine.state.room==='shack')&&parcelHeld(engine.state,heldItem))||
    (engine.state.room==='bathroom'&&engine.state.carrying(heldItem)));
  const pocketTool=heldItem==='screwdriver'&&['ranch','desert'].includes(engine.state.chapter)
    ||heldItem===steelKey&&onKeyRoute(engine.state);
  const pocketPage=['slip','paperback'].includes(heldItem)&&['desert','ranch'].includes(engine.state.chapter);
  if((['wallet','snapshot'].includes(heldItem)||trailPocket||pocketCloth||pocketTool||pocketPage) && engine.state.has(heldItem)){
    const pocket=engine.state.inPocket(heldItem),item=heldItem;
    const button=document.createElement('button');
    button.id='inventory-'+item+'-pocket';button.textContent=pocket?'从口袋取出':'收进口袋';
    const noun=trailPocket?ITEMS[item].aliases[0]:item===steelKey?'steel key':item==='paperback'?'book':item;
    button.onclick=()=>{closeDialog();command(pocket?'take '+noun+(pocketPage?'':' from pocket'):'put '+noun+' in pocket');};
    $('#choices').append(button);
  }
  if(heldItem==='snapshot' && engine.state.carrying('snapshot')){
    const button=document.createElement('button');
    button.id='inventory-snapshot-look';button.textContent='细看照片';
    button.onclick=()=>{closeDialog();command('examine snapshot');};
    $('#choices').append(button);
  }
  if(heldItem==='wallet' && engine.state.carrying('wallet')){
    const open=parkedWalletOpen(engine.state);
    const controls=[['toggle',open?'合上钱包':'打开钱包',open?'close wallet':'open wallet']];
    if(open)controls.push(['look','查看夹层','look in wallet']);
    if(open && engine.state.has('snapshot'))controls.push(['insert','放回照片','put snapshot in wallet']);
    for(const [id,label,input] of controls){
      const button=document.createElement('button');
      button.id='inventory-wallet-'+id;button.textContent=label;
      button.onclick=()=>{closeDialog();command(input);};
      $('#choices').append(button);
    }
  }
  if(heldItem==='skink' && engine.state.has('skink')){
    const pocket=engine.state.inPocket('skink');
    const button=document.createElement('button');
    button.id=pocket?'inventory-skink-take':'inventory-skink-pocket';
    button.textContent=pocket?'从口袋取出':'收进口袋';
    button.onclick=()=>{closeDialog();command(pocket?'take skink':'put skink in pocket');};
    $('#choices').append(button);
  }
  if(heldItem==='paper_bird' && engine.state.inPocket('paper_bird') && engine.state.hasFlag('japan_air_landed')
      && ['playground','shelter'].includes(engine.state.room)){
    const button=document.createElement('button');
    button.id='inventory-paper-take';button.textContent='从口袋取出';
    button.onclick=()=>{closeDialog();command('take paper from pocket');};
    $('#choices').append(button);
  }
  const coconutTool=coconutToolCommand(engine.state,heldItem);
  if(coconutTool && engine.state.has('coconut')){
    const button=document.createElement('button');
    button.id='inventory-coconut-tool';
    button.textContent='用'+ITEMS[heldItem].cn+'敲椰壳';
    button.onclick=()=>{closeDialog();command(coconutTool);};
    $('#choices').append(button);
  }
  if(heldItem==='watch' && engine.state.has('watch') && hasLocalWatchControls(engine.state)){
    const place=engine.state.itemAt('watch');
    const commands=place==='worn'?[['remove','摘下手表','remove watch']]
      :place==='pocket'?[['take','从口袋取出','take watch']]
      :[['wear','戴上手表','wear watch'],['pocket','放入口袋','put watch in pocket']];
    for(const [id,label,input] of commands){
      const button=document.createElement('button');
      button.id='inventory-watch-'+id;button.textContent=label;
      button.onclick=()=>{closeDialog();command(input);};
      $('#choices').append(button);
    }
  }
  if(['shroud','bandage'].includes(heldItem) && engine.state.has(heldItem)
      && engine.currentRoom()?.events?.some(event=>event.id==='wear_'+heldItem)){
    const item=heldItem;
    const worn=engine.state.wearing(item);
    const button=document.createElement('button');
    button.id='inventory-wear-'+item;
    button.textContent=item==='shroud'?(worn?'脱下裹尸布':'穿上裹尸布'):(worn?'解下绷带':'缠上绷带');
    button.onclick=()=>{closeDialog();command((worn?'remove ':'wear ')+item);};
    $('#choices').append(button);
  }
  if(heldItem==='binoculars' && engine.state.has(heldItem)
    && engine.currentRoom()?.events?.some(event=>event.id==='ranch_wear_binoculars')){
    const worn=engine.state.wearing(heldItem);
    const strap=document.createElement('button');strap.textContent=worn?'摘下望远镜':'挂上望远镜';
    strap.onclick=()=>{closeDialog();command(worn?'remove binoculars':'wear binoculars');};
    $('#choices').append(strap);
    if(canLowerGlasses(engine.state)){
      const lower=document.createElement('button');lower.id='inventory-sink-glasses';
      lower.textContent='把望远镜放入水中';
      lower.onclick=()=>{closeDialog();command('put binoculars in water');};
      $('#choices').append(lower);
    }
  }
  if(engine.state.carrying('paperback') && (heldItem==='paperback'||heldItem==='slip'&&engine.state.carrying('slip'))){
    const cover=heldItem==='paperback', open=engine.state.hasFlag('paperback_open');
    const button=document.createElement('button');
    if(cover&&engine.state.room==='shack'){
      const turn=document.createElement('button');
      turn.id='inventory-page-turn';turn.textContent='翻一页';
      turn.onclick=()=>{closeDialog();command('turn page');};
      $('#choices').append(turn);
    }
    button.id=cover?'inventory-book-cover':'inventory-bookmark';
    button.textContent=cover?(open?'合上书':'翻开书'):'夹回书里';
    button.onclick=()=>{closeDialog();command(cover?(open?'close book':'open book'):'put slip in book');};
    $('#choices').append(button);
  }
  if((heldItem==='cage'||heldItem==='lemming'||heldItem==='dead_lemming'||heldItem==='skink'||lemmingCageControl(engine.state))&&engine.state.has('cage'))for(const control of cageControls(engine.state,true)){
    const button=document.createElement('button');
    button.id=control.id;button.textContent=control.label;button.onclick=control.run;
    $('#choices').append(button);
  }
  if(heldItem&&engine.state.has(heldItem)){
    const putAway=document.createElement('button');
    putAway.textContent=onKeyRoute(engine.state)?'取消选中':'收回背包';putAway.id='inventory-stow';
    putAway.onclick=()=>{closeDialog();stow();};
    $('#choices').append(putAway);
    if(engine.state.chapter==='prologue'){
      const use=document.createElement('button');
      use.id='inventory-use';use.textContent=$('#held-item').title;
      use.onclick=()=>{closeDialog();useHeldItem();};
      $('#choices').append(use);
    }
  }
  if(heldItem&&engine.state.has(heldItem)&&!ITEMS[heldItem]?.fixed&&!(trailPocket&&engine.state.inPocket(heldItem))&&!(heldItem==='soap_bubble'&&engine.state.chapter==='orbit')){
    const drop=document.createElement('button');drop.textContent='丢到地上 · '+ITEMS[heldItem].cn;drop.id='inventory-drop';
    drop.onclick=()=>dropCarriedItem(heldItem);
    $('#choices').append(drop);
  }
  $('#next').textContent = confirmLabel('收起');
  updateHud();
  if(onKeyRoute(engine.state)&&player.y>175)clearTravelPanel();
  ($('#choices button')||canvas).focus({ preventScroll: true });
}

function obstacles() { return scenes[engine.state.room].obstacles; }

function bodyObstacles(){return objects().filter(o=>['woman','umbrella_woman','boy','pram','sundial','door','japan_door','japan_girl','mushroom_gate'].includes(o.kind)).map(o=>{
  const rx=o.kind==='pram'?20:o.kind==='sundial'?16:['door','japan_door'].includes(o.kind)?11:o.kind==='mushroom_gate'?16:o.kind==='japan_girl'?4:6,ry=['pram','sundial'].includes(o.kind)?7:o.kind==='mushroom_gate'?5:o.kind==='japan_girl'?2.5:3;
  return {x:o.x-rx,y:o.y-ry,w:rx*2,h:ry*2};
});}
function navigationScene(){
  const scene=activeSceneLayout(engine.state.room,engine.state);
  const bodies=bodyObstacles();
  if(engine.state.room==='assembly_room' && closetView(engine.state).snake==='warning'){
    const [x,y]=scene.snakeAt;
    bodies.push({x:x-13,y:y-8,w:26,h:15});
  }
  if(engine.state.room==='crater' && craterMetalView(engine.state).embedded)bodies.push({x:engine.state.flipped?480-278-17:278,y:215,w:17,h:8});
  bodies.push(...closedCottageBodies(engine.state.room,engine.state));
  if(engine.state.room==='barrow')bodies.push(...barrowObstacles(engine.state));
  for(const door of ranchDoors(scene)){
    const doorBody=ranchDoorOpen(engine.state,door)?door.openObstacles:door.closedObstacles;
    if(doorBody)bodies.push(...doorBody);
  }
  const plate = currentPlate(scene.background,engine.state);
  const floor=engine.state.room==='chasms_brink' && chasmBridgeView(engine.state).crossable
    ?CHASM_BRIDGE_FLOOR:plate?.walkablePolygons;
  return cachedNavigationScene(scene,bodies,floor);
}
function solid(x, y) { return isBlocked(navigationScene(), x, y); }
function normalizePlayerLocation(){
  if(engine.state.hasFlag('in_pram')||!solid(player.x,player.y))return;
  const safe=nearestWalkable(navigationScene(),player);
  if(safe){player.x=safe.x;player.y=safe.y;}
}

function runnableExit(exit) {
  return exit && !exit.interactionOnly && !exit.command
    && canRunRanchDirection(engine.state,engine.currentRoom(),exit.dir);
}

async function transition(exit, running = false) {
  if (busy) return;
  const target = exit.target;
  if (!scenes[target]) return;
  const attempt=gardenPassage(engine.state,exit,observedObjects);
  if(attempt){stopMovement();exitLock=.5;}
  await command(attempt || (running && runnableExit(exit) ? `run ${exit.dir}` : (exit.command||exit.dir)));
  if (engine.state.room === target || exit.possibleTargets?.includes(engine.state.room)) {
    stopMovement();
    motion.blend = 0;
    motion.action = 'idle';
    player.walk = 0;
  }
  render();
}

function darkArbor() {
  return engine.state.room === 'top_of_arbor' && !arborLight(engine.state);
}

function unlitCloset(){
  return engine.state.room==='closet' && !closetView(engine.state).lit;
}
function darkDirections(){
  if(unlitCloset() && navigator.maxTouchPoints>0)return ['look','open closet door'];
  if(darkArbor())return ['n','s'];
  if(!darkTunnel(engine.state))return [];
  return engine.state.room==='underground_2'?['w','e']:['e'];
}
function updateDarkRoutes(){
  const group=$('#arbor-dark-routes'),dirs=darkDirections();
  group.hidden=!dirs.length || !canMovePlayer();
  if(!dirs.length || group.dataset.routes===dirs.join(''))return;
  group.dataset.routes=dirs.join('');
  group.setAttribute('aria-label',unlitCloset()?'在壁橱里摸索':darkArbor()?'摸索下坡的方向':'沿隧道摸索');
  const labels={n:'向北摸索',s:'向南摸索',w:'向西摸索',e:'向东摸索',look:'摸索四周','open closet door':'推开门'};
  [...group.querySelectorAll('button')].forEach((button,i)=>{
    const dir=dirs[i];
    button.hidden=!dir;
    if(dir){button.dataset.dir=dir;button.textContent=labels[dir];}
    else delete button.dataset.dir;
  });
}

function canMovePlayer() {
  return !vigil && !islandAim && started && engine.state.room!==JAPAN_AIR && engine.state.room!==JAPAN_BIRD_AIR && !pages.length && !busy && !paused && !cryptInspection.open && !chapterMap.isOpen()
    && !engine.state.dead && !director.getState().busy && !engine.state.hasFlag('in_pram') && !giantFilmView(engine.state).inDish && !orbitView(engine.state).modern && !aboard()
    && engine.state.room!==JEEP_CABIN && $('#quest').hidden;
}

function currentGardenLemming(room=engine.state.room){
  return gardenFlight && preferences.video.effects ? gardenLemmingPose(gardenFlight,room,clock) : null;
}

function gardenBeat(story=director.getState()){
  return [story.currentEvent,...story.queued].some(type=>[
    'crumbs_purchase','feed_birds','ruby_snatch','pond_dash','wind_reversal','umbrella_gust','umbrella_dislodged',
    'pram_push','pram_runaway','pram_board','pram_exit','pram_tumble','umbrella_travel','door_cross','lawn_rebuff',
    'missile_reveal','door_reveal','lake_ravens','lake_swans','lake_log'
  ].includes(type));
}
function waitForArrivalBeat(){
  if(gardenBeat())return true;
  const {currentEvent:event,queued}=director.getState();
  if(queued.some(type=>type==='ranch_cellar_stairs'||type==='ranch_yard_ramp'))return true;
  if(['companion_steel','companion_standoff','ranch_closet_release','ranch_closet_escape','ranch_paper_roll','ranch_ladder','ranch_fall','ranch_yard_ramp','ranch_cellar_stairs'].includes(event))return true;
  return event==='companion_exchange' || event==='ranch_stairs' || event==='ranch_swim' || event==='ranch_plunge' || event==='ranch_wall_vault' || event==='tower_climb' || event==='companion_door' || event==='companion_drop' || event==='bird_optics';
}

function update(dt) {
  if (paused || chapterMap.isOpen() || applyingCommand) return;
  if(ending.open){ending.tick(dt);return;}
  clock += dt;
  if(vigil&&!busy&&clock>=vigil.next){
    if(!canKeepWatch(engine.state)||director.getState().busy||pages.length)endVigil();
    else{command('wait');return;}
  }
  if(gardenFlight && !currentGardenLemming())gardenFlight=null;
  director.update(dt);
  if(climbArrivalText && !waitForArrivalBeat()){
    const {text,actions}=climbArrivalText;
    climbArrivalText=null;
    show(text,actions);
  }
  exitLock = Math.max(0, exitLock - dt);
  motion.elapsed += dt;
  if (motion.action !== 'idle' && motion.elapsed >= motion.duration) motion.action = 'idle';
  const canWalk = canMovePlayer();
  let dx = canWalk ? Number(keys.has('ArrowRight') || keys.has(preferences.bindings.right)) - Number(keys.has('ArrowLeft') || keys.has(preferences.bindings.left)) : 0;
  let dy = canWalk ? Number(keys.has('ArrowDown') || keys.has(preferences.bindings.down)) - Number(keys.has('ArrowUp') || keys.has(preferences.bindings.up)) : 0;
  // A movement input wins over a previously queued click, even on the frame
  // when the old object has just entered reach.
  if(dx||dy){walkPath=[];walkTarget=null;walkExit=null;runToExit=false;}
  // At the foot of the bend the same road meets both screen edges.
  // A downward step here follows the southwest trail, never the south fork.
  if(engine.state.room==='tundra_4' && dy>0 && !dx && player.x<44 && player.y>231)dx=-1;
  if(!dx && dy<0){
    if(engine.state.room==='tower_outer_road')dx=northBend(player);
    if(engine.state.room==='shallow_crater')dx=craterNorthBend(player.x,player.y);
  }
  if(!dx && dy && engine.state.room==='tower_south_highway')dx=highwaySlope(player,dy);
  const alongRoad=dx&&!dy;
  const stairFork=engine.state.room==='bottom_of_stairs'&&dx;
  if(stairFork)dy=stairForkSlope(player.x,player.y,dx,dy);
  if(dx||dy||walkPath.length){
    gardenFocus=null;
    if(responseUntil)clearResponse();
  }
  if(alongRoad){
    if(engine.state.room==='lancaster_gate')dy=lancasterSlope(player.x,player.y,dx);
    if(engine.state.room==='tower_platform')dy=platformSlope(player.x,dx);
    if(engine.state.room==='base_of_tower')dy=towerFootSlope(player.x,player.y,dx);
    if(engine.state.room==='shallow_crater')dy=craterSlope(player.x,player.y,dx);
    if(engine.state.room==='front_yard')dy=yardRampSlope(player.x,player.y,dx);
  }
  if((dx||dy)&&hedgeLane(engine.state.room))[dx,dy]=hedgeStride(engine.state,player,dx,dy);
  if(canWalk&&walkTarget){
    const target=pendingObject();
    if(target&&withinReach(player,target,1)){walkPath=[];walkTarget=null;interactWith(target,runToExit);return;}
  }
  let remainingDistance=Infinity;
  if(!dx&&!dy&&canWalk&&walkPath.length){
    // Each next segment was checked from the exact corner. Turning a fraction
    // of a pixel early can put the feet outside a narrow lane for its full length.
    while(walkPath.length && player.x === walkPath[0][0] && player.y === walkPath[0][1]) walkPath.shift();
    if(walkPath.length){dx=walkPath[0][0]-player.x;dy=walkPath[0][1]-player.y;remainingDistance=Math.hypot(dx,dy);}
    else if(walkTarget){const target=pendingObject();walkTarget=null;if(target&&withinReach(player,target))interactWith(target,runToExit);}
    else if(walkExit){
      const exit=exits().find(candidate=>candidate.dir===walkExit);walkExit=null;
      const running=runToExit || (keys.has('Shift') && isRanchTrail(engine.state.room,exit));
      runToExit=false;
      if(exit&&exitDistance(exit,player)<exit.radius){transition(exit,running);return;}
    }
  }
  const oldX = player.x, oldY = player.y;
  if (dx || dy) {
    player.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    const stride = 92 * dt;
    const reachCorner = remainingDistance <= stride;
    const step = stride / Math.hypot(dx, dy);
    const nx = reachCorner ? walkPath[0][0] : player.x + dx * step;
    const ny = reachCorner ? walkPath[0][1] : player.y + dy * step;
    if((walkPath.length||((alongRoad||stairFork)&&dy)||engine.state.room==='tower_platform')&&!solid(nx,ny)){player.x=nx;player.y=ny;}
    else {
      if (!solid(nx, player.y)) player.x = nx;
      if (!solid(player.x, ny)) player.y = ny;
    }
  }
  const distance = Math.hypot(player.x - oldX, player.y - oldY);
  motion.moving = distance > 0.001;
  if(canWalk&&engine.state.room==='south_reservoir')
    stepShoreRunner(engine.state,activeSceneLayout(engine.state.room,engine.state),player,{x:oldX,y:oldY},dt,
      motion.moving,walkTarget?.kind==='companion_bird',!preferences.video.effects,objects);
  motion.blend += (Number(motion.moving) - motion.blend) * (1 - Math.exp(-dt * 20));
  if (motion.blend < 0.001) motion.blend = 0;
  if (motion.moving) {
    if(engine.state.chapter==='desert')flatTracks.step(engine.state.room,{x:oldX,y:oldY},player);
    player.walk = (player.walk + distance / 46 * Math.PI * 2) % (Math.PI * 2);
    motion.action = 'idle';
    for (const exit of exits()) {
      if(exit.interactionOnly||walkTarget||walkPath.length||exitLock)continue;
      const from={x:oldX,y:oldY},running=keys.has('Shift');
      // Halt once on the way into a timed-out road. Releasing and
      // pressing again inside this band still lets the player commit.
      const edge=exit.radius+8;
      if(shortOnRoadTime(engine.state,exit,running)&&exitDistance(exit,from)>=edge&&
        approachingExit({...exit,radius:edge},from,player)){
        stopMovement();break;
      }
      if(approachingExit(exit,from,player)){transition(exit,running);break;}
    }
  }
  if(canWalk&&!motion.moving&&(dx||dy)&&!exitLock&&!walkTarget&&!walkPath.length){
    const exit=exits().find(exit=>leavingBoundaryExit(exit,player,{x:dx,y:dy}));
    if(exit)transition(exit,keys.has('Shift'));
  }
  updateHud();
}

function animationState() {
  if(engine.state.chapter==='orbit')return {moving:motion.moving,blend:0,time:preferences.video.effects?clock:0,action:motion.moving?'float':'idle',actionProgress:0,airborne:true};
  return {
    moving: motion.moving, blend: motion.blend, time: preferences.video.effects ? clock : 0,
    action: motion.action !== 'idle' ? motion.action : motion.moving ? 'walk' : 'idle',
    actionProgress: motion.duration ? Math.min(1, motion.elapsed / motion.duration) : 0,
  };
}

function paperDetailLayout() {
  return canvas.clientWidth<600?{left:150,top:34,width:180,height:90,x:240,y:114,scale:4.5}
    :{left:166,top:58,width:148,height:110,x:240,y:144,scale:5};
}
function pointedPaperDetail(point) {
  if(focusedItem!=='paper_bird'||!pages.length)return false;
  const box=paperDetailLayout();
  return point.x>box.left&&point.x<box.left+box.width&&point.y>box.top&&point.y<box.top+box.height;
}

function playerSceneScale(room,y){
  const scene=scenes[room],perspective=scene?.actorPerspective;
  if(!perspective)return scene?.actorScale??shackRouteCharacterScale(room,y);
  const depth=Math.max(0,Math.min(1,(y-perspective.backY)/(perspective.frontY-perspective.backY)));
  return perspective.backScale+depth*(perspective.frontScale-perspective.backScale);
}

function followsRoad(exit){
  const dir=screenBearing(scenes[engine.state.room],exit?.dir);
  const facing=exit && dir!==exit.dir ? {...exit,dir} : exit;
  return (['prologue','tundra'].includes(engine.state.chapter) || isRanchTrail(engine.state.room,exit) ||
    houseExit(engine.state.room,exit)) && (facesRoad(player,facing) ||
      (sandTrail(engine.state.room,exit) && exitDistance(exit,player)<exit.radius &&
        ({e:'right',w:'left',n:'up',s:'down'})[dir]===player.face));
}

function visibleRouteMarker() {
  if (reviewRoutes || !canMovePlayer() || darkArbor() || darkTunnel(engine.state)) return null;
  const routes = exits();
  let route = null, exit = null, bestDistance = Infinity;
  const committed=walkExit && isRanchTrail(engine.state.room,routes.find(e=>e.dir===walkExit));
  const returnDir=engine.state.room==='shallow_crater'?craterReturnMarker(scenes.shallow_crater,player):null;
  for (const candidate of routes) {
    if (candidate.interactionOnly || (committed && candidate.dir!==walkExit)) continue;
    const distance = candidate.dir===returnDir?0:exitDistance(candidate,player);
    const range=scenes[engine.state.room].exitLabelRadii?.[candidate.dir]??55;
    if (distance >= range || distance >= bestDistance) continue;
    exit = candidate;
    route = {...candidate,...nearestExitPoint(candidate,player)};
    bestDistance = distance;
  }
  for (const boundary of sceneBoundaries(engine.state.room, engine.state, engine.rooms)) {
    if(committed)break;
    const distance = Math.hypot(boundary.x - player.x, boundary.y - player.y);
    if (distance >= 49 || distance >= bestDistance) continue;
    route = boundary;
    exit = null;
    bestDistance = distance;
  }
  if (!route) return null;

  const dir=route.paintedDir||route.dir;
  const anchor = exit && scenes[engine.state.room].exitLabelAnchors?.[dir];
  const x = anchor?.[0] ?? Math.max(52, Math.min(416, route.x));
  const y = anchor?.[1] ?? ({ ne: Math.max(49, route.y - 10), nw: Math.max(49, route.y - 10),
    n: Math.max(27, route.y - 10), s: Math.min(268, route.y - 7) }[dir] ?? route.y - 10);
  const screenDir=screenBearing(scenes[engine.state.room],dir);
  const diagonal=dir!==screenDir && engine.state.chapter==='desert' ?
    {ne:'↗ ',nw:'↖ ',se:'↘ ',sw:'↙ '}[screenDir] ?? '' : '';
  const touchRun = !exit?.locked && (navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches) && runnableExit(exit);
  const runningSign=keys.has('Shift') && isRanchTrail(engine.state.room,exit) && runnableExit(exit);
  const follow=!heldItem && !exitLock && !matchMedia('(pointer: coarse)').matches &&
    (runningSign || (followsRoad(exit) && !nearby()));
  const forecast=engine.state.chapter==='desert' ? isRanchTrail(engine.state.room,exit)
    : engine.state.chapter==='ranch' && sandTrail(engine.state.room,exit);
  const time=forecast?sandForecast(engine.state,exit,runningSign||runToExit,touchRun,runnableExit(exit)):
    trailTime(engine.state,exit,touchRun || keys.has('Shift') || runToExit);
  const extra=forecast && time?' · '+time:touchRun?(time==='赶路也来不及'?' · '+time:' · 长按赶路'):
    time && (runningSign || followsRoad(exit))?' · '+time:'';
  const sprintKey=forecast && !exitLock && !touchRun && runnableExit(exit) &&
    (runningSign || heldItem || needsSprint(engine.state,exit));
  const prefix=sprintKey||follow ? (sprintKey?'Shift+':'')+keyLabel(preferences.bindings.interact)+' · ' : '';
  const uncertain=forecast && exit.possibleTargets?.length && canvas.clientWidth<640;
  const obstacle=flatObstacle(engine.state.room,exit);
  const caption=obstacle?exit.label.split(' · ')[0]+' · '+obstacle:exposedRoad(engine.state,exit)?'西北 · 进入探照灯下':uncertain ? exit.label.split(' · ')[0] :
    exit?.paintedDir ? exit.label.replace(/^[东西南北]+ · /,'') : exit?.label;
  const text = obstacle ? caption : engine.state.room==='lancaster_walk'&&exit?.locked&&exit.dir==='e' ? exit.label : exit ? prefix+`${{ n: '↑ ', w: '← ' }[screenDir] ?? diagonal}${caption}${{ e: ' →', s: ' ↓' }[screenDir] ?? ''}${extra}` : '前方场景制作中';
  // Reserve the visible character and the direct canvas targets for other roads.
  const floating = engine.state.chapter === 'orbit';
  const scale=playerSceneScale(engine.state.room,player.y);
  const halfWidth = floating ? 36 : Math.max(12,10*scale);
  const obstacles = [{ left: player.x - halfWidth, right: player.x + halfWidth,
    top: player.y - (floating ? 54 : Math.max(40,36*scale+4)), bottom: player.y + (floating ? 20 : 7) }];
  // Inventory and prompts may be on the painting or below it, depending
  // on the viewport. Keep the complete trip warning readable and clickable.
  const fork=hedgeLane(engine.state.room)||['promontory','waterfall','ice_cavern','moor','craters_edge','crater','under_cliff','bluff','chasms_brink','summit','the_bend','south_bog','north_bog','bottom_of_stairs','forest_clearing','the_river','trellises','arboretum'].includes(engine.state.room);
  if((forecast || obstacle || fork) && (heldItem || $('#hint').textContent)){
    const view=canvas.getBoundingClientRect();
    if(view.width && view.height){
      for(const control of [$('#hand-kit'),$('#hint'),$('#hand-status')]){
        const r=control.getBoundingClientRect();
        if(!r.width || !r.height || r.top>=view.bottom || r.bottom<=view.top)continue;
        obstacles.push({left:(r.left-view.left)*480/view.width-3,right:(r.right-view.left)*480/view.width+3,
          top:(r.top-view.top)*288/view.height-3,bottom:(r.bottom-view.top)*288/view.height+3});
      }
    }
  }
  if(engine.state.room==='base_of_tower')obstacles.push({left:36,right:159,top:0,bottom:144});
  if(engine.state.chapter==='desert'||engine.state.chapter==='ranch'){
    // A two-line travel sign can otherwise turn a tap on a freshly
    // delivered object into a trip. Reserve the finger margin too.
    for(const o of objects()){
      if(o.kind==='companion_bird'){
        obstacles.push({left:o.x-19,right:o.x+19,top:o.y-24,bottom:o.y+8});
      }else if(o.itemId&&engine.state.inRoom(o.itemId)){
        const [x,y]=o.drawAt??[o.x,o.y];
        obstacles.push({left:x-18,right:x+18,top:y-21,bottom:y+12});
      }
    }
  }
  if(engine.state.chapter==='ranch')obstacles.push(...houseMarkerObstacles(engine.state.room,objects()));
  // Tapping a route label commits a trip. Keep the skyline and wheel tracks available for
  // inspection even when the player is standing at a neighbouring exit.
  const views=scenes[engine.state.room].lookouts;
  const band=(woodShadow(engine.state)||engine.state.room==='moor')&&objects().find(o=>o.id===engine.state.room+':shadow');
  for(const view of [band?.pointerShape,views?.mountains,views?.foothills,views?.tower,views?.lines,views?.shelter,views?.shelters,views?.jeep,views?.jeeps,views?.ambient,views?.['dirt road']]){
    if(!view?.points?.length)continue;
    const xs=view.points.map(p=>p[0]),ys=view.points.map(p=>p[1]);
    obstacles.push({left:Math.min(...xs)-4,right:Math.max(...xs)+4,
      top:Math.min(...ys)-4,bottom:Math.max(...ys)+4});
  }
  for(const door of ranchDoors(scenes[engine.state.room])){
    const shapes=ranchDoorOpen(engine.state,door)?[door.openingShape,door.openLeafShape]:[door.pointerShape];
    for(const shape of shapes){
      if(!shape?.points?.length)continue;
      const xs=shape.points.map(([px])=>px),ys=shape.points.map(([,py])=>py);
      obstacles.push({left:Math.min(...xs)-2,right:Math.max(...xs)+2,top:Math.min(...ys)-2,bottom:Math.max(...ys)+2});
    }
  }
  for (const other of routes) {
    if (other !== exit) obstacles.push({ left: other.x - 13, right: other.x + 13, top: other.y - 13, bottom: other.y + 13 });
  }
  const approaches = approachBoxes(activeSceneLayout(engine.state.room,engine.state), routes, dir);
  // Keep the forecast readable on a narrow canvas. Measure, draw and hit-test
  // the same rectangle. A crowded exit can step down to its original size.
  const warning=engine.state.room==='tower_outer_road' && dir==='nw';
  const bank=engine.state.room==='ne_ranch' || engine.state.room==='north_reservoir' || engine.state.room==='south_reservoir';
  const desired=forecast||warning||obstacle||bank||fork?Math.ceil(13*LOGICAL_SIZE.width/Math.max(1,canvas.clientWidth)):8;
  const minEdge=6;
  ctx.save();
  let marker=null;
  for(let fontSize=Math.max(8,Math.min(18,desired));fontSize>=8;fontSize--){
    ctx.font=fontSize+'px serif';
    // Leave room on the ground for a second path beside the return sign.
    // Wrap only at the boundary between the destination and its watch advice.
    const wrap=forecast && time && ctx.measureText(text).width>220;
    const limit=scenes[engine.state.room].exitLabelMaxWidth;
    const measure=line=>ctx.measureText(line).width;
    const lines=limit?narrowMarkerLines(text,measure,limit-6):wrap?[text.slice(0,-extra.length),time]:[text];
    const width=Math.max(...lines.map(measure))+(limit?6:14);
    const height=limit?Math.ceil(fontSize*1.25*lines.length)+4:wrap?fontSize*3:fontSize===8?14:fontSize*2;
    if(limit && height>98)continue;
    const maxLeft=LOGICAL_SIZE.width-width-minEdge, maxTop=LOGICAL_SIZE.height-height-minEdge;
    const left=Math.max(minEdge,Math.min(maxLeft,x-width/2));
    const top=Math.max(minEdge,Math.min(maxTop,y-height/2-2));
    const placement=placeRouteMarker({left,top,width,height,minEdge,maxLeft,maxTop},obstacles,approaches);
    if(placement){
      marker={exit,text,lines,left:placement[0],top:placement[1],width,height,fontSize};
      break;
    }
  }
  ctx.restore();
  return marker;
}

function pointedExitLabel(point) {
  const marker = visibleRouteMarker();
  if (marker?.exit && point.x >= marker.left && point.x <= marker.left + marker.width
      && point.y >= marker.top && point.y <= marker.top + marker.height) return marker.exit;
  return null;
}

function render() {
  if (applyingCommand) return;
  const scale = preferences.video.resolution;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if(ending.open){
    drawRiverEnding(ctx,ending.artPhase,ending.elapsed,!preferences.video.effects);
    return;
  }
  const story = director.getState(engine.state);
  const threshold=atGardenThreshold();
  $('.location').hidden=hideLocation(['ranch_focus','bird_optics'].includes(story.currentEvent));
  if(threshold){
    drawGardenDoorWash(ctx,1);
    return;
  }
  const renderRoom = story.sceneRoom && scenes[story.sceneRoom] ? story.sceneRoom : engine.state.room;
  updateLabels(renderRoom);
  const crossing=renderRoom!==engine.state.room;
  const renderState=crossing&&previousScene?.room===renderRoom?previousScene:engine.state;
  const sky=!crossing&&!story.busy&&riverSkyFrame();
  const ridge=renderRoom==='summit';
  const woods=inWood(renderState);
  const panorama=sky&&propImage(woods?currentPlate(scenes[renderRoom].background,renderState).image:ridge?scenes.summit.background.image:shoreLight);
  if(panorama){
    $('.location').hidden=true;
    const costumeAtlas=renderState.itemLoc.shroud==='worn'?cemeteryShroudAtlas():null;
    const fromShore=woods||ridge||renderRoom==='sand_bar'||renderRoom==='islet'||renderRoom==='the_river'&&!aboard();
    drawTwinSuns(ctx,sky,panorama,preferences.video.effects?clock:0,!fromShore?null:(x,y,face)=>
      drawActor(ctx,x,y,'#bca071',face,0,false,{time:preferences.video.effects?clock:0,
        moving:false,blend:0,action:'idle',sceneScale:1.49,costumeAtlas}),ridge||woods,woods,renderState.flipped);
    return;
  }
  if(ridge&&crestLook?.target&&!crossing&&!story.busy&&pages.length&&!inventoryOpen&&pageIndex===0){
    const [x,y]=crestLook.target.focusPoint;
    if(y<100){
      $('.location').hidden=true;
      const zoom=lastCommand==='examine mushroom'?2.02:1.92;
      const left=Math.max(0,Math.min(480-480/zoom,x-240/zoom));
      ctx.save();ctx.scale(zoom,zoom);ctx.translate(-left,0);
      drawScene(ctx,renderRoom,clock,preferences.video.effects,crestLook.state);
      ctx.restore();return;
    }
  }
  if(darkTunnel(renderState)){
    ctx.fillStyle='#030405';ctx.fillRect(0,0,480,288);return;
  }
  if(renderRoom==='the_river' && ferryView(renderState).onboard){
    renderFerryAboard(ctx,{shrouded:renderState.itemLoc.shroud==='worn',phase:ferryView(renderState).phase},
      preferences.video.effects?clock:0,()=>drawWoodShade(ctx,renderState,clock,preferences.video.effects,woodSlide));
    if(story.currentEvent==='ferry_crossing')director.draw(ctx,renderRoom,engine.state,clock);
    return;
  }
  const worldObjects=crossing?(previousScene?.room===renderRoom?previousScene.visual.hotspots:[]):objects();
  const renderObjects=gardenFrameObjects(worldObjects,story,renderRoom);
  if(hedgeLane(renderRoom)&&!crossing&&!story.busy){
    const ground=visibleBoards();
    if(ground){
      const {x,y,zoom}=ground.camera;
      const time=preferences.video.effects?clock:0;
      ctx.save();ctx.translate(x,y);ctx.scale(zoom,zoom);
      drawScene(ctx,renderRoom,time,false,renderState);
      for(const prop of ground.props)drawStoryProp(ctx,prop,renderState,time);
      ctx.restore();
      const focus=ground.items.find(o=>o.id===$('#leaf-gather')?.dataset.item);
      if(focus){
        ctx.save();ctx.translate(focus.x,focus.y-focus.d);
        ctx.beginPath();ctx.moveTo(-6,-7);ctx.lineTo(0,-1);ctx.lineTo(6,-7);
        ctx.strokeStyle='#271d18';ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle='#ffdb84';ctx.lineWidth=2;ctx.stroke();ctx.restore();
      }
      return;
    }
  }
  if(renderRoom==='base_of_tower'&&!crossing&&!ending.pending&&pages.length&&!inventoryOpen&&
    !desertFlare&&lastCommand==='look down'){
    const {props,zoom,x,y}=groundCamera(renderObjects);
    const time=preferences.video.effects?clock:0;
    ctx.save();
    ctx.fillStyle='#101915';ctx.fillRect(0,0,480,288);
    ctx.translate(x,y);ctx.scale(zoom,zoom);
    drawScene(ctx,renderRoom,time,preferences.video.effects,renderState);
    drawFrame(ctx,time);
    const layers=props.map(o=>({y:o.depthY??o.y,draw:()=>drawStoryProp(ctx,o,renderState,time)}));
    layers.push({y:TOWER_BOX.y,draw:()=>drawTowerBox(ctx,propImage,toolOnLid(renderState))});
    for(const layer of layers.sort((a,b)=>a.y-b.y))layer.draw();
    ctx.restore();return;
  }
  if(renderRoom==='west_of_tower'&&!crossing&&!ending.pending&&pages.length&&!inventoryOpen&&!desertFlare&&
    drawWestFrame(ctx,propImage,lastCommand,preferences.video.effects?clock-westLookStart:null))return;
  if(renderRoom===BLOCKHOUSE&&shepherdPresent(renderState)&&!crossing&&(ending.pending||lastCommand==='talk to dog')&&dogWake===Infinity&&pages.length&&!inventoryOpen&&!desertFlare&&
    drawBlockhouseInspection(ctx,propImage,propImage(scenes[renderRoom].background.image),lastCommand,
      renderObjects.find(o=>o.kind==='companion_bird'),drawRoadrunner,
      preferences.video.effects?clock-blockhouseLook:null,$('.stage').classList.contains('watching-companion'),
      renderState.hasFlag('shepherd_woke_to_voice')||renderState.hasFlag('shepherd_woke_to_touch')))return;
  const shot=preferences.video.effects && story.shot;
  if(shot)frameGarden(ctx,shot);
  warmWindmillArt(renderRoom);
  const slam=renderRoom==='shack'&&!crossing?currentSlam():null;
  const gate=renderRoom==='islet'?gateFrame(renderState,preferences.video.effects&&!crossing?islandMotion:null,clock):null;
  drawScene(ctx,renderRoom,clock,preferences.video.effects,renderState,slam,gate,woodSlide);
  if(renderRoom==='waterfall')drawWaterCurtain(ctx,renderState,preferences.video.effects?clock:0,observedObjects.has('waterfall:water'));
  if(renderRoom==='islet'||renderRoom==='sand_bar')
    drawSunTrail(ctx,vigilTrail(renderObjects.find(o=>o.kind==='river_sun'),
      preferences.video.effects?vigil:null,clock),preferences.video.effects?clock:0);
  if(renderRoom==='sand_bar')drawSandbarShade(ctx,sandbarFrame(renderState,
    preferences.video.effects&&!crossing?shoalMotion:null,clock));
  if(renderRoom==='barrow')drawBarrowFloor(ctx,renderState,preferences.video.effects?clock:0);
  if(renderRoom==='ossuary')drawOssuaryMouth(ctx);
  if(renderRoom==='broad_walk')drawPondRoad(ctx,propImage(scenes[renderRoom].background.image));
  if(renderRoom==='lancaster_walk')drawLancasterLawn(ctx,propImage(scenes[renderRoom].background.image));
  drawGardenBreeze(ctx,renderRoom,renderState,story,clock,preferences.video.effects);
  if(renderState.chapter==='prologue')drawTrail(ctx,renderRoom,engine.state,story);
  if(renderRoom==='tower_desert_crossroads'&&roadBeam)
    drawCrossingBeam(ctx,roadBeam.direction,preferences.video.effects?clock-roadBeam.start:1.3);
  if(renderRoom===BLOCKHOUSE){
    const age=preferences.video.effects?clock-dogWake:dogWake===Infinity?-1:2;
    const recall=ending.pending&&keeperCall!==Infinity
      ?{x:player.x,y:player.y,elapsed:preferences.video.effects?clock-keeperCall:2}:null;
    drawBlockhouse(ctx,propImage,age,preferences.video.effects?clock:0,null,shepherdPresent(renderState),recall);
  }
  const shedTurn=renderRoom===ROADSIDE_SHED?shedDisplayTurn(renderState,pages,pageIndex):null;
  const alertAge=renderRoom===ROADSIDE_SHED && pages.length && !inventoryOpen && pageIndex===0 &&
    preferences.video.effects && ['talk to thin man','talk to soldiers'].includes(lastCommand) &&
    renderState.hasFlag('shed_voice_heard') && !renderState.dead ? clock-shedLookStart : Infinity;
  if(renderRoom===ROADSIDE_SHED){
    if(renderState.itemLoc.binoculars==='inventory'||renderState.itemLoc.binoculars==='worn')propImage(shelterPlate);
    propImage(sentryPlate);
    const coverAge=takingCover(pages[pageIndex])?shelterFocusAge():Infinity;
    drawShedEntrance(ctx,renderState,preferences.video.effects?clock:0,shedTurn,alertAge,coverAge);
    if(jeepStart!==null&&preferences.video.effects)drawPassingJeep(ctx,clock-jeepStart);
    if(!pages.length && walkPath.length)drawShedApproach(ctx,walkTarget);
  }
  if(renderState.chapter==='desert')drawHighwayDetails(ctx,renderRoom);
  if(renderState.chapter==='desert' && !crossing){
    const refusal=pages.length && !inventoryOpen ? sandRebuff : null;
    flatTracks.draw(ctx,renderRoom,clock,player,refusal?.dir,refusal?clock-refusal.start:0,preferences.video.effects);
  }
  if(renderRoom==='tower_outer_road')drawRoadLights(ctx,preferences.video.effects?clock:null);
  if(renderRoom==='southern_foothills' && preferences.video.effects && lastCommand==='climb foothills' &&
    !inventoryOpen && !renderState.dead && clock-screeStart<1.55)drawLooseScree(ctx,clock-screeStart);
  if(renderRoom==='tower_landing')drawLanding(ctx,renderState,preferences.video.effects?clock:0);
  if(renderRoom==='base_of_tower')drawFrame(ctx,preferences.video.effects?clock:0,renderState);
  // The beam travels from the horizon onto the deck, behind the traveller.
  // Keep the face readable when looking across it from the railing.
  if(renderRoom==='tower_platform')
    drawTowerWatch(ctx,renderState,towerMoment?.cue,towerMoment?clock-towerMoment.start:0,preferences.video.effects);
  if(renderRoom==='shack'){
    drawJoint(ctx,shackDoorOpen(renderState)||fixtureInBeam(renderState));
    fixtureShadow(ctx);
    drawTangle(ctx,preferences.video.effects?tangleMotion:null,clock);
    drawBulb(ctx,currentBulb(renderState),propImage(scenes.shack.background.image));
  }
  const searchAge=renderRoom==='shallow_crater'&&preferences.video.effects&&pages.length&&!crossing&&
    !ending.open&&lastCommand==='search crater'?clock-craterSearchStart:-1;
  const searchPose=craterSearchPose(player,searchAge);
  if(renderRoom==='shallow_crater'){
    drawShallowCrater(ctx,searchAge-.57);
    drawCraterDawn(ctx,renderState);
  }
  drawRanchWindow(ctx,renderRoom);
  if(renderRoom==='assembly_room')paintTable(ctx,engine.state,drawStoryProp,story.currentEvent==='ranch_paper_roll'?story.elapsed:null);
  drawHallwayAir(ctx,renderRoom,clock,preferences.video.effects,renderObjects);
  if(renderRoom==='se_ranch')drawSoutheastScrub(ctx,propImage);
  const gateView=renderRoom==='se_ranch'||renderRoom==='se_yard';
  const gateFraction=gateView?southeastGateFraction(renderState,renderRoom,preferences.video.effects?eastGateSwing:null,clock):0;
  if(gateFraction>0)drawSoutheastGate(ctx,renderRoom,gateFraction,propImage);
  drawNorthBankWindmill(ctx,renderState,renderRoom);
  if(renderRoom==='bathroom')drawBasinContents(ctx,engine.state,drawStoryProp);
  if(renderRoom==='front_deck')drawDoorMarks(ctx,ranchDoorOpen(renderState,{flag:'front_deck_right_door_open'}));
  if(renderRoom===JAPAN_BIRD_AIR){
    const elapsed=clock-japanTakeoffTime;
    if(!drawJapanBirdTakeoff(ctx,elapsed,propImage(scenes.playground.background.image),preferences.video.effects,japanTakeoffOrigin))
      drawJapanBirdAir(ctx,Number.isFinite(elapsed)?elapsed:clock,preferences.video.effects);
    return;
  }
  if(renderRoom===JAPAN_AIR){
    drawJapanFall(ctx,Number.isFinite(japanAirTime)?clock-japanAirTime:2,preferences.video.effects);
    return;
  }
  if(renderRoom==='playground' && Number.isFinite(japanLandingTime)
    && drawJapanLanding(ctx,clock-japanLandingTime,propImage(scenes[JAPAN_AIR].background.image),preferences.video.effects))return;
  if(renderRoom==='bottom_scaffold'||renderRoom==='south_beach'){
    drawPacificShoreDoor(ctx,renderRoom,pacificCoastView(renderState),propImage,
      preferences.video.effects && !crossing?clock-coastPressTime:Infinity);
  }
  const tossAge=clock-coconutTossTime;
  const landing=renderRoom==='west_beach' && !crossing && preferences.video.effects && tossAge>=0 && tossAge<TIDE_TOSS_SECONDS
    && renderObjects.find(object=>object.itemId==='coconut');
  if(renderState.chapter==='pacific'){
    drawPacificTide(ctx,renderState,preferences.video.effects?clock:0,landing?{age:tossAge,landing}:undefined);
    if(landing)drawCoconutToss(ctx,tossAge,landing);
  }
  // The drifting body and the approaching hull reach contact on the same
  // frame. Loading a save at the hull draws the settled position immediately.
  const contactProgress=crossing?1:hullApproachProgress(renderState);
  if(contactProgress<1){
    const far=propImage(scenes.orbit_space.background.image);
    if(far){
      ctx.save();ctx.globalAlpha=1-contactProgress;
      ctx.drawImage(far,0,0,480,288);ctx.restore();
    }
  }
  if(orbitReturnView(renderState).attached){
    const lump=propImage('./assets/cliff-metal-cooled-v1.webp');
    if(lump){
      ctx.save();ctx.globalAlpha=contactProgress;
      ctx.drawImage(lump,hullContact.x+23,hullContact.y-21,10,8);ctx.restore();
    }
  }
  if(renderRoom==='chasms_brink' || renderRoom==='wabe_mesa')
    drawChasmMesaDoor(ctx,mesaDoorView(renderState),propImage,renderRoom==='chasms_brink');
  if(renderRoom==='scaffold'){
    const door=mesaDoorView(renderState);
    if(door.modern)drawChasmScaffoldDoor(ctx,{open:door.insideOpen,gone:door.gone},propImage);
  }
  if(renderRoom==='platform'){
    const door=tundraDoorView(renderState);
    if(!door.legacyGround && !door.insideClosed){
      const panel=propImage(door.insideOpen?'./assets/tundra-platform-open-v1.webp':'./assets/tundra-platform-wall-v1.webp');
      if(panel)ctx.drawImage(panel,118,60,61,90);
    }
  }
  if(renderRoom==='cottage')drawCottageWallMap(ctx,propImage,(renderState.hasFlag?.('cottage_wall_map_additions') ?? renderState.flags.includes('cottage_wall_map_additions')));
  drawCageWall(ctx,renderRoom,propImage);
  const fleeing=currentGardenLemming(renderRoom);
  for(const panel of visibleCottagePanels(renderRoom,renderState,fleeing)){
    const image=propImage(cottagePanelImage(panel));
    if(image){
      ctx.save();
      ctx.globalAlpha*=panel.opacity??1;
      ctx.drawImage(image,...panel.bounds);
      ctx.restore();
    }
  }
  if(renderRoom==='ice_cavern')drawCeilingIce(ctx,renderState,preferences.video.effects?clock:0);
  if(renderRoom==='closet')drawClosetThreshold(ctx,renderState,scenes[renderRoom],player,preferences.video.effects?clock:0);
  drawUndergroundAtmosphere(ctx,renderRoom,renderState,player,preferences.video.effects?clock:0,renderObjects);
  const inPram=engine.state.hasFlag('in_pram');
  const falling=pipeDrop&&renderRoom==='kitchen'&&!crossing&&pages.length&&preferences.video.effects&&
    renderObjects.find(o=>o.itemId===pipeDrop.id&&!o.visualOptions?.onShelf);
  const pose=falling&&slidePose(pipeDrop,falling,clock);
  const handle=preferences.video.effects && heldItem==='umbrella' && gardenFocus==='pram:lancaster_walk' &&
    responseUntil>clock && tryHandle(player,renderObjects.find(o=>o.id===gardenFocus),clock-responseUntil+3);
  const cast=!crossing&&renderRoom===engine.state.room?currentPaper():null;
  const actors = renderObjects.filter(object => (!cast||cast.id!==object.itemId) && (!pose||object!==falling) && object!==landing && !(story.hiddenKinds || []).includes(object.kind) && !(object.kind==='dish' && renderObjects.some(actor=>actor.kind==='boy'))).map(object => ({ y: object.depthY??object.y, draw: () => {
    const testing=handle&&object.id===gardenFocus;
    if(testing){ctx.save();ctx.translate(object.x,object.y);ctx.rotate(handle.rock);ctx.translate(-object.x,-object.y);}
    drawStoryProp(ctx, {...object,visualOptions:{...object.visualOptions,...story.actorVisuals?.[object.id],
      ...(object.kind==='pram'&&inPram?{rider:true,open:true}:{})}},renderState,preferences.video.effects?clock:0);
    const mark=thresholdMark(renderState,object);
    if(mark)drawThresholdLight(ctx,object.visualOptions?.drawAt||object,mark,renderState.flipped,preferences.video.effects?clock:0);
    if(testing)ctx.restore();
  }}));
  if(renderRoom==='shack')actors.push({y:202,draw:()=>drawShackFixture(ctx,renderState,fixtureInBeam(renderState))});
  if(handle)actors.push({y:Math.max(player.y,195)+1,draw:()=>{
    ctx.save();ctx.globalAlpha*=handle.alpha;
    drawStoryProp(ctx,{kind:'umbrella',x:handle.x,y:handle.y,visualOptions:handle},renderState,clock);
    ctx.restore();
  }});
  if(pose)actors.push({y:Math.max(player.y,falling.y)+1,draw:()=>drawSlidingItem(ctx,falling,pose,drawStoryProp,renderState,clock)});
  if(fleeing)actors.push({y:fleeing.depthY,draw:()=>drawGardenLemming(ctx,fleeing)});
  if(renderRoom==='cliff_edge'){
    const time=preferences.video.effects?clock:0;
    drawCliffTracks(ctx,time,renderState.itemLoc.lemming==='cliff_edge');
    for(const pose of cliffColony(time))
      actors.push({y:pose.y,draw:()=>drawCliffHerdMember(ctx,pose)});
  }
  const skink=!crossing && renderRoom===tunnelMoment?.room?tunnelMoment:null;
  const captureView=skinkCaptureView(renderState);
  if(renderRoom==='underground_1' && !darkTunnel(renderState)){
    const t=preferences.video.effects?clock:0;
    const falling=fissureMoment?.mode==='wedge' && preferences.video.effects && clock-fissureMoment.start<1.2;
    drawFissure(ctx,captureView.splinterFixed&&!falling,t,
      responseUntil>clock && heldItem==='lantern' && renderState.hasFlag('lantern_on') && nearby()?.kind==='ug_crevice');
    if(captureView.lanternInMiddle)drawBendLight(ctx,t);
  }
  if(!crossing && !darkTunnel(renderState)){
    const time=preferences.video.effects?clock:0;
    const moving=preferences.video.effects && skink?.capture && capturePose(skink.kind,skinkAge(),player);
    const pose=moving||(captureView.held?heldSkinkPose(player,time):captureView.canTake?circlePose(player,time):null);
    if(pose)actors.push({y:captureView.held?player.y+.2:pose.y,draw:()=>paintCaptureSkink(ctx,pose,propImage)});
  }
  if(skink && !skink.capture){
    const age=skinkAge(),still=!preferences.video.effects;
    const pose=skinkPose(skink.kind,age,still);
    if(pose)actors.push({y:pose.y,draw:()=>drawTunnelSkink(ctx,skink.kind,age,propImage,still)});
  }
  const bog=northBogTrapView(renderState);
  const bogBeat=bog.here && !crossing && preferences.video.effects ? flytrapMoment : null;
  const bogPose=bog.here ? flytrapPose(bog.open,bogBeat?.kind,clock-(bogBeat?.time??0),bogBeat?.from,renderState.flipped) : null;
  if(bogPose)actors.push({y:trapRoot.y,draw:()=>drawNorthBogFlytrap(ctx,bogPose.aperture,propImage,renderState.flipped)});
  if(renderRoom==='chasms_brink'){
    const {phase}=chasmBridgeView(renderState);
    const pose=({bridged:'bridge',teetering:'swaying'})[phase] || phase;
    const draw=()=>drawChasmOak(ctx,pose,propImage,clock-oakCutTime,!preferences.video.effects);
    if(pose==='standing' || pose==='swaying')actors.push({y:128,draw});
    else draw();
  }
  const pouringMilk=renderRoom==='cottage' && !crossing && clock-milkPourTime<CAULDRON_MILK_SECONDS;
  if(renderRoom==='cottage'){
    const time=preferences.video.effects?clock:0;
    const surge=preferences.video.effects?Math.max(0,1-(clock-cauldronPourTime)/1.15):0;
    actors.push({y:173,draw:()=>drawCauldronSurface(ctx,time,surge)});
    if(pouringMilk && preferences.video.effects)actors.push({y:173,draw:()=>drawMilkRipple(ctx,clock-milkPourTime)});
  }
  if(renderRoom==='arboretum') {
    const {x,y} = ARBOR_POINTS.crystal;
    actors.push({y, draw:()=>drawArborCrystal(ctx,x,y,propImage,renderState.flipped)});
  }
  if(renderRoom==='base_of_tower')actors.push({y:TOWER_BOX.y,draw:()=>drawTowerBox(ctx,propImage,toolOnLid(renderState))});
  for(const object of story.groundActors||[])actors.push({y:object.depthY??object.y,draw:()=>drawStoryProp(ctx,object,renderState,clock)});
  if(renderRoom==='crater' && preferences.video.effects && clock-metalCoolingTime<METAL_COOLING_SECONDS){
    const metal=renderObjects.find(object=>object.itemId==='lump');
    if(metal)actors.push({y:metal.y+.1,draw:()=>drawMetalCoolingSteam(ctx,metal.x,metal.y,clock-metalCoolingTime)});
  }
  if(story.threshold){
    const {player:origin,door}=story.threshold;
    const t=story.elapsed/story.duration;
    const p=Math.min(1,t/.56),step=p*p*(3-2*p);
    const x=origin.x+(door.x-5-origin.x)*step,y=origin.y+(door.y-origin.y)*step;
    actors.push({y:door.y+1,draw:()=>{
      ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,(.61-t)/.15));
      ctx.save();ctx.beginPath();ctx.rect(x-20,y-48,40,42);ctx.clip();
      drawActor(ctx,x,y,'#bca071',x<door.x?'right':'left',p*15,false,{moving:true,blend:1,time:story.elapsed});
      ctx.restore();wadingWake(ctx,x,y,story.elapsed,true);
      ctx.restore();
    }});
  }else if(story.gardenActing||handle){
    const acting=story.gardenActing||handle;
    const hero=acting.hero;
    actors.push({y:hero.y,draw:()=>drawGardenHero(ctx,acting,playerSceneScale(renderRoom,hero.y))});
  }else if (!story.hidePlayer&&!inPram&&renderRoom!==JEEP_CABIN) {
    actors.push({y:player.y+(searchPose?.offsetY??0),draw:()=>{
      const time=preferences.video.effects?clock:0;
      // The binoculars take the traveller's viewpoint. Fade the outside
      // silhouette as the lens rises so it cannot be seen through itself.
      ctx.save();
      if(story.currentEvent==='bird_optics'){
        ctx.globalAlpha*=1-Math.min(1,story.elapsed/.22,Math.max(0,story.duration-story.elapsed)/.28);
      }
      const costumeAtlas=renderState.itemLoc.shroud==='worn'?cemeteryShroudAtlas():null;
      if(renderRoom==='reservoir'||renderRoom==='underwater'){
        drawSwimmer(ctx,renderRoom,player,time,motion.moving,costumeAtlas,renderState.counters?.reservoir_breath);
      }else if(renderState.chapter==='orbit'){
        const orbit=orbitView(renderState);
        renderOrbitPlayer(ctx,orbitalPose(contactProgress),time,{enclosed:!orbit.modern || orbit.frozen});
      }else{
        const animation=animationState();
        animation.sceneScale=playerSceneScale(renderRoom,player.y+(searchPose?.offsetY??0));
        animation.costumeAtlas=costumeAtlas;
        const film=giantFilmView(renderState);
        const beat=renderRoom==='promontory'&&!crossing?wandBeat(renderState,preferences.video.effects?clock:0):null;
        if(film.inDish||beat?.caught){
          const [cx,cy]=COMPLETION_POINTS.dish.drawAt;
          const center=renderState.flipped?480-cx:cx;
          const ride=beat?.caught?flightFoot(beat,player,renderState.flipped):null;
          const {x,y,immersion}=ride??{x:center,y:cy-5,immersion:1};
          ctx.save();
          if(immersion>0){
            ctx.beginPath();ctx.rect(x-28,y-64,56,64-8*immersion);ctx.clip();
          }
          drawActor(ctx,x,y,'#bca071',player.face,0,false,{...animation,moving:false,blend:0});
          ctx.restore();
          if(immersion>0)stirDish(ctx,center,cy,preferences.video.effects?clock:0);
          if(ride?.film){
            ctx.save();ctx.globalAlpha*=ride.film;
            renderTravelFilm(ctx,ride,0);ctx.restore();
          }
        }else{
          const hop=renderRoom==='barrow' && preferences.video.effects && !crossing && !motion.moving
            ?stepAside(renderState,clock):null;
          const exchange=hop??searchPose??(pages.length?(cast?.pose??slam?.pose):null)??story.actorVisuals?.exchangeHero;
          const wipe=renderRoom==='front_deck'&&pages.length&&preferences.video.effects&&lastCommand==='wipe feet'&&!crossing
            ?wipePose(clock-wipeStart):null;
          if(wipe)Object.assign(animation,wipe);
          if(['front_yard','north_reservoir','south_reservoir'].includes(renderRoom)&&pages.length&&!inventoryOpen&&!crossing&&lastCommand==='examine water'&&preferences.video.effects){
            const rise=tiptoe(clock-yardLookStart);
            if(rise>0)Object.assign(animation,{action:'inspect',actionProgress:.5*rise,moving:false,blend:0});
          }
          if(exchange)Object.assign(animation,exchange);
          const waistDeep=renderRoom==='wading'&&player.x>76;
          if(waistDeep){
            ctx.save();ctx.beginPath();ctx.rect(0,0,480,player.y-6);ctx.clip();
          }
          drawActor(ctx,player.x+(exchange?.offsetX??0),player.y+(exchange?.offsetY??0),
            '#bca071',exchange?.face??player.face,story.currentEvent==='ranch_closet_escape'?story.elapsed*20:(wipe?.walk??exchange?.walk??player.walk),false,animation);
          if(waistDeep){
            ctx.restore();wadingWake(ctx,player.x,player.y,time,motion.moving);
          }
          if(film.wrapped)renderTravelFilm(ctx,player,film.age);
        }
      }
      if(renderRoom.startsWith('underground_')&&engine.state.has('lantern')){
        renderUndergroundSprite(ctx,{kind:'lantern',x:player.x+7,y:player.y-9},renderState,clock);
      }else if(!crossing&&!story.busy&&renderState.itemLoc.lantern==='inventory'){
        drawTravellingLamp(ctx,renderState,player,heldItem,playerSceneScale(renderRoom,player.y),
          preferences.video.effects?clock:0,renderUndergroundSprite);
      }
      if(heldItem==='coconut' && coconutView(renderState).retrieved)
        drawHeldCoconut(ctx,player,coconutView(renderState),preferences.video.effects?clock:0,propImage);
      if(hiveOpeningView(renderState).honeyHeld)drawHoneyHand(ctx,player);
      if(renderRoom==='cliff_edge' && renderState.itemLoc.lemming==='inventory')
        drawCliffGrip(ctx,player,preferences.video.effects?clock:0);
      if(heldItem==='cage' || fleeing || ['ranch_lemming_jump','ranch_closet_release'].includes(story.currentEvent)){
        const step=story.currentEvent==='ranch_closet_escape'&&story.actorVisuals.exchangeHero;
        const grip=step?{x:player.x+step.offsetX,y:player.y+step.offsetY,face:step.face}:player;
        drawHeldCage(ctx,renderState,grip,clock,preferences.video.effects,propImage);
      }
      ctx.restore();
    }});
  }
  if(coconutBreak && clock-coconutBreak.time>=COCONUT_SHATTER_SECONDS)coconutBreak=null;
  if(coconutBreak?.point && !crossing && preferences.video.effects)
    actors.push({y:coconutBreak.point.y,draw:()=>drawShatteredCoconut(ctx,clock-coconutBreak.time,coconutBreak.point,coconutBreak.wet)});
  actors.sort((a, b) => a.y - b.y).forEach(actor => {
    actor.draw();
    // Both baked occluders in the southeast yard depict the fully open
    // iron leaf. For every other angle, reuse the moving bars as foreground.
    if(gateFraction===0 || renderRoom!=='se_yard')drawOcclusion(ctx,renderRoom,actor.y,renderState,gate);
    if(gateFraction>0 && renderRoom==='se_yard' && actor.y<205)
      drawSoutheastGate(ctx,renderRoom,gateFraction,propImage,true);
  });
  if(renderRoom===JEEP_CABIN && cabinSelection && !pages.length && !paused && !crossing)
    drawCabinFocus(ctx,cabinFocus(renderObjects,cabinSelection));
  const hive=hiveOpeningView(renderState);
  const hiveTime=preferences.video.effects?clock:0;
  if(passingBubbles(renderState)&&!crossing&&pages.length&&bubbleStart!=null)
    drawPassingBubble(ctx,preferences.video.effects?clock-bubbleStart:.78,renderState.flipped);
  if(bogPose?.bee)drawGiantBee(ctx,bogPose.bee,hiveTime);
  if(!crossing && (hive.beeVisible || hive.ending==='sting'))
    drawGiantBee(ctx,currentBeePoint(),hiveTime);
  if(!crossing && hive.ending==='swarm'){
    const age=preferences.video.effects && hiveMoment?clock-hiveMoment.time:Infinity;
    for(let i=0;i<16;i++)drawGiantBee(ctx,hiveSwarmPoint(player,i,hiveTime,age),hiveTime,i);
  }
  if(preferences.video.effects){
    drawCageFlight(ctx,renderRoom,clock,propImage);
    drawCageSkinkExit(ctx,renderRoom,clock,propImage);
  }
  if(renderRoom==='ice_cavern')drawIceStrike(ctx,renderState,preferences.video.effects?clock:0);
  if(renderRoom==='barrow')drawBarrowLight(ctx,renderState,renderObjects,player);
  if(renderRoom==='closet')drawClosetLight(ctx,renderState,player,renderObjects);
  if(cast&&isParcel(cast.id))drawParcel(ctx,cast,propImage);
  else if(cast)drawCast(ctx,cast,renderState,propImage);
  if(renderRoom==='shack')
    drawTowerWatch(ctx,renderState,towerMoment?.cue,towerMoment?clock-towerMoment.start:0,preferences.video.effects);
  const submergedStroke=renderRoom==='underwater'&&story.currentEvent==='ranch_swim';
  if(submergedStroke)director.draw(ctx,renderRoom,engine.state,clock);
  if(renderRoom==='underwater'){
    const lantern=reservoirLanternLit(renderState);
    const bottomLight=renderObjects.find(o=>o.itemId===(lantern?'lantern':'splinter'));
    drawBottomVisibility(ctx,player,reservoirBottomLit(renderState),bottomLight,lantern,preferences.video.effects?clock:0);
  }
  if(story.currentEvent==='lawn_rebuff')
    drawLawnRebuff(ctx,player,engine.state,story.elapsed/story.duration,drawActor,drawStoryProp,lastCommand!=='walk on the grass');
  if(!submergedStroke)director.draw(ctx, renderRoom, engine.state, clock);
  if(shot){
    ctx.setTransform(scale,0,0,scale,0,0);
    finishGardenShot(ctx,shot,story.currentEvent,story.elapsed/story.duration);
  }
  if(story.currentEvent==='companion_steel')
    drawKeyContact(ctx,propImage(shelterPlate),story.elapsed/story.duration,drawRoadrunner,propImage);
  if(castIntoPool&&pages.length&&!inventoryOpen&&!crossing&&preferences.video.effects)
    drawWaterCast(ctx,castIntoPool,renderState,clock,drawStoryProp);
  if(renderRoom==='top_of_arbor'){
    const light=arborLight(renderState);
    const floor=renderObjects.find(object=>object.itemId===light);
    const source=floor || story.groundActors?.find(actor=>actor.kind==='cliff_traveller') || player;
    drawArborTopLight(ctx,{lit:Boolean(light),x:source.x,y:source.y-(floor?4:17),lantern:light==='lantern'});
  }
  if(story.currentEvent==='bird_optics'){
    const bird=renderObjects.find(object=>object.kind==='companion_bird');
    if(bird){
      const [x,y]=bird.drawAt;
      drawBirdThroughOptics(ctx,story.elapsed,story.duration,propImage,{x,y});
    }
    return;
  }
  if(!crossing && gripMoment?.room===renderRoom && (pages.length || gripMoment.kind==='pocket'))
    drawSkinkGrip(ctx,gripMoment.kind,clock-gripMoment.time,propImage,!preferences.video.effects);
  if(!crossing && renderRoom==='underground_1' && pages.length && !inventoryOpen && fissureMoment)
    drawFissureDetail(ctx,fissureMoment.mode,
      ['escape','recoil'].includes(fissureMoment.mode)?skinkAge():clock-fissureMoment.start,
      propImage,!preferences.video.effects);
  else if(skink && !skink.capture)drawSkinkDetail(ctx,skink.kind,skinkAge(),propImage,
    undergroundLighting(renderState).lantern?'lantern':'splinter',!preferences.video.effects);
  if(renderRoom==='under_cliff' && !crossing && hiveMoment &&
    ['first-sting','honey'].includes(hiveMoment.kind) && clock-hiveMoment.time<HIVE_REACH_SECONDS)
    drawHiveReach(ctx,hiveMoment.kind==='honey'?'honey':'sting',clock-hiveMoment.time,propImage,!preferences.video.effects);
  if(!crossing && renderRoom==='cottage' && honeyDip && clock-honeyDip.time<HONEY_DIP_SECONDS)
    drawHoneyDip(ctx,clock-honeyDip.time,honeyDip.coated,propImage,!preferences.video.effects);
  if(pouringMilk)drawCauldronMilk(ctx,clock-milkPourTime,propImage,!preferences.video.effects);
  if (portrait && pages.length) drawStoryPortrait(ctx, portrait, 25, 45, 85, 95);
  if(headlights && pages.length){
    const age=headlights.start===null?0:clock-headlights.start;
    if(drawHeadlights(ctx,propImage,age,preferences.video.effects,wallMapPortrait.matches,player.x)){
      if(headlights.start===null)headlights.start=clock;
      return;
    }
  }
  if(desertFlare && pages.length){
    const age=desertFlare.start===null?0:clock-desertFlare.start;
    let clearTop=0;
    if($('.stage').classList.contains('watching-companion')){
      const rect=canvas.getBoundingClientRect();
      if(rect.height)clearTop=($('#dialogue').getBoundingClientRect().bottom-rect.top)*288/rect.height+6;
    }
    desertFlare.frame=skyFrame(wallMapPortrait.matches,player,clearTop,playerSceneScale(renderRoom,player.y));
    if(drawDesertFlare(ctx,propImage,desertFlare.stage,age,preferences.video.effects,desertFlare.frame)){
      if(desertFlare.start===null)desertFlare.start=clock;
      return;
    }
  }
  if(focusedItem==='cottage-wall-map' && renderRoom==='cottage' && pages.length)
    drawCottageMapDetail(ctx,propImage,engine.state.hasFlag('cottage_wall_map_additions'),wallMapPortrait.matches);
  if(renderRoom==='tower_outer_road' && pages.length && $('#jeep-continue'))
    drawDriverSide(ctx,propImage,scenes[renderRoom],outerJeepDoorOpen(renderState),wallMapPortrait.matches);
  if(pages.length && $('#wallet-fold'))
    drawWallet(ctx,propImage,scenes[JEEP_CABIN].cabin.wallet,renderState,wallMapPortrait.matches);
  if(focusedItem==='snapshot' && pages.length){
    const photo=propImage(SNAPSHOT_ART);
    if(photo)drawSnapshot(ctx,photo,snapshotLayout(photo,wallMapPortrait.matches),lastCommand==='examine boy in snapshot');
  }
  if(focusedItem==='bedroom-mark' && renderRoom==='bedroom' && pages.length)
    drawBedroomMarkDetail(ctx,propImage,wallMapPortrait.matches);
  if(focusedItem==='ranch-wall-map' && renderRoom==='spare_room' && pages.length)
    drawRanchMapDetail(ctx,propImage,wallMapPortrait.matches);
  if(renderRoom==='hallway'&&pages.length&&!inventoryOpen&&!crossing&&!ending.open)
    drawStairDetail(ctx,propImage(scenes.hallway.background.image),lastCommand,wallMapPortrait.matches,preferences.video.effects?clock:0);
  if(renderRoom==='kitchen'&&pages.length&&!inventoryOpen&&!crossing&&!ending.open)
    drawPipeDetail(ctx,propImage(scenes.kitchen.background.image),lastCommand,wallMapPortrait.matches);
  if(renderRoom==='front_deck'&&pages.length&&!inventoryOpen&&!crossing&&!ending.open)
    drawRampDetail(ctx,propImage(scenes.front_deck.background.image),lastCommand,player.x,wallMapPortrait.matches);
  if(renderRoom==='front_yard'&&pages.length&&!inventoryOpen&&!crossing&&!ending.open&&!desertFlare)
    drawYardDetail(ctx,propImage(scenes.front_yard.background.image),lastCommand,clock-yardLookStart,preferences.video.effects);
  if((renderRoom==='north_reservoir'||renderRoom==='south_reservoir')&&pages.length&&!inventoryOpen&&!crossing&&!ending.open&&!desertFlare)
    drawShoreDetail(ctx,renderState,propImage(scenes[renderRoom].background.image),lastCommand,wallMapPortrait.matches,renderObjects,player);
  if(renderRoom==='under_windmill'&&pages.length&&!inventoryOpen&&!crossing&&!ending.open&&!desertFlare)
    drawMillFoot(ctx,propImage(currentPlate(scenes[renderRoom].background,renderState).image),lastCommand,renderObjects,player,$('.stage').classList.contains('watching-companion'));
  if(!crossing&&pages.length){
    const card=visibleBookmark();
    if(card)drawBookmarkDetail(ctx,card);
  }
  if(renderRoom===ROADSIDE_SHED&&pages.length&&!inventoryOpen&&!crossing&&!ending.open&&!desertFlare){
    if(lastCommand===shelterView||lastCommand==='examine steel key'&&!renderState.hasFlag('shelter_key_delivered')){
      const focus=shelterFocus();
      const age=shelterFocusAge();
      drawShelterGlass(ctx,propImage(shelterPlate),focus,age,dialogSource.includes('You focus the binoculars'),
        !renderState.hasFlag('shelter_key_delivered')&&!renderState.itemAt('key_padlock'));
      // Keep the companion in the light just below the lenses while it
      // watches the lock. The same feet and silhouette handle the tap.
      const bird=focus==='case'&&$('#shed-key-ask')&&renderObjects.find(o=>o.kind==='companion_bird');
      if(bird){
        const [x,y]=bird.drawAt;
        drawRoadrunner(ctx,{x,y,...bird.visualOptions,...shelterBirdPose(age)},clock,!preferences.video.effects,propImage);
      }
    }else{
      const above=$('.stage').classList.contains('watching-companion');
      if(sentryView(lastCommand,pages[pageIndex])){
        if(!drawSentries(ctx,propImage(sentryPlate),shedView(renderState,shedTurn).drivers,above,shelterFocusAge()))
          drawShedDetail(ctx,renderState,propImage(scenes[renderRoom].background.image),lastCommand,0,above,shedTurn,alertAge);
      }else if(lastCommand!=='examine soldiers'&&!takingCover(pages[pageIndex])){
        drawShedDetail(ctx,renderState,propImage(scenes[renderRoom].background.image),lastCommand,preferences.video.effects?clock:0,above,shedTurn,alertAge);
      }
    }
  }
  if(!crossing&&renderRoom==='islet'&&showPerchDetail()){
    drawPerch(ctx,renderState,propImage(scenes.islet.background.image),propImage,
      preferences.video.effects?clock:null,currentPerchPose());
  }
  if(!crossing && !inventoryOpen && pages.length && !ending.open && pageIndex===0 &&
    (lastCommand==='nw'||lastCommand==='run nw')){
    const bird=wallGlimpse(previousScene,renderState);
    if(bird)drawWallGlimpse(ctx,propImage,propImage(scenes[BLOCKHOUSE].background.image),
      bird,drawRoadrunner,preferences.video.effects?clock:null);
  }
  if(!crossing && !inventoryOpen && pages.length && !ending.open && previousScene?.room===ROADSIDE_SHED){
    const turn=passingShedTurn(previousScene,renderState,pages,pageIndex);
    if(turn!==null){
      // The arrival caption can occupy either edge. Keep the glimpse in the
      // middle band, away from the traveller and either dialogue position.
      ctx.save();
      ctx.translate(player.x>240?-113:113,87);
      drawShedDetail(ctx,renderState,propImage(scenes[ROADSIDE_SHED].background.image),
        'examine entrance',preferences.video.effects?clock:0,false,turn);
      ctx.restore();
    }
  }
  if(renderRoom==='windmill'&&pages.length&&!inventoryOpen&&!crossing&&!ending.open&&!desertFlare)
    drawLandingDetail(ctx,landingDetail(lastCommand,player,visibleCanvasRows()),
      propImage(scenes.windmill.background.image),drawRanchProp);
  if(['screen door','iron gate','outer door','front door','left door','right door'].includes(focusedItem) && pages.length && !crossing)
    drawRanchDoorDetail(ctx,propImage,engine.state,focusedItem,wallMapPortrait.matches,
      lastCommand?.startsWith('look under '),player.x,lastCommand?.startsWith('look behind '));
  if((renderRoom==='nw_ranch'||renderRoom==='back_yard')&&pages.length&&!inventoryOpen&&!crossing&&lastCommand==='examine tower'&&!desertFlare){
    const sand=propImage(scenes.shallow_crater.background.image);
    if(sand?.naturalWidth){
      const {x,y}=doorDetailPosition(renderRoom,player.x,208,wallMapPortrait.matches);
      ctx.save();
      ctx.fillStyle='#282317';ctx.fillRect(x-2,y-2,212,120);
      ctx.strokeStyle='#b79b71';ctx.lineWidth=.75;ctx.strokeRect(x-1,y-1,210,118);
      ctx.beginPath();ctx.rect(x,y,208,116);ctx.clip();
      ctx.translate(x+104,y);ctx.scale(1.55,1.55);ctx.translate(-112,0);
      ctx.drawImage(sand,0,0,480,288);drawShallowCrater(ctx,-1);
      drawCraterDawn(ctx,renderState);
      ctx.restore();
    }
  }
  if(renderRoom==='shack'&&pages.length&&!paperAim){
    drawBoardView(ctx,visibleBoards(),propImage(scenes.shack.background.image),propImage,
      preferences.video.effects?clock-fixtureStart:Infinity,$('#leaf-gather')?.dataset.item);
    drawFixtureView(ctx,visibleFixture(),renderState,preferences.video.effects?clock-fixtureStart:Infinity,
      propImage(scenes.shack.background.image),fixtureInBeam(renderState));
    drawDoorDetail(ctx,visibleEastDoor(),propImage(scenes.shack.background.image),propImage(SHACK_CLOSED_ART));
  }
  if(renderRoom==='assembly_room'&&inspectingWorkbench()){
    const view=benchView(lastCommand,visibleCanvasRows());
    if(view)drawPaperDetail(ctx,engine.state,drawStoryProp,view);
  }
  if(renderRoom==='base_of_tower'&&pages.length&&!inventoryOpen&&!desertFlare&&!ending.open&&!ending.pending){
    if(viewingCaseLens()&&!story.busy)drawRanchMotion(ctx,caseLens,1,engine.state);
    const gem=roadrunnerView(engine.state).rubyOnBox;
    const tool=toolOnLid(renderState);
    if(lastCommand==='examine box')drawCaseDetail(ctx,propImage,gem,'box',player.x,null,Infinity,tool);
    const trial=lockDetail(lastCommand);
    const detail=trial==='screwdriver'&&!engine.state.carrying(trial)?'lock':trial;
    if(detail)drawCaseDetail(ctx,propImage,gem,'lock',player.x,detail,preferences.video.effects?clock-towerWaitStart:Infinity,tool);
    if(lastCommand==='examine ruby'&&gem)drawCaseDetail(ctx,propImage,true,'ruby',player.x,null,Infinity,tool);
  }
  if(renderRoom==='kitchen'&&pages.length&&!inventoryOpen&&
      (['examine cupboard','look in cupboard'].includes(lastCommand)||lastCommand==='examine knife'&&engine.state.itemAt('knife')==='cupboard'))
    drawCupboardDetail(ctx,engine.state,renderObjects,drawStoryProp,lastCommand==='examine knife');
  if(focusedItem==='ranch-basin' && renderRoom==='bathroom' && pages.length)
    drawBasinDetail(ctx,engine.state,propImage('./assets/ranch-bathroom-v1.png'),drawStoryProp,
      basinDrain && {id:basinDrain.id,elapsed:clock-basinDrain.start},lastCommand);
  if(focusedItem==='ranch-door-writing' && renderRoom==='front_deck' && pages.length)
    drawDoorWritingDetail(ctx,propImage('./assets/ranch-front-deck-v1.png'));
  if(focusedItem==='paper_bird'&&pages.length){
    const box=paperDetailLayout();
    ctx.save();ctx.fillStyle='#192820f5';ctx.strokeStyle='#bfa46e';ctx.fillRect(box.left,box.top,box.width,box.height);ctx.strokeRect(box.left,box.top,box.width,box.height);
    ctx.beginPath();ctx.rect(box.left+2,box.top+2,box.width-4,box.height-4);ctx.clip();ctx.translate(box.x,box.y);ctx.scale(box.scale,box.scale);
    // Use the front-facing sheet in the close-up, including in the shelter.
    drawStoryProp(ctx,{kind:'paper',x:0,y:0},engine.state,clock);
    if(engine.state.hasFlag('bird_unfolded')){ctx.fillStyle='#59472d';ctx.font='italic 2px Georgia,serif';ctx.textAlign='center';ctx.fillText('Long Water,',0,-6);ctx.fillText("Four O’Clock",0,-3.4);}
    ctx.restore();
  }
  if(renderRoom==='arboretum' && !crossing && pages.length && !inventoryOpen &&
    readingInscription(engine.state,pages[pageIndex])){
    drawInscription(ctx,dialBounds(),renderState.flipped,propImage,preferences.video.effects?clock:0);
  }
  if(renderRoom==='cliff_edge' && !crossing && pages.length && !inventoryOpen){
    const mode=cliffDetail(engine.state,lastCommand);
    const time=preferences.video.effects?clock:0;
    if(mode && mode!=='grip')drawCliffDetail(ctx,propImage(scenes.cliff_edge.background.image),mode,time);
    if(lastCommand==='put lemming in cage' || lastCommand==='close cage' || (mode==='grip' && $('#cliff-insert')))
      drawCageInspection(ctx,renderState,time,propImage,propImage(scenes.cliff_edge.background.image));
  }
  if(renderState.chapter==='wabe' && !crossing && pages.length && !inventoryOpen){
    if(inspectingRing()){
      const site=shadowLandmark(engine.state);
      const reflection=site&&propImage(scenes[site].background.image);
      drawDialInspection(ctx,dialBounds(),dialView,clock,preferences.video.effects,reflection);
    }
    const mechanism=examiningMechanism();
    if(mechanism==='key')drawKeyInspection(ctx,renderState,preferences.video.effects?clock:0);
    if(mechanism==='cage')drawCageInspection(ctx,renderState,preferences.video.effects?clock:0,propImage,
      renderRoom==='herb_garden'?propImage(scenes.herb_garden.background.image):null);
    const detail=threadDetail(engine.state,lastCommand);
    if(detail)drawThreadDetail(ctx,detail,preferences.video.effects?clock-threadStart:2);
  }
  if(vigil)return;
  if(islandAim){
    const target=attentionTargets(renderObjects).find(o=>o.id===islandAim.id);
    if(target)drawGardenFocus(ctx,target,preferences.video.effects?clock:0);
    return;
  }
  if(!crossing && canSelectNearby(engine.state) && !pages.length && !story.busy && !paused &&
     !busy && started && !engine.state.hasFlag('in_pram') && $('#quest').hidden && !motion.moving){
    const target=nearby();
    const focusTime=preferences.video.effects?clock:0;
    const choosingPair=target?.id.startsWith('pair:') || pendingTouch?.dir?.startsWith('pair:');
    if(choosingPair){
      for(const spot of renderObjects)if(spot.alternate?.id.startsWith('pair:'))
        drawGardenFocus(ctx,spot,focusTime);
    }else if(target && (heldItem || gardenFocus || gardenTargets(renderObjects,player).length>1))
      drawGardenFocus(ctx,dialFocus(target),focusTime);
  }
  const marker = crossing ? null : visibleRouteMarker();
  if (marker) {
    const { left, top, width, height, lines, exit, fontSize } = marker;
    ctx.font = fontSize+'px serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = exit ? '#19251ed6' : '#19251ee8';
    ctx.fillRect(left, top, width, height);
    ctx.strokeStyle = '#cfb48177';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(left, top, width, height);
    ctx.fillStyle = exit ? '#efe0b8' : '#d1c6a3';
    lines.forEach((line,i)=>ctx.fillText(line,left+width/2,top+(i+.5)*height/lines.length+fontSize/4));
  }
}

function pointerPoint(event){const rect=canvas.getBoundingClientRect();return {x:(event.clientX-rect.left)/rect.width*480,y:(event.clientY-rect.top)/rect.height*288};}
function pointedObject(point,padding=0){
  const target=pointerTarget(objects(),point,{padding});
  if(!target && engine.state.room==='cliff_edge' && point.y<260)
    return herdTarget(preferences.video.effects?clock:0,point,padding);
  return target && (target.shoreline||target.approachSpan) ? positionWaterTarget(target,point) : target;
}
function pointedOpenPassage(point){
  const outlines=activeSceneLayout(engine.state.room,engine.state)?.exitPointerPolygons;
  if(!outlines)return null;
  // Some junctions exchange destinations on a fixed painting. Resolve
  // the patch of ground in the same coordinates as the displayed exit.
  return exits().find(exit=>{
    const polygon=outlines[exit.paintedDir??exit.dir];
    return !exit.locked && polygon && pointInPolygon(point.x,point.y,polygon);
  });
}
// A touch hold and a click must resolve the same spot on the painting.
// Some paths only have a point at the edge, not a painted passage polygon.
function pointedGroundExit(point){
  const passage=pointedOpenPassage(point);
  if(passage)return passage;
  const layout=activeSceneLayout(engine.state.room,engine.state);
  const propOnlyDirs=[...(layout.propOnlyExitDirs||[]), ...ranchDoors(layout).map(door=>door.dir)];
  return exits().find(exit=>!propOnlyDirs.includes(exit.dir) && exitDistance(exit,point)<13);
}
function cliffDetailButton(point){
  if(engine.state.room!=='cliff_edge'||inventoryOpen||pageIndex!==pages.length-1)return;
  if($('#cliff-reach') && Math.hypot(point.x-231,point.y-80)<25)return $('#cliff-reach');
  if($('#cliff-latch') && cageDetailLatch(engine.state,point))return $('#cliff-latch');
  if($('#cliff-insert') && Math.hypot(point.x-239,point.y-94)<22)return $('#cliff-insert');
}
function visibleCanvasRows(){
  const rect=canvas.getBoundingClientRect(),pane=$('#dialogue').getBoundingClientRect();
  const sceneY=y=>Math.max(0,Math.min(288,288*(y-rect.top)/rect.height));
  if(pane.bottom<=rect.top||pane.top>=rect.bottom)return [0,288];
  return pane.top>=rect.top+rect.height/2?[0,sceneY(pane.top)-3]:[sceneY(pane.bottom)+3,288];
}
function fixtureInBeam(s){
  return towerMoment?.cue!=='before'&&Boolean(towerWatch(s)?.lit);
}
function visibleBoards(){
  if(hedgeLane(engine.state.room)&&pages.length&&!inventoryOpen&&!ending.active&&lastCommand==='look down')
    return alleyView(objects(),visibleCanvasRows());
  if(engine.state.room!=='shack'||inventoryOpen||paperAim||ending.active||desertFlare||!pages.length)return;
  const cover=lastCommand==='take all'&&Boolean($('#leaf-turn'));
  if(!cover&&lastCommand!=='examine floor'&&lastCommand!=='turn page')return;
  if(towerMoment&&towerMoment.cue!=='before'&&pageIndex!==pages.length-1)return;
  return boardView(engine.state,lastCommand,visibleCanvasRows(),cover);
}
function pointedBoard(point){
  if(pageIndex!==pages.length-1)return;
  return boardHit(visibleBoards(),point);
}
function visibleFixture(){
  if(paperAim||engine.state.room!=='shack'||!pages.length||inventoryOpen||ending.active||desertFlare)return;
  // Let the sweep take centre stage, then return to the part the player
  // was touching as soon as its actions are available again.
  if(towerMoment&&towerMoment.cue!=='before'&&pageIndex!==pages.length-1)return;
  return fixtureView(lastCommand,visibleCanvasRows(),player.x);
}
function visibleEastDoor(){
  if(engine.state.room!=='shack'||!pages.length||inventoryOpen||ending.active||desertFlare)return;
  if(towerMoment&&towerMoment.cue!=='before'&&pageIndex!==pages.length-1)return;
  return doorDetail(lastCommand,visibleCanvasRows(),shackDoorOpen(engine.state));
}
function pointedFixture(point){
  if(pageIndex!==pages.length-1||paperAim)return;
  const door=doorHit(visibleEastDoor(),point);
  if(door)return $('#east-'+door);
  const action=fixtureHit(visibleFixture(),point);
  if(action)return $('#fixture-'+action);
}
function inspectingWorkbench(){
  return engine.state.room==='assembly_room'&&pages.length&&!inventoryOpen&&!desertFlare&&!ending.active&&
    !engine.state.hasFlag('ranch_snake_bitten')&&['examine paper','examine workbench'].includes(lastCommand);
}
function pointedMillGlass(point){
  if(engine.state.room!=='windmill'||inventoryOpen||desertFlare||ending.active||
    pageIndex!==pages.length-1||!$('#optics-reach'))return;
  const original=landingPoint(landingDetail(lastCommand,player,visibleCanvasRows()),point);
  if(!original)return;
  const spot=pointerTarget(objects(),original);
  if(spot?.id==='windmill:strap')return $('#optics-strap');
  if(spot?.itemId==='binoculars')return $('#optics-reach');
}
function pointedBench(point){
  if(!inspectingWorkbench()||pageIndex!==pages.length-1)return;
  const id=benchHit(benchView(lastCommand,visibleCanvasRows()),paperProps(engine.state),point);
  return id && $('#'+id);
}
function groundCamera(targets){
  return towerGroundView(targets,visibleCanvasRows());
}
function pointedTowerGround(point){
  if(engine.state.room!=='base_of_tower'||lastCommand!=='look down'||inventoryOpen||
      desertFlare||ending.active||pageIndex!==pages.length-1||!$('#tower-ground-listen'))return;
  const targets=objects();
  const {x,y,zoom,props}=groundCamera(targets);
  const world={x:(point.x-x)/zoom,y:(point.y-y)/zoom};
  const visible=targets.filter(o=>props.includes(o)||o.kind==='tower_case'||o.kind==='ruby_box_lid');
  return pointerTarget(visible,world,{padding:Math.min(5,6/zoom)});
}
// The last page can be a score or a pocket rustle. Keep the lock in
// focus while choosing an action, but never during a flare or delivery.
function shelterFocus(){
  if(engine.state.room!==ROADSIDE_SHED||!pages.length||inventoryOpen||desertFlare||
    (lastCommand!==shelterView&&lastCommand!=='examine steel key')||
    (lastCommand==='examine steel key'&&engine.state.hasFlag('shelter_key_delivered')))return null;
  return pageIndex===pages.length-1&&$('#shed-key-ask')?'case':lensPage(pages[pageIndex]);
}
function shelterFocusAge(){
  return preferences.video.effects?clock-shedLookStart:Infinity;
}
function visibleBookmark(){
  if(!pages.length||inventoryOpen||ending.active||desertFlare||
    !dialogActions.some(a=>a.id?.startsWith('leaf-')))return;
  const first=pageIndex===0,last=pageIndex===pages.length-1;
  // The newly recovered slip can be read immediately. Wait until the
  // last line of the pickup to avoid covering the three separate props.
  const picked=last&&lastCommand==='take all'&&dialogActions.some(a=>a.id==='leaf-poem');
  if(!first&&!last)return;
  const model=bookmarkDetail(engine.state,picked?'read bookmark':lastCommand);
  if(!model)return;
  return {...model,above:$('.stage').classList.contains('watching-companion'),
    fromFace:first?paperFrom:model.face,age:first&&preferences.video.effects?clock-paperLookStart:Infinity};
}
function pointedBookmark(point){
  if(pageIndex!==pages.length-1)return;
  const view=visibleBookmark();
  if(!view)return;
  const action=bookmarkDetailHit(point,view);
  if(action)return $('#leaf-'+action);
}
function pointedShelter(point){
  if(engine.state.room===ROADSIDE_SHED&&pageIndex===pages.length-1&&!inventoryOpen&&!ending.active&&!desertFlare){
    const action=shedDetailAction(engine.state,lastCommand,point,$('.stage').classList.contains('watching-companion'));
    if(action)return $('#shed-'+action);
  }
  if(pageIndex!==pages.length-1||shelterFocus()!=='case'||!$('#shed-key-ask')||
    ending.active||!propImage(shelterPlate)?.naturalWidth)return;
  if(shelterKeyHit(point,shelterFocusAge()))return $('#shed-key-look');
  const bird=objects().filter(o=>o.kind==='companion_bird');
  if(pointerTarget(bird,point,{padding:4}))return $('#shed-key-ask');
}
function showPerchDetail(){
  if(inventoryOpen||ending.open||engine.state.room!=='islet')return false;
  if(!pages.length)return !!currentPerchPose()?.gaze&&director.getState().currentEvent==='companion_door';
  if(pageIndex===0&&currentPerchPose())return true;
  return perchDetail(engine.state,lastCommand)&&(pageIndex===0||
    pageIndex===pages.length-1&&dialogActions.some(a=>a.id?.startsWith('perch-')));
}
function pointedPerch(point){
  if(pageIndex!==pages.length-1||!showPerchDetail()||currentPerchPose()?.gaze)return;
  const action=perchHit(point,engine.state);
  return action&&$('#perch-'+action);
}
function pointedCase(point){
  if(engine.state.room!=='base_of_tower'||inventoryOpen||desertFlare||ending.active||
    pageIndex!==pages.length-1)return;
  if(viewingCaseLens()){
    const id=caseLensHit(point,caseLens,roadrunnerView(engine.state).rubyOnBox);
    return id && $('#'+id);
  }
  const focus=lastCommand==='examine box'?'box':lastCommand==='examine padlock'?'lock':
    lastCommand==='examine ruby'?'ruby':null;
  if(!focus)return;
  const id=caseHit(point,player.x,focus,{
    gem:roadrunnerView(engine.state).rubyOnBox,
    tool:Boolean($('#case-take-tool')),placeTool:Boolean($('#case-place-tool')),
    replace:Boolean($('#case-replace')),trial:Boolean($('#case-try-item'))
  });
  return id && $('#'+id);
}
function pointedSnapshot(point){
  if(focusedItem!=='snapshot'||lastCommand!=='examine snapshot')return false;
  const photo=propImage(SNAPSHOT_ART);
  return photo && snapshotContains(point,snapshotLayout(photo,wallMapPortrait.matches));
}
function pointedDriver(point){
  return engine.state.room==='tower_outer_road' && driverSideContains(point,wallMapPortrait.matches) &&
    $('#jeep-continue');
}
function pointedWallet(point){
  if(!$('#wallet-fold'))return null;
  const id=walletPart(point,wallMapPortrait.matches,scenes[JEEP_CABIN].cabin.wallet,
    parkedWalletOpen(engine.state),engine.state.itemAt('snapshot')==='wallet');
  return id && $('#'+id);
}
canvas.addEventListener('pointermove',event=>{
  if(pendingTouch?.id===event.pointerId && (pendingTouch.dir||islandAim) &&
    Math.hypot(event.clientX-pendingTouch.x,event.clientY-pendingTouch.y)>10)pendingTouch=null;
  const p=pointerPoint(event),active=started&&!paused&&!chapterMap.isOpen()&&!busy&&(viewingCaseLens()||!director.getState().busy);
  if(active&&islandAim){
    const at=pointOfInterest(event);
    canvas.style.cursor=at?'pointer':'default';
    if(at&&at.id!==islandAim.id){islandAim.id=at.id;updateHud();}
    return;
  }
  const detail=examiningMechanism();
  const grip=detail==='key'?pointedKeyBow(engine.state,p):detail==='cage'&&cageDetailLatch(engine.state,p);
  canvas.style.cursor=active&&(pages.length?(grip||cliffDetailButton(p)||pointedBoard(p)||pointedFixture(p)||pointedMillGlass(p)||pointedBench(p)||pointedCase(p)||pointedBookmark(p)||pointedShelter(p)||pointedTowerGround(p)||pointedPaperDetail(p)||pointedSnapshot(p)||pointedDriver(p)||pointedWallet(p)||(inspectingRing()&&markAt(dialBounds(),p))):pointedObject(p)||pointedExitLabel(p)||pointedOpenPassage(p))?'pointer':'default';
});
function walkToRoad(exit,point,running=false){
  const landing=nearestExitPoint(exit,point);
  walkPath=findPath(navigationScene(),player,landing,{nearest:true});
  walkTarget=null;
  walkExit=walkPath.length?exit.dir:null;
  runToExit=Boolean(walkExit && running && runnableExit(exit));
  if(!walkExit && (['prologue','wabe','tundra'].includes(engine.state.chapter) || isRanchTrail(engine.state.room,exit) || houseExit(engine.state.room,exit)) && exitDistance(exit,player)<exit.radius)
    transition(exit,running);
}

function pointOfInterest(event){
  return pointerTarget(attentionTargets(objects()),pointerPoint(event),{padding:event.pointerType==='touch'?4:1});
}
function finishAttention(target,point=false){
  islandAim=null;stopMovement();
  if(target)return command(attentionInput(target,point));
  updateHud();
}

function activateCanvasPoint(event,heldLabel=null){
  if(ending.open)return;
  if(!started||paused||busy||chapterMap.isOpen()||event.button!==0)return;
  if(islandAim)return finishAttention(pointOfInterest(event),islandAim.point);
  if(pages.length){
    const point=pointerPoint(event);
    if(inspectingRing()){
      const mark=markAt(dialBounds(),point);
      if(mark!==null||dialView.selection){selectMark(mark||0);return;}
    }
    const mechanism=examiningMechanism();
    if(mechanism==='key' && pointedKeyBow(engine.state,point)){$('#barrow-turn').click();return;}
    if(mechanism==='cage' && cageDetailLatch(engine.state,point)){$('#cage-door').click();return;}
    const cliffButton=cliffDetailButton(point);
    if(cliffButton){cliffButton.click();return;}
    const ground=pointedTowerGround(point);
    if(ground){
      closeDialog();
      if(withinReach(player,ground))interactWith(ground);
      else approachPoint(ground,ground);
      return;
    }
    const board=pointedBoard(point);
    if(board){closeDialog();command(board);return;}
    const detailButton=pointedPerch(point)||pointedFixture(point)||pointedMillGlass(point)||pointedBench(point)||pointedCase(point)||pointedBookmark(point)||pointedShelter(point)||pointedDriver(point)||pointedWallet(point);
    if(detailButton){detailButton.click();return;}
    if(pointedSnapshot(point)){command('examine boy in snapshot');return;}
    if(pointedPaperDetail(point)){
      if(engine.state.chapter==='japan' && engine.state.hasFlag('bird_unfolded'))next();
      else command(resolveHeldSelf('paper_bird',engine.state));
      return;
    }
    next();return;
  }
  if(director.getState().busy)return;
  if(canSelectNearby(engine.state) && !$('#quest').hidden)closeQuest();
  if(darkTunnel(engine.state)){
    const point=pointerPoint(event),directions=darkDirections();
    const exit=exits().find(e=>directions.includes(e.dir) && exitDistance(e,point)<13);
    if(exit)command(exit.dir);
    return;
  }
  stopMovement();
  const point=pointerPoint(event),padding=event.pointerType==='touch'?Math.min(10,12*480/canvas.clientWidth):0;
  const pointed=pointedObject(point,padding);
  const target=heldLabel && pointed?.alternate?.id===heldLabel?pointed.alternate:pointed;
  if(engine.state.room===JAPAN_AIR)return;
  if(engine.state.room===JAPAN_BIRD_AIR){
    if(target?.kind==='japan_air_threshold')interactWith(target);
    return;
  }
  if(giantFilmView(engine.state).inDish){
    if(target?.kind==='completion_dish')interactWith(target);
    return;
  }
  if(engine.state.room===JEEP_CABIN || aboard()){
    if(target)interactWith(target);
    return;
  }
  const touchedDoor=['ranch_door_writing','ranch_outside_door','cottage_door','cottage_threshold','coast_button','coast_box'].includes(target?.kind)||target?.id.endsWith(':opening');
  const labelExit=touchedDoor?null:pointedExitLabel(point);
  // A ferry's shore point is for approaching its hull. Clicking the sand walks there.
  const hurry=event.shiftKey || heldLabel==='nw';
  const takingTrack=target?.id==='southern_dirt_road:road' && target.actions[0]?.command==='nw' && !heldItem;
  // The northern way out touches the skyline. Shift or a long press
  // selects the run. A plain tap still examines the mountains.
  const passage=target?pointedOpenPassage(point):pointedGroundExit(point);
  const northRun=(event.shiftKey || heldLabel==='n') && engine.state.room===BLOCKHOUSE && !heldItem && passage?.dir==='n';
  const requestedExit = labelExit || ((!target || northRun) && passage);
  if(requestedExit&&!engine.state.hasFlag('in_pram')){
    const running=event.shiftKey || heldLabel===requestedExit.dir;
    const preview=!running||shortOnRoadTime(engine.state,requestedExit,true);
    const approach=!labelExit && preview && sandApproach(engine.state.room,requestedExit,player,point,
      requestedExit.walkTurns>=20 || isRanchTrail(engine.state.room,requestedExit) ? visibleRouteMarker()?.exit?.dir : undefined);
    if(approach){
      walkTarget=null;walkExit=null;runToExit=false;
      walkPath=findPath(navigationScene(),player,approach,{nearest:true});
    }else walkToRoad(requestedExit,labelExit?player:point,running);
    canvas.focus({preventScroll:true});return;
  }
  if(target&&withinReach(player,target)){interactWith(target,takingTrack && hurry);return;}
  if(engine.state.hasFlag('in_pram')){if(heldItem)useHeldItem();else command('exit pram');return;}
  approachPoint(point,target,takingTrack && hurry);
}
function approachPoint(point,target,run=false){
  const navigation=navigationScene();
  const landing=nearestWalkable(navigation,target||point,{from:player});
  if(!landing)return;
  walkPath=findPath(navigation,player,landing);
  walkExit=null;
  walkTarget=target&&Math.hypot(target.x-landing.x,target.y-landing.y)<target.radius?target:null;
  runToExit=Boolean(walkTarget && run);
  canvas.focus({preventScroll:true});
}
// Wait for release on touch. The first finger of a two-finger pause gesture
// can land directly on a turn-consuming target before touchstart sees the pair.
function touchRunTarget(point){
  const label=pointedExitLabel(point);
  if(label || !['desert','ranch'].includes(engine.state.chapter))return label;
  const target=pointedObject(point,Math.min(10,12*480/canvas.clientWidth));
  if(!heldItem && target?.id==='southern_dirt_road:road' && target.actions[0]?.command==='nw')
    return exits().find(exit=>exit.dir==='nw');
  const road=target?pointedOpenPassage(point):pointedGroundExit(point);
  // The same runnable crossing must cost the same on the sign and on
  // the painted approach. An object on the bank still wins a direct tap.
  if(engine.state.chapter==='ranch')return !target && runnableExit(road) ? road : null;
  if((!target || (!heldItem && engine.state.room===BLOCKHOUSE && road?.dir==='n')) &&
     isRanchTrail(engine.state.room,road))return road;
}
function holdTarget(event){
  const point=pointerPoint(event);
  const room=engine.state.room;
  // Use the same eligibility as Tab and the displayed hold hint. A new
  // scene with a secondary action must not silently turn a hold into a tap.
  if(canSelectNearby(engine.state)&&(!wallTargets[room]||!pointedExitLabel(point))){
    const gesture=pointedObject(point,Math.min(10,12*480/canvas.clientWidth))?.alternate;
    if(gesture)return gesture.id;
  }
  const road=touchRunTarget(point);
  return !road?.locked && runnableExit(road)?road.dir:null;
}
canvas.addEventListener('pointerdown',event=>{
  if(vigil){endVigil();return;}
  if(event.pointerType==='touch'){
    const dir=event.isPrimary && canMovePlayer() ? holdTarget(event) : null;
    pendingTouch=event.isPrimary?{id:event.pointerId,x:event.clientX,y:event.clientY,
      time:event.timeStamp,dir,aim:islandAim?pointOfInterest(event)?.id:null}:null;
  }else activateCanvasPoint(event);
});
canvas.addEventListener('pointerup',event=>{
  if(event.pointerType!=='touch' || pendingTouch?.id!==event.pointerId)return;
  const start=pendingTouch;pendingTouch=null;
  if(islandAim){
    const target=pointOfInterest(event);
    if(start.aim!==target?.id||Math.hypot(event.clientX-start.x,event.clientY-start.y)>10)return;
    return finishAttention(target,event.timeStamp-start.time>=500);
  }
  const end=start.dir && holdTarget(event);
  const held=heldRouteGesture(start,event,end);
  // Don't downgrade an abandoned hold to a turn-consuming tap.
  if(start.dir && (!canMovePlayer() || end!==start.dir ||
    Math.hypot(event.clientX-start.x,event.clientY-start.y)>10))return;
  activateCanvasPoint(event,held);
});
canvas.addEventListener('pointercancel',()=>{pendingTouch=null;});
// The canvas acts on pointerup. A compatibility click at the same pixel can
// otherwise hit the skip button or a choice that appeared under the finger.
canvas.addEventListener('touchend',event=>{
  if(event.cancelable)event.preventDefault();
},{passive:false});

function start() {
  if (started || busy) return;
  if (saveStore.read().save && !window.confirm('开始新的探索会替换当前2D存档。要重新开始吗？')) return;
  started = true;
  sound.setPaused(false);
  sound.unlock().catch(() => {});
  $('#overlay').hidden = true;
  enterOpening();
  updateHud();
  render();
}

function fullscreen() {
  const request = document.fullscreenElement ? document.exitFullscreen() : $('main').requestFullscreen?.();
  request?.catch(() => { $('#fullscreen').textContent = '当前窗口不支持全屏'; });
}

const bindingNames = { up: '向上行走', down: '向下行走', left: '向左行走', right: '向右行走', interact: '互动 / 继续', inventory: '背包', look: '环顾四周', hint: '探索提示', watch:'查看手表',wait:'等候片刻',fullscreen: '切换全屏' };
function paintBindings() {
  $('#binding-list').replaceChildren();
  for (const [action, label] of Object.entries(bindingNames)) {
    const row = document.createElement('div');
    row.className = 'binding-row';
    const name = document.createElement('span');
    name.textContent = label;
    const button = document.createElement('button');
    button.dataset.binding = action;
    button.textContent = captureBinding === action ? '按下新键…' : keyLabel(preferences.bindings[action]);
    button.setAttribute('aria-label', `修改${label}按键`);
    button.classList.toggle('is-capturing', captureBinding === action);
    button.onclick = () => {
      captureBinding = action;
      $('#binding-message').textContent = `正在设置「${label}」：按字母、数字或 F11，Esc 取消。`;
      paintBindings();
      $(`[data-binding="${action}"]`).focus();
    };
    row.append(name, button);
    $('#binding-list').append(row);
  }
  $('.keys').textContent = `${keyLabel(preferences.bindings.inventory)} 背包 · 方向键 / ${['up', 'left', 'down', 'right'].map(key => keyLabel(preferences.bindings[key])).join('')} 行走 · ${keyLabel(preferences.bindings.interact)} 互动 · ${keyLabel(preferences.bindings.watch)} 看表 · ${keyLabel(preferences.bindings.wait)} 等待 · M 地图 · ${keyLabel(preferences.bindings.hint)} 提示 · ${keyLabel(preferences.bindings.look)} 环顾 · Esc 暂停设置 · ${keyLabel(preferences.bindings.fullscreen)} 全屏`;
  canvas.setAttribute('aria-label',`方向键行走，${keyLabel(preferences.bindings.interact)}互动和继续对话，Esc暂停与设置`);
}

function selectTab(tab) {
  sound.playUi('click');
  captureBinding = null;
  for (const button of document.querySelectorAll('[data-tab]')) {
    const selected = button.dataset.tab === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
    $(`#settings-${button.dataset.tab}`).hidden = !selected;
  }
  paintBindings();
}

function setPaused(value) {
  if(value && ending.active)return;
  if (paused === value) return;
  islandAim=null;vigil=null;
  paused = value;
  captureBinding = null;
  stopMovement();
  motion.blend = 0;
  $('#pause-menu').hidden = !paused;
  for(const child of $('.stage').children) if(child !== $('#pause-menu')) child.inert = paused;
  sound.setPaused(paused || !started);
  updateHud();
  if (paused) {
    persistProgress(); paintSaveState();
    selectTab('controls');
    $('#binding-message').textContent = 'Esc 取消改键或关闭菜单。';
    $('#resume').focus();
  } else canvas.focus({ preventScroll: true });
}

function storeSettings() { savePreferences(preferences); }
function applyVideo() {
  canvas.width = LOGICAL_SIZE.width * preferences.video.resolution;
  canvas.height = LOGICAL_SIZE.height * preferences.video.resolution;
  canvas.style.filter = `brightness(${preferences.video.brightness}%)`;
  $('#resolution').value = String(preferences.video.resolution);
  $('#brightness').value = preferences.video.brightness;
  $('#brightness-value').textContent = `${preferences.video.brightness}%`;
  $('#effects').checked = preferences.video.effects;
  render();
}
function applyAudio() {
  sound.configure(preferences.audio);
  $('#audio-enabled').checked = preferences.audio.enabled;
  for (const [id, key] of [['master', 'master'], ['ambience', 'ambience'], ['interface-volume', 'interfaceVolume']]) {
    $(`#${id}`).value = preferences.audio[key];
    $(`#${id}-value`).textContent = `${preferences.audio[key]}%`;
    $(`#${id}`).disabled = !preferences.audio.enabled;
  }
  $('#test-sound').disabled = !preferences.audio.enabled;
  $('#audio-status').textContent = sound.getState().supported === false ? '当前浏览器不支持声音播放。' : preferences.audio.enabled ? '继续探索后可听到轻柔的环境风声。' : '声音已关闭。启用后可调节音量。';
}

function actionKey(key) {
  const bindings = preferences.bindings;
  if([bindings.watch,bindings.wait,bindings.look].includes(key)&&(!started||pages.length||busy||director.getState().busy))return;
  if(climbArrivalText && key!==bindings.interact)return;
  if (key === bindings.interact) interact();
  else if (key === bindings.inventory) inventory();
  else if (key === bindings.look) describe();
  else if (key === bindings.watch) {
    const quickTime=engine.state.chapter==='prologue' || hasLocalWatchControls(engine.state);
    command(quickTime?'time':'examine watch');
  }
  else if (key === bindings.wait) command('wait');
  else if (key === bindings.hint) toggleQuest();
  else if (key === bindings.fullscreen) fullscreen();
}

const normalKey = key => key.length === 1 ? key.toLowerCase() : key;
const arrowKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
function isMovementKey(key) {
  const {up, down, left, right} = preferences.bindings;
  return arrowKeys.includes(key) || [up, down, left, right].includes(key);
}
window.addEventListener('keydown', event => {
  const key = normalKey(event.key);
  if(ending.active){
    if(key===preferences.bindings.fullscreen){
      event.preventDefault();if(!event.repeat)fullscreen();return;
    }
    if(ending.open)ending.key(event,key,preferences.bindings.interact);
    else if(event.target!==$('#next') || !['Enter',' '].includes(key)){
      event.preventDefault();if(key===preferences.bindings.interact && !event.repeat)next();
    }
    return;
  }
  if (paused && captureBinding) {
    event.preventDefault();
    if (key === 'Escape') { captureBinding = null; paintBindings(); $('#binding-message').textContent = '已取消改键。'; return; }
    if (key==='m'||(!/^[a-z0-9]$/.test(key)&&!(key==='F11'&&captureBinding==='fullscreen'))) { $('#binding-message').textContent = '请选择字母或数字；F11仅用于全屏，方向键、M和Esc为固定按键。'; return; }
    const conflict = Object.entries(preferences.bindings).find(([action, value]) => value === key && action !== captureBinding);
    if (conflict) { $('#binding-message').textContent = `${keyLabel(key)} 已用于「${bindingNames[conflict[0]]}」，请选择其他按键。`; return; }
    preferences.bindings[captureBinding] = key;
    captureBinding = null;
    storeSettings(); paintBindings();
    $('#binding-message').textContent = '新键位已保存。';
    return;
  }
  if(vigil&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
    if(key==='m'||key===preferences.bindings.inventory||key===preferences.bindings.fullscreen)endVigil();
    else{
      event.preventDefault();
      if(!event.repeat)endVigil();
      return;
    }
  }
  if(!paused&&pages.length&&key===preferences.bindings.wait&&$('#keep-watch')){
    event.preventDefault();
    if(!event.repeat)beginVigil();
    return;
  }
  if(islandAim&&!event.metaKey&&!event.altKey&&!event.ctrlKey){
    if(isMovementKey(key)||[preferences.bindings.interact,'Tab','Escape'].includes(key)){
      event.preventDefault();
      if(event.repeat)return;
      const targets=attentionTargets(objects());
      const i=targets.findIndex(o=>o.id===islandAim.id);
      if(key==='Escape')return finishAttention();
      if(key===preferences.bindings.interact)return finishAttention(targets[i],islandAim.point);
      if(key==='Tab')islandAim.point=!islandAim.point;
      else{
        const previous=['ArrowLeft','ArrowDown',preferences.bindings.left,preferences.bindings.down].includes(key);
        islandAim.id=targets[(i+targets.length+(previous?-1:1))%targets.length].id;
      }
      updateHud();return;
    }
    if(key==='m'||Object.values(preferences.bindings).includes(key))finishAttention();
  }
  if(inspectingRing()&&!paused&&!chapterMap.isOpen()&&!event.metaKey&&!event.ctrlKey&&!event.altKey){
    const left=key==='ArrowLeft'||key===preferences.bindings.left;
    if(left||key==='ArrowRight'||key===preferences.bindings.right||key==='Escape'){
      event.preventDefault();
      if(event.repeat||busy)return;
      if(key==='Escape'){
        if(dialView.selection)selectMark(0);else closeDialog();
      }else selectMark(stepMark(dialView,left===dialView.flipped?1:-1));
      return;
    }
  }
  if (cryptInspection.open && !paused && !chapterMap.isOpen()) {
    if (key==='Escape') { event.preventDefault(); if(!event.repeat)leaveCrypt(); return; }
    if (key==='m') leaveCrypt();
    else if (!pages.length && key==='Tab') {
      event.preventDefault();
      if (!event.repeat) cryptInspection.tab(event.shiftKey?-1:1);
      return;
    } else if (!pages.length && isMovementKey(key)) {
      event.preventDefault();
      if (!event.repeat) {
        const reverse=['ArrowLeft','ArrowUp',preferences.bindings.left,preferences.bindings.up].includes(key);
        cryptInspection.step(reverse?-1:1);
      }
      return;
    } else if (!pages.length && key===preferences.bindings.interact) {
      event.preventDefault(); if(!event.repeat)interact(); return;
    }
    if (!pages.length && [preferences.bindings.look,preferences.bindings.hint,preferences.bindings.wait,preferences.bindings.watch].includes(key)) return;
  }
  if ((key === 'm' && !paused && started && !busy) || (key === 'Escape' && chapterMap.isOpen())) {
    event.preventDefault();if(event.repeat)return;
    if(chapterMap.isOpen())chapterMap.close('key');else{stopMovement();sound.setPaused(true);chapterMap.open({state:engine.state,rooms:engine.rooms,scenes});}return;
  }
  if(chapterMap.isOpen())return;
  if (key === 'Escape') {
    event.preventDefault();
    if(!paused && (inventoryOpen || !$('#quest').hidden)){
      if(!event.repeat)back();
      return;
    }
    if (!event.repeat) setPaused(!paused);
    return;
  }
  if (key===preferences.bindings.fullscreen&&!captureBinding){event.preventDefault();if(!event.repeat)fullscreen();return;}
  if (paused) {
    if (key === 'Tab') {
      const focusable = [...$('#pause-menu').querySelectorAll('button:not(:disabled),input:not(:disabled),select')].filter(element => element.getClientRects().length);
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && (document.activeElement === first || !$('#pause-menu').contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    return;
  }
  if(inventoryOpen && key==='x' && !Object.values(preferences.bindings).includes(key)){
    event.preventDefault();
    if(!event.repeat){closeDialog();stow();}
    return;
  }
  if(inventoryOpen && arrowKeys.includes(key)){
    event.preventDefault();
    const buttons=[...$('#choices').querySelectorAll('button:not(:disabled)')];
    const i=buttons.indexOf(document.activeElement);
    const delta=key==='ArrowUp'||key==='ArrowLeft'?-1:1;
    buttons[(i+delta+buttons.length)%buttons.length]?.focus();
    return;
  }
  if(started && !busy && !pages.length && !director.getState().busy && $('#quest').hidden &&
      !event.metaKey && !event.ctrlKey && !event.altKey){
    if(key==='g' && canSetDown() && !Object.values(preferences.bindings).includes(key)){
      event.preventDefault();if(!event.repeat)dropCarriedItem(heldItem);return;
    }
    if(key==='x' && heldItem && !Object.values(preferences.bindings).includes(key)){
      event.preventDefault();if(!event.repeat)stow();return;
    }
    if(key==='Tab'&&aboard()&&woodShadow(engine.state)){
      event.preventDefault();
      const seats=['oarsman','shadow','ferry'];
      boatSelection=seats[(seats.indexOf(boatSelection)+(event.shiftKey?2:1))%3];
      updateHud();return;
    }
    if(key==='Tab' && canSelectNearby(engine.state) && !engine.state.hasFlag('in_pram')){
      const choice=cycleGardenTarget(objects(),player,nearby()?.id,event.shiftKey?-1:1);
      if(choice){
        event.preventDefault();stopMovement();gardenFocus=choice.id;faceObject(choice);
        clearResponse();updateHud();return;
      }
    }
  }
  if(pages.length&&(paperAim||dialogSource===descentQuestion||engine.shedQuestion)&&pageIndex===pages.length-1&&arrowKeys.includes(key)){
    event.preventDefault();
    const accept=paperAim?'#east-throw':engine.shedQuestion?'#shed-continue':'#tower-descend-now';
    if(!event.repeat)$(key==='ArrowLeft'||key==='ArrowUp'?accept:'#next').focus();
    return;
  }
  if(pages.length && event.target.id==='leaf-gather' && (key==='ArrowLeft'||key==='ArrowRight')){
    const choice=boardStep(visibleBoards(),event.target.dataset.item,key==='ArrowRight'?1:-1);
    if(choice){
      event.preventDefault();
      if(!event.repeat){
        event.target.dataset.item=choice.id;
        event.target.textContent=confirmLabel(choice.label);
      }
      return;
    }
  }
  if(pages.length && !inventoryOpen && arrowKeys.includes(key) && ($('#follow-shade') || $('#keep-watch') || $('#jeep-continue') || $('#travel-pack') || $('#choices [id^="wallet-"]') || $('#choices [id^="leaf-"],#choices [id^="fixture-"],#choices [id^="east-"],#choices [id^="perch-"]'))){
    event.preventDefault();
    if(!event.repeat){
      const buttons=[...$('#choices').querySelectorAll('button:not(:disabled)'),$('#next')];
      const i=buttons.indexOf(document.activeElement);
      const backward=key==='ArrowLeft'||key==='ArrowUp';
      buttons[i<0?(backward?buttons.length-1:0):(i+(backward?-1:1)+buttons.length)%buttons.length].focus();
    }
    return;
  }
  if(pages.length && key===preferences.bindings.interact && event.target.matches('#choices button')){
    event.preventDefault();
    if(!event.repeat && !busy)event.target.click();
    return;
  }
  if (event.target.closest('button') && ['Enter', ' '].includes(key)) return;
  if (arrowKeys.includes(key) || key === ' ') event.preventDefault();
  // Held keys already have an entry. A repeat must never restore one cleared
  // by a room change, dialogue, map, pause or loss of focus.
  if (event.repeat) return;
  if (key==='Shift' && canMovePlayer()) { keys.add(key); return; }
  if (isMovementKey(key)) {
    if(canSelectNearby(engine.state) && !$('#quest').hidden)closeQuest();
    if(engine.state.room===JEEP_CABIN && !busy && !pages.length && !director.getState().busy && $('#quest').hidden){
      const backward=['ArrowLeft','ArrowUp',preferences.bindings.left,preferences.bindings.up].includes(key);
      cabinSelection=cabinFocus(objects(),cabinSelection,backward?-1:1)?.id;
      updateHud();return;
    }
    if(aboard()&&!pages.length&&!busy&&$('#quest').hidden){
      const skyward=['ArrowUp',preferences.bindings.up].includes(key);
      boatSelection=skyward&&woodShadow(engine.state)?'shadow':
        ['ArrowLeft','ArrowDown',preferences.bindings.left,preferences.bindings.down].includes(key)?'ferry':'oarsman';
      updateHud();
      return;
    }
    if(canMovePlayer() && darkTunnel(engine.state)){
      if([preferences.bindings.right,'ArrowRight'].includes(key))command('e');
      if([preferences.bindings.left,'ArrowLeft'].includes(key) && darkDirections().includes('w'))command('w');
      return;
    }
    if (canMovePlayer() && darkArbor()) {
      if ([preferences.bindings.up,'ArrowUp'].includes(key)) command('n');
      if ([preferences.bindings.down,'ArrowDown'].includes(key)) command('s');
      return;
    }
    if (canMovePlayer()) {
      // A room change clears movement, including Shift. Sample the physical
      // modifier on a fresh direction press without reviving held directions.
      if (event.shiftKey) keys.add('Shift');
      else keys.delete('Shift');
      keys.add(key);
    }
    return;
  }
  actionKey(key);
});
canvas.addEventListener('contextmenu',event=>{
  event.preventDefault();
  if(event.pointerType==='touch'||pendingTouch||!started||chapterMap.isOpen())return;
  if(islandAim)finishAttention();else setPaused(true);
});
$('.stage').addEventListener('touchstart',event=>{if(event.touches.length===2){pendingTouch=null;event.preventDefault();if(chapterMap.isOpen())chapterMap.close('gesture');else setPaused(!paused);}}, {passive:false});
window.addEventListener('keyup', event => keys.delete(normalKey(event.key)));
window.addEventListener('blur',()=>{endVigil();stopMovement();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)endVigil();});
$('#start').onclick = start;
$('#held-item').onclick = useHeldItem;
$('#put-down').onclick=()=>{
  if(!busy && !paused && !pages.length && $('#quest').hidden && canSetDown())dropCarriedItem(heldItem);
};
$('#clear-hand').onclick = stow;
$('#arbor-dark-routes').onclick = event => {
  const dir=event.target.closest('button')?.dataset.dir;
  if (canMovePlayer() && darkDirections().includes(dir)) command(dir);
};
$('#continue-save').onclick = loadSavedProgress;
$('#load-save').onclick = loadSavedProgress;
function retryPortal(){
  const retry=encounterDeparture||bankDeparture;
  if(retry && !busy){
    if(window.confirm(localRetryLabel()+'？此后的探索进度将被替换。'))
      restoreProgress(portalDeparture?{...retry,portalDeparture}:retry);
    return;
  }
  if(portalDeparture&&!busy&&window.confirm('回到穿过白门之前？穿门后的进度将被替换。'))
    restoreProgress(portalDeparture);
}
$('#return-to-portal').onclick=retryPortal;
$('#return-to-garden').onclick = () => {
  if (gardenDeparture && !busy && window.confirm('回到兰开斯特小路上车前？之后的探索进度将被替换。'))
    restoreProgress(gardenDeparture);
};
$('#return-to-ferry-shore').onclick = () => {
  if (ferryDeparture && !$('#return-to-ferry-shore').hidden) restoreProgress(ferryDeparture);
};
$('#save-now').onclick = () => { engine.recordTomeInput('save'); const result=persistProgress(); paintSaveState(); if(result.ok) $('#save-message').textContent='已保存当前探索进度。'; };
$('#export-save').onclick = () => {
  const result=saveStore.export();
  if(!result.ok){$('#save-message').textContent='导出失败：'+result.error;return;}
  const url=URL.createObjectURL(new Blob([result.text],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='trinity-hd2d-save.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('#import-save').onclick = () => $('#save-file').click();
$('#save-file').onchange = async event => {
  const file=event.target.files?.[0];if(!file)return;
  try {
    if(file.size>1024*1024){$('#save-message').textContent='这份存档过大，无法读取。';return;}
    await restoreProgress(await file.text());
  } catch { $('#save-message').textContent='无法读取这份存档文件。'; }
  finally { event.target.value=''; }
};
window.addEventListener('pagehide',persistProgress);
$('#next').onclick = next;
$('#restart').onclick = () => { if(!started || window.confirm('重新开始会替换当前2D存档。要重新开始吗？')) reset(); };
$('#close-quest').onclick = () => { closeQuest(); updateHud(); canvas.focus({ preventScroll: true }); };
$('#surface-water').onclick=()=>{
  if(engine.state.room==='underwater' && !reservoirBottomLit(engine.state))interact();
};
$('#skip-event').onclick = () => {
  if(engine.state.room==='islet'){islandMotion=null;paperCast=null;perchBeat=null;}
  director.skip();
  if(climbArrivalText)update(0);
  updateHud();render();
};
$('#resume').onclick = () => setPaused(false);
$('#fullscreen').onclick = fullscreen;
$('#start-fullscreen').onclick = () => {fullscreen();start();};
for(const [id,input] of [['menu-time','time'],['menu-wait','wait']]){
  document.getElementById(id).onclick=()=>{setPaused(false);command(input);};
}
$('#menu-map').onclick = () => {setPaused(false);stopMovement();sound.setPaused(true);chapterMap.open({state:engine.state,rooms:engine.rooms,scenes});};
$('#menu-bag').onclick = () => { setPaused(false); inventory(); };
$('#menu-look').onclick = () => { setPaused(false); describe(); };
$('#menu-help').onclick = () => { setPaused(false); toggleQuest(); };
$('#replay-umbrella').onclick = () => {setPaused(false);closeDialog();stopMovement();director.replayUmbrella(gameSnapshot());updateHud();render();};
$('#reset-bindings').onclick = () => { preferences.bindings = { ...DEFAULT_BINDINGS }; captureBinding = null; storeSettings(); paintBindings(); $('#binding-message').textContent = '已恢复默认键位。'; };
for (const button of document.querySelectorAll('[data-tab]')) {
  button.onclick = () => selectTab(button.dataset.tab);
  button.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...document.querySelectorAll('[data-tab]')];
    const index = (tabs.indexOf(button) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    selectTab(tabs[index].dataset.tab); tabs[index].focus();
  };
}
$('#resolution').onchange = event => { preferences.video.resolution = Number(event.target.value); storeSettings(); applyVideo(); };
$('#brightness').oninput = event => { preferences.video.brightness = Number(event.target.value); storeSettings(); applyVideo(); };
$('#effects').onchange = event => { preferences.video.effects = event.target.checked; storeSettings(); applyVideo(); };
$('#audio-enabled').onchange = async event => {
  preferences.audio.enabled = event.target.checked; storeSettings(); applyAudio();
  if (preferences.audio.enabled) { await sound.unlock(); sound.playUi(); applyAudio(); }
};
for (const [id, key] of [['master', 'master'], ['ambience', 'ambience'], ['interface-volume', 'interfaceVolume']]) {
  $(`#${id}`).oninput = event => { preferences.audio[key] = Number(event.target.value); storeSettings(); applyAudio(); };
}
$('#test-sound').onclick = async () => { await sound.unlock(); sound.playUi(); };
document.addEventListener('pointerdown', () => { if (preferences.audio.enabled) sound.unlock().catch(() => {}); }, { passive: true });
document.addEventListener('fullscreenchange', () => { $('#fullscreen').textContent = document.fullscreenElement ? '退出全屏' : '进入全屏'; });
$('#language').onclick = () => {
  language = language === 'cn' ? 'en' : language === 'en' ? 'both' : 'cn';
  $('#language').textContent = { cn: '中文', en: '英文', both: '双语' }[language];
  if (pages.length && !inventoryOpen) show(dialogSource, dialogActions,dialView);
};
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown = event => {
    if (!canMovePlayer()) return;
    event.preventDefault(); button.setPointerCapture(event.pointerId); keys.add(button.dataset.key);
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => keys.delete(button.dataset.key);
}

window.render_game_to_text = () => JSON.stringify({
  cottageWallMap:{studied:engine.state.hasFlag('cottage_wall_map_studied'),
    detail:focusedItem==='cottage-wall-map' && pages.length>0 && !paused && !chapterMap.isOpen()},
  craterMetal:craterMetalView(engine.state),
  craterSteam:engine.state.room==='crater' && preferences.video.effects && clock-metalCoolingTime<METAL_COOLING_SECONDS,
  orbit:orbitView(engine.state),giantFilm:giantFilmView(engine.state),
  wand:engine.state.room==='promontory'?wandBeat(engine.state,preferences.video.effects?clock:0):null,
  chasmBridge:chasmBridgeView(engine.state),mesaDoor:mesaDoorView(engine.state),
  pacificWatch:pacificWatchView(engine.state),pacificCoast:pacificCoastView(engine.state),pacificTide:pacificTideView(engine.state),coconut:coconutView(engine.state),
  skinkGrip:gripMoment && (gripMoment.kind==='hold'?pages.length>0:clock-gripMoment.time<SKINK_POCKET_SECONDS)?gripMoment.kind:null,
  skinkCapture:skinkCaptureView(engine.state),skink:skinkView(engine.state),skinkMotion:tunnelMoment && !darkTunnel(engine.state)
    && (tunnelMoment.capture?capturePose(tunnelMoment.kind,skinkAge(),player):skinkPose(tunnelMoment.kind,skinkAge()))?
    {kind:tunnelMoment.kind,active:true,phase:tunnelMoment.time===null?'sighting':'flight',
      age:skinkAge()}:null,
  tunnelLights:engine.state.room.startsWith('underground_')?tunnelEmitters(engine.state,player,objects()):[],
  hiveOpening:hiveOpeningView(engine.state),northBogTrap:northBogTrapView(engine.state),
  orbitReturn:orbitReturnView(engine.state),
  cottageDoors:cottageDoorView(engine.state),tundraDoor:tundraDoorView(engine.state),
  cottageMilk:cottageMilkView(engine.state),gardenGarlic:garlicView(engine.state),
  cauldronSteam:engine.state.room==='cottage' && preferences.video.effects && clock-cauldronPourTime<1.15?'surge':'idle',
  gardenLemming:currentGardenLemming(),
  cageSkinkExit:preferences.video.effects?cageSkinkPose(engine.state.room,clock):null,
  cottageCage:cageView(engine.state),cottageTome:tomeView(engine.state),
  cageFlight:preferences.video.effects?cageFlightView(engine.state.room,clock):null,
  icicle:icicleView(engine.state),
  barrow:engine.state.room==='barrow'?barrowView(engine.state):null,
  ending:ending.snapshot(),
  arborLight: engine.state.room==='top_of_arbor' ? arborLight(engine.state) : null,
  art: artStatus(), backgrounds:requestedSceneArt(), isletSprites:isletArtStatus(), tundraSprites:tundraArtStatus(), pacificSprites:pacificArtStatus(), pacific:engine.state.chapter==='pacific'?pacificControlState(engine.state):null, completionSprites:completionArtStatus(), completionBoy:engine.state.room==='promontory'?completionBoyMotion(wandBeat(engine.state,preferences.video.effects?clock:0).pose):null, arborOrbitSprites:arborOrbitArtStatus(), sprites: spriteArtStatus(), noticeArt:noticeArtStatus(), heroArt:heroArtStatus(), wabeSprites:wabeArtStatus(), japanSprites:japanArtStatus(), cliffSprites:cliffArtStatus(), undergroundSprites:undergroundArtStatus(), map: chapterMap.getState(), mode: ending.open ? 'ending' : chapterMap.isOpen() ? 'map' : paused ? 'paused' : !started ? 'title' : pages.length ? 'dialogue' : !$('#quest').hidden ? 'hint' : cryptInspection.open ? 'inspect' : 'exploring',
  cryptInspection:cryptInspection.open?{selected:cryptInspection.selected()}:null,
  closet:['closet','assembly_room'].includes(engine.state.room)?closetView(engine.state):null,
  roadrunner:['desert','ranch','islet'].includes(engine.state.chapter)?roadrunnerView(engine.state):null,
  isletDoor:engine.state.room==='islet'?isletDoorView(engine.state):null,
  perch:engine.state.room==='islet'?{aim:islandAim,visible:Boolean(showPerchDetail()),pose:currentPerchPose()??null}:null,
  keepingWatch:!!vigil,horizon:riverSkyFrame()??null,sun:solarPosition(engine.state)??null,
  shoalLight:engine.state.room==='sand_bar'?sandbarFrame(engine.state,preferences.video.effects?shoalMotion:null,clock):null,
  islandLight:gateFrame(engine.state,preferences.video.effects?islandMotion:null,clock),
  dialShadow:engine.state.room==='vertex'?vertexShadowView(engine.state):null,
  shackPaper:currentPaper()&&{...currentPaper(),aimed:Boolean(paperAim)},
  shackDoor:engine.state.room==='shack'?{open:shackDoorOpen(engine.state),closing:currentSlam()?.closed??null}:null,
  ferry:['the_river','sand_bar'].includes(engine.state.room)?{...ferryView(engine.state),selection:aboard()?boatSelection:null}:null,
  coordinateSystem: 'origin top-left; x right, y down; 480x288', room: engine.state.room,
  player: { x: Math.round(player.x), y: Math.round(player.y), facing: player.face, phase: player.walk, animation: animationState() },
  removedPresence:[...new Set(removedPresence)], objects: ending.open?[]:objects(), obstacles: ending.open?[]:obstacles(), exits: ending.open?[]:exits(), routeMarker:ending.open?null:visibleRouteMarker(), boundaries:sceneBoundaries(engine.state.room,engine.state,engine.rooms), narrative: director.getState(), nearby: ending.open?null:nearby()?.label,
  flags: [...engine.state.flags], turns: engine.state.turns, chapter: engine.state.chapter, dead:engine.state.dead,processing:busy,
  storyClock:prologueClock(engine.state),
  desertClock:desertClockView(engine.state),desertFlare:desertFlare?.stage||0,
  desertFlareDrawn:desertFlare?.start!=null,
  desertFlareFrame:desertFlare?.frame??null,
  towerHeadlightsDrawn:headlights?.start!=null,
  shackBulb:engine.state.room==='shack'?(({on,swinging,pulling})=>({on,swinging,pulling}))(currentBulb(engine.state)):null,
  towerWatch:towerWatch(engine.state)&&{...towerWatch(engine.state),departing:towerMoment?.cue==='jeep'},
  inventory: engine.state.inventoryList().map(item => item.id), heldItem, lastCommand, discovery:discovery.snapshot(), observed:[...observedObjects], navigation:{path:walkPath,target:walkTarget?.id??null,exit:walkExit,arrival:lastArrival}, score: engine.state.score, sundialSymbol:engine.state.sundialSymbol, flipped:engine.state.flipped,
  controls: { ...preferences.bindings, pause: 'Escape' },
  settings: { video: { ...preferences.video }, audio: sound.getState(), captureBinding },
  hint: !$('#quest').hidden ? $('#objective').textContent : null,
  dialInspection: inspectingRing()?{...dialView,box:dialBounds()}:null,
  dialogue: pages.length ? { text: $('#text').textContent, page: pageIndex + 1, total: pages.length, actions: desertFlare?[]:dialogActions.map(action => action.label) } : null,
});
window.advanceTime = ms => {
  const count = Math.max(1, Math.ceil(ms / (1000 / 60)));
  for (let step = 0; step < count; step++) update(ms / count / 1000);
  render();
};
let previous = performance.now();
function frame(now) {
  update(Math.min((now - previous) / 1000, 0.04)); previous = now; render(); requestAnimationFrame(frame);
}
reset();
paintBindings();
applyVideo();
applyAudio();
requestAnimationFrame(frame);
