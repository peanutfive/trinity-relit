const readFlag = 'cottage_tome_read';
const readCount = 'cottage_tome_reads';
const bil = (en, cn) => en + '\n\n' + cn;

export function tomeView(state) {
  const reads = state.counters?.[readCount] ?? 0;
  const read = state.hasFlag?.(readFlag) ?? state.flags?.has?.(readFlag) ?? state.flags?.includes?.(readFlag);
  return {read: Boolean(read || reads), reads};
}

// Keep only the actual input line. A pasted multiline command must not create
// extra entries when the book renders its arrow-shaped glyphs.
export function tomeInputs(values) {
  if (!Array.isArray(values)) return [];
  return values.filter(value => typeof value === 'string')
    .map(value => value.replace(/[\r\n]+/g, ' ').trim()).filter(Boolean).slice(-3);
}

const descriptions = {
  inspect: bil("The open book is so wide, it's impossible to touch both edges with your arms outstretched. Its thousands of vellum leaves form a two-foot heap on either side of the spine; the rich binding probably required the cooperation of twenty calves.",
    '摊开的书宽得惊人，你伸直双臂也够不到两边。数千张犊皮纸在书脊两侧各叠了两英尺高。单是那华贵的装帧，恐怕就得请二十头小牛帮忙。'),
  pedestal: bil('The pedestal sags under the weight of the heavy book.', '承着沉重的大书，基座都被压弯了。'),
  open: bil('The book is already open.', '书已经摊开了。'),
  close: bil("You try to fold the book shut, but it's like trying to move a pallet of Cleveland telephone directories.", '你试着把书合上，感觉就像要搬动一整托盘的克利夫兰电话簿。'),
  closePages: bil("You try to fold the vellum leaves shut, but it's like trying to move a pallet of Cleveland telephone directories.", '你试着把羊皮书页合上，感觉就像要搬动一整托盘的克利夫兰电话簿。'),
  takePage: bil('And ruin this magnificent volume? For shame.', '那岂不是要毁掉这部巨著？真不应该。'),
  take: bil("It'd take a dozen muscular librarians to budge THIS volume.", '这本书，得找十二位身强力壮的图书管理员才能挪动。'),
  movePedestal: bil("The pedestal can't be budged.", '基座纹丝不动。'),
  turn: bil('You flip aimlessly through the vellum leaves.', '你漫无目的地翻动着羊皮书页。'),
};

const enVerbs = {'look at':'examine','look in':'read','look inside':'read',search:'read',get:'take',flip:'turn',shut:'close'};
const cnVerbs = {看:'examine',查看:'examine',观察:'examine',察看:'examine',读:'read',阅读:'read',打开:'open',合上:'close',关上:'close',拿:'take',拿起:'take',搬动:'move',挪动:'move',翻:'turn',翻动:'turn'};
const cnNouns = {大书:'tome',巨书:'tome',书:'book',书页:'page',页:'page',基座:'pedestal',书台:'pedestal'};

export function parseTomeCommand(state, text) {
  if (state?.room !== 'cottage') return null;
  let verb, noun;
  const cn = text.match(/^(查看|观察|察看|阅读|打开|合上|关上|拿起|搬动|挪动|翻动|看|读|拿|翻)(大书|巨书|书页|书台|基座|书|页)$/);
  if (cn) {
    verb = cnVerbs[cn[1]];
    noun = cnNouns[cn[2]];
  } else {
    const en = text.match(/^(look at|look inside|look in|examine|read|search|take|get|move|open|shut|close|turn|flip) (?:the )?(book|tome|(?:big|large|huge) book|pages?|leaves|vellum leaves|pedestal)$/);
    if (!en) return null;
    verb = enVerbs[en[1]] ?? en[1];
    noun = en[2];
  }
  // Existing paperback controls can say "book". The pedestal always sends
  // "tome", so both objects remain independently usable in the cottage.
  if (noun === 'book' && ['inventory','pocket','worn','cottage'].includes(state.itemLoc?.paperback)) return null;
  let action;
  if (noun === 'pedestal') action = {take:'movePedestal',move:'movePedestal',turn:'movePedestal',open:'movePedestal',examine:'pedestal'}[verb];
  else if (['page','pages','leaves','vellum leaves'].includes(noun)) action = {examine:'read',read:'read',turn:'turn',move:'turn',take:'takePage',open:'open',close:'closePages'}[verb];
  else action = {examine:'inspect',read:'read',open:'open',close:'close',take:'take',move:'take',turn:'take'}[verb];
  return action ? {type:'simple',verb:'cottage_tome',noun:action} : null;
}

// Six examples repeat in the recorded order. The heading gains a new
// qualifier on readings 3, 6 and 9; use a witnessed rendition for each tier.
const examples = [
  ['In which Wabewalker meets a Keeper of Birds', '记漫游者遇见养鸟人'],
  ["Of the Red Stone's theft by a Runner of Roads", '论走鹃窃取红宝石一事'],
  ['How Wabewalker enters the first of Seven Portals', '漫游者如何穿过七扇门中的第一扇'],
  ['In which Wabewalker chances upon a Hovel', '记漫游者偶遇陋室'],
  ["Wabewalker's encounter with a Magpie", '漫游者与喜鹊相遇'],
  ["Wabewalker heeds the Magpie's words", '漫游者听取喜鹊的话'],
];

function headingFor(reading) {
  if (reading === 1) return ['Wabewalker happens upon a Book of Hours, and begins to study it.', '漫游者偶遇一本《时祷书》，开始研读起来。'];
  if (reading === 2) return ['Wabewalker puzzles over the Book of Hours.', '漫游者苦思《时祷书》的深意。'];
  if (reading < 6) return ['Wabewalker ponders yet again over the Book of Hours.', '漫游者又一次沉思《时祷书》的含义。'];
  if (reading < 9) return ['How Wabewalker ponders intently over the Book of Hours.', '漫游者如何专心研读《时祷书》。'];
  return ['Wabewalker ponders with great devotion over the Book of Hours.', '漫游者十分虔诚地研读《时祷书》。'];
}

export function handleTome(engine, action) {
  if (action !== 'read') {
    engine.print(descriptions[action]);
    return true;
  }
  const state = engine.state, before = tomeView(state);
  const reading = Math.max(before.read ? 1 : 0, before.reads) + 1;
  const example = examples[(reading - 1) % examples.length];
  const heading = headingFor(reading);
  state.setFlag(readFlag);
  state.setCnt(readCount, reading);
  engine.print(bil('It\'s hard to divine the purpose of the calligraphy. Every page begins with a descriptive heading ("' + example[0] + '," for instance) followed by a list of imperatives (prayers? formulae?), each preceded by an arrow-shaped glyph.',
    '很难猜出这些手写文字的用意。每页开头都有一句叙事性的标题，譬如“' + example[1] + '”。下面列着一行行动词当头的句子，是祷文，还是咒语？每行前面都有一个箭头形的符号。'));
  const lines = engine.tomeInputs.map(input => '>' + input.toUpperCase());
  engine.print(bil('The writing ends abruptly on the page you found open, under the heading "' + heading[0] + '" The last few incantations read:',
    '字迹就在你看见的那张摊开的书页上戛然而止，标题是“' + heading[1] + '”最后几行咒语写着：') + '\n\n' + lines.join('\n'));
  return true;
}
