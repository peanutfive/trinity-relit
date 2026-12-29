const itemNames={'steel key':'key_padlock',key:'key_padlock','钥匙':'key_padlock','钢钥匙':'key_padlock',ruby:'ruby',gem:'ruby','红宝石':'ruby',bandage:'bandage','绷带':'bandage','布条':'bandage',
  'credit card':'credit_card','信用卡':'credit_card',
  book:'paperback',paperback:'paperback','paperback book':'paperback','书':'paperback','平装书':'paperback',
  bookmark:'slip',slip:'slip','slip of cardboard':'slip','夹页':'slip','书签':'slip','硬纸书签':'slip','纸卡':'slip','硬纸片':'slip'};
const orders=[
  ['point',/^(?:point (?:at|to) (?:the )?|指向)(.+)$/],
  ['order',/^(?:(?:(?:roadrunner|bird), *|tell (?:the )?roadrunner to )(?:take|get) (?:the )?|走鹃[，,] *(?:拿|叼取))(.+)$/],
  ['give',/^(?:give|offer|feed) (?:the )?(.+?) to (?:the )?(?:roadrunner|bird)$/],
  ['give',/^(?:把|将)?(.+?)(?:给|递给|喂给)走鹃$/],
  ['take',/^(?:take|get) (?:the )?(.+?)(?: from (?:the )?(?:roadrunner|bird))?$/],
  ['take',/^(?:从走鹃(?:嘴里|喙中))?(?:拿回|取回|拿起|拿)(.+)$/],
  ['ask',/^(?:(?:roadrunner|bird), *drop (?:the )?|走鹃[，,] *放下)(.+)$/],
  ['ask',/^ask (?:the )?(?:roadrunner|bird) (?:for|to drop) (?:the )?(.+)$/],
  ['ask',/^向走鹃(?:索要|要回|索回)(.+)$/],
];
export function exchangeOrder(input){
  const text=String(input).trim().toLowerCase();
  for(const [verb,pattern] of orders){
    const match=pattern.exec(text);
    if(match&&Object.hasOwn(itemNames,match[1]))return {verb,id:itemNames[match[1]]};
  }
  return null;
}
