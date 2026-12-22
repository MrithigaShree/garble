(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const DECKS = window.DECKS;

  const TEAMS = [
    { c: '#F2603E', on: '#FFFFFF' },
    { c: '#5A55D8', on: '#FFFFFF' },
    { c: '#13907E', on: '#FFFFFF' },
    { c: '#F4B400', on: '#1B1A17' },
  ];

  const ICON = {
    food: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><path d="M8.5 7.5c0-1.3 1-1.7 1-3M12 7.5c0-1.3 1-1.7 1-3M15.5 7.5c0-1.3 1-1.7 1-3"/>',
    screen: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
    places: '<path d="M12 21s-6.5-6-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.3"/>',
    sayings: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/>',
    animals: '<circle cx="6.5" cy="10" r="1.7"/><circle cx="10" cy="6" r="1.7"/><circle cx="14.5" cy="6" r="1.7"/><circle cx="18" cy="10" r="1.7"/><path d="M8 17.2c0-2.8 1.9-5.2 4.2-5.2s4.2 2.4 4.2 5.2c0 1.8-1.6 2.6-3.1 2.1a3.5 3.5 0 0 0-2.2 0C9.6 19.8 8 19 8 17.2Z"/>',
    stuff: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    flip: '<path d="M4 11a8 8 0 0 1 14-4.5L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 13a8 8 0 0 1-14 4.5L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
    bulb: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    speak: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    swipe: '<path d="M4 12h15M14 7l5 5-5 5"/>',
    climb: '<path d="M4 19h5v-5h5V9h5V4"/>',
    mute: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  };
  const icon = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const vib = (p) => navigator.vibrate && navigator.vibrate(p);

  /* ───────── State ───────── */
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('garble') || '{}'); } catch (e) { /* ignore */ }
  const S = {
    decks: new Set((saved.decks || DECKS.map((d) => d.id)).filter((id) => DECKS.some((d) => d.id === id))),
    teams: (saved.teams && saved.teams.length >= 2 ? saved.teams : ['Team 1', 'Team 2']).slice(0, 4),
    time: saved.time || 60,
    goal: saved.goal || 10,
    sound: saved.sound !== false,
    level: ['easy', 'medium', 'hard', 'climb'].includes(saved.level) ? saved.level : 'climb',
    screen: '', scores: [], turn: 0, cycle: 0, pools: {}, round: [],
    card: null, cardEl: null, flipped: false, busy: false, over: false, paused: false,
    left: 0, end: 0, raf: 0, lastSec: 0, demoT: 0,
  };
  const save = () => {
    try { localStorage.setItem('garble', JSON.stringify({ decks: [...S.decks], teams: S.teams, time: S.time, goal: S.goal, sound: S.sound, level: S.level })); } catch (e) { /* ignore */ }
  };

  /* ───────── Sound ───────── */
  let ac;
  function tone(f, d, type = 'sine', v = 0.12, when = 0) {
    if (!S.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + when;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + d + 0.03);
      return o;
    } catch (e) { /* no audio */ }
  }
  const sfx = {
    got: () => { tone(660, 0.12, 'triangle', 0.13); tone(990, 0.2, 'triangle', 0.13, 0.08); },
    skip: () => tone(210, 0.14, 'triangle', 0.12),
    flip: () => tone(540, 0.06, 'triangle', 0.05),
    tick: () => tone(1046, 0.07, 'sine', 0.08),
    end: () => { tone(196, 0.55, 'sawtooth', 0.05); tone(147, 0.65, 'sawtooth', 0.05, 0.06); },
    start: () => { tone(523, 0.1, 'triangle', 0.1); tone(784, 0.16, 'triangle', 0.1, 0.09); },
    pop: () => tone(700 + Math.random() * 500, 0.09, 'triangle', 0.07),
  };

  // Winner's tune: a rising call, an answer, then a held chord.
  const N = { C3: 131, G3: 196, C4: 262, G4: 392, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568 };
  const TUNE = [
    ['G4', 0, 0.14], ['C5', 0.14, 0.14], ['E5', 0.28, 0.14], ['G5', 0.42, 0.34], ['E5', 0.8, 0.14], ['G5', 0.94, 0.5],
    ['A5', 1.55, 0.14], ['A5', 1.7, 0.14], ['A5', 1.85, 0.22], ['G5', 2.1, 0.14], ['A5', 2.25, 0.14], ['B5', 2.4, 0.22],
    ['C6', 2.7, 1.3], ['G5', 2.7, 1.3], ['E5', 2.7, 1.3], ['E6', 3.0, 1.0], ['G6', 3.3, 0.8],
  ];
  const BASS = [['C3', 0, 0.5], ['G3', 0.42, 0.5], ['C3', 0.94, 0.55], ['G3', 1.55, 0.5], ['G3', 2.1, 0.5], ['C3', 2.7, 1.3], ['C4', 2.7, 1.3]];
  let tune = [];
  function fanfare() {
    stopTune();
    TUNE.forEach(([n, at, d]) => { tune.push(tone(N[n], d + 0.12, 'triangle', 0.09, at)); tune.push(tone(N[n] * 2, d, 'sine', 0.025, at)); });
    BASS.forEach(([n, at, d]) => { tune.push(tone(N[n], d + 0.1, 'sine', 0.11, at)); });
  }
  function stopTune() {
    tune.forEach((o) => { try { o && o.stop(); } catch (e) { /* already ended */ } });
    tune = [];
  }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function burst(host, x, y) {
    if (calm.matches) return;
    for (let k = 0; k < 20; k++) {
      const d = DECKS[(Math.random() * DECKS.length) | 0];
      const el = document.createElement('i');
      el.style.cssText = `--c:${d.color};left:${x}px;top:${y}px;margin:-10px 0 0 -7px;animation:none`;
      host.appendChild(el);
      const a = Math.random() * Math.PI * 2;
      const r = 50 + Math.random() * 120;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r - 70;
      const sc = 0.5 + Math.random() * 0.6;
      const rot = Math.random() * 720 - 360;
      el.animate([
        { transform: `translate(0,0) rotate(0deg) scale(${sc})`, opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: `translate(${dx}px,${dy}px) rotate(${rot * 0.4}deg) scale(${sc})`, opacity: 1, offset: 0.28, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${dx * 1.3}px,${dy + 460}px) rotate(${rot}deg) scale(${sc})`, opacity: 0 },
      ], { duration: 1300 + Math.random() * 700, fill: 'forwards' }).onfinish = () => el.remove();
    }
  }

  /* ───────── Helpers ───────── */
  function show(name, html) {
    clearInterval(S.demoT);
    cancelAnimationFrame(S.raf);
    stopTune();
    S.screen = name;
    app.innerHTML = html;
  }

  function pattern(answer) {
    let first = true;
    return answer.split(' ').map((w) => `<span class="w">${[...w].map((ch) => {
      if (!/[a-z]/i.test(ch)) return `<i class="p">${esc(ch)}</i>`;
      const out = first ? `<i>${ch.toUpperCase()}</i>` : '<i></i>';
      first = false;
      return out;
    }).join('')}</span>`).join('');
  }

  function cardHTML(c, demo = false) {
    const d = DECKS[c.di];
    return `<div class="card" style="--c:${d.color};--on:${d.on}">
      <div class="deal">
        <div class="lift"><div class="inner">
          <div class="face front">
            ${icon(d.icon, 'watermark')}
            <div class="card-top">${icon(d.icon)}<span>${esc(d.name)}</span>${c.lv ? pips(c.lv) : ''}</div>
            <div class="phrase"><span>${esc(c.g)}</span></div>
            ${demo ? '' : `<div class="card-foot"><div class="hint">${pattern(c.a)}</div><button class="hint-btn" aria-label="Hint">${icon('bulb')}</button></div>`}
          </div>
          <div class="face back">
            <div class="card-top">${icon(d.icon)}<span>${esc(d.name)}</span></div>
            <div class="phrase"><span>${esc(c.a)}</span></div>
            ${demo ? '' : `<div class="card-foot"><div class="said">${esc(c.g)}</div></div>`}
          </div>
        </div></div>
        <div class="stamp yes">${icon('check')}</div>
        <div class="stamp no">${icon('x')}</div>
      </div>
    </div>`;
  }

  const LEVELS = ['easy', 'medium', 'hard'];
  const LEVEL_NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard', climb: 'Climb' };
  const pips = (lv) => `<span class="pips" aria-label="${LEVEL_NAME[LEVELS[lv - 1]]}">${[1, 2, 3].map((n) => `<i class="${n <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  const curLevel = () => (S.level === 'climb' ? LEVELS[Math.min(S.cycle, 2)] : S.level);

  // Shrink the phrase until it fits its card face.
  function fit(span) {
    const box = span.parentElement;
    const W = box.clientWidth - 4;
    const H = box.clientHeight - 16;
    if (W <= 0 || H <= 0) return;
    let size = Math.min(W * 0.2, 88);
    span.style.fontSize = size + 'px';
    while (size > 14 && (span.scrollWidth > W + 1 || span.offsetHeight > H)) {
      size -= 2;
      span.style.fontSize = size + 'px';
    }
  }
  const fitAll = (root = document) => $$('.phrase span', root).forEach(fit);
  let rT;
  window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => fitAll(), 80); });

  function board(highlight = -1) {
    return `<div class="board">${S.teams.map((t, i) => `
      <div class="score-row${i === highlight ? ' current' : ''}" style="--c:${TEAMS[i].c};--p:${Math.min(1, S.scores[i] / S.goal)}">
        <span class="dot"></span><b>${esc(t)}</b>
        <span class="num">${S.scores[i]}<small>/${S.goal}</small></span>
        <div class="track"><div class="fill"></div></div>
      </div>`).join('')}</div>`;
  }

  const seg = (key, vals, fmt = (v) => v) =>
    `<div class="seg" data-key="${key}">${vals.map((v) => `<button class="${S[key] === v ? 'on' : ''}" data-v="${v}">${fmt(v)}</button>`).join('')}</div>`;

  /* ───────── Home ───────── */
  const LOGO = 'GARBLE';
  const ROT = [-6, 4, -3, 5, -4, 3];
  const DEMO = [
    { di: 5, g: 'Two Thrush', a: 'Toothbrush' },
    { di: 3, g: 'Bray Call Egg', a: 'Break a leg' },
    { di: 0, g: 'Curl Leaf Rise', a: 'Curly fries' },
    { di: 4, g: 'Pork You Pine', a: 'Porcupine' },
    { di: 2, g: 'Toe Key Oh', a: 'Tokyo' },
  ];

  function teamsHTML() {
    return S.teams.map((t, i) => `
      <label class="team" style="--c:${TEAMS[i].c}">
        <span class="dot"></span>
        <input value="${esc(t)}" data-team="${i}" maxlength="16" spellcheck="false" autocomplete="off" aria-label="Team ${i + 1} name">
        ${S.teams.length > 2 ? `<button class="x" data-rm="${i}" aria-label="Remove team">${icon('x')}</button>` : ''}
      </label>`).join('') + (S.teams.length < 4 ? `<button class="add" data-add aria-label="Add team">${icon('plus')}</button>` : '');
  }

  function home() {
    show('home', `
    <section class="screen home">
      <button class="icon-btn corner sound" aria-label="Sound">${icon(S.sound ? 'speak' : 'mute')}</button>
      <header class="hero">
        <h1 class="logo" aria-label="Garble">${[...LOGO].map((ch, i) => {
          const d = DECKS[i];
          return `<span style="--c:${d.color};--on:${d.on};--rot:${ROT[i]}deg;--i:${i}">${ch}</span>`;
        }).join('')}</h1>
        <p class="tag">Say it out loud. Hear what it really says.</p>
        <div class="demo"></div>
      </header>
      <div class="setup">
        <div>
          <div class="label">Decks</div>
          <div class="decks">${DECKS.map((d) => `
            <button class="deck ${S.decks.has(d.id) ? 'on' : ''}" data-deck="${d.id}" style="--c:${d.color};--on:${d.on}" aria-pressed="${S.decks.has(d.id)}">
              ${icon(d.icon)}<span>${esc(d.name)}</span><span class="tick">${icon('check')}</span>
            </button>`).join('')}
          </div>
        </div>
        <div>
          <div class="label">Teams</div>
          <div class="teams">${teamsHTML()}</div>
        </div>
        <div>
          <div class="label">Level</div>
          ${seg('level', ['easy', 'medium', 'hard', 'climb'], (v) => (v === 'climb' ? `${icon('climb')}Climb` : `${pips(LEVELS.indexOf(v) + 1)}${LEVEL_NAME[v]}`))}
          <p class="note level-note">${levelNote()}</p>
        </div>
        <div class="row2">
          <div><div class="label">Timer</div>${seg('time', [30, 45, 60, 90], (v) => v + 's')}</div>
          <div><div class="label">Play to</div>${seg('goal', [5, 10, 15, 20])}</div>
        </div>
        <div class="play-wrap"><button class="primary start" data-primary ${S.decks.size ? '' : 'disabled'}>Play</button></div>
      </div>
    </section>`);

    runDemo();

    const scr = $('.home');
    scr.addEventListener('click', (e) => {
      const deck = e.target.closest('[data-deck]');
      if (deck) {
        const id = deck.dataset.deck;
        S.decks.has(id) ? S.decks.delete(id) : S.decks.add(id);
        deck.classList.toggle('on', S.decks.has(id));
        deck.setAttribute('aria-pressed', S.decks.has(id));
        $('.start').disabled = !S.decks.size;
        save();
        return;
      }
      const segBtn = e.target.closest('.seg button');
      if (segBtn) {
        const key = segBtn.parentElement.dataset.key;
        const v = segBtn.dataset.v;
        S[key] = isNaN(v) ? v : +v;
        if (key === 'level') $('.level-note').textContent = levelNote();
        $$('button', segBtn.parentElement).forEach((b) => b.classList.toggle('on', b === segBtn));
        save();
        return;
      }
      const rm = e.target.closest('[data-rm]');
      if (rm) {
        e.preventDefault();
        S.teams.splice(+rm.dataset.rm, 1);
        S.teams = S.teams.map((t, i) => (/^Team \d$/.test(t) ? `Team ${i + 1}` : t));
        $('.teams').innerHTML = teamsHTML();
        save();
        return;
      }
      if (e.target.closest('[data-add]')) {
        S.teams.push(`Team ${S.teams.length + 1}`);
        $('.teams').innerHTML = teamsHTML();
        save();
        return;
      }
      if (e.target.closest('.sound')) {
        S.sound = !S.sound;
        e.target.closest('.sound').innerHTML = icon(S.sound ? 'speak' : 'mute');
        save();
        sfx.flip();
        return;
      }
      if (e.target.closest('.start')) newGame();
    });
    scr.addEventListener('input', (e) => {
      if (e.target.dataset.team != null) { S.teams[+e.target.dataset.team] = e.target.value; save(); }
    });
    scr.addEventListener('focusout', (e) => {
      const i = e.target.dataset && e.target.dataset.team;
      if (i != null && !e.target.value.trim()) {
        S.teams[+i] = `Team ${+i + 1}`;
        e.target.value = S.teams[+i];
        save();
      }
    });
    scr.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('input')) e.target.blur();
    });
  }

  function levelNote() {
    return {
      easy: 'Real words, split where the syllables fall.',
      medium: 'The breaks move, so sounds slide between words.',
      hard: 'Long phrases where the sounds are only nearly right.',
      climb: 'Starts easy and gets harder every round.',
    }[S.level];
  }

  function runDemo() {
    const host = $('.demo');
    let i = 0;
    let step = 0;
    const put = () => { host.innerHTML = cardHTML(DEMO[i], true); fitAll(host); };
    put();
    S.demoT = setInterval(() => {
      const el = $('.card', host);
      if (step % 2 === 0) {
        el.classList.add('flipped');
        $('.lift', el).classList.add('a');
      } else {
        i = (i + 1) % DEMO.length;
        put();
      }
      step++;
    }, 1900);
  }

  /* ───────── Game flow ───────── */
  function newGame() {
    S.teams = S.teams.map((t, i) => t.trim() || `Team ${i + 1}`);
    save();
    S.scores = S.teams.map(() => 0);
    S.turn = 0;
    S.cycle = 0;
    S.pools = {};
    ready();
  }

  function draw() {
    const lv = curLevel();
    if (!S.pools[lv] || !S.pools[lv].length) {
      const n = LEVELS.indexOf(lv) + 1;
      S.pools[lv] = shuffle(DECKS.flatMap((d, di) => (S.decks.has(d.id) ? d[lv].map(([g, a]) => ({ di, g, a, lv: n })) : [])));
    }
    return S.pools[lv].pop();
  }

  function ready() {
    const t = TEAMS[S.turn];
    show('ready', `
    <section class="screen ready" style="--c:${t.c};--on:${t.on}">
      <button class="icon-btn quit" aria-label="End game">${icon('x')}</button>
      <div class="stage">
        <div class="chips">
          <span class="chip">Round ${S.cycle + 1}</span>
          <span class="chip">${pips(LEVELS.indexOf(curLevel()) + 1)}${S.level === 'climb' && S.turn === 0 && S.cycle > 0 && S.cycle < 3 ? 'Level up · ' : ''}${LEVEL_NAME[curLevel()]}</span>
        </div>
        <h2 class="team-big">${esc(S.teams[S.turn])}</h2>
        ${board(S.turn)}
        <button class="primary inverse go" data-primary>Start</button>
        <ol class="rules">
          <li>${icon('speak')}Read the card out loud</li>
          <li>${icon('flip')}Tap the card to check the answer</li>
          <li>${icon('swipe')}Swipe right if you got it, left to skip</li>
        </ol>
      </div>
    </section>`);
    $('.go').onclick = play;
    $('.quit').onclick = confirmEnd;
  }

  function play() {
    const t = TEAMS[S.turn];
    S.round = [];
    S.left = S.time;
    S.over = false;
    S.paused = false;
    S.busy = false;
    show('play', `
    <section class="screen play" style="--t:${t.c};--t-on:${t.on}">
      <div class="bar">
        <button class="icon-btn pause" aria-label="Pause">${icon('pause')}</button>
        <div class="who"><b>${esc(S.teams[S.turn])}</b><span class="pts">${S.scores[S.turn]}</span></div>
        <div class="clock"><svg viewBox="0 0 54 54"><circle class="track" cx="27" cy="27" r="23"/><circle class="prog" cx="27" cy="27" r="23"/></svg><span>${S.time}</span></div>
      </div>
      <div class="table"><div class="stack"><div class="ghost g2"></div><div class="ghost g1"></div></div></div>
      <div class="controls">
        <button class="ctl skip" aria-label="Skip"><span class="disc">${icon('x')}</span><span class="meta">Skip <kbd>←</kbd></span></button>
        <button class="ctl flip" aria-label="Flip"><span class="disc">${icon('flip')}</span><span class="meta">Flip <kbd>Space</kbd></span></button>
        <button class="ctl got" aria-label="Got it"><span class="disc">${icon('check')}</span><span class="meta">Got it <kbd>→</kbd></span></button>
      </div>
    </section>`);
    $('.skip').onclick = () => decide(false);
    $('.got').onclick = () => decide(true);
    $('.flip').onclick = flip;
    $('.pause').onclick = pause;
    $('.stack').addEventListener('click', (e) => { if (e.target.closest('.hint-btn')) toggleHint(); });
    sfx.start();
    nextCard();
    startTimer();
  }

  function nextCard() {
    S.card = draw();
    S.flipped = false;
    const stack = $('.stack');
    if (!stack) return;
    stack.insertAdjacentHTML('beforeend', cardHTML(S.card));
    S.cardEl = stack.lastElementChild;
    bindCard(S.cardEl);
    fitAll(S.cardEl);
  }

  function bindCard(el) {
    let sx = 0, sy = 0, dx = 0, dy = 0, drag = false, pid = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hint-btn') || S.busy || S.over || S.paused) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; dx = dy = 0; drag = true;
      el.setPointerCapture(pid);
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== pid) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      el.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${dx / 16}deg)`;
      el.style.setProperty('--sy', Math.max(0, Math.min(1, (dx - 20) / 110)));
      el.style.setProperty('--sn', Math.max(0, Math.min(1, (-dx - 20) / 110)));
    });
    const end = (e) => {
      if (!drag || e.pointerId !== pid) return;
      drag = false;
      el.classList.remove('dragging');
      const w = el.offsetWidth;
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) { el.style.transform = ''; flip(); return; }
      if (dx > w * 0.32) return decide(true);
      if (dx < -w * 0.32) return decide(false);
      el.style.transform = '';
      el.style.setProperty('--sy', 0);
      el.style.setProperty('--sn', 0);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  function flip() {
    const el = S.cardEl;
    if (!el || S.busy || S.over || S.paused) return;
    S.flipped = !S.flipped;
    el.classList.toggle('flipped', S.flipped);
    const lift = $('.lift', el);
    lift.classList.remove('a', 'b');
    lift.classList.add(S.flipped ? 'a' : 'b');
    sfx.flip();
  }

  function toggleHint() {
    if (!S.cardEl || S.over || S.paused) return;
    if (S.flipped) flip();
    S.cardEl.classList.toggle('hinted');
  }

  function decide(ok) {
    if (S.busy || !S.cardEl || S.over || S.paused) return;
    S.busy = true;
    const el = S.cardEl;
    S.round.push({ ...S.card, ok });
    S.card = null;
    if (ok) {
      S.scores[S.turn]++;
      const pts = $('.pts');
      pts.textContent = S.scores[S.turn];
      pts.classList.remove('pop'); void pts.offsetWidth; pts.classList.add('pop');
      sfx.got(); vib(15);
    } else {
      sfx.skip(); vib(8);
    }
    const dir = ok ? 1 : -1;
    el.style.setProperty(ok ? '--sy' : '--sn', 1);
    el.classList.add('out');
    const tf = getComputedStyle(el).transform;
    const cur = tf && tf !== 'none' ? new DOMMatrix(tf) : new DOMMatrix();
    el.style.transform = `translate(${cur.m41 + dir * window.innerWidth * 1.1}px, ${cur.m42 - 40}px) rotate(${dir * 28}deg)`;
    setTimeout(() => { S.busy = false; if (!S.over) nextCard(); }, 170);
    setTimeout(() => el.remove(), 650);
  }

  /* ───────── Timer ───────── */
  const CIRC = 2 * Math.PI * 23;
  function startTimer() {
    S.end = performance.now() + S.left * 1000;
    S.lastSec = Math.ceil(S.left);
    loop();
  }
  function loop() {
    const clock = $('.clock');
    if (!clock) return;
    const rem = Math.max(0, S.end - performance.now());
    S.left = rem / 1000;
    const sec = Math.ceil(S.left);
    $('.prog', clock).style.strokeDashoffset = CIRC * (1 - S.left / S.time);
    if (sec !== S.lastSec) {
      S.lastSec = sec;
      $('span', clock).textContent = sec;
      if (sec <= 3 && sec > 0) sfx.tick();
    }
    clock.classList.toggle('low', sec <= 10);
    if (rem <= 0) return timeUp();
    S.raf = requestAnimationFrame(loop);
  }

  function timeUp() {
    S.over = true;
    if (S.card) (S.pools[LEVELS[S.card.lv - 1]] ||= []).unshift(S.card); // unplayed card goes back under the deck
    S.card = null;
    sfx.end(); vib([70, 50, 70]);
    $('.play').insertAdjacentHTML('beforeend', '<div class="timesup"><span>Time’s up</span></div>');
    setTimeout(() => { if (S.screen === 'play') summary(); }, 1300);
  }

  function pause() {
    if (S.over || S.paused || S.screen !== 'play') return;
    S.paused = true;
    cancelAnimationFrame(S.raf);
    const scr = $('.play');
    scr.classList.add('paused');
    scr.insertAdjacentHTML('beforeend', `
      <div class="overlay"><div class="sheet">
        <h3>Paused</h3>
        <button class="primary resume" data-primary>Resume</button>
        <button class="ghost-btn end">End game</button>
      </div></div>`);
    $('.resume').onclick = resume;
    $('.end').onclick = home;
  }
  function resume() {
    if (!S.paused) return;
    S.paused = false;
    $('.overlay').remove();
    $('.play').classList.remove('paused');
    startTimer();
  }

  function confirmEnd() {
    if ($('.overlay')) return;
    $('.screen').insertAdjacentHTML('beforeend', `
      <div class="overlay" style="color:var(--ink)"><div class="sheet">
        <h3>End this game?</h3>
        <button class="primary yes">End game</button>
        <button class="ghost-btn no">Keep playing</button>
      </div></div>`);
    $('.overlay .yes').onclick = home;
    $('.overlay .no').onclick = () => $('.overlay').remove();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.screen === 'play') pause();
  });

  /* ───────── Round summary ───────── */
  function willWin() {
    if ((S.turn + 1) % S.teams.length !== 0) return -1;
    const max = Math.max(...S.scores);
    if (max < S.goal) return -1;
    return S.scores.filter((s) => s === max).length === 1 ? S.scores.indexOf(max) : -1;
  }

  function race() {
    const order = S.teams.map((_, i) => i).sort((a, b) => S.scores[b] - S.scores[a]);
    return `<div class="race-head"><span class="label">Standings</span><span class="label">First to ${S.goal}</span></div>` +
      order.map((i, k) => `
      <div class="lane${i === S.turn ? ' current' : ''}" style="--c:${TEAMS[i].c};--on:${TEAMS[i].on};--p:${Math.min(1, Math.max(0, S.scores[i]) / S.goal)}">
        <span class="rank">${k + 1}</span>
        <b>${esc(S.teams[i])}</b>
        <span class="num">${S.scores[i]}</span>
        <div class="lane-track"><div class="lane-fill"></div></div>
      </div>`).join('');
  }

  function miniHTML(r, i) {
    const d = DECKS[r.di];
    return `<button class="mini${r.ok ? ' ok' : ''}" data-i="${i}" style="--c:${d.color};--on:${d.on};--i:${i};--tilt:${((i * 37) % 7) - 3}deg" aria-pressed="${r.ok}">
      <span class="mini-top">${icon(d.icon)}${pips(r.lv)}<span class="badge">${icon(r.ok ? 'check' : 'x')}</span></span>
      <b>${esc(r.a)}</b>
      <small>${esc(r.g)}</small>
    </button>`;
  }

  function summary() {
    const t = TEAMS[S.turn];
    const got = S.round.filter((r) => r.ok).length;
    show('summary', `
    <section class="screen summary" style="--t:${t.c};--t-on:${t.on}">
      <div class="sum-wrap">
        <header class="sum-head">
          <div class="sum-title">
            <div class="label">Round ${S.cycle + 1} · ${LEVEL_NAME[curLevel()]}</div>
            <h2>${esc(S.teams[S.turn])}</h2>
            <div class="tally">
              <span class="t-yes">${icon('check')}<b class="n-got">${got}</b> got</span>
              <span class="t-no">${icon('x')}<b class="n-skip">${S.round.length - got}</b> skipped</span>
            </div>
          </div>
          <div class="big-gain"><span>+</span><b class="n-gain">${got}</b></div>
        </header>
        ${S.round.length ? `
          <div class="minis">${S.round.map(miniHTML).join('')}</div>
          <p class="note">Tap a card to fix a wrong call.</p>`
        : '<div class="no-cards">No cards played this round</div>'}
        <div class="race">${race()}</div>
      </div>
      <div class="play-wrap"><button class="primary next" data-primary></button></div>
    </section>`);
    const label = () => { $('.next').textContent = willWin() >= 0 ? 'See the winner' : 'Next team'; };
    label();
    const minis = $('.minis');
    if (minis) minis.addEventListener('click', (e) => {
      const b = e.target.closest('.mini');
      if (!b) return;
      const i = +b.dataset.i;
      const r = S.round[i];
      r.ok = !r.ok;
      S.scores[S.turn] += r.ok ? 1 : -1;
      const fresh = document.createElement('div');
      fresh.innerHTML = miniHTML(r, i).trim();
      const nb = fresh.firstElementChild;
      nb.classList.add('toggled');
      b.replaceWith(nb);
      const n = S.round.filter((x) => x.ok).length;
      $('.n-got').textContent = n;
      $('.n-skip').textContent = S.round.length - n;
      const g = $('.n-gain');
      g.textContent = n;
      g.parentElement.classList.remove('pop'); void g.offsetWidth; g.parentElement.classList.add('pop');
      $('.race').innerHTML = race();
      $('.race').classList.add('settled');
      label();
      r.ok ? sfx.got() : sfx.skip();
    });
    $('.next').onclick = () => {
      const w = willWin();
      if (w >= 0) return win(w);
      S.turn = (S.turn + 1) % S.teams.length;
      if (S.turn === 0) S.cycle++;
      ready();
    };
  }

  /* ───────── Winner ───────── */
  function win(i) {
    const t = TEAMS[i];
    const bits = Array.from({ length: 44 }, (_, k) => {
      const d = DECKS[k % DECKS.length];
      return `<i style="--c:${d.color};--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * 1.4).toFixed(2)}s;--t:${(2.6 + Math.random() * 2).toFixed(2)}s;--r:${Math.round(Math.random() * 900 - 450)}deg;--s:${(0.6 + Math.random() * 0.8).toFixed(2)}"></i>`;
    }).join('');
    show('win', `
    <section class="screen win" style="--c:${t.c};--on:${t.on}">
      <div class="confetti">${bits}</div>
      <div class="stage">
        <div class="label">Winner</div>
        <h2 class="team-big">${esc(S.teams[i])}</h2>
        ${board(i)}
        <div class="win-actions">
          <button class="primary inverse again" data-primary>Play again</button>
          <button class="ghost-btn homebtn">Home</button>
        </div>
      </div>
    </section>`);
    fanfare();
    $('.win').addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const host = $('.confetti');
      const box = host.getBoundingClientRect();
      burst(host, e.clientX - box.left, e.clientY - box.top);
      sfx.pop(); vib(8);
    });
    $('.again').onclick = newGame;
    $('.homebtn').onclick = home;
  }

  /* ───────── Keyboard ───────── */
  document.addEventListener('keydown', (e) => {
    if (e.target.matches && e.target.matches('input')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (S.screen === 'play' && !S.over) {
      if (S.paused) {
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); resume(); }
        return;
      }
      switch (e.key) {
        case ' ': case 'Enter': case 'ArrowUp': case 'ArrowDown': e.preventDefault(); flip(); break;
        case 'ArrowRight': e.preventDefault(); decide(true); break;
        case 'ArrowLeft': e.preventDefault(); decide(false); break;
        case 'h': case 'H': toggleHint(); break;
        case 'Escape': pause(); break;
      }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && (document.activeElement === document.body || !document.activeElement)) {
      const b = $('[data-primary]');
      if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  });

  document.fonts && document.fonts.ready.then(() => fitAll());
  home();
})();
