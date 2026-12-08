import easternDialogues from './airport-dialogues-east.js';
import westernDialogues from './airport-dialogues-west.js';

export const LANGUAGES = Object.freeze({
  en: {name: '영어'}, es: {name: '스페인어'}, fr: {name: '프랑스어'}, de: {name: '독일어'},
  zh: {name: '중국어'}, ja: {name: '일본어'}, th: {name: '태국어'}, vi: {name: '베트남어'},
  id: {name: '인도네시아어'}, sw: {name: '스와힐리어'}, ar: {name: '아랍어', dir: 'rtl'}, hi: {name: '힌디어'},
});

export const AIRPORT_CASES = Object.freeze([...easternDialogues, ...westernDialogues]);
