const rnd = n => Math.floor(Math.random() * n), shuffle = a => a.sort(() => Math.random() - .5);
const game = (id, icon, name, help, run) => ({ id, icon, name, help, run });
const GAMES = [
game('reaction','bell','Reaction Rush','Wait for the green signal, then tap as fast as you can. False starts cost points.', c => {
  const box = c.el('button','reaction-pad',c.root,'WAIT FOR GREEN'); box.style.cssText='width:100%;min-height:230px;border-radius:20px;font-size:1.35rem;font-weight:900;letter-spacing:1px;background:linear-gradient(145deg,#17304c,#263d5b);color:white;border:2px solid #ffffff35';
  let phase='wait', started=0, timer=null, rounds=0, total=0, best=9999, falseStarts=0;
  const next=()=>{ phase='wait'; box.textContent='WAIT FOR GREEN'; box.style.background='linear-gradient(145deg,#17304c,#263d5b)'; clearTimeout(timer); timer=setTimeout(()=>{ if(phase!=='wait'||!box.isConnected)return; phase='go'; started=performance.now(); box.textContent='TAP NOW!'; box.style.background='linear-gradient(145deg,#147a48,#22b86d)'; sfx('point'); },1200+Math.random()*2600); };
  box.onclick=()=>{ if(phase==='wait'){ clearTimeout(timer); falseStarts++; phase='early'; box.textContent='TOO EARLY!'; box.style.background='linear-gradient(145deg,#8c2635,#d64a50)'; c.shake(); c.later(800,next); } else if(phase==='go'){ const ms=Math.round(performance.now()-started); total+=ms; best=Math.min(best,ms); rounds++; c.score(Math.max(0,Math.round(1500-ms)-falseStarts*100)); box.textContent=`${ms} ms — ${rounds}/5`; box.style.background='linear-gradient(145deg,#17304c,#263d5b)'; phase='done'; if(rounds===5)c.over(Math.max(0,Math.round(7500-total)-falseStarts*100)); else c.later(950,next); } };
  box.textContent='Tap to begin'; phase='ready'; box.onclick=()=>{if(phase==='ready'){rounds=0;total=0;falseStarts=0;next();}else if(phase==='wait'){clearTimeout(timer);falseStarts++;phase='early';box.textContent='TOO EARLY!';c.shake();c.later(800,next);}else if(phase==='go'){const ms=Math.round(performance.now()-started);total+=ms;best=Math.min(best,ms);rounds++;c.score(Math.max(0,Math.round(1500-ms)-falseStarts*100));box.textContent=`${ms} ms — ${rounds}/5`;phase='done';if(rounds===5)c.over(Math.max(0,Math.round(7500-total)-falseStarts*100));else c.later(950,next);}};
}),
game('colorswitch','bauble','Color Switch','Tap to hop. Pass through each ring only where its colour matches your ball.', c => {
  const k=c.canvas(), palette=['#e34b5b','#f4c85b','#54d69a','#64a9ff'], TAU=Math.PI*2;
  let y=360,v=0,angle=0,ball=0,score=0,started=false,gates=[{y:180,done:false}];
  const hop=()=>{started=true;v=-6.4;sfx('flap');}; c.on(k.cv,'pointerdown',hop); c.on(window,'keydown',e=>{if(e.code==='Space'&&e.target.tagName!=='INPUT'){e.preventDefault();hop();}});
  c.loop(()=>{
    angle=(angle+.022)%TAU; if(started){v=Math.min(v+.28,7);y+=v;}
    for(const g of gates){
      if(g.done)continue;
      if(Math.abs(Math.abs(y-g.y)-65)<11){ const phi=y>g.y?Math.PI/2:-Math.PI/2; if(Math.floor(((phi-angle+2*TAU)%TAU)/(Math.PI/2))!==ball)return c.over(score); }
      if(y<g.y-77){g.done=true;score+=10;c.score(score);c.spark(180,g.y);ball=(ball+1+rnd(3))%4;}
    }
    if(y<200){const d=200-y;y=200;gates.forEach(g=>g.y+=d);}
    gates=gates.filter(g=>g.y<540); const top=gates.at(-1); if(!top||top.y>60)gates.push({y:(top?top.y:200)-230,done:false});
    k.clear(); gates.forEach(g=>{for(let i=0;i<4;i++){k.x.beginPath();k.x.arc(180,g.y,65,i*Math.PI/2+angle,(i+1)*Math.PI/2+angle);k.x.lineWidth=13;k.x.strokeStyle=palette[i];k.x.stroke();}});
    k.x.fillStyle=palette[ball];k.x.beginPath();k.x.arc(180,y,10,0,TAU);k.x.fill(); if(!started)k.text('Tap to hop',180,420,18); if(y>445)c.over(score);
  });
}),
game('speedclick','gift','Speed Clicker','Tap the giant gift as many times as possible in 10 seconds. Build a streak!', c => {
  const b=c.el('button','speed-click',c.root,'🎁 TAP!'); b.style.cssText='width:100%;min-height:230px;border-radius:22px;font-size:2.5rem;font-weight:900;background:radial-gradient(circle at 50% 35%,#e34b5b,#8e2038);color:white;border:3px solid #f5d78a;box-shadow:0 10px 0 #581b2b';
  let hits=0,left=10,streak=0,active=true; const info=c.el('p','',c.root,'10.0 seconds · streak x0'); const tick=c.every(100,()=>{left-=.1;info.textContent=`${Math.max(0,left).toFixed(1)} seconds · streak x${streak}`;if(left<=0){active=false;b.disabled=true;b.textContent='TIME UP!';c.over(hits+Math.floor(streak/3)*5);}});
  b.onkeydown=e=>{if(e.repeat)e.preventDefault();};
  b.onclick=()=>{if(!active)return;hits++;streak++;c.score(hits+Math.floor(streak/3)*5);b.textContent=streak%7===0?'🔥 ON FIRE!':'🎁 '+hits;b.animate([{transform:'scale(.94)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],120);if(streak%5===0)c.spark(180,210);};
}),
game('santajump','sleigh','Santa Jump','Keep Santa bouncing across icy platforms. Steer left and right; don’t fall!', c => {
  const k=c.canvas(); let x=180,y=330,vx=0,vy=-7,cam=0,score=0,platforms=[{x:180,y:390,w:90},{x:80,y:300,w:75},{x:260,y:210,w:75},{x:150,y:120,w:75},{x:300,y:30,w:75}]; let left=false,right=false;
  c.on(window,'keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')left=true;if(e.key==='ArrowRight'||e.key==='d')right=true;}); c.on(window,'keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')left=false;if(e.key==='ArrowRight'||e.key==='d')right=false;}); c.on(k.cv,'pointermove',e=>{const p=k.pos(e);vx=(p-x)*.12;}); c.dirs((dx)=>vx=dx*4);
  c.loop(()=>{vx+=(right?0.65:0)-(left?0.65:0);vx*=.92;x+=vx;y+=vy;vy+=.25;if(x<0)x=360;if(x>360)x=0;if(vy>0){for(const p of platforms){if(y>p.y-12&&y<p.y+8&&x>p.x-p.w/2&&x<p.x+p.w/2){vy=-7.4;c.spark(x,y);}}} if(y<190){const d=190-y;y=190;cam+=d;platforms.forEach(p=>p.y+=d);score+=Math.floor(d/2);c.score(score);}
    platforms=platforms.filter(p=>p.y<470);while(platforms.length<6){const last=Math.min(...platforms.map(p=>p.y));platforms.push({x:30+rnd(300),y:last-85-rnd(35),w:65+rnd(20)});} k.clear();platforms.forEach(p=>{k.rect('#b8e9f5',p.x-p.w/2,p.y,p.w,9);k.rect('#fff',p.x-p.w/2,p.y-4,p.w,4);});k.text('santa',x,y,42,Math.max(-.35,Math.min(.35,vx*.04)));if(y>465)c.over(score);
  });
}),
game('lightsout','star','Lights Out','Turn every light on the board off. Each tap flips its neighbours too. Solve in as few moves as possible!', c => {
  const g=c.el('div','grid');g.style.gridTemplateColumns='repeat(5,1fr)';g.style.maxWidth='360px';g.style.margin='auto';let moves=0,board; const cells=[];
  const draw=()=>cells.forEach((b,i)=>{b.textContent=board[i]?'✦':'';b.style.background=board[i]?'linear-gradient(145deg,#f6d77b,#b98122)':'linear-gradient(145deg,#19304b,#0b1729)';b.style.boxShadow=board[i]?'0 0 15px #f6d77b88':'inset 0 0 0 1px #ffffff25';});
  const flip=i=>{const r=i/5|0,col=i%5;[i,r>0?i-5:-1,r<4?i+5:-1,col>0?i-1:-1,col<4?i+1:-1].filter(n=>n>=0).forEach(n=>board[n]^=1);};
  const scramble=()=>{do{board=Array(25).fill(0);for(let i=0;i<25;i++)if(Math.random()<.5)flip(i);}while(board.every(v=>!v));};scramble();
  for(let i=0;i<25;i++){const b=c.el('button','',g);b.style.aspectRatio='1';b.style.padding='0';b.style.borderRadius='10px';b.onclick=()=>{flip(i);moves++;c.score(Math.max(0,1200-moves*20));draw();if(board.every(v=>!v))c.over(Math.max(100,1200-moves*20));};cells.push(b);}draw();const reset=c.el('button','',c.root,'New board');reset.style.marginTop='12px';reset.onclick=()=>{scramble();moves=0;c.score(0);draw();};
}),
game('snake','candy','Candy Snake','Eat candy canes. Use arrow keys or swipe.', c => {
  const k = c.canvas(); let body = [[9,11],[8,11]], prev = body, queue = [], d = [1,0], food = [14,11], n = 0, t = 0;
  c.dirs((x,y) => { const l = queue.at(-1) || d; if (queue.length < 3 && x !== -l[0] && y !== -l[1]) queue.push([x,y]); });
  c.loop(() => {
    const pace = Math.max(5, 9 - (n/60|0));
    if (++t >= pace) {
      t = 0; d = queue.shift() || d; const h = [body[0][0]+d[0], body[0][1]+d[1]], eat = h[0]===food[0] && h[1]===food[1];
      if (h[0]<0||h[1]<0||h[0]>17||h[1]>21||body.slice(0, eat ? body.length : -1).some(p => p[0]===h[0]&&p[1]===h[1])) return c.over(n);
      prev = body; body = [h, ...(eat ? body : body.slice(0,-1))];
      if (eat) { c.spark(h[0]*20+10, h[1]*20+10); c.score(n += 10); do food = [rnd(18), rnd(22)]; while (body.some(p => p[0]===food[0]&&p[1]===food[1])); }
    }
    k.clear(); const m = t / pace;
    body.forEach((p,i) => { const q = prev[i] || prev.at(-1); k.x.fillStyle = i%2 ? '#f4f9ff' : '#c8283c'; k.x.beginPath(); k.x.arc((q[0]+(p[0]-q[0])*m)*20+10, (q[1]+(p[1]-q[1])*m)*20+10, i ? 9 : 11, 0, 7); k.x.fill(); });
    k.text('candy', food[0]*20+10, food[1]*20+10, 20);
  });
}),
game('stack','deer','Animal Stack','Tap to drop each animal onto the one below.', c => {
  const k = c.canvas(), zoo = ['deer','penguin','bear','fox','rabbit','owl']; let tower = [180], x = 40, v = 3.5, n = 0, fall = null, cam = 0, squash = 0;
  c.on(k.cv, 'pointerdown', () => { fall ||= { x, y: 50, vy: 0, vx: v*.15, a: 0, miss: false }; });
  c.loop(() => {
    cam += (Math.max(0, tower.length - 5)*50 - cam) * .08; squash *= .85;
    if (!fall) { x += v; if (x > 330 || x < 30) v = -v; }
    else {
      fall.vy += .55; fall.y += fall.vy; fall.x += fall.vx; const land = 420 - tower.length*50 + cam, off = fall.x - tower.at(-1);
      if (!fall.miss && fall.y >= land) {
        if (Math.abs(off) <= 36) { tower.push(fall.x); c.spark(fall.x, land); c.score(n += 10); squash = 8; fall = null; x = 40; v = Math.min(3.5 + tower.length*.3, 9); }
        else { fall.miss = true; fall.vy = -5; fall.vx = Math.sign(off)*3; c.shake(); }
      }
      if (fall?.miss) { fall.a += .15*Math.sign(fall.vx); if (fall.y > 500) return c.over(n); }
    }
    k.clear(); tower.forEach((t,i) => k.text(i ? zoo[i%6] : 'gift', t, 420 - i*50 + cam + (i === tower.length-1 ? squash : 0), 44));
    k.text(zoo[tower.length%6], fall ? fall.x : x, fall ? fall.y : 50, 44, fall?.a);
  });
}),
game('wordle','letters','Yule Wordle','Guess 5-letter festive words. Solve as many in a row as you can.', c => {
  const words = shuffle('santa angel merry jolly sleigh holly candy carol bells frost snowy feast elves star gifts light cheer peace north pines cocoa berry'.split(' ').filter(w => w.length === 5));
  let w = 0, row = 0, guess = '', n = 0, rows;
  const board = c.el('div',''), keys = c.el('div','keys');
  const fresh = () => { board.replaceChildren(); rows = [...Array(6)].map(() => { const r = c.el('div','row',board); return [...Array(5)].map(() => c.el('i','',r)); }); row = 0; guess = ''; };
  const press = key => {
    if (key === '⌫') guess = guess.slice(0,-1);
    else if (key === 'Enter') {
      if (guess.length < 5) return;
      const a = words[w % words.length], left = [...a].filter((l,i) => guess[i] !== l);
      rows[row].forEach((t,i) => { const at = left.indexOf(guess[i]); let cls = 'miss'; if (guess[i] === a[i]) cls = 'hit'; else if (at >= 0) { cls = 'near'; left.splice(at,1); } t.style.animationDelay = i*.12 + 's'; t.className = cls; });
      if (guess === a) { n += 100 + (5-row)*20; c.score(n); w++; if (w === words.length) return c.over(n); row = 6; c.later(900, fresh); }
      else if (++row === 6) { c.over(n); document.getElementById('msg').textContent += ` The word was ${a.toUpperCase()}.`; }
      guess = ''; return;
    } else if (guess.length < 5) guess += key;
    rows[row]?.forEach((t,i) => t.textContent = guess[i] || '');
  };
  [...'qwertyuiopasdfghjklzxcvbnm','Enter','⌫'].forEach(l => { const b = c.el('button', l.length > 1 ? 'wide' : '', keys, l); b.onclick = () => { b.blur(); if (row < 6) press(l); }; });
  c.on(window, 'keydown', e => { if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || row > 5) return; const l = e.key === 'Backspace' ? '⌫' : e.key; if (l === 'Enter') e.preventDefault(); if (/^([a-z]|Enter|⌫)$/.test(l)) press(l); });
  fresh();
}),
game('gifts','gift','Gift Catch','Move the sack to catch gifts. Avoid coal. You have 3 lives.', c => {
  const k = c.canvas(); let x = 180, to = 180, items = [], t = 0, n = 0, lives = 3;
  const aim = e => to = k.pos(e); c.on(k.cv, 'pointermove', aim); c.on(k.cv, 'pointerdown', aim); c.dirs(dx => to = Math.max(25, Math.min(335, to + dx*60)));
  c.loop(() => {
    if (++t % Math.max(24, 55 - (n/20|0)) === 0) items.push({ x: 30+rnd(300), y: -20, vx: Math.random()*1.6-.8, vy: 1, a: 0, bad: Math.random() < .25 });
    const move = (to - x) * .2; x += move; k.clear();
    items = items.filter(i => {
      i.vy = Math.min(i.vy + .05, 4 + n/250); i.y += i.vy; i.x += i.vx; i.a += i.vx*.04; if (i.x < 15 || i.x > 345) i.vx = -i.vx;
      k.text(i.bad ? 'coal' : 'gift', i.x, i.y, 28, i.a);
      if (i.y > 392 && i.y < 440 && Math.abs(i.x-x) < 38) { if (i.bad) { lives--; c.shake(); } else { c.spark(i.x, i.y); c.score(n += 10); } return false; }
      if (i.y > 465) { if (!i.bad) { lives--; c.shake(); } return false; } return true;
    });
    k.text('sack', x, 420, 50, Math.max(-.3, Math.min(.3, move*.03)));
    for (let h = 0; h < lives; h++) k.text('heart', 22+h*24, 22, 16); if (lives <= 0) c.over(n);
  });
}),
game('flappy','sleigh','Sleigh Flight','Tap or press Space to fly between the pines.', c => {
  const k = c.canvas(); let y = 200, v = 0, pipes = [], t = 0, n = 0;
  const flap = () => { v = -6.2; sfx('flap'); };
  c.on(k.cv, 'pointerdown', flap); c.on(window, 'keydown', e => { if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); flap(); } });
  flap();
  c.loop( () => {
    v = Math.min(v + .34, 7.5); y += v; if (t++ % 110 === 0) pipes.push({ x: 360, gap: 60+rnd(200) });
    k.clear(); pipes.forEach(p => {
      p.x -= Math.min(2.2 + n/400, 3.6); k.rect('#1f8a5b', p.x, 0, 52, p.gap); k.rect('#1f8a5b', p.x, p.gap+135, 52, 450);
      k.rect('#fff', p.x-3, p.gap-8, 58, 8); k.rect('#fff', p.x-3, p.gap+135, 58, 8);
      if (!p.done && p.x < 30) { p.done = true; c.spark(80, y); c.score(n += 10); }
    });
    k.text('sleigh', 80, y, 36, Math.max(-.5, Math.min(1, v*.09)));
    if (y < 0 || y > 450 || pipes.some(p => p.x < 94 && p.x+52 > 66 && (y-12 < p.gap || y+12 > p.gap+135))) c.over(n);
    pipes = pipes.filter(p => p.x > -60);
  });
}),
game('merge','merge','Frost 2048','Merge matching tiles. Use arrow keys or swipe.', c => {
  const g = c.el('div','grid'); g.style.gridTemplateColumns = 'repeat(4,1fr)';
  const cells = [...Array(16)].map(() => c.el('button','',g)); let a = Array(16).fill(0), n = 0;
  const spawn = () => { const e = a.map((v,i) => v ? -1 : i).filter(i => i >= 0); if (e.length) a[e[rnd(e.length)]] = Math.random() < .9 ? 2 : 4; };
  const draw = () => cells.forEach((b,i) => { if (b.textContent !== String(a[i] || '')) { b.textContent = a[i] || ''; if (a[i]) c.pop(b); } b.style.background = a[i] ? `hsl(${200 - Math.log2(a[i])*22} 60% 38%)` : '#ffffff18'; });
  const slide = (x,y) => {
    let moved = false, gain = 0; const out = [...a];
    for (let l = 0; l < 4; l++) {
      const ids = [0,1,2,3].map(i => x ? l*4 + (x<0 ? i : 3-i) : (y<0 ? i : 3-i)*4 + l);
      const v = ids.map(i => a[i]).filter(Boolean), m = [];
      for (let i = 0; i < v.length; i++) if (v[i] === v[i+1]) { m.push(v[i]*2); gain += v[i]*2; i++; } else m.push(v[i]);
      ids.forEach((id,i) => { out[id] = m[i] || 0; if (out[id] !== a[id]) moved = true; });
    }
    return { out, moved, gain };
  };
  c.dirs((x,y) => {
    const r = slide(x,y); if (!r.moved) return; a = r.out; c.score(n += r.gain); spawn(); draw();
    if (![[1,0],[-1,0],[0,1],[0,-1]].some(d => slide(...d).moved)) c.over(n);
  });
  spawn(); spawn(); draw();
}),
game('memory','tree','Ornament Match','Find all 8 pairs. Fewer moves and less time score higher.', c => {
  const g = c.el('div','grid'); g.style.gridTemplateColumns = 'repeat(4,1fr)';
  let open = [], pairs = 0, moves = 0; const t = Date.now();
  shuffle('santa snowman tree gift bell deer cookie star'.split(' ').flatMap(x => [x,x])).forEach(face => {
    const b = c.el('button','card',g);
    b.onclick = () => {
      if (open.length > 1 || b.dataset.art) return; c.paint(b, face); c.pop(b, true); open.push(b);
      if (open.length < 2) return; c.score(++moves + ' moves');
      if (open[0].dataset.art === open[1].dataset.art) { open.forEach(o => c.pop(o)); open = []; if (++pairs === 8) c.over(Math.max(10, Math.round(2000 - moves*40 - (Date.now()-t)/200))); }
      else c.later(700, () => { open.forEach(o => c.paint(o)); open = []; });
    };
  });
}),
game('grinch','grinch','Bonk the Grinch','30 seconds. Tap the Grinch, spare Santa.', c => {
  const g = c.el('div','grid'); g.style.gridTemplateColumns = 'repeat(3,1fr)';
  let n = 0, left = 30; const info = c.el('p','',c.root,'30s left');
  const cells = [...Array(9)].map(() => { const b = c.el('button','',g); b.onpointerdown = () => { const a = b.dataset.art; if (!a) return; if (a !== 'grinch') c.shake(); n = Math.max(0, n + (a === 'grinch' ? 10 : -20)); c.score(n); c.paint(b); c.pop(b); }; return b; });
  c.every(700, () => { cells.forEach(b => c.paint(b)); const b = cells[rnd(9)]; c.paint(b, Math.random() < .75 ? 'grinch' : 'santa'); c.pop(b); });
  c.every(1000, () => { info.textContent = --left + 's left'; if (!left) c.over(n); });
}),
game('bells','bell','Bell Echo','Watch the bells ring, then repeat the tune.', c => {
  const g = c.el('div','grid'); g.style.gridTemplateColumns = '1fr 1fr';
  const audio = window.getFrostAudioContext(); let seq = [], i = 0, busy = true;
  const ring = k => { const o = audio.createOscillator(), v = audio.createGain(); o.frequency.value = [523,659,784,1047][k]; v.gain.setValueAtTime(.2, audio.currentTime); v.gain.exponentialRampToValueAtTime(.001, audio.currentTime+.35); o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime+.35); bells[k].style.filter = 'brightness(1.8)'; c.pop(bells[k]); c.later(300, () => bells[k].style.filter = ''); };
  const next = () => { busy = true; i = 0; seq.push(rnd(4)); seq.forEach((k,j) => c.later(700 + j*500, () => { ring(k); if (j === seq.length-1) busy = false; })); };
  const bells = ['#c8283c','#14553f','#b98512','#2b62a8'].map((col,k) => { const b = c.el('button','bell',g); c.paint(b, 'bell'); b.style.backgroundColor = col; b.onclick = () => { if (busy) return; ring(k); if (k !== seq[i]) return c.over((seq.length-1)*50); if (++i === seq.length) { busy = true; c.score(seq.length*50); c.later(500, next); } }; return b; });
  next();
}),
game('breaker','bauble','Bauble Breaker','Move the paddle to break every bauble.', c => {
  const k = c.canvas(); let px = 180, to = 180, x = 180, y = 380, speed = 5, vx = 2.5, vy = -4.3, n = 0, wall;
  const build = () => wall = [...Array(35)].map((_,i) => ({ x: 36 + (i%7)*48, y: 45 + (i/7|0)*34, art: ['bauble','star','gift'][i%3] }));
  const aim = e => to = k.pos(e); c.on(k.cv, 'pointermove', aim); c.on(k.cv, 'pointerdown', aim); c.dirs(dx => to = Math.max(42, Math.min(318, to + dx*60))); build();
  c.loop(() => {
    px += (Math.max(42, Math.min(318, to)) - px) * .35;
    for (let s = 0; s < 4; s++) {
      x += vx/4; y += vy/4;
      if (x < 7) vx = Math.abs(vx); if (x > 353) vx = -Math.abs(vx); if (y < 7) vy = Math.abs(vy);
      if (vy > 0 && y > 413 && y < 428 && Math.abs(x-px) < 49) { const a = Math.max(-1, Math.min(1, (x-px)/45)) * 1.05; vx = speed*Math.sin(a); vy = -speed*Math.cos(a); sfx('point'); }
      const h = wall.findIndex(b => Math.hypot(b.x-x, b.y-y) < 20);
      if (h >= 0) { const b = wall.splice(h,1)[0], nx = (x-b.x), ny = (y-b.y), l = Math.hypot(nx,ny) || 1, dot = (vx*nx + vy*ny)/l; if (dot < 0) { vx -= 2*dot*nx/l; vy -= 2*dot*ny/l; } if (Math.abs(vy) < 1.5) vy = vy < 0 ? -1.5 : 1.5; c.spark(b.x, b.y); c.score(n += 10); }
    }
    if (!wall.length) { build(); speed += .6; x = 180; y = 380; vx = 2; vy = -speed; }
    k.clear(); wall.forEach(b => k.text(b.art, b.x, b.y, 24));
    k.rect('#e8c77b', px-42, 420, 84, 10); k.text('snowball', x, y, 13); if (y > 465) c.over(n);
  });
})
];
