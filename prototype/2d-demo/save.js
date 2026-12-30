import { SAVE_VERSION as ENGINE_SAVE_VERSION } from '../js/engine.js';
import { TIMERS as PROLOGUE_TIMERS,restorePrologueTime } from '../js/data/prologue.js';
import { TIMERS as PACIFIC_TIMERS } from '../js/data/pacific.js';
import {canRewindEncounter} from './ranch-encounter.js';
import {recoverAlley} from './arbor-tracks.js';
import {recoverStairFork} from './cliff-route-layout.js';
import {canRewindBank} from './reservoir-return.js';
import {isletDoorView} from './islet-shadow.js';
import { SCENES, LOGICAL_SIZE } from './scene-manifest.js';
import { findPath, isBlocked as worldIsBlocked } from './world.js';

// This key is intentionally unrelated to the text game's trinity-relit:save:v1.
export const VISUAL_SAVE_VERSION = 1;
export const VISUAL_SAVE_KEY = `trinity-relit:hd2d:save:v${VISUAL_SAVE_VERSION}`;
const SUPPORTED_TIMERS = new Set([...Object.keys(PROLOGUE_TIMERS),...Object.keys(PACIFIC_TIMERS)]);
const FACES = new Set(['up', 'down', 'left', 'right']);
const own = (value, key) => Object.hasOwn(value, key);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const text = value => typeof value === 'string' && value.length > 0;
const list = value => Array.isArray(value) && value.every(text);
const numericMap = value => map(value, Number.isSafeInteger);
function map(value, valid) {
  return record(value) && Object.entries(value).every(([key, entry]) =>
    !['__proto__', 'constructor', 'prototype'].includes(key) && valid(entry));
}
function fail(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}
function validateEngineEnvelope(save, scenes) {
  if (!record(save) || save.version !== ENGINE_SAVE_VERSION || !record(save.state)) {
    fail('ENGINE_FORMAT', '游戏状态格式或版本不兼容。');
  }
  const state = save.state;
  if (!text(state.room) || !own(scenes, state.room)) fail('ROOM_UNSUPPORTED', '该存档的房间尚未制作二维场景。');
  if (!text(state.chapter) || state.chapter !== scenes[state.room].chapter) fail('CHAPTER_MISMATCH', '存档章节与房间不一致。');
  const checks = {
    itemLoc: value => map(value, text), flags: list, visited: list, counters: numericMap,
    score: Number.isFinite, maxScore: value => Number.isFinite(value) && value > 0,
    turns: value => Number.isSafeInteger(value) && value >= 0,
    flipped: value => typeof value === 'boolean', leverPulled: value => typeof value === 'boolean',
    dead: value => typeof value === 'boolean',
    sundialSymbol: value => Number.isSafeInteger(value) && value >= 1 && value <= 7,
    timer: value => value === null || (record(value) && text(value.id) && Number.isSafeInteger(value.remaining)),
  };
  for (const [key, valid] of Object.entries(checks)) {
    if (own(state, key) && !valid(state[key])) fail('ENGINE_FIELD', `游戏状态字段「${key}」格式错误。`);
  }
  const chapters = new Set(Object.values(scenes).map(scene => scene.chapter));
  for (const flag of state.flags || []) {
    const chapter = /^chapter_(.+)_entered$/.exec(flag)?.[1];
    if (chapter && !chapters.has(chapter)) fail('CHAPTER_UNSUPPORTED', '该存档包含尚未开放的二维章节。');
  }
  if (state.timer && !SUPPORTED_TIMERS.has(state.timer.id)) fail('TIMER_UNSUPPORTED', '该存档的计时器无法在当前二维版本中恢复。');
  if (state.dead) fail('DEAD_STATE', '死亡状态不能作为继续冒险的存档。');
}
function rawPacket(input) {
  if (typeof input !== 'string') return input;
  try { return JSON.parse(input); }
  catch { fail('JSON', '文件不是有效的存档格式。'); }
}
function clearSegment(scene, from, to, blocked) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(distance / 2));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (blocked(scene, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)) return false;
  }
  return true;
}
function reachableWithCustomCollision(scene, point, blocked) {
  const start = { x: scene.spawn[0], y: scene.spawn[1] };
  if (clearSegment(scene, start, point, blocked)) return true;
  // The optional collision override may describe geometry outside the scene mesh.
  const stride = 8, queue = [start], visited = new Set([`${start.x},${start.y}`]);
  for (let index = 0; index < queue.length; index++) {
    const node = queue[index];
    if (Math.hypot(node.x - point.x, node.y - point.y) <= stride * 1.5
      && clearSegment(scene, node, point, blocked)) return true;
    for (const [dx, dy] of [[stride, 0], [-stride, 0], [0, stride], [0, -stride]]) {
      const next = { x: node.x + dx, y: node.y + dy }, key = `${next.x},${next.y}`;
      if (visited.has(key) || next.x < 12 || next.x > LOGICAL_SIZE.width - 12
        || next.y < 12 || next.y > LOGICAL_SIZE.height - 12) continue;
      visited.add(key);
      if (clearSegment(scene, node, next, blocked)) queue.push(next);
    }
  }
  return false;
}
const PAPER_CRAFT_ID = 'round_pond:paper-craft';
const stableObjectId = value => typeof value === 'string'
  && /^[a-z][a-z0-9_-]*(?::[a-z0-9_-]+)+$/i.test(value);
function knowledgeLists(value, validId) {
  return Array.isArray(value) && value.every(validId) && new Set(value).size === value.length;
}
function normalizeKnowledge(value) {
  if (value === undefined) return { observed: [], paper: { observed: [], identified: [] } };
  const knownKeys = (object, keys) => record(object)
    && Object.keys(object).every(key => keys.includes(key));
  if (!knownKeys(value, ['observed', 'paper']) || !knowledgeLists(value.observed, stableObjectId)
    || !knownKeys(value.paper, ['observed', 'identified'])
    || !knowledgeLists(value.paper.observed, id => id === PAPER_CRAFT_ID)
    || !knowledgeLists(value.paper.identified, id => id === PAPER_CRAFT_ID)
    || value.paper.identified.some(id => !value.paper.observed.includes(id))) {
    fail('VISUAL_KNOWLEDGE', '存档中的观察与辨认记录格式错误。');
  }
  return { observed: [...value.observed], paper: {
    observed: [...value.paper.observed], identified: [...value.paper.identified],
  } };
}

function visualPosition(visual, scene, blocked) {
  if (!Array.isArray(scene.spawn) || !Number.isFinite(scene.spawn[0]) || !Number.isFinite(scene.spawn[1])
    || blocked(scene, scene.spawn[0], scene.spawn[1])) fail('SCENE_SPAWN', '当前场景缺少可用的出生点。');
  const valid = Number.isFinite(visual.x) && Number.isFinite(visual.y)
    && (blocked === worldIsBlocked
      ? findPath(scene, scene.spawn, visual).length > 0
      : !blocked(scene, visual.x, visual.y) && reachableWithCustomCollision(scene, visual, blocked));
  const recovery = !valid && blocked === worldIsBlocked && (recoverStairFork(visual) || recoverAlley(visual));
  const fallback = recovery && findPath(scene, scene.spawn, recovery).length ? recovery : scene.spawn;
  const normalized = {
    room: visual.room,
    x: valid ? visual.x : fallback[0], y: valid ? visual.y : fallback[1],
    face: FACES.has(visual.face) ? visual.face : 'down',
  };
  return { visual: normalized, repositioned: !valid };
}
function prepareRoomSave(packet, { scenes = SCENES, isBlocked = worldIsBlocked } = {}) {
  if (!record(packet) || packet.version !== VISUAL_SAVE_VERSION
    || !record(packet.engine) || !record(packet.visual)) fail('VISUAL_FORMAT', '这不是兼容的二维游戏存档。');
  validateEngineEnvelope(packet.engine, scenes);
  if (packet.visual.room !== packet.engine.state.room) fail('VISUAL_ROOM_MISMATCH', '角色位置与存档房间不一致。');
  const knowledge = normalizeKnowledge(packet.visual.knowledge);
  const position = visualPosition(packet.visual, scenes[packet.visual.room], isBlocked);
  position.visual.knowledge = knowledge;
  // Copy only the supported package fields. Imported objects cannot alias the
  // running state or carry the text entry point's unrelated presentation state.
  let engine;
  try { engine = JSON.parse(JSON.stringify(packet.engine)); }
  catch { fail('ENGINE_FORMAT', '游戏状态无法序列化。'); }
  return { save: { version: VISUAL_SAVE_VERSION, engine, visual: position.visual }, repositioned: position.repositioned };
}

export function canRevisitGarden(state) {
  const has = id => state.hasFlag?.(id) ?? state.flags?.includes(id);
  return (state.room === 'lancaster_walk' && has('in_pram'))
    || ['long_water','wading'].includes(state.room)
    || (state.chapter === 'wabe' && ['the_wabe','long_water'].includes(state.itemLoc?.gnomon));
}

// Check the exact arrival when crossing. Later saves can be anywhere in
// the same chapter, but must retain the matching entry flag.
const portalRoutes=Object.freeze({
  islet:{chapter:'desert',arrival:'shack',flag:'islet_done',spent:'islet_done'},
  moor:{chapter:'japan',arrival:'japan_thin_air',flag:'japan_air_entered'},
  waterfall:{chapter:'orbit',arrival:'orbit_space',flag:'orbit_free_arrival'},
  ossuary:{chapter:'underground',arrival:'underground_3',flag:'underground_projected_entry'},
  herb_garden:{chapter:'tundra',arrival:'platform',flag:'tundra_platform_entry',spent:'herb_door_spent'},
});
export function portalRoute(origin){
  if(origin.room==='islet'){
    const has=id=>origin.flags?.includes?.(id) || origin.flags?.has?.(id);
    return origin.chapter==='islet' && has('river_ferry_crossed') && !has('legacy_islet_crater') &&
      !has('islet_done') ? portalRoutes.islet : null;
  }
  return origin.chapter==='wabe' && Object.hasOwn(portalRoutes,origin.room)?portalRoutes[origin.room]:null;
}

function prepare(input, options) {
  const packet = rawPacket(input);
  const result = prepareRoomSave(packet, options);
  if(packet.encounterDeparture!=null){
    const departure=prepareRoomSave(packet.encounterDeparture,options).save;
    if(packet.bankDeparture!=null || (packet.portalDeparture!=null && departure.engine.state.chapter!=='desert') ||
       !canRewindEncounter(departure.engine.state,result.save.engine.state))
      fail('ENCOUNTER_DEPARTURE','存档中的来路与这次遭遇不符。');
    result.save.encounterDeparture=departure;
  }
  if(packet.bankDeparture!=null){
    const departure=prepareRoomSave(packet.bankDeparture,options).save;
    if(packet.portalDeparture!=null || !canRewindBank(departure.engine.state,result.save.engine.state))
      fail('BANK_DEPARTURE','存档中的岸边位置与本次行程不符。');
    result.save.bankDeparture=departure;
  }
  // A door retry must restore the complete earlier state, including supply,
  // film age and the stopped dial. Keep no nested checkpoints.
  if(packet.portalDeparture!=null){
    const departure=prepareRoomSave(packet.portalDeparture,options).save;
    const origin=departure.engine.state,current=result.save.engine.state;
    const route=portalRoute(origin);
    if(!route||route.chapter!==current.chapter||!current.flags.includes(route.flag)||
        origin.turns>current.turns||origin.flags.includes(route.spent||origin.room+'_door_spent') ||
        (origin.room==='islet' && (!isletDoorView(origin).aligned || !current.flags.includes('river_ferry_crossed'))) ||
        (origin.room==='herb_garden' && origin.flags.includes('tundra_legacy_ground')))
      fail('PORTAL_DEPARTURE','存档中的白门与本次行程不符。');
    // The crossroads retry and the island crossing are siblings. The older
    // crossing must still be valid after rewinding the encounter.
    const earlier=result.save.encounterDeparture?.engine.state;
    if(earlier && (origin.room!=='islet' || origin.turns>earlier.turns ||
      !earlier.flags.includes(route.flag) || !earlier.flags.includes('river_ferry_crossed')))
      fail('PORTAL_DEPARTURE','存档中的白门与遭遇前的进度不符。');
    result.save.portalDeparture=departure;
  }
  // One flat snapshot, taken before boarding. Never nest prior crossings.
  if (packet.gardenDeparture != null) {
    const departure = prepareRoomSave(packet.gardenDeparture, options).save;
    const origin = departure.engine.state, current = result.save.engine.state;
    if (origin.room !== 'lancaster_walk' || origin.flags?.includes('in_pram')
        || origin.flags?.includes('pram_broken') || origin.turns > current.turns
        || !canRevisitGarden(current)) {
      fail('GARDEN_DEPARTURE', '存档中的上车前位置与这次行程不符。');
    }
    result.save.gardenDeparture = departure;
  }
  if (packet.ferryDeparture == null) return result;
  // The return point belongs to this crossing and travels with its exported
  // save. A fresh game or an unrelated import cannot inherit another fare.
  const departure = prepareRoomSave(packet.ferryDeparture, options).save;
  const origin = departure.engine.state, current = result.save.engine.state;
  if (origin.room !== 'the_river' || origin.flags?.includes('river_ferry_onboard')
      || origin.flags?.includes('river_ferry_crossed') || origin.turns > current.turns
      || !['the_river','sand_bar','islet'].includes(current.room)) {
    fail('FERRY_DEPARTURE', '存档中的登船前位置与这次渡程不符。');
  }
  result.save.ferryDeparture = departure;
  return result;
}

export function makeVisualSave(engineOrSave, visual, options = {}) {
  const engineSave = typeof engineOrSave?.serialize === 'function' ? engineOrSave.serialize() : engineOrSave;
  if (engineSave?.state?.dead === true) return null;
  return prepare({ version: VISUAL_SAVE_VERSION, engine: engineSave, visual }, options).save;
}
export function parseVisualSave(input, options = {}) {
  return prepare(input, options).save;
}
export function exportVisualSave(input, options = {}) {
  return JSON.stringify(parseVisualSave(input, options), null, 2);
}
export async function restoreVisualSave(engine, input, options = {}) {
  const prepared = prepare(input, options);
  if (typeof engine?.deserialize !== 'function') fail('ENGINE_API', '游戏暂时无法恢复存档。');
  // Existing engine preflight validates lazy chapter/timer registration without
  // replacing active progress. deserialize is itself atomic and never onEnters.
  if (typeof engine.validateSave === 'function') await engine.validateSave(prepared.save.engine);
  if (options.prepareRoom) await options.prepareRoom(prepared.save.visual.room, prepared.save.engine.state);
  await engine.deserialize(prepared.save.engine, {observed: prepared.save.visual.knowledge.observed});
  restorePrologueTime(engine.state);
  const old=prepared.save.engine.state;
  if(!old.flags?.includes('tundra_lemming_rules') && old.itemLoc?.lemming==='cliff_edge' &&
      prepared.save.visual.knowledge?.observed?.includes('cliff_edge:fissure'))
    engine.state.setFlag('tundra_lemming_identified');
  return { ...prepared, visual: { ...prepared.save.visual } };
}

export function createVisualSaveStore({ storage, scenes = SCENES, isBlocked = worldIsBlocked, prepareRoom } = {}) {
  const options = { scenes, isBlocked, prepareRoom };
  const unavailable = () => new Error('此设备当前无法读写本地存档。');
  function read() {
    try {
      if (typeof storage?.getItem !== 'function') throw unavailable();
      const raw = storage.getItem(VISUAL_SAVE_KEY);
      if (raw === null || raw === undefined) return { ok: true, save: null, empty: true, error: null };
      const prepared = prepare(raw, options);
      return { ok: true, ...prepared, empty: false, error: null };
    } catch (error) { return { ok: false, save: null, empty: false, error }; }
  }
  function write(engineOrSave, visual, ferryDeparture, gardenDeparture, portalDeparture, bankDeparture, encounterDeparture) {
    try {
      if (typeof storage?.setItem !== 'function') throw unavailable();
      const serialized = typeof engineOrSave?.serialize === 'function' ? engineOrSave.serialize() : engineOrSave;
      const engineSave = serialized?.engine || serialized;
      if (engineSave?.state?.dead === true) return { ok: true, save: null, skipped: true, error: null };
      const prepared = serialized?.engine && visual === undefined
        ? prepare(serialized, options)
        : prepare({ version: VISUAL_SAVE_VERSION, engine: serialized, visual, ferryDeparture, gardenDeparture, portalDeparture, bankDeparture, encounterDeparture }, options);
      const text = JSON.stringify(prepared.save);
      storage.setItem(VISUAL_SAVE_KEY, text);
      return { ok: true, ...prepared, skipped: false, error: null };
    } catch (error) { return { ok: false, save: null, skipped: false, error }; }
  }
  function clear() {
    try {
      if (typeof storage?.removeItem !== 'function') throw unavailable();
      storage.removeItem(VISUAL_SAVE_KEY);
      return { ok: true, error: null };
    } catch (error) { return { ok: false, error }; }
  }
  function exportSave(input) {
    try {
      if (input === undefined) {
        const current = read();
        if (!current.ok) throw current.error;
        if (!current.save) fail('EMPTY', '目前还没有可导出的存档。');
        input = current.save;
      }
      return { ok: true, text: exportVisualSave(input, options), error: null };
    } catch (error) { return { ok: false, text: null, error }; }
  }
  async function restore(engine, input) {
    try {
      let correctedOnRead = false;
      if (input === undefined) {
        const current = read();
        if (!current.ok) throw current.error;
        if (!current.save) fail('EMPTY', '目前还没有可继续的存档。');
        correctedOnRead = current.repositioned;
        input = current.save;
      }
      const restored = await restoreVisualSave(engine, input, options);
      return { ok: true, ...restored, repositioned: correctedOnRead || restored.repositioned, error: null };
    } catch (error) { return { ok: false, save: null, error }; }
  }
  return { read, write, clear, export: exportSave, parse: input => parseVisualSave(input, options), restore };
}
