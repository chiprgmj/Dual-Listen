// 듀얼 리스닝 - 페이지 브리지 (유튜브 페이지와 같은 환경에서 실행)
// 유튜브 플레이어의 비공개 함수(getAvailableAudioTracks / setAudioTrack)는
// 페이지 환경에서만 보이기 때문에, 콘텐츠 스크립트가 메시지로 요청하면 여기서 대신 실행한다.
// ※ 비공개 기능이라 유튜브 업데이트로 바뀔 수 있음 → 실패하면 수동 선택 안내로 넘어간다.
(() => {
  'use strict';

  const NS = '__dualListen';

  const getPlayer = () =>
    document.getElementById('movie_player') || document.querySelector('.html5-video-player');

  // 트랙 객체 안에서 오디오 정보 객체를 찾는다.
  // 실제 구조 예: { id: "en-US.4", name: "영어 (US) 원본", isDefault, isAutoDubbed }
  // (속성 이름이 난독화돼 있어서 "id가 언어.숫자 형태인 하위 객체"로 찾음)
  // ※ 트랙마다 자막 정보(한국어 등)도 같이 들어 있으므로 전체 문자열을 뒤지면 안 됨
  function audioMeta(track) {
    if (!track || typeof track !== 'object') return null;
    const isMeta = (o) =>
      o && typeof o === 'object' && typeof o.id === 'string' &&
      /^[a-zA-Z-]+\.\d+$/.test(o.id) && typeof o.name === 'string';
    if (isMeta(track)) return track;
    for (const k of Object.keys(track)) {
      let v;
      try { v = track[k]; } catch (_) { continue; }
      if (isMeta(v)) return v;
    }
    return null;
  }

  function describe(track) {
    const m = audioMeta(track);
    if (!m) return { label: '알 수 없는 트랙', lang: '', isOriginal: false };
    const lang = m.id.split('.')[0].toLowerCase();
    return {
      label: m.name,
      lang,
      isOriginal: /원본|original/i.test(m.name),
      isKo: lang.startsWith('ko'),
      isEn: lang.startsWith('en'),
    };
  }

  function setTrack(want) {
    const p = getPlayer();
    if (!p) return { ok: false, reason: 'noplayer' };
    if (typeof p.getAvailableAudioTracks !== 'function' || typeof p.setAudioTrack !== 'function') {
      return { ok: false, reason: 'noapi' };
    }

    let tracks = [];
    try { tracks = p.getAvailableAudioTracks() || []; } catch (_) {}

    if (tracks.length < 2) {
      // 영상이 로딩됐는데도 1개면 더빙 없는 영상, 아니면 아직 로딩 중
      const v = p.querySelector('video');
      const loaded = v && v.readyState >= 1 && !p.classList.contains('ad-showing');
      return { ok: false, reason: loaded ? 'single' : 'notready' };
    }

    const infos = tracks.map(describe);
    let idx = -1;
    if (want === 'ko') {
      idx = infos.findIndex((i) => i.isKo);
    } else {
      // 영어: 원본 영어 → 아무 영어 순서로 선택
      idx = infos.findIndex((i) => i.isEn && i.isOriginal);
      if (idx < 0) idx = infos.findIndex((i) => i.isEn);
    }

    const labels = infos.map((i) => i.label);
    if (idx < 0) return { ok: false, reason: 'notfound', tracks: labels };

    // 이미 원하는 트랙이면 다시 설정하지 않음 (불필요한 재버퍼링 방지 → 주기적 점검에 사용)
    try {
      const cur = audioMeta(typeof p.getAudioTrack === 'function' ? p.getAudioTrack() : null);
      const want = audioMeta(tracks[idx]);
      if (cur && want && cur.id === want.id) return { ok: true, label: infos[idx].label, unchanged: true };
    } catch (_) {}

    try {
      p.setAudioTrack(tracks[idx]);
    } catch (_) {
      return { ok: false, reason: 'error', tracks: labels };
    }
    return { ok: true, label: infos[idx].label };
  }

  // 콘텐츠 스크립트의 요청 처리
  window.addEventListener('message', (e) => {
    if (e.source !== window) return;
    const d = e.data;
    if (!d || d.ns !== NS || d.dir !== 'req') return;

    let result;
    try {
      result = d.action === 'setTrack' ? setTrack(d.arg) : { ok: false, reason: 'unknown' };
    } catch (_) {
      result = { ok: false, reason: 'error' };
    }
    window.postMessage({ ns: NS, dir: 'res', id: d.id, result }, location.origin);
  });
})();
