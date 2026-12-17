const optics = 'binoculars';
export const opticActions = [
  {
    id: 'ranch_examine_binoculars', match: { verb: ['examine'], noun: [optics] },
    when: s => s.has(optics) || s.inRoom(optics),
    text: 'The binoculars are of standard Army issue, with a strap for wearing.\n\n这是一副制式军用双筒望远镜，带有一根挂带。',
  },
  {
    id: 'ranch_wear_binoculars', match: { verb: ['wear'], noun: [optics] },
    when: s => s.has(optics) || s.inRoom(optics),
    act(s, eng) {
      if (s.wearing(optics)) eng.print("You're already wearing the pair of binoculars.\n\n你已经戴着这副望远镜了。");
      else if (!s.has(optics)) eng.print("You're not holding the pair of binoculars.\n\n你手里没拿着那副望远镜。");
      else {
        s.wear(optics);
        eng.print('You put on the pair of binoculars.\n\n你把望远镜挂在了脖子上。');
      }
    }, text: '',
  },
  {
    id: 'ranch_remove_binoculars', match: { verb: ['remove'], noun: [optics] },
    when: s => s.has(optics),
    act(s, eng) {
      if (!s.wearing(optics)) eng.print("You're already holding the pair of binoculars.\n\n望远镜已经拿在你手里了。");
      else {
        s.take(optics);
        eng.print('You take off the pair of binoculars.\n\n你摘下了望远镜。');
      }
    }, text: '',
  },
];
