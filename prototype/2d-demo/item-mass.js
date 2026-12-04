export const basinItemMasses={binoculars:4,cage:6,dead_lemming:3,shroud:4,splinter:3,spade:7,paper_bird:1,
  umbrella:7,bag:2,bandage:2,gnomon:4,ball:5,knife:2,lantern:4,garlic:2,coconut:4,icicle:5,
  axe:7,screwdriver:3,watch:1,ruby:1,credit_card:0,small_coin:0,coin:0,silver_coin:0,
  key_barrow:1,key_padlock:1,emerald:1,slip:1};

const otherMasses={wallet:3,snapshot:1,lemming:3,paperback:2,lump:10,skink:1};

export function carriedItemMass(id){
  return basinItemMasses[id] ?? otherMasses[id] ?? 0;
}
