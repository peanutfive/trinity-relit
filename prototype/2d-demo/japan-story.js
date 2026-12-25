import {ROOMS as park} from '../js/data/prologue.js';
import {canUnfoldInJapan} from './crossing-clues.js';
import {ROOMS as landingRooms} from './japan-air-story.js';
import {withJapanBirdRooms} from './japan-bird-return.js';

export const ROOMS=withJapanBirdRooms(landingRooms);
// The traveller may have left the pond before unfolding the paper.
// Reuse that exact action, never reopen the girl's finished origami.
const unfold=park.round_pond.events.find(e=>e.id==='open_paper_bird');
for(const room of [ROOMS.playground,ROOMS.shelter]){
  room.events.unshift({...unfold,when:canUnfoldInJapan});
}
