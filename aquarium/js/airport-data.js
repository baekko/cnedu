import easternDialogues from './airport-dialogues-east.js';
import westernDialogues from './airport-dialogues-west.js';

export const LANGUAGES = Object.freeze({
  en: {name: '영어', thanks: 'Thank you!', rejection: "This isn't mine."},
  es: {name: '스페인어', thanks: '¡Muchas gracias!', rejection: 'Esto no es mío.'},
  fr: {name: '프랑스어', thanks: 'Merci beaucoup !', rejection: 'Ce n’est pas à moi.'},
  de: {name: '독일어', thanks: 'Vielen Dank!', rejection: 'Das gehört mir nicht.'},
  zh: {name: '중국어', thanks: '谢谢！', rejection: '这不是我的东西。'},
  ja: {name: '일본어', thanks: 'ありがとうございます！', rejection: 'これは私のものではありません。'},
  th: {name: '태국어', thanks: 'ขอบคุณมาก!', rejection: 'นี่ไม่ใช่ของที่ทำหาย'},
  vi: {name: '베트남어', thanks: 'Cảm ơn bạn!', rejection: 'Đây không phải đồ của tôi.'},
  id: {name: '인도네시아어', thanks: 'Terima kasih!', rejection: 'Ini bukan barang saya.'},
  sw: {name: '스와힐리어', thanks: 'Asante sana!', rejection: 'Hiki si kitu changu.'},
  ar: {name: '아랍어', dir: 'rtl', thanks: 'شكرًا لك!', rejection: 'هذا الشيء ليس لي.'},
  hi: {name: '힌디어', thanks: 'धन्यवाद!', rejection: 'यह मेरा सामान नहीं है।'},
});

export const AIRPORT_CASES = Object.freeze([...easternDialogues, ...westernDialogues]);
