const t = require('node:test'), a = require('node:assert'), k = require('./Uygulama/www/takip-kopru.js'), S = 1798000000000;
t('alarmlar', () => a.deepEqual(k.alarmlar([
  { id: 'a', hm: '07:00', days: [1, 2], ad: 'Kalk', on: true, due: 0 }, { id: 'b', hm: '09:00', days: [], ad: '', on: true, due: S + 5 },
  { id: 'c', hm: '09:00', days: [], on: false, due: S + 5 }, { id: 'd', hm: '10:00', days: [], ad: 'x', on: false, due: 0, snz: S + 9 }, { id: 'e', hm: '01:00', days: [], on: true, due: S - 5 }], S),
  [{ id: 'a', saat: '07:00', gunler: [1, 2], ad: 'Kalk' }, { id: 'b', saat: '09:00', ad: '', zaman: S + 5 }, { id: 'd-ertele', saat: '10:00', ad: 'x', zaman: S + 9 }]));
t('bildirimler sirali ve tekrarsiz', () => a.deepEqual(k.bildirimler([{ id: 2, at: S + 9, title: 'B' }, { id: 1, at: S + 3, title: 'A', body: 'm' }, { id: 1, at: S + 4 }, { id: 3, at: S - 1 }], S).map(x => x.id), ['1', '2']));
t('tarayicida sessiz', async () => a.equal(await k.yolla([], []), null));
