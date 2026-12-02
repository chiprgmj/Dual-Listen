// 듀얼 리스닝 v0.2 - 콘텐츠 스크립트
// 왼쪽 = 유튜브 메인 플레이어(영어), 오른쪽 = 패널 안 iframe에 띄운 같은 영상의 시청 페이지(한국어)
//
// [v0.2 변경] 유튜브 페이지 안에 '퍼가기(embed) 플레이어'를 넣으면 유튜브가 오류 152-4로 막는다.
//   → 대신 같은 주소(youtube.com)의 '일반 시청 페이지'를 iframe에 띄우고, CSS로 플레이어만 보이게 한다.
//   같은 출처라서 메인 페이지가 iframe 안의 비디오를 직접 제어(싱크·좌우 분리)할 수 있다.
(() => {
  'use strict';

  const NS = '__dualListen';
  const FRAME_NAME = 'dual-listen-frame';

  const isTop = window.top === window;
  const isOurFrame =
    !isTop &&
    (window.name === FRAME_NAME || new URLSearchParams(location.search).has('dual_listen'));

  // 우리가 만든 iframe이 아닌 다른 프레임(채팅, 광고 등)에서는 아무것도 하지 않음
  if (!isTop && !isOurFrame) return;

  const isMobile = location.hostname === 'm.youtube.com';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ===================== 공통: 플레이어 찾기 =====================
  const playerIn = (doc) =>
    doc.getElementById('movie_player') || doc.querySelector('.html5-video-player');

  const videoIn = (doc) => {
    const p = playerIn(doc);
    return (p && p.querySelector('video')) || doc.querySelector('video');
  };

  const adIn = (doc) => {
    const p = playerIn(doc);
    return !!(p && p.classList.contains('ad-showing'));
  };

  // ===================== 공통: 페이지 브리지 호출 (오디오 트랙 선택) =====================
  let reqId = 0;
  const pending = new Map();

  window.addEventListener('message', (e) => {
    if (e.source !== window) return;
    const d = e.data;
    if (!d || d.ns !== NS || d.dir !== 'res') return;
    const resolve = pending.get(d.id);
    if (resolve) {
      pending.delete(d.id);
      resolve(d.result);
    }
  });

  function callBridge(action, arg) {
    return new Promise((resolve) => {
      const id = ++reqId;
      pending.set(id, resolve);
      window.postMessage({ ns: NS, dir: 'req', id, action, arg }, location.origin);
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          resolve(null);
        }
      }, 2000);
    });
  }

  // 오디오 트랙 자동 선택 (영상·광고 로딩을 기다리며 재시도)
  async function selectTrack(want) {
    let last = { ok: false, reason: 'notready' };
    for (let i = 0; i < 20; i++) {
      last = (await callBridge('setTrack', want)) || { ok: false, reason: 'nobridge' };
      if (last.ok || last.reason === 'notfound' || last.reason === 'noapi') return last;
      if (last.reason === 'single' && i >= 4) return last;
      await sleep(1000);
    }
    return last;
  }

  // ===================== 오른쪽(iframe 안) 역할 =====================
  // 플레이어만 보이게 표시하고, 메인 페이지의 트랙 선택 요청을 대신 처리한다.
  function initFrame() {
    document.documentElement.classList.add('dl-in-frame');

    const toTop = (msg) =>
      window.parent.postMessage({ ns: NS, from: 'frame', ...msg }, location.origin);

    let guardWant = '';

    window.addEventListener('message', async (e) => {
      if (e.source !== window.parent || e.origin !== location.origin) return;
      const d = e.data;
      if (!d || d.ns !== NS || d.from !== 'top') return;
      if (d.type === 'track') {
        guardWant = '';
        const r = await selectTrack(d.want);
        if (r && r.ok) guardWant = d.want; // 성공하면 이후 트랙이 바뀌지 않는지 지켜봄
        toTop({ type: 'trackResult', result: r });
      }
    });

    // 트랙 지킴이: 유튜브가 기본 언어로 되돌리는 경우가 있어 2초마다 확인 (같으면 아무것도 안 함)
    setInterval(() => {
      if (guardWant) callBridge('setTrack', guardWant);
    }, 2000);

    // 레이아웃이 바뀐 뒤 유튜브가 플레이어 크기를 다시 계산하도록 알림
    setTimeout(() => window.dispatchEvent(new Event('resize')), 500);
    toTop({ type: 'ready' });
  }

  // ===================== 메인 페이지 역할 + 패널 UI =====================
  function initTop() {
    const SETTINGS_KEY = 'dualListenSettings';
    const settings = { mode: 'split', enVol: 1, koVol: 1, offset: 0 };
    try {
      Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
    } catch (_) {}
    const save = () => {
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
    };

    const state = {
      active: false,
      videoId: '',
      rightId: '',
      iframe: null,
      timer: null,
      watchedVideo: null,
      status: { audio: '', left: '', right: '' },
    };
    let ui = null;

    // 오른쪽 iframe의 문서 (같은 출처라 직접 접근 가능)
    const rightDoc = () => {
      try { return state.iframe && state.iframe.contentDocument; } catch (_) { return null; }
    };
    const leftVideo = () => videoIn(document);
    const rightVideo = () => {
      const d = rightDoc();
      return d ? videoIn(d) : null;
    };

    // ---------- 좌우 분리 오디오 ----------
    // 메인 페이지의 오디오 엔진 하나로 왼쪽·오른쪽 비디오 소리를 모두 처리한다.
    // 비디오 소리 → 스테레오 패너(왼쪽/오른쪽) → 볼륨 → 스피커
    const audio = { ctx: null, target: { L: [0, 1], R: [0, 1] } };

    async function ensureCtx() {
      if (!audio.ctx) audio.ctx = new AudioContext();
      if (audio.ctx.state !== 'running') {
        // 사용자 클릭 없이 resume하면 응답이 안 올 수 있어 시간 제한을 둔다
        await Promise.race([audio.ctx.resume().catch(() => {}), sleep(400)]);
      }
      return audio.ctx.state === 'running';
    }

    // 비디오를 오디오 엔진에 연결 (요소당 한 번만 가능 → 노드를 요소에 보관)
    function wire(v) {
      if (!v) return null;
      if (v[NS]) return v[NS];
      if (!audio.ctx || audio.ctx.state !== 'running') return null; // 활성화 전에 연결하면 소리가 끊김
      try {
        const source = audio.ctx.createMediaElementSource(v);
        const panner = audio.ctx.createStereoPanner();
        const gain = audio.ctx.createGain();
        source.connect(panner).connect(gain).connect(audio.ctx.destination);
        v[NS] = { panner, gain };
        return v[NS];
      } catch (_) {
        return null;
      }
    }

    function applySide(v, [pan, vol]) {
      if (!v) return;
      const n = wire(v);
      if (n) {
        const t = audio.ctx.currentTime;
        n.panner.pan.setTargetAtTime(pan, t, 0.03);
        n.gain.gain.setTargetAtTime(vol, t, 0.03);
      } else if (vol === 0) {
        // 연결 전 임시 처리: 볼륨 0이면 음소거
        v.muted = true;
        v[NS + 'muted'] = true;
      } else if (v[NS + 'muted']) {
        v.muted = false;
        v[NS + 'muted'] = false;
      }
    }

    function applyAudio() {
      applySide(leftVideo(), audio.target.L);
      applySide(rightVideo(), audio.target.R);
    }

    // 듣기 모드 → 좌우 위치(pan)와 볼륨 계산
    function applyMode() {
      if (!state.active) return;
      const { mode, enVol, koVol } = settings;
      audio.target.L = { split: [-1, enVol], both: [0, enVol], en: [0, enVol], ko: [0, 0] }[mode] || [-1, enVol];
      audio.target.R = { split: [1, koVol], both: [0, koVol], en: [0, 0], ko: [0, koVol] }[mode] || [1, koVol];
      applyAudio();
    }

    // ---------- 싱크: 오른쪽 비디오가 메인을 따라가게 ----------
    function sync(force) {
      if (!state.active) return;
      const L = leftVideo();
      const R = rightVideo();
      const rd = rightDoc();
      if (!L || !R || !rd) return;

      // 메인 쪽 광고 중에는 오른쪽 멈춤, 오른쪽 광고 중에는 건드리지 않음
      if (adIn(document)) { if (!R.paused) R.pause(); return; }
      if (adIn(rd)) return;

      const target = Math.max(0, L.currentTime + settings.offset);
      if (R.duration && target > R.duration) return;

      const diff = R.currentTime - target;
      const hard = force ? 0.15 : 0.5;
      const rate = L.playbackRate;

      if (Math.abs(diff) > hard) {
        // 크게 어긋나면 바로 이동
        R.currentTime = target;
        R.playbackRate = rate;
      } else if (!L.paused && Math.abs(diff) > 0.06) {
        // 살짝 어긋나면 속도를 미세 조정해서 부드럽게 맞춤
        const adj = Math.max(-0.1, Math.min(0.1, diff * 0.5));
        R.playbackRate = rate * (1 - adj);
      } else if (R.playbackRate !== rate) {
        R.playbackRate = rate;
      }

      if (L.paused && !R.paused) R.pause();
      else if (!L.paused && R.paused) R.play().catch(() => {});

      // 모바일 유튜브는 두 번째 영상을 음소거로 자동재생함 → 우리가 건 음소거가 아니면 해제
      if (R.muted && !R[NS + 'muted']) R.muted = false;
    }

    const MAIN_EVENTS = ['play', 'pause', 'seeked', 'ratechange'];
    const onMainEvent = () => sync(true);

    function watchMainVideo() {
      const v = leftVideo();
      if (!v || v === state.watchedVideo) return;
      if (state.watchedVideo) MAIN_EVENTS.forEach((ev) => state.watchedVideo.removeEventListener(ev, onMainEvent));
      MAIN_EVENTS.forEach((ev) => v.addEventListener(ev, onMainEvent));
      state.watchedVideo = v;
    }

    // ---------- UI ----------
    // 유튜브는 innerHTML 사용을 막아두어(Trusted Types) DOM을 직접 만든다
    function h(tag, props = {}, ...children) {
      const el = document.createElement(tag);
      for (const [k, v] of Object.entries(props)) {
        if (k === 'class') el.className = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k in el) el[k] = v;
        else el.setAttribute(k, v);
      }
      for (const c of children) el.append(c);
      return el;
    }

    const pct = (v) => Math.round(v * 100) + '%';
    const sec = (v) =>
      Math.abs(v) < 0.05 ? '0초' : `한국어 ${Math.abs(v).toFixed(1)}초 ${v < 0 ? '늦게' : '빠르게'}`;

    function parseVideoId(raw) {
      const m = raw.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/)([\w-]{11})/);
      if (m) return m[1];
      return /^[\w-]{11}$/.test(raw) ? raw : '';
    }

    function setOpen(open) {
      if (ui) ui.root.classList.toggle('dl-open', open);
    }

    function trackMessage(r, langName) {
      if (!r) return '확인 실패';
      if (r.ok) return `${langName} 트랙 선택됨 (${r.label})`;
      switch (r.reason) {
        case 'notfound':
          return `이 영상엔 ${langName} 트랙이 없어요`;
        case 'single':
          return '오디오 트랙이 1개뿐이에요 (더빙 없는 영상)';
        default:
          return `자동 선택 실패 — 플레이어 ⚙ → 오디오 트랙에서 ${langName}를 직접 골라 주세요`;
      }
    }

    function buildUI() {
      const status = h('div', { class: 'dl-status' });
      const toggleBtn = h(
        'button',
        { class: 'dl-btn', onclick: () => (state.active ? stop() : start()) },
        '▶ 듀얼 시작'
      );
      const frameWrap = h('div', { class: 'dl-frame-wrap' });

      const modeSel = h(
        'select',
        { onchange: (e) => { settings.mode = e.target.value; save(); applyMode(); } },
        h('option', { value: 'split' }, '좌우 분리 (영어 L / 한국어 R)'),
        h('option', { value: 'both' }, '둘 다 양쪽 귀로'),
        h('option', { value: 'en' }, '영어만'),
        h('option', { value: 'ko' }, '한국어만')
      );
      modeSel.value = settings.mode;

      // 슬라이더 (range는 type → min/max/step → value 순서로 넣어야 값이 잘리지 않음)
      const slider = (labelText, key, min, max, step, fmt, onChange) => {
        const val = h('span', { class: 'dl-val' }, fmt(settings[key]));
        const input = h('input', {
          type: 'range', min, max, step, value: settings[key],
          oninput: (e) => {
            settings[key] = parseFloat(e.target.value);
            val.textContent = fmt(settings[key]);
            save();
            onChange();
          },
        });
        return h('div', { class: 'dl-row' }, h('label', {}, labelText), input, val);
      };

      const urlInput = h('input', {
        type: 'text',
        placeholder: '오른쪽에 다른 영상 (주소/ID, 비우면 같은 영상)',
      });
      const applyUrlBtn = h(
        'button',
        {
          class: 'dl-btn dl-sub',
          onclick: () => {
            const raw = urlInput.value.trim();
            const id = raw ? parseVideoId(raw) : '';
            if (raw && !id) { setStatus('right', '영상 주소를 인식하지 못했어요'); return; }
            state.rightId = id;
            if (state.active) mountIframe();
          },
        },
        '적용'
      );

      const ctrlRow = h(
        'div',
        { class: 'dl-row' },
        h('button', { class: 'dl-btn dl-sub', onclick: () => seekBy(-5) }, '⏪ 5초'),
        h('button', { class: 'dl-btn dl-sub', onclick: togglePlay }, '⏯ 재생/정지'),
        h('button', { class: 'dl-btn dl-sub', onclick: reselectTracks }, '🔁 트랙 다시 선택')
      );

      const headButtons = h('div', { class: 'dl-head-btns' }, toggleBtn);
      if (isMobile) {
        // 닫아도 재생은 계속됨 (패널만 화면 아래로 내려감)
        headButtons.append(h('button', { class: 'dl-btn dl-sub', onclick: () => setOpen(false) }, '▾ 닫기'));
      }

      const root = h(
        'div',
        { id: 'dl-root', class: isMobile ? 'dl-mobile' : '' },
        h('div', { class: 'dl-head' }, h('span', { class: 'dl-title' }, '🎧 듀얼 리스닝'), headButtons),
        h(
          'div',
          { class: 'dl-body' },
          frameWrap,
          ctrlRow,
          h('div', { class: 'dl-row' }, h('label', {}, '듣기 모드'), modeSel),
          slider('영어 볼륨', 'enVol', 0, 1.5, 0.05, pct, applyMode),
          slider('한국어 볼륨', 'koVol', 0, 1.5, 0.05, pct, applyMode),
          slider('싱크 보정', 'offset', -3, 3, 0.1, sec, () => sync(true)),
          h('div', { class: 'dl-row' }, urlInput, applyUrlBtn),
          status
        )
      );

      // 모바일 전용: 떠 있는 🎧 버튼
      const fab = h(
        'button',
        { id: 'dl-fab', onclick: () => setOpen(!root.classList.contains('dl-open')) },
        '🎧'
      );

      return { root, fab, toggleBtn, frameWrap, status, urlInput };
    }

    // 패널 위치: PC는 오른쪽 사이드바 맨 위 (못 찾으면 화면에 띄움), 모바일은 화면 아래
    function findHost() {
      const host =
        document.querySelector('ytd-watch-flexy #secondary-inner') ||
        document.querySelector('ytd-watch-flexy #secondary');
      return host && host.offsetParent !== null ? host : null;
    }

    function ensureAttached() {
      if (!ui || !state.videoId) return;

      if (isMobile) {
        if (!document.body.contains(ui.root)) document.body.append(ui.root);
        if (!document.body.contains(ui.fab)) document.body.append(ui.fab);
        return;
      }

      const host = findHost();
      const attached = document.body.contains(ui.root);
      const floating = ui.root.classList.contains('dl-floating');
      // iframe은 옮기면 새로고침되므로, 재생 중에는 이미 붙어 있으면 그대로 둔다
      if (attached && !(floating && host && !state.active)) return;
      if (host) {
        ui.root.classList.remove('dl-floating');
        host.prepend(ui.root);
      } else {
        ui.root.classList.add('dl-floating');
        document.body.append(ui.root);
      }
    }

    function setStatus(key, text) {
      state.status[key] = text;
      if (!ui) return;
      const s = state.status;
      ui.status.textContent = [
        s.audio,
        s.left && '왼쪽(영어): ' + s.left,
        s.right && '오른쪽(한국어): ' + s.right,
      ].filter(Boolean).join('\n');
    }

    function toFrame(msg) {
      if (state.iframe && state.iframe.contentWindow) {
        state.iframe.contentWindow.postMessage({ ns: NS, from: 'top', ...msg }, location.origin);
      }
    }

    function mountIframe() {
      const id = state.rightId || state.videoId;
      if (!id || !ui) return;
      if (state.iframe) state.iframe.remove();
      const f = document.createElement('iframe');
      f.name = FRAME_NAME;
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      // 같은 출처의 일반 시청 페이지 (퍼가기 플레이어는 유튜브 안에서 152-4 오류로 막힘)
      f.src = `${location.origin}/watch?v=${id}&dual_listen=1`;
      state.iframe = f;
      ui.frameWrap.append(f);
      setStatus('right', '불러오는 중…');
    }

    async function selectLeftTrack() {
      state.leftGuard = false;
      setStatus('left', '트랙 확인 중…');
      const r = await selectTrack('en');
      if (!state.active) return;
      setStatus('left', trackMessage(r, '영어'));
      // 성공하면 이후 트랙이 바뀌지 않는지 지켜봄 (오른쪽이 로딩될 때 기본 언어로 되돌아가는 경우 대비)
      state.leftGuard = !!(r && r.ok);
    }

    async function start() {
      if (!state.videoId || !ui) return;
      state.active = true;
      ui.root.classList.add('dl-active');
      ui.fab.classList.add('dl-on');
      ui.toggleBtn.textContent = '■ 중지';

      // 버튼 클릭 직후(브라우저가 소리 재생을 허용한 순간)에 오디오 엔진 활성화
      const ok = await ensureCtx();
      setStatus('audio', ok ? '' : '⚠️ 소리 분리 준비 실패 — 화면을 한 번 클릭한 뒤 다시 시작해 주세요');

      mountIframe();
      applyMode();
      watchMainVideo();

      clearInterval(state.timer);
      let tick = 0;
      state.timer = setInterval(() => {
        watchMainVideo();
        applyAudio(); // 새로 생긴 비디오(오른쪽 로딩 완료 등)도 연결
        sync(false);
        // 트랙 지킴이: 2초마다 왼쪽이 영어인지 확인 (같으면 아무것도 안 함)
        if (++tick % 5 === 0 && state.leftGuard) callBridge('setTrack', 'en');
      }, 400);

      selectLeftTrack();
    }

    function stop() {
      state.active = false;
      state.leftGuard = false;
      clearInterval(state.timer);
      state.timer = null;
      if (state.watchedVideo) {
        MAIN_EVENTS.forEach((ev) => state.watchedVideo.removeEventListener(ev, onMainEvent));
        state.watchedVideo = null;
      }
      if (state.iframe) { state.iframe.remove(); state.iframe = null; }
      // 메인 영상 소리 원래대로 (가운데, 100%)
      applySide(leftVideo(), [0, 1]);
      if (ui) {
        ui.root.classList.remove('dl-active');
        ui.fab.classList.remove('dl-on');
        ui.toggleBtn.textContent = '▶ 듀얼 시작';
      }
      setStatus('audio', '');
      setStatus('left', '');
      setStatus('right', '');
    }

    function seekBy(s) {
      const v = leftVideo();
      if (v) v.currentTime = Math.max(0, v.currentTime + s);
    }

    function togglePlay() {
      const v = leftVideo();
      if (!v) return;
      if (v.paused) v.play().catch(() => {});
      else v.pause();
    }

    function reselectTracks() {
      if (!state.active) return;
      setStatus('right', '트랙 확인 중…');
      toFrame({ type: 'track', want: 'ko' });
      selectLeftTrack();
    }

    // 오른쪽 iframe에서 오는 메시지 처리
    window.addEventListener('message', (e) => {
      if (!state.iframe || e.source !== state.iframe.contentWindow || e.origin !== location.origin) return;
      const d = e.data;
      if (!d || d.ns !== NS || d.from !== 'frame') return;

      if (d.type === 'ready') {
        applyMode();
        sync(true);
        setStatus('right', '트랙 확인 중…');
        toFrame({ type: 'track', want: 'ko' });
      } else if (d.type === 'trackResult') {
        setStatus('right', trackMessage(d.result, '한국어'));
      }
    });

    // 유튜브는 페이지 이동 시 새로고침 없이 내용만 바뀌므로 주소 변화를 따로 감지
    function onNavigate() {
      const id = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : '';
      if (!id) {
        if (state.active) stop();
        if (ui) { ui.root.remove(); ui.fab.remove(); }
        state.videoId = '';
        return;
      }
      if (!ui) ui = buildUI();
      const changed = id !== state.videoId;
      state.videoId = id;
      ensureAttached();
      if (changed && state.active) {
        // 다른 영상으로 넘어가면 오른쪽도 새 영상으로 교체
        state.rightId = '';
        ui.urlInput.value = '';
        mountIframe();
        selectLeftTrack();
      }
    }

    document.addEventListener('yt-navigate-finish', onNavigate);
    let lastHref = location.href;
    setInterval(() => {
      if (location.href !== lastHref) {
        lastHref = location.href;
        onNavigate();
      }
      ensureAttached();
    }, 1000);
    onNavigate();
  }

  if (isTop) initTop();
  else initFrame();
})();
