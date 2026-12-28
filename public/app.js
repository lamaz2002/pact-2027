(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const MAX_GOAL = 60;
  const FLAG_URL = (cc, w) => `https://flagcdn.com/w${w}/${cc.toLowerCase()}.png`;

  // ------------------------------------------------------------------ texts
  const T = {
    ar: {
      htmlTitle: 'ميثاق ٢٠٢٧ | 2027 Stranger Pact',
      title: 'ميثاق ٢٠٢٧',
      tag: 'اكتب هدفك لسنة ٢٠٢٧، ونربطه بخيط أحمر مع هدف غريب. بدون حسابات.',
      label: 'هدفك لعام ٢٠٢٧',
      placeholders: ['مثال: أتعلم السباحة', 'مثال: أقرأ ١٢ كتابًا', 'مثال: أسافر لبلد جديد', 'مثال: أنام بدري'],
      submit: 'اربط هدفي بغريب',
      sending: 'لحظة…',
      counterZero: 'كن أول من يعقد ميثاقًا ✨',
      counter: '{n} ميثاق حتى الآن',
      foot: 'مجهول تمامًا. نحفظ هدفك والدولة فقط، ويُحذف بعد ٣٠ يومًا.',
      you: 'هدفك',
      stranger: 'غريب من {c}',
      strangerUnknown: 'غريب من مكان ما في العالم',
      seed: 'هدف افتتاحي من الموقع',
      written: 'كُتب',
      moments: 'كُتب قبل لحظات',
      pactTitle: 'ميثاق ٢٠٢٧',
      caption: '{n} ميثاق يطير نحو ٢٠٢٧',
      share: 'شارك الميثاق',
      download: 'حمّل البطاقة',
      again: 'ميثاق جديد',
      report: 'إبلاغ عن هدف الغريب',
      reported: 'شكرًا، وصلنا بلاغك 💜',
      copied: 'تم نسخ الرابط',
      shareText: 'عقدت ميثاق ٢٠٢٧ مع غريب 🏮 جرّبها:',
      cardFoot: 'اربط هدفك لـ٢٠٢٧ بغريب',
      langBtn: 'English',
      errors: {
        invalid: 'اكتب هدفًا قصيرًا (من حرفين إلى ٦٠ حرفًا).',
        blocked: 'هذا النص غير مناسب، جرّب صياغة ثانية.',
        links: 'بدون روابط أو حسابات أو أرقام تواصل، من فضلك.',
        selfharm: 'يبدو أن هذا ثقيل. هذه المساحة للأهداف الخفيفة. وإذا كنت تمر بوقت صعب، تكلّم مع شخص تثق فيه، فأنت تستحق الدعم 💜',
        rate: 'وصلت للحد اليومي (٥ مواثيق). ارجع بكرة 💜',
        net: 'ما قدرت أتصل بالسيرفر، جرّب مرة ثانية.',
        server: 'صار خطأ عندنا، جرّب بعد شوي.',
      },
    },
    en: {
      htmlTitle: '2027 Stranger Pact | ميثاق ٢٠٢٧',
      title: '2027 Pact',
      tag: "Write one goal for 2027 and we'll tie it to a stranger's with a red thread. No accounts.",
      label: 'Your goal for 2027',
      placeholders: ['e.g. Learn to swim', 'e.g. Read 12 books', 'e.g. Visit a new country', 'e.g. Sleep earlier'],
      submit: "Tie my goal to a stranger's",
      sending: 'One moment…',
      counterZero: 'Be the first to make a pact ✨',
      counter: '{n} pacts so far',
      foot: 'Fully anonymous. We only keep your goal and country, deleted after 30 days.',
      you: 'Your goal',
      stranger: 'A stranger from {c}',
      strangerUnknown: 'A stranger from somewhere in the world',
      seed: 'An opening goal from the site',
      written: 'Written',
      moments: 'Written moments ago',
      pactTitle: '2027 Pact',
      caption: '{n} pacts floating toward 2027',
      share: 'Share the pact',
      download: 'Download card',
      again: 'New pact',
      report: "Report the stranger's goal",
      reported: 'Thank you, report received 💜',
      copied: 'Link copied',
      shareText: 'I made a 2027 pact with a stranger 🏮 Try it:',
      cardFoot: "Tie your 2027 goal to a stranger's",
      langBtn: 'عربي',
      errors: {
        invalid: 'Write a short goal (2 to 60 characters).',
        blocked: "That doesn't look right. Try wording it differently.",
        links: 'No links, handles or contact numbers, please.',
        selfharm: "That sounds heavy. This space is for light goals. If you're going through a hard time, please talk to someone you trust. You deserve support 💜",
        rate: "You've reached today's limit (5 pacts). Come back tomorrow 💜",
        net: "Couldn't reach the server. Please try again.",
        server: 'Something went wrong on our side. Try again soon.',
      },
    },
  };

  // ------------------------------------------------------------------ state
  const state = { lang: 'ar', res: null, total: 0, cardBlob: null, finaleStarted: false, timers: [] };
  const t = () => T[state.lang];
  const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
  const number = (n) => new Intl.NumberFormat(state.lang === 'ar' ? 'ar' : 'en').format(n);
  const rnd = (a, b) => a + Math.random() * (b - a);

  function pickLang() {
    const q = new URLSearchParams(location.search).get('locale');
    if (q === 'ar' || q === 'en') return q;
    try {
      const saved = localStorage.getItem('pact-lang');
      if (saved === 'ar' || saved === 'en') return saved;
    } catch {}
    return (navigator.language || 'ar').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }

  function countryName(cc) {
    try {
      return new Intl.DisplayNames([state.lang], { type: 'region' }).of(cc) || cc;
    } catch {
      return cc;
    }
  }

  // ------------------------------------------------------------------ static texts / language
  function applyLang() {
    const x = t();
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = x.htmlTitle;
    $('#tTitle').textContent = x.title;
    $('#tTag').textContent = x.tag;
    $('#tLabel').textContent = x.label;
    $('#goal').placeholder = x.placeholders[Math.floor(Math.random() * x.placeholders.length)];
    $('#submit').textContent = x.submit;
    $('#foot').textContent = x.foot;
    $('#langBtn').textContent = x.langBtn;
    $('#shareBtn').textContent = x.share;
    $('#dlBtn').textContent = x.download;
    $('#againBtn').textContent = x.again;
    $('#reportBtn').textContent = x.report;
    renderCounter();
  }

  function renderCounter() {
    const x = t();
    $('#counter').textContent = state.total > 0 ? fmt(x.counter, { n: number(state.total) }) : x.counterZero;
  }

  function setLang(lang) {
    state.lang = lang;
    try { localStorage.setItem('pact-lang', lang); } catch {}
    const u = new URL(location.href);
    u.searchParams.set('locale', lang);
    history.replaceState(null, '', u);
    applyLang();
  }

  // ------------------------------------------------------------------ network
  async function post(path, body) {
    let res;
    try {
      res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    } catch {
      throw Object.assign(new Error('net'), { code: 'net' });
    }
    let data = null;
    try { data = await res.json(); } catch {}
    if (!res.ok) {
      const code = (data && data.error) || 'server';
      throw Object.assign(new Error(code), { code });
    }
    return data;
  }

  async function loadStats() {
    try {
      const r = await fetch('/api/stats', { cache: 'no-store' });
      if (r.ok) state.total = (await r.json()).total || 0;
    } catch {}
    renderCounter();
  }

  // ------------------------------------------------------------------ form
  function showError(code) {
    const el = $('#error');
    el.textContent = t().errors[code] || t().errors.server;
    el.classList.toggle('soft', code === 'selfharm');
    el.hidden = false;
  }

  async function onSubmit(e) {
    e.preventDefault();
    const goal = $('#goal').value.replace(/\s+/g, ' ').trim();
    $('#error').hidden = true;
    if ([...goal].length < 2) return showError('invalid');

    const btn = $('#submit');
    btn.disabled = true;
    btn.textContent = t().sending;
    try {
      const res = await post('/api/pact', { goal, locale: state.lang });
      state.total = res.total;
      play(res);
    } catch (err) {
      showError(err.code);
    } finally {
      btn.disabled = false;
      btn.textContent = t().submit;
    }
  }

  // ------------------------------------------------------------------ pact screen
  function flagEl(cc) {
    const img = new Image();
    img.className = 'flag';
    img.alt = '';
    img.width = 22;
    img.height = 16;
    img.src = FLAG_URL(cc, 40);
    img.srcset = `${FLAG_URL(cc, 80)} 2x`;
    img.onerror = () => {
      const s = document.createElement('span');
      s.className = 'flag-code';
      s.textContent = cc;
      img.replaceWith(s);
    };
    return img;
  }

  function fillWho(el, label, cc) {
    el.textContent = '';
    if (cc) el.appendChild(flagEl(cc));
    const s = document.createElement('span');
    s.textContent = label;
    el.appendChild(s);
  }

  function labels() {
    const x = t();
    const { me, match } = state.res;
    const mine = x.you;
    let theirs;
    if (match.seeded) theirs = x.seed;
    else if (match.country) theirs = fmt(x.stranger, { c: countryName(match.country) });
    else theirs = x.strangerUnknown;
    return { mine, theirs, myCountry: me.country, theirCountry: match.seeded ? null : match.country };
  }

  function agoText(ms) {
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 90) return t().moments;
    const rtf = new Intl.RelativeTimeFormat(state.lang, { numeric: 'auto' });
    let r;
    if (s < 3600) r = rtf.format(-Math.round(s / 60), 'minute');
    else if (s < 86400) r = rtf.format(-Math.round(s / 3600), 'hour');
    else r = rtf.format(-Math.round(s / 86400), 'day');
    return `${t().written} ${r}`;
  }

  function renderPact() {
    const x = t();
    const { match } = state.res;
    const l = labels();
    $('#pactTitle').textContent = x.pactTitle;
    fillWho($('#whoMine'), l.mine, l.myCountry);
    fillWho($('#whoTheirs'), l.theirs, l.theirCountry);
    $('#goalMine').textContent = state.lastGoal;
    $('#goalTheirs').textContent = match.goal;
    $('#ago').textContent = match.createdAt ? agoText(match.createdAt) : '';
    $('#caption').textContent = fmt(x.caption, { n: number(state.res.total) });
    $('#reportBtn').hidden = !match.id;
    $('#reportBtn').disabled = false;
  }

  // Draws the red thread between the two cards (positions measured from the real layout).
  function layoutThread() {
    const pairs = $('#pairs');
    const pr = pairs.getBoundingClientRect();
    const a = $('.card.mine').getBoundingClientRect();
    const b = $('.card.theirs').getBoundingClientRect();
    const w = pr.width, h = pr.height;
    const cx = w / 2;
    const y1 = a.bottom - pr.top;
    const y2 = b.top - pr.top;
    const ym = (y1 + y2) / 2;
    const svg = $('#thread');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const d1 = `M ${cx} ${y1} C ${cx + 46} ${y1 + 26}, ${cx - 46} ${ym - 26}, ${cx} ${ym}`;
    const d2 = `M ${cx} ${ym} C ${cx + 46} ${ym + 26}, ${cx - 46} ${y2 - 26}, ${cx} ${y2}`;
    for (const [id, d] of [['#p1', d1], ['#p2', d2]]) {
      const p = $(id);
      p.setAttribute('d', d);
      p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2);
    }
    for (const [id, y] of [['#a1', y1], ['#a2', y2]]) {
      $(id).setAttribute('cx', cx);
      $(id).setAttribute('cy', y);
    }
    $('#knot').setAttribute('transform', `translate(${cx} ${ym})`);
  }

  function clearTimers() {
    state.timers.forEach(clearTimeout);
    state.timers = [];
  }

  function play(res) {
    state.res = res;
    state.lastGoal = $('#goal').value.replace(/\s+/g, ' ').trim();
    state.cardBlob = null;
    state.finaleStarted = false;
    clearTimers();

    renderPact();
    const pact = $('#pact');
    $('#form').hidden = true;
    pact.hidden = false;
    document.body.classList.add('in-pact');
    document.body.classList.remove('night');
    pact.classList.remove('run', 'fast', 'done');
    window.scrollTo(0, 0);
    layoutThread();
    void pact.offsetWidth; // restart animations
    pact.classList.add('run');

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finishNow();
    state.timers.push(setTimeout(startFinale, 3300), setTimeout(() => pact.classList.add('done'), 4400));
  }

  function finishNow() {
    clearTimers();
    $('#pact').classList.add('fast', 'done');
    startFinale();
  }

  // Tap anywhere on the pact screen to skip the animation.
  function onSkip(e) {
    const pact = $('#pact');
    if (pact.hidden || pact.classList.contains('done') || e.target.closest('button')) return;
    finishNow();
  }

  // ------------------------------------------------------------------ finale: sky lanterns
  function startFinale() {
    if (state.finaleStarted) return;
    state.finaleStarted = true;
    document.body.classList.add('night');
    launchLanterns(state.res.total);
  }

  function launchLanterns(total) {
    const sky = $('#sky');
    sky.textContent = '';
    const real = Math.min(total, 36); // real pacts: full size
    const ambient = Math.max(0, 20 - real); // a few far, faint ones so an early sky is not empty

    const add = (cls, size, x, dur, delay) => {
      const l = document.createElement('div');
      l.className = 'lantern ' + cls;
      l.appendChild(document.createElement('i'));
      l.style.setProperty('--s', size + 'px');
      l.style.setProperty('--x', x + '%');
      l.style.setProperty('--d', dur + 's');
      l.style.setProperty('--delay', delay + 's');
      l.style.setProperty('--sw', rnd(2.4, 4.2).toFixed(2) + 's');
      l.style.setProperty('--ry', rnd(12, 82).toFixed(0) + 'vh');
      sky.appendChild(l);
    };

    add('mine', 62, 46, 16, 0.2);
    for (let i = 1; i < real; i++) add('', rnd(26, 44).toFixed(0), rnd(3, 92).toFixed(1), rnd(11, 20).toFixed(1), rnd(0, 6).toFixed(1));
    for (let i = 0; i < ambient; i++) add('far', rnd(12, 20).toFixed(0), rnd(3, 94).toFixed(1), rnd(14, 24).toFixed(1), rnd(0, 8).toFixed(1));
  }

  function makeStars() {
    const shadows = [];
    for (let i = 0; i < 46; i++) {
      shadows.push(`${rnd(0, 100).toFixed(1)}vw ${rnd(0, 70).toFixed(1)}vh 0 ${Math.random() < 0.25 ? 1 : 0}px rgba(255,255,255,${rnd(0.3, 0.9).toFixed(2)})`);
    }
    $('#stars').style.boxShadow = shadows.join(',');
  }

  // ------------------------------------------------------------------ actions
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast.id);
    toast.id = setTimeout(() => el.classList.remove('show'), 2400);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    toast(t().copied);
  }

  async function onShare() {
    const url = location.origin + '/';
    const text = t().shareText;
    try {
      const blob = await getCardBlob();
      const file = new File([blob], 'pact-2027.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${url}` });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    copyText(url);
  }

  async function onDownload() {
    try {
      const blob = await getCardBlob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'pact-2027.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch {
      toast(t().errors.server);
    }
  }

  async function onReport() {
    const id = state.res && state.res.match.id;
    if (!id) return;
    $('#reportBtn').disabled = true;
    try {
      await post('/api/report', { id });
      $('#reportBtn').hidden = true;
      toast(t().reported);
    } catch (err) {
      $('#reportBtn').disabled = false;
      toast(t().errors[err.code] || t().errors.server);
    }
  }

  function onAgain() {
    clearTimers();
    $('#sky').textContent = '';
    document.body.classList.remove('night', 'in-pact');
    $('#pact').hidden = true;
    $('#pact').classList.remove('run', 'fast', 'done');
    $('#form').hidden = false;
    $('#goal').value = '';
    $('#count').textContent = `0/${MAX_GOAL}`;
    $('#error').hidden = true;
    state.res = null;
    applyLang();
    loadStats();
    $('#goal').focus();
  }

  // ------------------------------------------------------------------ share card (PNG, 1080x1920)
  function getCardBlob() {
    if (!state.cardBlob) state.cardBlob = buildCard();
    return state.cardBlob;
  }

  function loadImg(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 3000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = url;
    });
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW) {
    const lines = [];
    let line = '';
    const push = () => { if (line) lines.push(line); line = ''; };
    for (const word of text.split(' ')) {
      if (ctx.measureText(word).width > maxW) {
        push();
        for (const ch of [...word]) {
          if (ctx.measureText(line + ch).width > maxW) push();
          line += ch;
        }
        continue;
      }
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxW) line = test;
      else { push(); line = word; }
    }
    push();
    return lines;
  }

  function drawLantern(ctx, x, y, s) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, s * 2.4);
    glow.addColorStop(0, 'rgba(255,200,107,0.5)');
    glow.addColorStop(1, 'rgba(255,200,107,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, s * 2.4, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(x, y - s * 0.6, x, y + s * 0.7);
    g.addColorStop(0, '#FFC86B');
    g.addColorStop(1, '#F58DB4');
    ctx.fillStyle = g;
    rrect(ctx, x - s / 2, y - s * 0.62, s, s * 1.25, s * 0.38);
    ctx.fill();
  }

  function drawBow(ctx, cx, cy, k) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(k, k);
    ctx.fillStyle = '#D63E8C';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    for (const sgn of [-1, 1]) {
      ctx.save();
      ctx.translate(9 * sgn, -2);
      ctx.rotate((28 * sgn * Math.PI) / 180);
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#D63E8C';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 4); ctx.lineTo(-8, 17);
    ctx.moveTo(2, 4); ctx.lineTo(8, 17);
    ctx.stroke();
    ctx.fillStyle = '#B52B73';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  async function buildCard() {
    const W = 1080, H = 1920;
    const x = t();
    const l = labels();
    const FONT = "'Cairo','Segoe UI',system-ui,sans-serif";
    try { await Promise.all([document.fonts.load(`800 60px Cairo`), document.fonts.load(`600 40px Cairo`)]); } catch {}

    const [myFlag, theirFlag] = await Promise.all([
      l.myCountry ? loadImg(FLAG_URL(l.myCountry, 160)) : null,
      l.theirCountry ? loadImg(FLAG_URL(l.theirCountry, 160)) : null,
    ]);

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
    bg.addColorStop(0, '#F6F0FF');
    bg.addColorStop(1, '#FFE3F0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (const [lx, ly, ls] of [[120, 160, 40], [300, 90, 26], [880, 130, 46], [980, 300, 28], [60, 380, 30], [760, 60, 22],
      [140, 1560, 34], [960, 1600, 44], [250, 1810, 24], [840, 1810, 30], [80, 1850, 22], [640, 1545, 20]]) drawLantern(ctx, lx, ly, ls);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#3A2A4D';
    ctx.direction = state.lang === 'ar' ? 'rtl' : 'ltr';
    ctx.font = `800 120px ${FONT}`;
    ctx.fillText(x.pactTitle, W / 2, 285);
    ctx.fillStyle = '#F2B84B';
    rrect(ctx, W / 2 - 90, 352, 180, 10, 5);
    ctx.fill();
    ctx.direction = 'ltr';
    ctx.fillStyle = '#7C6A92';
    ctx.font = `600 40px ${FONT}`;
    ctx.fillText(state.lang === 'ar' ? '2027 STRANGER PACT' : 'ميثاق ٢٠٢٧', W / 2, 425);

    const cardW = 880, cardX = (W - cardW) / 2, cardH = 360;
    const cardA = 490, cardB = 1110; // thread runs between them (270px apart)
    const cards = [
      { y: cardA, fill: '#FFFFFF', who: l.mine, flag: myFlag, code: l.myCountry, goal: state.lastGoal },
      { y: cardB, fill: '#FFE3EF', who: l.theirs, flag: theirFlag, code: l.theirCountry, goal: state.res.match.goal },
    ];

    for (const cd of cards) {
      ctx.save();
      ctx.shadowColor = 'rgba(120,80,170,0.18)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = cd.fill;
      rrect(ctx, cardX, cd.y, cardW, cardH, 56);
      ctx.fill();
      ctx.restore();

      // who + flag
      ctx.font = `600 38px ${FONT}`;
      ctx.direction = /[؀-ۿ]/.test(cd.who) ? 'rtl' : 'ltr';
      const tw = ctx.measureText(cd.who).width;
      const fw = cd.code ? 54 : 0, gap = cd.code ? 16 : 0;
      let sx = W / 2 - (fw + gap + tw) / 2;
      const wy = cd.y + 84;
      if (cd.code) {
        if (cd.flag) {
          const fh = (cd.flag.height / cd.flag.width) * fw;
          ctx.save();
          rrect(ctx, sx, wy - 34, fw, 38, 6);
          ctx.clip();
          ctx.drawImage(cd.flag, sx, wy - 34 - (fh - 38) / 2, fw, fh);
          ctx.restore();
        } else {
          ctx.fillStyle = '#7C6A92';
          ctx.font = `800 26px ${FONT}`;
          ctx.direction = 'ltr';
          ctx.fillText(cd.code, sx + fw / 2, wy - 6);
          ctx.font = `600 38px ${FONT}`;
        }
        sx += fw + gap;
      }
      ctx.fillStyle = '#7C6A92';
      ctx.font = `600 38px ${FONT}`;
      ctx.direction = /[؀-ۿ]/.test(cd.who) ? 'rtl' : 'ltr';
      ctx.fillText(cd.who, sx + tw / 2, wy);

      // goal text (auto-shrinks to fit)
      ctx.fillStyle = '#3A2A4D';
      ctx.direction = /[؀-ۿ]/.test(cd.goal) ? 'rtl' : 'ltr';
      // largest font that fits in 2 lines, else 3, else 4
      let size = 76, lines;
      fit: for (const maxLines of [2, 3, 4]) {
        for (size = 76; size >= 40; size -= 4) {
          ctx.font = `800 ${size}px ${FONT}`;
          lines = wrapLines(ctx, cd.goal, cardW - 120);
          if (lines.length <= maxLines) break fit;
        }
      }
      const lh = size * 1.35;
      const top = cd.y + 120 + (cardH - 140 - lines.length * lh) / 2 + size * 0.95;
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, top + i * lh));
    }

    // red thread + bow
    const y1 = cardA + cardH, y2 = cardB, ym = (y1 + y2) / 2;
    ctx.strokeStyle = '#D63E8C';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W / 2, y1);
    ctx.bezierCurveTo(W / 2 + 90, y1 + 55, W / 2 - 90, ym - 55, W / 2, ym);
    ctx.bezierCurveTo(W / 2 + 90, ym + 55, W / 2 - 90, y2 - 55, W / 2, y2);
    ctx.stroke();
    for (const ay of [y1, y2]) {
      ctx.fillStyle = '#D63E8C';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(W / 2, ay, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawBow(ctx, W / 2, ym, 2.6);

    // footer
    ctx.direction = state.lang === 'ar' ? 'rtl' : 'ltr';
    ctx.fillStyle = '#3A2A4D';
    ctx.font = `800 46px ${FONT}`;
    ctx.fillText(x.cardFoot, W / 2, 1650);
    ctx.direction = 'ltr';
    ctx.fillStyle = '#7C6A92';
    ctx.font = `600 38px ${FONT}`;
    ctx.fillText(location.host, W / 2, 1715);

    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'));
  }

  // ------------------------------------------------------------------ init
  function init() {
    state.lang = pickLang();
    applyLang();
    makeStars();
    loadStats();

    const input = $('#goal');
    input.addEventListener('input', () => { $('#count').textContent = `${[...input.value].length}/${MAX_GOAL}`; $('#error').hidden = true; });
    $('#goalForm').addEventListener('submit', onSubmit);
    $('#langBtn').addEventListener('click', () => setLang(state.lang === 'ar' ? 'en' : 'ar'));
    $('#shareBtn').addEventListener('click', onShare);
    $('#dlBtn').addEventListener('click', onDownload);
    $('#againBtn').addEventListener('click', onAgain);
    $('#reportBtn').addEventListener('click', onReport);
    $('#pact').addEventListener('click', onSkip);

    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (!$('#pact').hidden) layoutThread(); }, 120);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (!$('#pact').hidden) layoutThread(); });
    }
  }

  init();
})();
