/* Hylebos Creek shadow study viewer.
   Settings are in config.js and frame file names in frames.js; you shouldn't need to edit this file. */
(function () {
  'use strict';

  var C = window.SHADOW_CONFIG || {};
  var F = window.SHADOW_FRAMES || {};
  var DAYS = (C.days || []).filter(function (d) { return d && d.id; });
  var CONDS = C.conditions || {};
  var OFF = CONDS.off || { id: 'no-rail', label: 'No Rail' };
  var ON = CONDS.on || { id: 'with-rail', label: 'With Rail' };
  var H24 = C.timeFormat === '24h';
  var PLAY_MS = Math.max(150, (Number(C.playSeconds) || 0.8) * 1000);
  var NS = 'shadow:' + location.pathname.replace(/index\.html$/, '') + ':';

  var store = {
    get: function (k) { try { return localStorage.getItem(NS + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(NS + k, v); } catch (e) {} }
  };
  function $(id) { return document.getElementById(id); }

  /* ---------- reading the time from a file name ---------- */
  // Accepts 0600, 06-00, 06_00, 06h00, 14.30, 6AM, 6-30pm, 6 p.m., 14h ... The last time in the name wins,
  // and any written with AM/PM wins over a 24-hour one. A trailing UE frame number (".0000") is ignored.
  var AMPM = [
    /(?:^|\D)(\d{1,2})[:\-_.h ]?([0-5]\d)\s*[-_ ]?([ap])\.?m\.?(?![a-z])/gi,
    /(?:^|\D)(\d{1,2})()\s*[-_ ]?([ap])\.?m\.?(?![a-z])/gi
  ];
  var H24RX = [
    /(?:^|\D)([01]?\d|2[0-4])[:\-_.h]([0-5]\d)(?!\d)/g,
    /(?:^|\D)([01]\d|2[0-4])([0-5]\d)(?!\d)/g,
    /(?:^|\D)([01]?\d|2[0-4])()\s*(?:h|hr|hrs)(?![a-z0-9])/gi
  ];
  function lastMatch(s, list, ampm) {
    var best = null;
    list.forEach(function (rx) {
      rx.lastIndex = 0;
      var m;
      while ((m = rx.exec(s))) {
        var h = +m[1], mi = +(m[2] || 0);
        if (ampm) {
          if (h < 1 || h > 12) continue;
          h = h % 12 + (/p/i.test(m[3]) ? 12 : 0);
        }
        if (h > 24 || mi > 59) continue;
        var end = m.index + m[0].length;
        if (!best || end > best.end) best = { min: h * 60 + mi, end: end };
        rx.lastIndex = m.index + 1;
      }
    });
    return best ? best.min : null;
  }
  function timeIn(s) {
    var t = lastMatch(s, AMPM, true);
    return t != null ? t : lastMatch(s, H24RX, false);
  }
  function parseTime(file) {
    var s = stem(file);
    if (/\.\d+$/.test(s)) {
      var t = timeIn(s.replace(/\.\d+$/, ''));
      if (t != null) return t;
    }
    return timeIn(s);
  }
  function parseClock(v) {
    var m = String(v).trim().match(/^(\d{1,2})(?::?([0-5]\d))?\s*(?:([ap])\.?m?\.?)?$/i);
    if (!m) return null;
    var h = +m[1], mi = +(m[2] || 0);
    if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0);
    return h > 24 ? null : h * 60 + mi;
  }
  function stem(file) { return String(file).split('/').pop().replace(/\.(jpe?g|png|webp|avif|gif)$/i, ''); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(min) {
    var h = Math.floor(min / 60) % 24, m = min % 60;
    return H24 ? pad(h) + ':' + pad(m) : (h % 12 || 12) + ':' + pad(m) + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function fmtShort(min) {
    var h = Math.floor(min / 60) % 24, m = min % 60;
    if (H24) return m ? pad(h) + ':' + pad(m) : pad(h);
    return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? 'a' : 'p');
  }
  function hhmm(min) { return pad(Math.floor(min / 60)) + pad(min % 60); }

  /* ---------- frame lists ---------- */
  function frameUrl(day, cond, file) {
    file = String(file);
    if (/^(https?:)?\/\//.test(file)) return file;
    return 'frames/' + [day, cond].concat(file.split('/')).map(encodeURIComponent).join('/');
  }
  function buildDay(dayId) {
    var lists = F[dayId] || {}, byKey = {}, out = [];
    [['off', OFF.id], ['on', ON.id]].forEach(function (pair) {
      (lists[pair[1]] || []).forEach(function (entry, i) {
        var file = typeof entry === 'string' ? entry : entry && (entry.file || entry.src);
        if (!file) return;
        var min = entry && entry.time != null && entry.time !== '' ? parseClock(entry.time) : parseTime(file);
        var key = min != null ? 't' + min : 'f' + i;
        var f = byKey[key];
        if (!f) { f = byKey[key] = { min: min, order: i, name: stem(file), off: null, on: null }; out.push(f); }
        f[pair[0]] = { url: frameUrl(dayId, pair[1], file), file: file };
      });
    });
    var day = DAY[dayId] || {}, lo = day.from ? parseClock(day.from) : null, hi = day.to ? parseClock(day.to) : null;
    out = out.filter(function (f) {
      return f.min == null || ((lo == null || f.min >= lo) && (hi == null || f.min <= hi));
    });
    out.sort(function (a, b) {
      return ((a.min == null) - (b.min == null)) || ((a.min || 0) - (b.min || 0)) || (a.order - b.order);
    });
    out.forEach(function (f, i) {
      f.label = f.min != null ? fmt(f.min) : f.name;
      f.short = f.min != null ? fmtShort(f.min) : String(i + 1);
    });
    return out;
  }
  var FRAMES = {}, DAY = {};
  DAYS.forEach(function (d) { DAY[d.id] = d; FRAMES[d.id] = buildDay(d.id); });

  /* ---------- image cache / preloading ---------- */
  var cache = {};
  function load(url) {
    var c = cache[url];
    if (c) return c;
    var img = new Image();
    c = cache[url] = { img: img, ok: false, err: false };
    c.p = new Promise(function (res) {
      img.onload = function () { c.ok = true; res(c); };
      img.onerror = function () { c.err = true; res(c); };
    });
    img.decoding = 'async';
    img.src = url;
    return c;
  }
  var preloadToken = 0;
  function preloadDay() {
    var list = FRAMES[state.day] || [], token = ++preloadToken, urls = [], seen = {};
    function add(f, first) {
      if (!f) return;
      var a = state.on ? [f.on, f.off] : [f.off, f.on];
      if (!first) a = [f.off, f.on];
      a.forEach(function (e) { if (e && !seen[e.url]) { seen[e.url] = 1; urls.push(e.url); } });
    }
    for (var d = 0; d < list.length; d++) {
      add(list[state.idx + d], d === 0);
      if (d) add(list[state.idx - d]);
    }
    var total = urls.length, done = 0, next = 0;
    if (!total) { $('load').hidden = true; return; }
    function progress() {
      if (token !== preloadToken) return;
      $('load').hidden = done >= total;
      $('load').firstChild.style.width = Math.round(done / total * 100) + '%';
    }
    function pump() {
      if (token !== preloadToken || next >= total) return;
      load(urls[next++]).p.then(function () { done++; progress(); pump(); });
    }
    progress();
    for (var k = 0; k < 6; k++) pump();
  }

  /* ---------- state ---------- */
  var state = { day: '', idx: 0, on: false, swipe: false, pos: 50, playing: false, lastMin: null };
  var timer = null, arSet = false;
  var el = {};

  function list() { return FRAMES[state.day] || []; }
  function frame() { return list()[state.idx] || null; }
  function pct(i, n) { return n > 1 ? i / (n - 1) : 0; }

  function nearestIdx(lst, min) {
    if (!lst.length) return 0;
    if (min == null) return Math.min(state.idx, lst.length - 1);
    var best = 0, bestD = Infinity;
    lst.forEach(function (f, i) {
      var d = f.min == null ? Infinity : Math.abs(f.min - min);
      if (d < bestD) { best = i; bestD = d; }
    });
    return best;
  }

  /* ---------- rendering ---------- */
  function setImg(img, entry, f, cond) {
    if (!entry) { img.removeAttribute('src'); delete img.dataset.want; return; }
    img.alt = (C.title ? C.title.replace(/\s*shadow study\s*$/i, '') + ', ' : '') + cond.label + ', ' + f.label + ', ' + DAY[state.day].name + ' (' + DAY[state.day].date + ')';
    if (img.dataset.want === entry.url) return;
    img.dataset.want = entry.url;
    var c = load(entry.url);
    function apply() {
      if (img.dataset.want !== entry.url) return;
      if (c.ok) {
        img.src = entry.url;
        if (!arSet && c.img.naturalWidth) {
          arSet = true;
          document.documentElement.style.setProperty('--ar', (c.img.naturalWidth / c.img.naturalHeight).toFixed(4));
          fit();
        }
      } else img.removeAttribute('src');
      notice();
    }
    if (c.ok || c.err) apply(); else c.p.then(apply);
  }

  function notice() {
    var f = frame(), msg = '', d = DAY[state.day];
    if (!list().length) {
      var any = DAYS.some(function (x) { return FRAMES[x.id].length; });
      msg = '<div><b>' + (any ? 'Not posted yet' : 'Frames not posted yet') + '</b>' +
        (any ? 'Frames for the ' + esc(d.name.toLowerCase()) + ' (' + esc(d.date) + ') haven’t been posted.' : 'The shadow study frames will appear here once they’re posted.') + '</div>';
    } else if (f) {
      var need = state.swipe ? [['off', OFF], ['on', ON]] : [state.on ? ['on', ON] : ['off', OFF]];
      var missing = [], failed = [], waiting = false;
      need.forEach(function (p) {
        var e = f[p[0]];
        if (!e) { missing.push(p[1].label); return; }
        var c = cache[e.url];
        if (c && c.err) failed.push(e.file);
        else if (!c || !c.ok) waiting = true;
      });
      el.stage.classList.toggle('waiting', waiting);
      if (missing.length) msg = '<div><b>No ' + esc(missing.join(' or ')) + ' frame</b>for ' + esc(f.label) + ' on the ' + esc(d.name.toLowerCase()) + '.</div>';
      else if (failed.length) msg = '<div><b>Frame didn’t load</b>' + esc(failed.join(', ')) + '</div>';
    }
    el.msg.innerHTML = msg;
    el.msg.hidden = !msg;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function render() {
    var lst = list(), n = lst.length, f = frame(), d = DAY[state.day];
    if (f && f.min != null) state.lastMin = f.min;
    el.stage.classList.toggle('on', state.on);
    el.stage.classList.toggle('swipe', state.swipe);
    el.stage.classList.toggle('blank', !f);

    el.range.max = Math.max(0, n - 1);
    el.range.value = state.idx;
    el.range.disabled = n < 2;
    var p = pct(state.idx, n);
    el.range.style.setProperty('--fill', 'calc(11px + (100% - 22px) * ' + p.toFixed(4) + ')');
    el.range.setAttribute('aria-valuetext', f ? f.label : 'No frames');
    el.prev.disabled = !f || state.idx <= 0;
    el.next.disabled = !f || state.idx >= n - 1;
    el.play.disabled = n < 2;
    [].forEach.call(el.ticks.children, function (t, i) { t.classList.toggle('on', i === state.idx); });

    el.roTime.textContent = f ? f.label : '–';
    el.roTz.textContent = f && f.min != null && d.tz ? d.tz : '';
    el.roCount.textContent = f ? 'Frame ' + (state.idx + 1) + ' of ' + n : '';
    el.stampTime.textContent = f ? f.label + (f.min != null && d.tz ? ' ' + d.tz : '') : '';
    el.stampDay.textContent = d.name + ' · ' + d.date;

    if (f) {
      setImg(el.imgOff, f.off, f, OFF);
      setImg(el.imgOn, f.on, f, ON);
    } else {
      setImg(el.imgOff, null); setImg(el.imgOn, null);
    }
    notice();
    syncHash();
  }

  function buildTicks() {
    el.ticks.innerHTML = '';
    var lst = list();
    lst.forEach(function (f, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tick';
      b.tabIndex = -1;
      b.textContent = f.short;
      b.title = f.label;
      b.style.left = (pct(i, lst.length) * 100) + '%';
      b.addEventListener('click', function () { stop(); go(i); });
      el.ticks.appendChild(b);
    });
    thinTicks();
  }
  function thinTicks() {
    var n = el.ticks.children.length;
    if (!n) return;
    var gap = n > 1 ? el.ticks.clientWidth / (n - 1) : 999;
    var step = gap >= 36 ? 1 : Math.ceil(36 / Math.max(gap, 1));
    [].forEach.call(el.ticks.children, function (t, i) { t.classList.toggle('quiet', i % step !== 0); });
  }

  function fit() {
    var fs = document.fullscreenElement === el.viewer || document.webkitFullscreenElement === el.viewer;
    var chrome = (fs ? 30 : el.bar.offsetHeight + 56) + el.toprow.offsetHeight + el.controls.offsetHeight;
    var ar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ar')) || 16 / 9;
    var h = Math.max(220, window.innerHeight - chrome);
    el.stage.style.setProperty('--maxw', Math.round(h * ar) + 'px');
    thinTicks();
  }

  /* ---------- actions ---------- */
  function go(i) {
    var n = list().length;
    state.idx = Math.max(0, Math.min(n - 1, i));
    render();
  }
  function setDay(id) {
    if (!DAY[id] || id === state.day) return;
    var f = frame(), min = f && f.min != null ? f.min : state.lastMin;
    state.day = id;
    state.idx = nearestIdx(list(), min);
    [].forEach.call(el.days.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.day === id)); });
    buildTicks();
    if (list().length < 2) stop();
    render();
    preloadDay();
  }
  function setRail(on) {
    if (state.swipe) setSwipe(false);
    state.on = !!on;
    el.sw.setAttribute('aria-checked', String(state.on));
    el.lblOff.classList.toggle('active', !state.on);
    el.lblOn.classList.toggle('active', state.on);
    render();
  }
  function setSwipe(v) {
    state.swipe = !!v;
    el.swipeBtn.setAttribute('aria-pressed', String(state.swipe));
    el.rail.classList.toggle('swiping', state.swipe);
    el.swipe.tabIndex = state.swipe ? 0 : -1;
    render();
  }
  function setPos(v) {
    state.pos = Math.max(0, Math.min(100, +v || 0));
    el.stage.style.setProperty('--pos', state.pos + '%');
  }
  function play() {
    var n = list().length;
    if (n < 2) return;
    if (state.idx >= n - 1) go(0);
    state.playing = true;
    el.play.classList.add('playing');
    el.play.setAttribute('aria-label', 'Pause');
    clearInterval(timer);
    timer = setInterval(function () {
      var m = list().length;
      if (m < 2) return stop();
      go((state.idx + 1) % m);
    }, PLAY_MS);
  }
  function stop() {
    state.playing = false;
    clearInterval(timer);
    el.play.classList.remove('playing');
    el.play.setAttribute('aria-label', 'Play through the day');
  }
  function toggleFs() {
    var v = el.viewer;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      (v.requestFullscreen || v.webkitRequestFullscreen).call(v);
    }
  }

  /* ---------- link to the current view (#day=…&t=…&rail=…) ---------- */
  var hashReady = false;
  function syncHash() {
    if (!hashReady) return;
    var f = frame(), q = 'day=' + state.day;
    if (f && f.min != null) q += '&t=' + hhmm(f.min);
    q += '&rail=' + (state.on ? ON.id : OFF.id);
    q += '&swipe=' + (state.swipe ? 1 : 0);
    try { history.replaceState(null, '', '#' + q); } catch (e) {}
  }
  function readHash() {
    var q = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
    });
    return q;
  }

  /* ---------- start ---------- */
  function boot() {
    document.title = C.title || 'Shadow Study';
    $('app').hidden = false;
    ['bar', 'viewer', 'toprow', 'controls', 'stage', 'days', 'ticks', 'msg', 'rail'].forEach(function (k) {
      el[k] = document.querySelector('.' + k) || $(k);
    });
    el.viewer = $('viewer'); el.stage = $('stage'); el.days = $('days'); el.ticks = $('ticks'); el.msg = $('msg');
    el.imgOff = $('img-off'); el.imgOn = $('img-on');
    el.range = $('time-range'); el.prev = $('btn-prev'); el.next = $('btn-next'); el.play = $('btn-play');
    el.sw = $('rail-switch'); el.lblOff = $('lbl-off'); el.lblOn = $('lbl-on');
    el.swipeBtn = $('btn-swipe'); el.swipe = $('swipe-range');
    el.roTime = $('ro-time'); el.roTz = $('ro-tz'); el.roCount = $('ro-count');
    el.stampTime = $('stamp-time'); el.stampDay = $('stamp-day');

    $('title').textContent = C.title || '';
    $('subtitle').textContent = C.subtitle || '';
    $('intro').textContent = C.intro || '';
    $('intro').hidden = !C.intro;
    el.lblOff.textContent = OFF.label; $('tag-off').textContent = OFF.label;
    el.lblOn.textContent = ON.label; $('tag-on').textContent = ON.label;
    el.sw.setAttribute('aria-label', 'Show ' + ON.label + ' (off shows ' + OFF.label + ')');
    el.swipe.setAttribute('aria-label', 'Drag to compare ' + OFF.label + ' and ' + ON.label);

    DAYS.forEach(function (d, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'day' + (FRAMES[d.id].length ? '' : ' empty');
      b.dataset.day = d.id;
      b.title = d.name + ', ' + d.date + ' (' + (i + 1) + ')';
      b.innerHTML = '<span class="d-name">' + esc(d.name) + '</span><span class="d-date">' + esc(d.date) + '</span>';
      b.addEventListener('click', function () { setDay(d.id); });
      el.days.appendChild(b);
    });

    // starting view: link > config defaults
    var q = readHash();
    var day = DAY[q.day] ? q.day : DAY[C.defaultDay] ? C.defaultDay : (DAYS[0] && DAYS[0].id);
    state.on = q.rail ? q.rail === ON.id : C.defaultCondition === ON.id;
    state.swipe = q.swipe ? q.swipe === '1' : !!C.defaultSwipe;
    var startMin = q.t ? parseClock(q.t) : 12 * 60;
    state.day = day;
    state.idx = nearestIdx(list(), startMin);
    [].forEach.call(el.days.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.day === day)); });
    el.sw.setAttribute('aria-checked', String(state.on));
    el.lblOff.classList.toggle('active', !state.on);
    el.lblOn.classList.toggle('active', state.on);
    el.swipeBtn.setAttribute('aria-pressed', String(state.swipe));
    el.rail.classList.toggle('swiping', state.swipe);
    el.swipe.tabIndex = state.swipe ? 0 : -1;
    setPos(50);

    // events
    el.range.addEventListener('input', function () { stop(); go(+el.range.value); });
    el.prev.addEventListener('click', function () { stop(); go(state.idx - 1); });
    el.next.addEventListener('click', function () { stop(); go(state.idx + 1); });
    el.play.addEventListener('click', function () { state.playing ? stop() : play(); });
    el.sw.addEventListener('click', function () { setRail(state.swipe ? state.on : !state.on); });
    el.lblOff.addEventListener('click', function () { setRail(false); });
    el.lblOn.addEventListener('click', function () { setRail(true); });
    el.swipeBtn.addEventListener('click', function () { setSwipe(!state.swipe); });
    el.swipe.addEventListener('input', function () { setPos(el.swipe.value); });
    var fsOk = el.viewer.requestFullscreen || el.viewer.webkitRequestFullscreen;
    $('btn-fs').hidden = !fsOk;
    $('btn-fs').addEventListener('click', toggleFs);
    document.addEventListener('fullscreenchange', fit);
    document.addEventListener('webkitfullscreenchange', fit);
    window.addEventListener('resize', fit);

    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' && t.type !== 'range') return;
      var onRange = tag === 'INPUT' && t.type === 'range';
      var onButton = tag === 'BUTTON';
      var k = e.key;
      if ((k === 'ArrowLeft' || k === 'ArrowRight') && !onRange) {
        stop(); go(state.idx + (k === 'ArrowLeft' ? -1 : 1)); e.preventDefault();
      } else if ((k === 'Home' || k === 'End') && !onRange) {
        stop(); go(k === 'Home' ? 0 : list().length - 1); e.preventDefault();
      } else if (k === ' ' && !onButton && !onRange) {
        state.playing ? stop() : play(); e.preventDefault();
      } else if (k === 'r' || k === 'R' || ((k === 'ArrowUp' || k === 'ArrowDown') && !onRange)) {
        setRail(!state.on); e.preventDefault();
      } else if (k === 's' || k === 'S') {
        setSwipe(!state.swipe);
      } else if ((k === 'f' || k === 'F') && fsOk) {
        toggleFs();
      } else if (/^[1-9]$/.test(k) && DAYS[+k - 1]) {
        setDay(DAYS[+k - 1].id);
      }
    });

    buildTicks();
    fit();
    hashReady = true;
    render();
    preloadDay();
  }

  /* ---------- optional password gate ---------- */
  function sha256(str) {
    if (window.crypto && crypto.subtle && window.isSecureContext) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      });
    }
    return Promise.resolve(sha256js(str));
  }
  function sha256js(str) {
    function ror(x, n) { return (x >>> n) | (x << (32 - n)); }
    var s = unescape(encodeURIComponent(str)), K = [], H = [], n = 2, c = 0, i, j;
    while (c < 64) {
      var prime = true;
      for (i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; }
      if (prime) {
        if (c < 8) H[c] = ((Math.pow(n, 1 / 2) % 1) * 4294967296) | 0;
        K[c++] = ((Math.pow(n, 1 / 3) % 1) * 4294967296) | 0;
      }
      n++;
    }
    var bytes = [];
    for (i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 255);
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
      for (i = 0; i < 16; i++) w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
      for (i = 16; i < 64; i++) {
        var a0 = w[i - 15], b0 = w[i - 2];
        w[i] = (w[i - 16] + (ror(a0, 7) ^ ror(a0, 18) ^ (a0 >>> 3)) + w[i - 7] + (ror(b0, 17) ^ ror(b0, 19) ^ (b0 >>> 10))) | 0;
      }
      var a = H[0], b = H[1], cc = H[2], d = H[3], e = H[4], f = H[5], g = H[6], hh = H[7];
      for (j = 0; j < 64; j++) {
        var t1 = (hh + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0;
        var t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & cc) ^ (b & cc))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = cc; cc = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + cc) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + hh) | 0;
    }
    return H.map(function (x) { return (x >>> 0).toString(16).padStart(8, '0'); }).join('');
  }

  function start() {
    var expected = String(C.passwordHash || '').trim().toLowerCase();
    if (!expected || store.get('ok') === expected) return boot();
    var salt = C.passwordSalt == null ? 'tdle-review:' : String(C.passwordSalt);
    $('gate').hidden = false;
    $('gate-title').textContent = C.title || 'Shadow Study';
    $('gate-sub').textContent = C.subtitle || '';
    $('gate-pw').focus();
    $('gate-form').addEventListener('submit', function (e) {
      e.preventDefault();
      sha256(salt + $('gate-pw').value).then(function (h) {
        if (h !== expected) { $('gate-error').textContent = 'That password doesn’t match.'; $('gate-pw').select(); return; }
        store.set('ok', h);
        $('gate').hidden = true;
        boot();
      });
    });
  }

  // exposed for testing the file-name parser from the console
  window.SHADOW_PARSE_TIME = parseTime;
  start();
})();
