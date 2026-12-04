// Coordinates refer to the room paintings at their 480 × 288 game size.
const views = {
  ne_yard: [
    {
      id: 'stone-wall', label: '石围墙', command: 'examine stone wall', feet: [373, 85],
      polygons: [
        [[115, 25], [210, 24], [304, 25], [399, 23], [408, 32], [405, 54],
          [342, 52], [268, 59], [182, 53], [114, 58]],
        [[400, 33], [414, 36], [432, 119], [449, 194], [469, 287], [439, 287],
          [425, 210], [414, 134], [405, 75]],
      ],
    },
    {
      id: 'deck', label: '平台板沿', command: 'examine deck', feet: [233, 197],
      polygons: [[[195, 205], [254, 205], [258, 212], [257, 244], [249, 244],
        [248, 214], [195, 213]]],
    },
  ],
  bedroom: [
    {
      id: 'floor', label: '木地板', command: 'examine floor', feet: [104, 241],
      polygons: [[[73, 252], [135, 250], [137, 257], [72, 260]]],
    },
  ],
};

export function bedroomViewHotspots(state) {
  return (views[state.room] || []).map(view => ({
    id: state.room + ':' + view.id, kind: 'ranch_yard_view', label: view.label,
    baked: true, x: view.feet[0], y: view.feet[1], radius: 17,
    physicalHint: '观察', pointerShape: {kind: 'polygons', polygons: view.polygons, priority: 0},
    actions: [{label: '观察', command: view.command}],
  }));
}

export function drawBedroomMarkDetail(ctx, loadImage, portrait = false) {
  const plate = loadImage('./assets/ranch-bedroom-v1.png');
  if (!plate || !plate.naturalWidth || !plate.naturalHeight) return false;

  // Include the adjoining darker boards and the base of the wall as scale cues.
  const scaleX = plate.naturalWidth / 480, scaleY = plate.naturalHeight / 288;
  const width = portrait ? 318 : 270, height = width * 84 / 162;
  const x = (480 - width) / 2, y = portrait ? 16 : 9;
  ctx.save();
  ctx.fillStyle = '#25251c';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.strokeStyle = '#b79b71';
  ctx.lineWidth = .7;
  ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);
  ctx.drawImage(plate, 46 * scaleX, 43 * scaleY, 162 * scaleX, 84 * scaleY, x, y, width, height);
  ctx.restore();
  return true;
}
