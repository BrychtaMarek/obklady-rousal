(function () {
  'use strict';
  var T = window.Tiles, C = window.SITE || {}, $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nb = '\u00a0';

  /* ---------- kontakt z config.js ---------- */
  if (C.phone) $$('[data-phone]').forEach(function (a) { a.textContent = C.phone; a.href = 'tel:' + C.phone.replace(/\s/g, ''); a.hidden = false; });
  if (C.email) $$('a[href^="mailto:"]').forEach(function (a) { a.href = 'mailto:' + C.email; a.textContent = C.email; });

  /* ---------- stav návrhu ---------- */
  var S = { room: 'bath', surface: 'wall', wall: { f: 1, p: 3, c: 3, g: 0 }, floor: { f: 3, p: 0, c: 7, g: 1 } };
  var PRESETS = {
    bath: { room: 'bath', surface: 'wall', wall: { f: 1, p: 3, c: 3, g: 0 }, floor: { f: 3, p: 0, c: 7, g: 1 } },
    kitchen: { room: 'kitchen', surface: 'wall', wall: { f: 1, p: 2, c: 2, g: 0 }, floor: { f: 4, p: 1, c: 7, g: 1 } },
    wall: { room: 'bath', surface: 'wall', wall: { f: 4, p: 0, c: 6, g: 1 }, floor: { f: 4, p: 1, c: 5, g: 2 } },
    floor: { room: 'kitchen', surface: 'floor', wall: { f: 0, p: 0, c: 0, g: 1 }, floor: { f: 1, p: 3, c: 1, g: 1 } }
  };
  (function fromHash() {
    var m = /^#navrh-(b|k)-(\d)(\d)(\d)(\d)-(\d)(\d)(\d)(\d)$/.exec(location.hash); if (!m) return;
    var n = m.slice(2).map(Number), ok = function (a) { return a[0] < 5 && a[1] < 4 && a[2] < 8 && a[3] < 4 && T.allowed(a[0], a[1]); };
    if (!ok(n.slice(0, 4)) || !ok(n.slice(4))) return;
    S.room = m[1] === 'b' ? 'bath' : 'kitchen';
    S.wall = { f: n[0], p: n[1], c: n[2], g: n[3] }; S.floor = { f: n[4], p: n[5], c: n[6], g: n[7] };
  })();
  function code() { var j = function (x) { return '' + x.f + x.p + x.c + x.g; }; return '#navrh-' + S.room[0] + '-' + j(S.wall) + '-' + j(S.floor); }
  function link() { return location.href.split('#')[0] + code(); }
  function describe(x) {
    return T.COLORS[x.c].name + ' ' + T.FORMATS[x.f].name.replace(/ /g, nb) + ', ' + T.PATTERNS[x.p].name.toLowerCase() + ', ' + T.GROUTS[x.g].name.toLowerCase() + ' spára';
  }

  /* ---------- náhled ---------- */
  var cv = $('#studio'), poster = $('.poster');
  var studio = T.Studio(cv, { still: calm, onlost: function () { cv.classList.remove('on'); poster.src = 'assets/img/hero-hotovo.webp'; } });
  window.nahled = studio;
  var narrow = matchMedia('(max-width: 860px)');
  function aim() { if (studio) studio.focus(narrow.matches ? 0.97 : 1, 0.62); }
  narrow.addEventListener('change', aim); aim();
  var first = true;
  function showRoom() {
    if (!studio) { poster.src = 'assets/img/hero-hotovo.webp'; $('#panel').hidden = true; $('.room').hidden = true; return; }
    var want = S.room;
    studio.room(want).then(function () {
      if (S.room !== want) return;
      if (first) { first = false; studio.set('wall', S.wall, 350); studio.set('floor', S.floor, 900); }
      cv.classList.add('on'); snapSoon();
    }).catch(function () { cv.classList.remove('on'); poster.src = 'assets/img/hero-hotovo.webp'; });
  }
  if (studio) window.addEventListener('load', function () { setTimeout(function () { studio.preload(S.room === 'bath' ? 'kitchen' : 'bath').catch(function () {}); }, 2500); });

  /* ---------- ovládání ---------- */
  function mini(kind, i) {
    var r = '', W = 30, H = 30, g = 1.4, rect = function (x, y, w, h) { r += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; };
    if (kind === 'f') {
      var f = T.FORMATS[i], k = 30, w = k * Math.pow(f.w / 1.2, 0.55), h = w * f.h / f.w;
      W = 36; H = 30; rect((W - w) / 2, (H - h) / 2, w, h);
    } else if (i < 2) {
      for (var y = 0; y < 4; y++) for (var x = -1; x < 3; x++) rect(x * 15 + (i && y % 2 ? 7.5 : 0) + g / 2, y * 7.5 + g / 2, 15 - g, 7.5 - g);
    } else if (i === 2) {
      for (x = 0; x < 4; x++) for (y = 0; y < 2; y++) rect(x * 7.5 + g / 2, y * 15 + g / 2, 7.5 - g, 15 - g);
    } else {
      r = '<g transform="translate(15 15) rotate(45)">';
      for (x = -8; x < 8; x++) for (y = -8; y < 8; y++) { var m = ((x - y) % 4 + 4) % 4; if (m === 0) rect(x * 6.5 + g / 2, y * 6.5 + g / 2, 13 - g, 6.5 - g); if (m === 3) rect(x * 6.5 + g / 2, y * 6.5 + g / 2, 6.5 - g, 13 - g); }
      r += '</g>';
    }
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" fill="#372e2c" aria-hidden="true">' + r + '</svg>';
  }
  function make(host, list, key, inner) {
    list.forEach(function (o, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.setAttribute('aria-label', o.name); b.title = o.name;
      inner(b, i, o); b.addEventListener('click', function () { choose(key, i); }); host.appendChild(b);
    });
  }
  make($('#formats'), T.FORMATS, 'f', function (b, i) { b.innerHTML = mini('f', i); });
  make($('#patterns'), T.PATTERNS, 'p', function (b, i) { b.innerHTML = mini('p', i); });
  function sw(b, i, o) { b.classList.add('sw'); b.style.setProperty('--sw', o.css); }
  make($('#colors'), T.COLORS, 'c', function (b, i, o) {
    sw(b, i, o);
    if (o.tex === 1) b.style.background = 'linear-gradient(118deg,transparent 30%,#aaa5a2 32%,transparent 36%,transparent 58%,#bdb8b5 60%,transparent 66%),' + o.css;
    if (o.tex === 2) b.style.background = 'radial-gradient(circle at 30% 30%,#bab5af,transparent 60%),radial-gradient(circle at 75% 80%,#8f8a84,transparent 55%),' + o.css;
  });
  make($('#grouts'), T.GROUTS, 'g', sw);

  function choose(key, i) {
    var x = Object.assign({}, S[S.surface]); if (x[key] === i) return; x[key] = i;
    if (!T.allowed(x.f, x.p)) x.p = 0;
    S[S.surface] = x; if (studio) studio.set(S.surface, x); sync();
  }
  function setRoom(r) { if (S.room === r) return; S.room = r; showRoom(); sync(); }
  var typed = false; $('.kinds').addEventListener('change', function () { typed = true; });
  function setSurface(s) { S.surface = s; sync(); }
  $$('[data-room]').forEach(function (b) { b.addEventListener('click', function () { setRoom(b.dataset.room); }); });
  $$('[data-surface]').forEach(function (b) { b.addEventListener('click', function () { setSurface(b.dataset.surface); }); });
  cv.addEventListener('click', function (e) { var s = studio && studio.pick(e); if (s) setSurface(s); });
  $$('[data-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = PRESETS[b.dataset.preset], swap = S.room !== p.room;
      S.room = p.room; S.surface = p.surface; S.wall = Object.assign({}, p.wall); S.floor = Object.assign({}, p.floor);
      if (swap) showRoom();
      if (studio) { studio.set('wall', S.wall, calm ? 0 : 650); studio.set('floor', S.floor, calm ? 0 : 1000); }
      sync(); $('#nahled').scrollIntoView();
    });
  });

  function press(sel, on) { $$(sel).forEach(function (b, i) { b.setAttribute('aria-pressed', String(on(b, i))); }); }
  function sync() {
    var x = S[S.surface];
    press('[data-room]', function (b) { return b.dataset.room === S.room; });
    press('[data-surface]', function (b) { return b.dataset.surface === S.surface; });
    press('#formats .opt', function (b, i) { return i === x.f; });
    press('#patterns .opt', function (b, i) { b.disabled = !T.allowed(x.f, i); return i === x.p; });
    press('#colors .opt', function (b, i) { return i === x.c; });
    press('#grouts .opt', function (b, i) { return i === x.g; });
    $('#o-f').textContent = T.FORMATS[x.f].name; $('#o-p').textContent = T.PATTERNS[x.p].name.toLowerCase();
    $('#o-c').textContent = T.COLORS[x.c].name.toLowerCase(); $('#o-g').textContent = T.GROUTS[x.g].name.toLowerCase();
    $('#d-wall').textContent = describe(S.wall); $('#d-floor').textContent = describe(S.floor);
    if (!typed) $('.kinds input[value^="' + (S.room === 'bath' ? 'Rekon' : 'Kuch') + '"]').checked = true;
    calc(); snapSoon();
  }

  /* malý obrázek návrhu do poptávky */
  var snapT = 0;
  function snapSoon() {
    if (!studio) return; clearTimeout(snapT);
    snapT = setTimeout(function () {
      studio.kickThen(function () {
        var im = $('#d-img'), c = document.createElement('canvas'); c.width = 960; c.height = 540;
        var W = cv.width, H = cv.height, sx = narrow.matches ? 0 : W * 0.4, sw2 = W - sx, sh = Math.min(H, sw2 * 9 / 16), sw3 = sh * 16 / 9;
        try { c.getContext('2d').drawImage(cv, W - sw3, (H - sh) * 0.8, sw3, sh, 0, 0, 960, 540); im.src = c.toDataURL('image/jpeg', 0.85); im.hidden = false; } catch (e) { im.hidden = true; }
      });
    }, calm ? 200 : 3600);
  }

  /* ---------- výpočet ---------- */
  var fmt = function (n, d) { return n.toLocaleString('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  function calc() {
    var a = +$('#r-a').value, b = +$('#r-b').value, h = +$('#r-h').value;
    $('#ro-a').textContent = fmt(a, 1) + nb + 'm'; $('#ro-b').textContent = fmt(b, 1) + nb + 'm'; $('#ro-h').textContent = fmt(h, 1) + nb + 'm';
    var wa = Math.max(0, 2 * (a + b) * h - ($('#r-d').checked ? 0.8 * Math.min(1.97, h) : 0));
    [['w', wa, S.wall], ['f', a * b, S.floor]].forEach(function (r) {
      var f = T.FORMATS[r[2].f], res = r[2].p === 3 ? 0.15 : 0.10, order = r[1] * (1 + res);
      var L = f.w * 1000, W = f.h * 1000, kg = (L + W) / (L * W) * 9 * 3 * 1.6 * r[1];
      $('#c-' + r[0] + 'a').textContent = fmt(r[1], 1) + nb + 'm²';
      $('#c-' + r[0] + 'r').textContent = Math.round(res * 100) + nb + '%';
      $('#c-' + r[0] + 'o').textContent = fmt(order, 1) + nb + 'm²';
      $('#c-' + r[0] + 'n').textContent = fmt(Math.ceil(order / (f.w * f.h) - 1e-6), 0) + nb + 'ks';
      $('#c-' + r[0] + 'g').textContent = fmt(kg, 1) + nb + 'kg';
    });
    $('#d-size').textContent = fmt(a, 1) + ' × ' + fmt(b, 1) + ' m, obklad do výšky ' + fmt(h, 1) + ' m';
    plan(a, b);
  }
  function plan(a, b) {
    var c = $('#plan'), r = c.clientWidth; if (!r) return;
    var d = Math.min(devicePixelRatio || 1, 2); c.width = c.height = r * d; var x = c.getContext('2d'); x.scale(d, d); x.clearRect(0, 0, r, r);
    var wall = 9, k = (r - 2 * wall) / Math.max(a, b), w = a * k, h = b * k, ox = (r - w) / 2, oy = wall, F = S.floor, f = T.FORMATS[F.f], col = T.COLORS[F.c];
    x.fillStyle = '#372e2c'; x.fillRect(ox - wall, oy - wall, w + 2 * wall, h + 2 * wall);
    x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip(); x.fillStyle = T.GROUTS[F.g].css; x.fillRect(ox, oy, w, h);
    x.translate(ox + w / 2, oy + h / 2);
    var tw = f.w * k, th = f.h * k, g = Math.max(1.6, 0.004 * k), seed = 1;
    function one(X, Y, W, H) {
      seed = (seed * 16807) % 2147483647; x.globalAlpha = 1; x.fillStyle = col.css; x.fillRect(X + g / 2, Y + g / 2, W - g, H - g);
      x.globalAlpha = seed / 2147483647 * (col.v + 0.05); x.fillStyle = '#000'; x.fillRect(X + g / 2, Y + g / 2, W - g, H - g); x.globalAlpha = 1;
    }
    var i, j, R = Math.hypot(w, h) / 2;
    if (F.p === 3) {
      x.rotate(Math.PI / 4); var n = Math.round(tw / th), N = Math.ceil(R / th) + 2 * n;
      for (i = -N; i < N; i++) for (j = -N; j < N; j++) { var m = ((i - j) % (2 * n) + 2 * n) % (2 * n); if (m === 0) one(i * th, j * th, tw, th); if (m === 2 * n - 1) one(i * th, j * th, th, tw); }
    } else {
      if (F.p === 2) { var q = tw; tw = th; th = q; }
      for (j = -Math.ceil(h / 2 / th) - 1; j <= h / 2 / th + 1; j++) { var s = F.p === 1 ? (((j * (F.f === 4 ? 1 / 3 : 0.5)) % 1) + 1) % 1 : 0; for (i = -Math.ceil(w / 2 / tw) - 2; i <= w / 2 / tw + 1; i++) one((i + s) * tw, j * th, tw, th); }
    }
    x.restore();
    c.style.marginBottom = -(r - h - 2 * wall) + 'px';
    $('#plan-cap').textContent = 'Půdorys v měřítku. ' + describe(F) + '.';
  }
  ['#r-a', '#r-b', '#r-h', '#r-d'].forEach(function (s) { $(s).addEventListener('input', calc); });
  window.addEventListener('resize', calc);

  /* ---------- vrstvy ---------- */
  var stack = $('#stack'), imgs = [].slice.call(stack.children), lis = $$('.layer-list li'), spread = calm ? 1 : 0, active = null;
  function place() {
    var H = stack.clientHeight, iw = imgs[0].clientWidth, ih = iw * 900 / 1400;
    var step = Math.max(0, Math.min((H - ih * 0.80) / 5, iw * 0.115)) * spread + iw * 0.006, base = -ih * 0.02;
    imgs.forEach(function (im, i) { im.style.transform = 'translateY(' + (base * -1 + ih * 0.06 - i * step) + 'px)'; });
  }
  function onScroll() {
    var r = stack.getBoundingClientRect(), v = innerHeight, p = (v * 0.92 - r.top) / (v * 0.72); p = Math.max(0, Math.min(1, p));
    spread = calm ? 1 : p * p * (3 - 2 * p); place();
  }
  function pickLayer(li) {
    active = active === li ? null : li;
    lis.forEach(function (l) { var on = l === active; l.classList.toggle('on', on); l.firstElementChild.setAttribute('aria-pressed', String(on)); });
    stack.classList.toggle('focus', !!active); imgs.forEach(function (im, i) { im.classList.toggle('on', !!active && +active.dataset.l === i); });
  }
  lis.forEach(function (l) { l.firstElementChild.setAttribute('aria-pressed', 'false'); l.firstElementChild.addEventListener('click', function () { pickLayer(l); }); });
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

  /* ---------- poptávka ---------- */
  var form = $('#form'), status = $('#status');
  if (C.formEndpoint) $('#send').textContent = 'Odeslat poptávku';
  function text() {
    var d = new FormData(form), g = function (k) { return (d.get(k) || '').trim(); }, L = ['Dobrý den,', '', 'mám zájem o: ' + g('typ')];
    if (g('misto')) L.push('Místo: ' + g('misto'));
    if (g('zprava')) L.push('', g('zprava'));
    if ($('#i-design').checked) L.push('', 'Můj návrh', 'Stěna: ' + describe(S.wall), 'Podlaha: ' + describe(S.floor), 'Rozměry: ' + $('#d-size').textContent, 'Náhled: ' + link());
    L.push('', g('jmeno'), g('kontakt')); return L.join('\n').replace(/\u00a0/g, ' ');
  }
  function check() {
    var bad = null;
    [['#i-name', '#e-name'], ['#i-contact', '#e-contact']].forEach(function (p) {
      var i = $(p[0]), miss = !i.value.trim(); if (p[0] === '#i-contact' && !miss) miss = !(/\S+@\S+\.\S+/.test(i.value) || i.value.replace(/\D/g, '').length >= 9);
      i.setAttribute('aria-invalid', String(miss)); $(p[1]).hidden = !miss; if (miss && !bad) bad = i;
    });
    if (bad) bad.focus(); return !bad;
  }
  ['#i-name', '#i-contact'].forEach(function (s) { $(s).addEventListener('input', function () { if (this.getAttribute('aria-invalid') === 'true') { this.setAttribute('aria-invalid', 'false'); $('#e-' + this.id.slice(2)).hidden = true; } }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); status.textContent = ''; if (!check()) return;
    var mail = C.email || 'info@obkladyrousal.cz', subj = 'Poptávka: ' + new FormData(form).get('typ');
    if (!C.formEndpoint) {
      location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(text());
      status.textContent = 'E-mail je připravený ve vašem poštovním programu, zbývá ho odeslat. Pokud se neotevřel, zkopírujte text a pošlete ho na ' + mail + '.'; return;
    }
    var b = $('#send'); b.disabled = true; status.textContent = 'Odesílám…';
    fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ subject: subj, name: $('#i-name').value, contact: $('#i-contact').value, message: text() }) })
      .then(function (r) { if (!r.ok) throw 0; form.reset(); status.textContent = 'Poptávka je odeslaná. Ozvu se vám na uvedený kontakt.'; })
      .catch(function () { status.textContent = 'Poptávku se nepodařilo odeslat. Zkopírujte text a pošlete ho na ' + mail + '.'; })
      .then(function () { b.disabled = false; });
  });
  function clip(t, done) {
    function old() { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); done(ok); }
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(t).then(function () { done(true); }, old); else old();
  }
  $('#copy').addEventListener('click', function () { if (check()) clip(text(), function (ok) { status.textContent = ok ? 'Text poptávky je zkopírovaný.' : 'Text se nepodařilo zkopírovat.'; }); });
  $('#share').addEventListener('click', function () {
    var b = this, l = b.textContent; clip(link(), function (ok) { b.textContent = ok ? 'Odkaz je zkopírovaný' : 'Odkaz se nepodařilo zkopírovat'; setTimeout(function () { b.textContent = 'Zkopírovat odkaz na návrh'; }, 2200); });
  });

  showRoom(); sync(); onScroll();
  if (imgs[0].complete) place(); else imgs[0].addEventListener('load', onScroll);
  document.fonts && document.fonts.ready.then(calc);
})();
