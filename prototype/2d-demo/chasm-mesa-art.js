export const CHASM_MESA_ART=Object.freeze({
  far:'./assets/chasm-far-cap-v1.webp',
  open:'./assets/chasm-mesa-open-v1.webp',
  gone:'./assets/chasm-mesa-gone-v1.webp',
});
export const CHASM_SCAFFOLD_DOOR_ART=Object.freeze({
  open:'./assets/chasm-scaffold-open-v2.webp',
  gone:'./assets/chasm-scaffold-gone-v2.webp',
});

// The distant silhouette and both portal patches are registered to the same
// original close painting. Returning from the scaffold only changes the stem.
export function drawChasmMesaDoor(c,view,propImage,distant=false){
  const patch=view.gone?CHASM_MESA_ART.gone:view.open?CHASM_MESA_ART.open:null;
  c.save();
  if(distant){
    c.translate(275,44);c.scale(.55,.55);c.translate(-223,-104);
  }
  c.scale(480/1619,288/971);
  if(distant){
    const cap=propImage(CHASM_MESA_ART.far);
    if(cap)c.drawImage(cap,532,74,412,314);
  }
  if(patch){
    const layer=propImage(patch);
    if(layer)c.drawImage(layer,703,251,91,111);
  }
  c.restore();
}

export function drawChasmScaffoldDoor(c,view,propImage){
  const source=view.gone?CHASM_SCAFFOLD_DOOR_ART.gone:view.open?CHASM_SCAFFOLD_DOOR_ART.open:null;
  if(!source)return;
  const image=propImage(source);
  if(!image)return;
  c.save();
  c.scale(480/1619,288/971);
  c.drawImage(image,462,118,166,223);
  c.restore();
}
