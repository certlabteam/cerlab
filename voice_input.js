/* voice_input.js — 글 쓰는 칸마다 마이크 단추(크리스 2026-11-29 「텍스트 입력하는 것들 다 음성으로도」, 다매부터)
   · 브라우저에 들어 있는 음성 인식(SpeechRecognition / webkitSpeechRecognition, ko-KR)만 쓴다 — 서버 변환 없음.
   · 붙는 칸: textarea · input[type=text|search] (data-no-mic 가 붙은 칸, 읽기 전용·숫자·전화·메일 칸은 뺌).
     나중에 생긴 칸도 저절로 붙는다(MutationObserver).
   · 누르면 듣는 중 표시, 말한 글을 커서 자리에 넣는다(써 둔 글은 그대로). 다시 누르거나 말이 멈추면 끝.
   · 권한 거절이면 칸 아래 안내 한 번, 지원 안 되는 브라우저면 단추 없이 처음 누를 때 「키보드 마이크」 안내 한 줄.
   · 색은 그 화면의 CSS 변수(--muted · --soft · --brand · --brand2)를 쓰고, 없으면 기본색.
   다른 서비스에 붙일 때: 이 파일 하나를 화면 끝에 <script src="voice_input.js"></script>. 원본은 _공용\음성입력\ — 서비스 폴더엔 사본. */
(function () {
  if (window.__음성입력) return; window.__음성입력 = true;
  var 인식틀 = window.SpeechRecognition || window.webkitSpeechRecognition;
  var 됨 = !!인식틀;
  var 마이크 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  var css = ''
    + '.vi-wrap{position:relative;display:block}'
    + '.vi-wrap.vi-has>textarea,.vi-wrap.vi-has>input{padding-right:52px!important}'
    + '.vi-wrap>textarea,.vi-wrap>input{width:100%;box-sizing:border-box;display:block;vertical-align:top}'   // 11-29 inline-block 이면 칸 밑에 글줄 빈틈(6px)이 생겨 옆 단추와 줄이 어긋남
    + ''
    // 11-29 크리스 「마이크 버튼 테두리랑 음영 넣지 말고 마이크 아이콘만」 — 화면의 button 규칙(.reply-write button 등)이 덮지 못하게 !important
    + '.vi-wrap .vi-mic{position:absolute!important;right:4px;bottom:4px;width:44px!important;height:44px!important;min-height:0!important;min-width:0!important;border:0!important;border-radius:999px!important;background:transparent!important;box-shadow:none!important;color:var(--muted,#68798b)!important;display:grid!important;place-items:center;cursor:pointer;padding:0!important;margin:0!important;flex:none!important;-webkit-tap-highlight-color:transparent}'
    + '.vi-wrap>input+.vi-mic{top:50%!important;bottom:auto!important;transform:translateY(-50%)}'
    + '.vi-wrap .vi-mic:hover{color:var(--brand,#174b82)!important}'
    + '.vi-mic:focus-visible{outline:2px solid var(--brand2,#1469c8);outline-offset:2px}'
    + '.vi-mic svg{width:22px;height:22px}'
    + '.vi-wrap .vi-mic.on{color:#e2554a!important}'
    + '.vi-wrap .vi-mic.on::after{content:"";position:absolute;inset:6px;border-radius:999px;background:#e2554a;opacity:.12;animation:vi-ring 1.2s ease-out infinite}'
    + '@keyframes vi-ring{from{opacity:.25;transform:scale(.8)}to{opacity:0;transform:scale(1.3)}}'
    + '@media (prefers-reduced-motion:reduce){.vi-wrap .vi-mic.on::after{animation:none;opacity:.15}}'
    // 11-29 크리스 「음성 입력 받는 중에 이렇게 깨지네」 — 칸 아래에 끼워 넣으면 줄(flex)이 밀려서, 표시·안내는 칸 바로 위에 떠 있게
    + '.vi-state,.vi-warn,.vi-hint{position:absolute;left:0;bottom:calc(100% + 6px);z-index:30;box-sizing:border-box;margin:0}'
    + '.vi-state{display:flex;align-items:center;gap:8px;max-width:100%;padding:6px 12px;border-radius:999px;background:var(--card,#fff);border:1px solid var(--line,#e2e9f1);box-shadow:0 2px 8px rgba(15,23,42,.08);font-size:13px;font-weight:600;color:#e2554a;line-height:1.4;white-space:nowrap}'
    + '.vi-state i{flex:none;width:8px;height:8px;border-radius:50%;background:#e2554a}'
    + '.vi-state b{font-weight:600;flex:none}'
    + '.vi-state span{color:var(--muted,#68798b);font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}'
    + '.vi-warn{right:0;min-width:240px;background:#fff3cd;color:#8a6116;border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.5;box-shadow:0 2px 8px rgba(15,23,42,.08)}'
    + '.vi-hint{right:0;min-width:200px;padding:6px 12px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#e2e9f1);box-shadow:0 2px 8px rgba(15,23,42,.08);font-size:13px;color:var(--muted,#68798b);line-height:1.4}';
  var 스타일 = document.createElement('style'); 스타일.textContent = css; document.head.appendChild(스타일);

  function 대상인가(칸) {
    if (!칸 || 칸.dataset.vi || 칸.hasAttribute('data-no-mic') || 칸.readOnly || 칸.disabled) return false;
    if (칸.closest && 칸.closest('[data-no-mic]')) return false;
    if (칸.tagName === 'TEXTAREA') return true;
    if (칸.tagName !== 'INPUT') return false;
    var t = (칸.getAttribute('type') || 'text').toLowerCase();
    if (t !== 'text' && t !== 'search') return false;
    var m = (칸.getAttribute('inputmode') || '').toLowerCase();
    return !/numeric|decimal|tel|email|url/.test(m);
  }

  var 지금 = null;   // {인식, 칸, 단추, 표시}
  function 끝내기() {
    if (!지금) return; var x = 지금; 지금 = null;
    try { x.인식.stop(); } catch (e) {}
    x.단추.classList.remove('on'); x.단추.setAttribute('aria-label', '말로 쓰기');
    if (x.표시) x.표시.remove();
  }
  function 아래붙이기(감싸개, 노드) { 감싸개.appendChild(노드); }   // 이름은 옛것 — 이제 감싸개 안, 칸 위에 떠 있다
  function 넣기(칸, 글) {
    글 = (글 || '').trim(); if (!글) return;
    var 값 = 칸.value, 시작 = 칸.selectionStart == null ? 값.length : 칸.selectionStart, 끝 = 칸.selectionEnd == null ? 시작 : 칸.selectionEnd;
    var 앞 = 값.slice(0, 시작), 뒤 = 값.slice(끝);
    if (앞 && !/\s$/.test(앞)) 글 = ' ' + 글;
    if (뒤 && !/^\s/.test(뒤)) 글 = 글 + ' ';
    var 최대 = 칸.maxLength > 0 ? 칸.maxLength : Infinity;
    if (앞.length + 글.length + 뒤.length > 최대) 글 = 글.slice(0, Math.max(0, 최대 - 앞.length - 뒤.length));
    // 11-29 헤드방: React 같은 화면도 input 이벤트로 상태가 바뀌게 기본 value setter 로 넣는다(그냥 칸.value= 는 React 가 무시)
    var 틀 = 칸.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(틀, 'value').set.call(칸, 앞 + 글 + 뒤);
    var 자리 = 앞.length + 글.length;
    try { 칸.setSelectionRange(자리, 자리); } catch (e) {}
    칸.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function 안내(감싸개, 종류, 글) {
    var 옛 = 감싸개.querySelector(':scope > .vi-warn, :scope > .vi-hint');
    if (옛) 옛.remove();
    var d = document.createElement('div'); d.className = 종류; d.setAttribute('role', 종류 === 'vi-warn' ? 'alert' : 'note'); d.textContent = 글;
    아래붙이기(감싸개, d);
    setTimeout(function () {
      document.addEventListener('pointerdown', function 치움(e) { if (!d.contains(e.target)) { d.remove(); document.removeEventListener('pointerdown', 치움, true); } }, true);
    }, 0);
  }
  function 시작(칸, 단추, 감싸개) {
    if (지금) { var 같은 = 지금.단추 === 단추; 끝내기(); if (같은) return; }
    var 인식 = new 인식틀(); 인식.lang = 'ko-KR'; 인식.interimResults = true; 인식.continuous = false; 인식.maxAlternatives = 1;
    var 표시 = document.createElement('div'); 표시.className = 'vi-state'; 표시.setAttribute('aria-live', 'polite');
    표시.innerHTML = '<i></i><b>듣고 있어요</b><span>· 다시 누르면 끝나요</span>';
    아래붙이기(감싸개, 표시);
    단추.classList.add('on'); 단추.setAttribute('aria-label', '그만 듣기');
    지금 = { 인식: 인식, 칸: 칸, 단추: 단추, 표시: 표시 };
    var 넣음 = false;
    인식.onresult = function (e) {
      var 확정 = '', 미리 = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) 확정 += e.results[i][0].transcript; else 미리 += e.results[i][0].transcript;
      }
      표시.querySelector('span').textContent = 미리 ? '· ' + 미리 : '· 다시 누르면 끝나요';
      if (확정) { 넣기(칸, 확정); 넣음 = true; }
    };
    인식.onerror = function (e) {
      var 이 = 지금 && 지금.인식 === 인식; if (이) 끝내기();
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed')
        안내(감싸개, 'vi-warn', '마이크 권한이 꺼져 있어요. 휴대폰 설정 → 앱 → 쓰는 브라우저(크롬 등) → 권한에서 마이크를 허용한 뒤 다시 눌러 주세요.');
      else if (e.error === 'no-speech') 안내(감싸개, 'vi-hint', '말소리가 들리지 않았어요. 다시 눌러 말해 주세요.');
      else if (e.error === 'network') 안내(감싸개, 'vi-hint', '인터넷 연결이 불안정해 알아듣지 못했어요. 다시 눌러 주세요.');
    };
    인식.onend = function () { if (지금 && 지금.인식 === 인식) 끝내기(); if (넣음) try { 칸.focus(); } catch (e) {} };
    try { 인식.start(); } catch (e) { 끝내기(); }
  }

  var 안된안내함 = false;
  function 붙이기(칸) {
    if (!대상인가(칸)) return;
    칸.dataset.vi = '1';
    var 감싸개 = document.createElement('span'); 감싸개.className = 'vi-wrap';
    var cs = getComputedStyle(칸);
    // 감싸개는 늘 한 줄(block) — 입력칸 기본 display 가 inline-block 이라 그걸 따라 하면 숨은 칸이 좁아진다(11-29 게시판 제목·내용)
    // 줄(flex) 안 칸이면 칸이 갖던 자리 몫을 감싸개가 대신 갖는다
    var 부모 = 칸.parentNode, ps = 부모 && 부모.nodeType === 1 ? getComputedStyle(부모) : null;
    if (ps && /flex|grid/.test(ps.display)) {
      감싸개.style.flex = 칸.style.flex || cs.flex; 감싸개.style.minWidth = '0';
      if (칸.style.width) 감싸개.style.width = 칸.style.width;
    }
    ['marginTop', 'marginBottom', 'marginLeft', 'marginRight'].forEach(function (k) { if (칸.style[k]) { 감싸개.style[k] = 칸.style[k]; 칸.style[k] = '0'; } });
    if (칸.style.marginTop === '' && cs.marginTop !== '0px') { 감싸개.style.marginTop = cs.marginTop; 칸.style.marginTop = '0'; }
    if (칸.style.marginBottom === '' && cs.marginBottom !== '0px') { 감싸개.style.marginBottom = cs.marginBottom; 칸.style.marginBottom = '0'; }
    부모.insertBefore(감싸개, 칸); 감싸개.appendChild(칸);
    if (!됨) {   // 음성 인식 없는 브라우저 — 단추 없이, 처음 누를 때 칸 위에 한 줄 안내
      칸.addEventListener('focus', function () {
        if (안된안내함) return; 안된안내함 = true;
        var d = document.createElement('div'); d.className = 'vi-hint'; d.textContent = '말로 쓰려면 키보드의 마이크 단추를 눌러 주세요.';
        감싸개.appendChild(d); 칸.addEventListener('blur', function () { d.remove(); }, { once: true });
      }, { once: true });
      return;
    }
    감싸개.classList.add('vi-has');
    var 단추 = document.createElement('button'); 단추.type = 'button'; 단추.className = 'vi-mic'; 단추.setAttribute('aria-label', '말로 쓰기'); 단추.innerHTML = 마이크;
    단추.addEventListener('pointerdown', function (e) { e.preventDefault(); });   // 칸의 커서 자리를 잃지 않게
    단추.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); 시작(칸, 단추, 감싸개); });
    감싸개.appendChild(단추);
    // 11-29 한 줄 textarea(메시지 칸)는 처음 보일 때 높이로 마이크를 가운데에 — 여러 줄로 늘면 아래에 남는다
    if (칸.tagName === 'TEXTAREA' && (칸.rows || 2) <= 1 && window.ResizeObserver) {
      var 잼 = new ResizeObserver(function () { var h = 칸.offsetHeight; if (!h) return; 단추.style.setProperty('bottom', Math.max(0, Math.round((h - 44) / 2)) + 'px', 'important'); 잼.disconnect(); });
      잼.observe(칸);
    }
  }
  function 훑기(뿌리) {
    if (!뿌리 || !뿌리.querySelectorAll) return;
    if (뿌리.matches && 뿌리.matches('textarea,input')) 붙이기(뿌리);
    뿌리.querySelectorAll('textarea,input').forEach(붙이기);
  }
  function 켜기() {
    훑기(document.body);
    new MutationObserver(function (목록) {
      목록.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !n.classList.contains('vi-wrap')) 훑기(n); }); });
    }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) 끝내기(); });
  }
  window.음성입력_붙이기 = 훑기;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', 켜기); else 켜기();
})();
