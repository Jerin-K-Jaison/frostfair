const ART = {};
(() => {
  const o = (x,y,r,f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const p = (d,f,s='none',w=0) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eyes = (y=32) => o(24,y,3,'#152033') + o(40,y,3,'#152033');
  const face = (fur, ears, muzzle='#fff1dc', nose='#3a2418') => ears + o(32,35,22,fur) + `<ellipse cx="32" cy="45" rx="13" ry="10" fill="${muzzle}"/>` + eyes() + o(32,41,4,nose);
  const draw = {
    deer: face('#a66a3f', p('M18 18L10 4M13 9L5 10M46 18L54 4M51 9L59 10','none','#d9b279',4), '#f4dfc0', '#d62f45'),
    penguin: o(32,34,27,'#1d2b44') + o(32,39,19,'#fff') + eyes() + p('M25 39h14l-7 9z','#f5a623'),
    bear: face('#8a5a3b', o(14,17,9,'#8a5a3b') + o(50,17,9,'#8a5a3b')),
    fox: face('#e8722c', p('M10 30L12 4l18 14zM54 30L52 4L34 18z','#e8722c')),
    rabbit: face('#d9dbe6', p('M22 24V6M42 24V6','none','#d9dbe6',10), '#fff', '#e46a8a'),
    owl: face('#6d5848', p('M12 26L10 8l18 10zM52 26l2-18-18 10z','#6d5848'), '#d9b279', '#f5a623') + o(24,32,8,'#fff') + o(40,32,8,'#fff') + eyes(),
    santa: p('M18 48Q32 40 46 48L55 62H9Z','#c8283c') + p('M24 46L19 60M40 46L45 60','none','#f4c7a1',7) + p('M14 60h12M38 60h12','none','#241b20',5) + p('M20 45Q32 39 44 45L48 56H16Z','#c8283c') + p('M25 47h14v13H25z','#f2cd7a') + o(32,29,17,'#f4c7a1') + p('M14 25Q18 2 42 12L52 28H14Z','#c8283c') + p('M13 26h38','none','#fff',7) + o(51,27,5,'#fff') + p('M18 35Q32 58 46 35Q42 53 32 53Q22 53 18 35Z','#fff') + eyes(28) + o(32,35,3,'#d85b55'),
    grinch: face('#6fae2f', p('M18 20L14 4l12 9 6-11 6 11 12-9-4 16z','#6fae2f'), '#8fcb45', '#3f7018') + p('M18 25l12 6M46 25l-12 6','none','#234012',3),
    gift: p('M10 26h44v32H10z','#c8283c') + p('M6 18h52v11H6z','#e23b50') + p('M28 18h8v40h-8z','#f2cd7a') + p('M32 18C10 14 18-2 32 18C46-2 54 14 32 18','none','#f2cd7a',4),
    coal: p('M14 24l16-12 20 8 6 22-16 14-24-6z','#3b3f4b') + p('M30 12l4 22 22 8M34 34L16 50','none','#676d7d',3),
    sack: p('M22 18Q-2 62 32 60t10-42z','#9e1b32') + p('M22 18l-4-10 14 5 14-5-4 10z','#b72a43') + p('M20 19h24','none','#f2cd7a',5),
    candy: p('M22 58V20c0-20 30-18 24 4','none','#fff',11) + p('M22 52l1-5M22 38v-5M25 16l4-4M42 11l3 4','none','#c8283c',11),
    sleigh: p('M6 22q8 4 12 14h20l10-18q14 2 8 22l-6 8H16Q4 46 6 22z','#b81f38') + p('M16 48v8M46 48v8M6 56h48q10-2 8-12','none','#f2cd7a',4) + o(30,27,9,'#f2cd7a'),
    tree: p('M32 4l18 22H40l16 22H8l16-22H14z','#1f8a5b') + p('M27 48h10v12H27z','#8a5a3b') + o(32,8,5,'#f2cd7a') + o(27,28,3,'#e23b50') + o(40,40,3,'#f2cd7a') + o(22,42,3,'#fff'),
    bell: p('M32 8c-18 0-12 28-22 38h44C44 36 50 8 32 8z','#f2c45a') + o(32,52,6,'#c8922c') + p('M20 9l12 4 12-4-4 10-8-6-8 6z','#c8283c'),
    snowman: o(32,46,16,'#fff') + o(32,22,13,'#f4f9ff') + eyes(20) + p('M32 24l13 4-13 2z','#f5861f') + p('M20 33h24','none','#c8283c',6),
    cookie: o(32,32,26,'#c98a4b') + [[22,22],[42,26],[30,38],[44,44],[18,42]].map(([x,y]) => o(x,y,4,'#54301c')).join(''),
    star: p('M32 4l8 19 21 2-16 14 5 21-18-11-18 11 5-21L3 25l21-2z','#f2cd7a'),
    bauble: o(32,37,22,'#c8283c') + p('M26 9h12v9H26z','#f2cd7a') + p('M11 34q21 12 42 0','none','#f2cd7a',4) + o(23,29,5,'#ffffff88'),
    snowball: o(32,32,28,'#eef6ff') + o(24,23,8,'#fff'),
    heart: p('M32 56C-10 30 14-4 32 18C50-4 74 30 32 56z','#e23b50'),
    letters: p('M8 8h48v48H8z','#1f8a5b') + p('M19 20l6 24 7-18 7 18 6-24','none','#fff',5),
    merge: p('M32 4v56M8 18l48 28M56 18L8 46M24 8l8 8 8-8M24 56l8-8 8 8','none','#bfe6ff',4)
  };
  for (const [k,v] of Object.entries(draw)) {
    const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${v}</svg>`); ART[k] = img;
  }
})();
