/* Hylebos Creek shadow study viewer.
   Settings are in config.js and frame file names in frames.js; you shouldn't need to edit this file. */
(function () {
  'use strict';

  var C = window.SHADOW_CONFIG || {};
  var F = window.SHADOW_FRAMES || {};
  var VERSION = String(window.SHADOW_FRAMES_VERSION || '');
  var DAYS = (C.days || []).filter(function (d) { return d && d.id; });
  var OPEN_DAYS = DAYS.filter(function (d) { return !d.pending; });
  var VIEWS = (C.views || []).filter(function (v) { return v && v.id; });
  if (!VIEWS.length) VIEWS = [{ id: '', name: '' }];            // no views set: frames/<day>/<condition>/
  var MULTI = VIEWS.length > 1;
  var CONDS = C.conditions || {};
  var OFF = CONDS.off || { id: 'no-rail', label: 'No Rail' };
  var ON = CONDS.on || { id: 'with-rail', label: 'With Rail' };
  var GROW = C.growth || {};
  var STAGES = (GROW.stages || []).filter(function (s) { return s && s.id; });
  var STAGE = {};
  STAGES.forEach(function (s) { STAGE[s.id] = s; });
  var H24 = C.timeFormat === '24h';
  var PLAY_MS = Math.max(150, (Number(C.playSeconds) || 0.8) * 1000);
  var NS = 'shadow:' + location.pathname.replace(/index\.html$/, '') + ':';
  var STANDALONE = (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || navigator.standalone === true;

  var store = {
    get: function (k) { try { return localStorage.getItem(NS + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(NS + k, v); } catch (e) {} }
  };
  function $(id) { return document.getElementById(id); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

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
  function frameUrl(view, day, stage, cond, file) {
    file = String(file);
    if (/^(https?:)?\/\//.test(file)) return file;
    var parts = (view ? [view] : []).concat([day], stage ? [stage] : [], [cond], file.split('/'));
    return 'frames/' + parts.map(encodeURIComponent).join('/') + (VERSION ? '?v=' + encodeURIComponent(VERSION) : '');
  }
  function filled(a) { return Array.isArray(a) && a.length > 0; }
  // stageId "" = the day's own frames; otherwise a growth stage folder inside the day
  function buildDay(viewId, dayId, stageId) {
    var src = viewId ? (F[viewId] || {}) : F;
    var base = src[dayId] || {}, lists = base, byKey = {}, out = [];
    if (stageId) {
      lists = base[stageId];
      if (!lists || typeof lists !== 'object' || !(filled(lists[OFF.id]) || filled(lists[ON.id]))) return [];
    }
    [['off', OFF.id], ['on', ON.id]].forEach(function (pair) {
      var arr = lists[pair[1]], from = stageId;
      if (stageId && !filled(arr)) { arr = base[pair[1]]; from = ''; }   // a stage missing one condition borrows the day's own
      (Array.isArray(arr) ? arr : []).forEach(function (entry, i) {
        var file = typeof entry === 'string' ? entry : entry && (entry.file || entry.src);
        if (!file) return;
        var min = entry && entry.time != null && entry.time !== '' ? parseClock(entry.time) : parseTime(file);
        var key = min != null ? 't' + min : 'f' + i;
        var f = byKey[key];
        if (!f) { f = byKey[key] = { min: min, order: i, name: stem(file), off: null, on: null }; out.push(f); }
        f[pair[0]] = { url: frameUrl(viewId, dayId, from, pair[1], file), file: file };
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
  // FRAMES[view][day][stage] is a list of frames; stage "" is the day's own folder.
  // STAGED[view][day] is true when that day has frames for at least one growth stage.
  var FRAMES = {}, STAGED = {}, DAY = {}, VIEW = {}, ANY_STAGED = false;
  DAYS.forEach(function (d) { DAY[d.id] = d; });
  VIEWS.forEach(function (v) {
    VIEW[v.id] = v;
    FRAMES[v.id] = {}; STAGED[v.id] = {};
    DAYS.forEach(function (d) {
      var byStage = FRAMES[v.id][d.id] = { '': buildDay(v.id, d.id, '') };
      STAGES.forEach(function (s) { byStage[s.id] = buildDay(v.id, d.id, s.id); });
      STAGED[v.id][d.id] = STAGES.some(function (s) { return byStage[s.id].length > 0; });
      if (STAGED[v.id][d.id]) ANY_STAGED = true;
    });
  });
  var GROWTH = STAGES.length > 0 && (ANY_STAGED || GROW.showWhenEmpty === true);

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
  function preload() {
    var lst = list(), token = ++preloadToken, urls = [], seen = {};
    function add(f, first) {
      if (!f) return;
      var a = first && state.on ? [f.on, f.off] : [f.off, f.on];
      a.forEach(function (e) { if (e && !seen[e.url]) { seen[e.url] = 1; urls.push(e.url); } });
    }
    // this view and day, nearest hours first
    for (var d = 0; d < lst.length; d++) {
      add(lst[state.idx + d], d === 0);
      if (d) add(lst[state.idx - d]);
    }
    var total = urls.length;
    // then the same hour in the other growth stages and the other views, so switching is instant
    var cur = frame();
    if (cur && stageKey(state.view, state.day)) STAGES.forEach(function (s) {
      if (s.id === state.growth) return;
      var other = FRAMES[state.view][state.day][s.id] || [];
      add(other[nearestIdx(other, cur.min)]);
    });
    VIEWS.forEach(function (v) {
      if (v.id === state.view || !cur) return;
      var other = listOf(v.id, state.day);
      add(other[nearestIdx(other, cur.min)]);
    });
    var done = 0, next = 0;
    if (!urls.length) { $('load').hidden = true; return; }
    function progress() {
      if (token !== preloadToken) return;
      $('load').hidden = done >= total;
      $('load').firstChild.style.width = Math.round(Math.min(done, total) / Math.max(total, 1) * 100) + '%';
    }
    function pump() {
      if (token !== preloadToken || next >= urls.length) return;
      load(urls[next++]).p.then(function () { done++; progress(); pump(); });
    }
    progress();
    for (var k = 0; k < 6; k++) pump();
  }

  /* ---------- state ---------- */
  var state = { view: '', day: '', growth: '', idx: 0, on: false, swipe: false, pos: 50, playing: false, lastMin: null };
  var timer = null, arSet = false;
  var el = {};

  // which stage's frames a view and day show: the chosen stage if that day has stages, else the day's own
  function stageKey(v, d) { return GROWTH && STAGED[v] && STAGED[v][d] ? state.growth : ''; }
  function listOf(v, d) { var byStage = (FRAMES[v] || {})[d] || {}; return byStage[stageKey(v, d)] || []; }
  function list() { return listOf(state.view, state.day); }
  function gname() { var k = stageKey(state.view, state.day), s = STAGE[k]; return s ? s.fullName || s.name : ''; }
  function frame() { return list()[state.idx] || null; }
  function pct(i, n) { return n > 1 ? i / (n - 1) : 0; }
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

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
  function vname(v) { return v.fullName || v.name; }
  function where() {           // "the PTOI view (20-year growth) on the summer solstice (Jun 21)"
    var d = DAY[state.day], v = VIEW[state.view], g = gname();
    return (MULTI ? 'the ' + vname(v) + (g ? ' (' + g + ')' : '') + ' on ' : (g ? g + ' on ' : '')) + 'the ' + d.name.toLowerCase() + ' (' + d.date + ')';
  }

  /* ---------- rendering ---------- */
  function setImg(img, entry, f, cond) {
    if (!entry) { img.removeAttribute('src'); delete img.dataset.want; return; }
    var d = DAY[state.day], v = VIEW[state.view];
    img.alt = (C.title ? C.title.replace(/\s*shadow study\s*$/i, '') + ', ' : '') + (MULTI ? vname(v) + ', ' : '') + (gname() ? gname() + ', ' : '') + cond.label + ', ' + f.label + ', ' + d.name + ' (' + d.date + ')';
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
    var f = frame(), msg = '';
    if (!list().length) {
      var any = VIEWS.some(function (v) { return DAYS.some(function (x) {
        var byStage = FRAMES[v.id][x.id];
        return Object.keys(byStage).some(function (k) { return byStage[k].length; });
      }); });
      msg = '<div><b>' + (any ? 'Not posted yet' : 'Frames not posted yet') + '</b>' +
        (any ? 'Frames for ' + esc(where()) + ' haven’t been posted.' : 'The shadow study frames will appear here once they’re posted.') + '</div>';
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
      if (missing.length) msg = '<div><b>No ' + esc(missing.join(' or ')) + ' frame</b>for ' + esc(f.label) + ', ' + esc(where()) + '.</div>';
      else if (failed.length) msg = '<div><b>Frame didn’t load</b>' + esc(failed.join(', ')) + '</div>';
    }
    el.msg.innerHTML = msg;
    el.msg.hidden = !msg;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function render() {
    var lst = list(), n = lst.length, f = frame(), d = DAY[state.day], v = VIEW[state.view];
    if (f && f.min != null) state.lastMin = f.min;
    el.stage.classList.toggle('on', state.on);
    el.stage.classList.toggle('swipe', state.swipe);
    el.stage.classList.toggle('blank', !f);

    el.range.max = Math.max(0, n - 1);
    el.range.value = state.idx;
    el.range.disabled = n < 2;
    el.scrub.classList.toggle('disabled', n < 2);
    el.scrub.style.setProperty('--p', pct(state.idx, n).toFixed(4));
    el.range.setAttribute('aria-valuetext', f ? f.label : 'No frames');
    el.prev.disabled = !f || state.idx <= 0;
    el.next.disabled = !f || state.idx >= n - 1;
    el.play.disabled = n < 2;
    each(el.ticks.children, function (t, i) { t.classList.toggle('on', i === state.idx); });

    el.roTime.textContent = f ? f.label : '–';
    el.roTz.textContent = f && f.min != null && d.tz ? d.tz : '';
    el.roCount.textContent = f ? 'Frame ' + (state.idx + 1) + ' of ' + n : '';
    el.stampTime.textContent = f ? f.label + (f.min != null && d.tz ? ' ' + d.tz : '') : '';
    var g = gname();
    // each part in its own element so a narrow picture can drop the date, then the day, then the view (see viewer.css)
    el.stampDay.innerHTML = (MULTI ? '<span class="st-v">' + esc(vname(v)) + ' · </span>' : '') +
      (g ? '<em class="st-g">' + esc(g) + '</em><span class="st-n"> · ' + esc(d.name) + '</span>' : '<span class="st-n">' + esc(d.name) + '</span>') +
      '<span class="st-d"> · ' + esc(d.date) + '</span>';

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
      var t = document.createElement('span');
      t.className = 'tick';
      t.textContent = f.short;
      t.style.left = (pct(i, lst.length) * 100) + '%';
      el.ticks.appendChild(t);
    });
    thinTicks();
  }
  function thinTicks() {
    var n = el.ticks.children.length;
    if (!n) return;
    var gap = n > 1 ? el.ticks.clientWidth / (n - 1) : 999;
    var step = gap >= 36 ? 1 : Math.ceil(36 / Math.max(gap, 1));
    each(el.ticks.children, function (t, i) { t.classList.toggle('quiet', i % step !== 0); });
  }
  function refreshButtons() {
    each(el.views.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view)); });
    each(el.days.children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.day === state.day));
      b.classList.toggle('empty', !listOf(state.view, b.dataset.day).length);
    });
    if (GROWTH) {
      var staged = STAGED[state.view][state.day];
      el.growth.classList.toggle('na', !staged);
      el.growth.title = staged ? '' : 'Growth stages aren’t posted for ' + DAY[state.day].name.toLowerCase() + (MULTI ? ' in the ' + vname(VIEW[state.view]) : '');
      each(el.growth.children, function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.stage === state.growth));
        b.disabled = !staged;
        var none = staged && !(FRAMES[state.view][state.day][b.dataset.stage] || []).length, st = STAGE[b.dataset.stage];
        b.classList.toggle('empty', none);
        b.title = (st.fullName || st.name) + (none ? ', not posted yet' : '') + ' (G)';
      });
    }
    el.sw.setAttribute('aria-checked', String(state.on));
    el.lblOff.classList.toggle('active', !state.on);
    el.lblOn.classList.toggle('active', state.on);
    el.swipeBtn.setAttribute('aria-pressed', String(state.swipe));
    el.rail.classList.toggle('swiping', state.swipe);
    el.swipe.tabIndex = state.swipe ? 0 : -1;
  }

  // Size the picture to the space left once the controls are laid out, so the page needs no scrolling.
  function fit() {
    var immersive = isFs() || STANDALONE;
    document.documentElement.classList.toggle('immersive', immersive);
    document.documentElement.classList.toggle('is-fs', isFs());
    var vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    var cs = getComputedStyle(el.viewer), ws = getComputedStyle(el.stageWrap);
    var chrome = (immersive ? 0 : el.bar.offsetHeight + 8)
      + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
      + el.toprow.offsetHeight + el.controls.offsetHeight
      + parseFloat(ws.marginTop) + parseFloat(ws.marginBottom);
    var ar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ar')) || 16 / 9;
    var h = Math.max(200, vh - chrome);
    el.stage.style.setProperty('--maxw', Math.floor(h * ar) + 'px');
    thinTicks();
  }

  /* ---------- actions ---------- */
  function go(i) {
    var n = list().length;
    i = Math.max(0, Math.min(n - 1, i));
    if (i === state.idx && el.range.value == i && hashReady) { return; }
    state.idx = i;
    render();
  }
  function moveTo(changes) {
    var f = frame(), min = f && f.min != null ? f.min : state.lastMin, oldN = list().length;
    for (var k in changes) state[k] = changes[k];
    state.idx = nearestIdx(list(), min);
    refreshButtons();
    if (list().length !== oldN || changes.day || changes.view || changes.growth) buildTicks();
    if (list().length < 2) stop();
    render();
    preload();
  }
  function setView(id) { if (VIEW[id] && id !== state.view) moveTo({ view: id }); }
  function dayOpen(id) { return !!DAY[id] && !DAY[id].pending; }
  // The disclaimer as two halves, split at the space that gives the shortest longer line, so a narrow picture can show it on two lines.
  function discHtml(t) {
    var w = t.trim().split(/\s+/), best = 0, worst = 1e9;
    if (w.length < 2) return esc(t);
    for (var i = 1; i < w.length; i++) {
      var m = Math.max(w.slice(0, i).join(' ').length, w.slice(i).join(' ').length);
      if (m < worst) { worst = m; best = i; }
    }
    return '<span class="d-t"><span class="d-l1">' + esc(w.slice(0, best).join(' ')) + '</span> <span class="d-l2">' + esc(w.slice(best).join(' ')) + '</span></span>';
  }
  function setDay(id) { if (dayOpen(id) && id !== state.day) moveTo({ day: id }); }
  function setGrowth(id) { if (STAGE[id] && id !== state.growth) moveTo({ growth: id }); }
  function cycleGrowth() {
    if (!GROWTH || !STAGED[state.view][state.day]) return;
    var i = STAGES.findIndex(function (s) { return s.id === state.growth; });
    setGrowth(STAGES[(i + 1) % STAGES.length].id);
  }
  function cycleView() {
    var i = VIEWS.findIndex(function (v) { return v.id === state.view; });
    setView(VIEWS[(i + 1) % VIEWS.length].id);
  }
  function setRail(on) {
    state.swipe = false;
    state.on = !!on;
    refreshButtons();
    render();
  }
  function setSwipe(v) {
    state.swipe = !!v;
    refreshButtons();
    render();
  }
  function setPos(v) {
    state.pos = Math.max(0, Math.min(100, +v || 0));
    el.stage.style.setProperty('--pos', state.pos + '%');
    el.swipe.value = state.pos;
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
    if (isFs()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      var p = (v.requestFullscreen || v.webkitRequestFullscreen).call(v);
      if (p && p.catch) p.catch(function () {});
    }
  }

  // Press-and-drag helper for mouse, pen and touch. onMove gets the pointer's x position.
  function drag(target, onStart, onMove, onEnd) {
    var id = null;
    target.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || id !== null) return;
      if (onStart && onStart(e) === false) return;
      id = e.pointerId;
      try { target.setPointerCapture(id); } catch (err) {}
      onMove(e.clientX);
      e.preventDefault();
    });
    target.addEventListener('pointermove', function (e) { if (e.pointerId === id) onMove(e.clientX); });
    function end(e) {
      if (e.pointerId !== id) return;
      id = null;
      if (onEnd) onEnd();
    }
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
    target.addEventListener('lostpointercapture', end);
  }

  /* ---------- link to the current view (#view=…&day=…&t=…&rail=…&swipe=…) ---------- */
  var hashReady = false;
  function syncHash() {
    if (!hashReady) return;
    var f = frame(), q = (MULTI ? 'view=' + state.view + '&' : '') + (GROWTH ? 'growth=' + state.growth + '&' : '') + 'day=' + state.day;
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
  var VIEW_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  function boot() {
    document.title = C.title || 'Shadow Study';
    $('app').hidden = false;
    el.bar = document.querySelector('.bar'); el.toprow = document.querySelector('.toprow');
    el.controls = document.querySelector('.controls'); el.rail = document.querySelector('.rail');
    el.viewer = $('viewer'); el.stageWrap = $('stage-wrap'); el.stage = $('stage');
    el.views = $('views'); el.growth = $('growth'); el.days = $('days'); el.ticks = $('ticks'); el.msg = $('msg');
    el.imgOff = $('img-off'); el.imgOn = $('img-on');
    el.range = $('time-range'); el.scrub = $('scrub'); el.prev = $('btn-prev'); el.next = $('btn-next'); el.play = $('btn-play');
    el.sw = $('rail-switch'); el.lblOff = $('lbl-off'); el.lblOn = $('lbl-on');
    el.swipeBtn = $('btn-swipe'); el.swipe = $('swipe-range'); el.hit = $('swipe-hit');
    el.roTime = $('ro-time'); el.roTz = $('ro-tz'); el.roCount = $('ro-count');
    el.stampTime = $('stamp-time'); el.stampDay = $('stamp-day');
    var disc = $('disclaimer');
    if (disc && typeof C.disclaimer === 'string') { disc.innerHTML = discHtml(C.disclaimer); disc.hidden = !C.disclaimer.trim(); }

    $('title').textContent = C.title || '';
    $('subtitle').textContent = C.subtitle || '';
    $('intro').textContent = C.intro || '';
    $('intro').hidden = !C.intro;
    el.lblOff.textContent = OFF.label; $('tag-off').textContent = OFF.label;
    el.lblOn.textContent = ON.label; $('tag-on').textContent = ON.label;
    el.sw.setAttribute('aria-label', 'Show ' + ON.label + ' (off shows ' + OFF.label + ')');
    el.swipe.setAttribute('aria-label', 'Divider between ' + OFF.label + ' and ' + ON.label);

    VIEWS.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'view-btn';
      b.dataset.view = v.id;
      b.title = vname(v) + ' (V)';
      b.innerHTML = VIEW_ICON + '<span>' + esc(v.name) + '</span>';
      b.addEventListener('click', function () { setView(v.id); });
      el.views.appendChild(b);
    });
    el.views.classList.toggle('single', !MULTI);
    STAGES.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'stage-btn';
      b.dataset.stage = s.id;
      b.title = (s.fullName || s.name) + ' (G)';
      b.innerHTML = '<span class="g-name">' + esc(s.name) + '</span>' + (s.sub ? '<span class="g-sub">' + esc(s.sub) + '</span>' : '');
      b.addEventListener('click', function () { setGrowth(s.id); });
      el.growth.appendChild(b);
    });
    el.growth.hidden = !GROWTH;
    $('key-growth').hidden = !GROWTH;
    document.documentElement.classList.toggle('has-growth', GROWTH);
    DAYS.forEach(function (d, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'day';
      b.dataset.day = d.id;
      b.title = d.name + ', ' + d.date + ' (' + (i + 1) + ')';
      b.innerHTML = '<span class="d-name">' + esc(d.name) + '</span><span class="d-date">' + esc(d.date) + '</span>';
      if (d.pending) {   // greyed out until its updated renders are posted
        b.disabled = true;
        b.classList.add('pending');
        b.title = d.name + ', ' + d.date + ': ' + (C.pendingNote || 'coming soon');
      }
      b.addEventListener('click', function () { setDay(d.id); });
      el.days.appendChild(b);
    });

    // starting view: link > config defaults
    var q = readHash();
    state.view = VIEW[q.view] != null && q.view ? q.view : VIEW[C.defaultView] ? C.defaultView : VIEWS[0].id;
    state.day = dayOpen(q.day) ? q.day : dayOpen(C.defaultDay) ? C.defaultDay : ((OPEN_DAYS[0] || DAYS[0]) && (OPEN_DAYS[0] || DAYS[0]).id);
    if (STAGES.length) {
      state.growth = STAGE[q.growth] ? q.growth : STAGE[GROW.defaultStage] ? GROW.defaultStage : STAGES[0].id;
      // opening on a stage that isn't posted yet for this view and day: start on the first one that is
      if (!STAGE[q.growth] && STAGED[state.view][state.day] && !FRAMES[state.view][state.day][state.growth].length) {
        state.growth = STAGES.filter(function (s) { return FRAMES[state.view][state.day][s.id].length; })[0].id;
      }
    }
    state.on = q.rail ? q.rail === ON.id : C.defaultCondition === ON.id;
    state.swipe = q.swipe ? q.swipe === '1' : !!C.defaultSwipe;
    state.idx = nearestIdx(list(), q.t ? parseClock(q.t) : 12 * 60);
    refreshButtons();
    setPos(50);

    // time slider: press or drag anywhere along it; arrow keys when it has focus
    function idxAt(x) {
      var r = el.range.getBoundingClientRect(), n = list().length;
      var t = parseFloat(getComputedStyle(el.scrub).getPropertyValue('--thumb')) || 22;
      return Math.round(Math.max(0, Math.min(1, (x - r.left - t / 2) / Math.max(1, r.width - t))) * (n - 1));
    }
    drag(el.scrub, function () { if (list().length < 2) return false; stop(); }, function (x) { go(idxAt(x)); });
    el.range.addEventListener('input', function () { stop(); go(+el.range.value); });

    // swipe divider: press or drag anywhere on the picture
    drag(el.hit, function () { el.stage.classList.add('dragging'); }, function (x) {
      var r = el.stage.getBoundingClientRect();
      setPos((x - r.left) / r.width * 100);
    }, function () { el.stage.classList.remove('dragging'); });
    el.swipe.addEventListener('input', function () { setPos(el.swipe.value); });

    el.prev.addEventListener('click', function () { stop(); go(state.idx - 1); });
    el.next.addEventListener('click', function () { stop(); go(state.idx + 1); });
    el.play.addEventListener('click', function () { state.playing ? stop() : play(); });
    el.sw.addEventListener('click', function () { setRail(state.swipe ? state.on : !state.on); });
    el.lblOff.addEventListener('click', function () { setRail(false); });
    el.lblOn.addEventListener('click', function () { setRail(true); });
    el.swipeBtn.addEventListener('click', function () { setSwipe(!state.swipe); });

    var fsOk = !!(el.viewer.requestFullscreen || el.viewer.webkitRequestFullscreen) && !STANDALONE;
    $('btn-fs').hidden = !fsOk;
    $('btn-fs').addEventListener('click', toggleFs);
    var refit = function () { requestAnimationFrame(fit); };
    document.addEventListener('fullscreenchange', refit);
    document.addEventListener('webkitfullscreenchange', refit);
    window.addEventListener('resize', refit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
    if (window.visualViewport) visualViewport.addEventListener('resize', refit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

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
      } else if ((k === 'v' || k === 'V') && MULTI) {
        cycleView();
      } else if ((k === 'g' || k === 'G') && GROWTH) {
        cycleGrowth();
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
    preload();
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
