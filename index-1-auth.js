// ===== Firebase 초기화 =====
const firebaseConfig = {
  apiKey: "AIzaSyCSQlow8xzRsv0EMtIYJ6_WDRAFUECrw2Q",
  authDomain: "certlab.ai.kr",
  projectId: "certlab-c3bcb",
  storageBucket: "certlab-c3bcb.firebasestorage.app",
  messagingSenderId: "698827699707",
  appId: "1:698827699707:web:b08d492f408ac444fa875e"
};
let auth = null, db = null, storage = null, googleProvider = null, firebaseReady = false, fbFunctions = null;
try {
  firebase.initializeApp(firebaseConfig);
  /* [2026-10-22] App Check(reCAPTCHA 350KB)를 첫 화면이 뜬 뒤로 미룬다 — 폰에서 처음 열 때 첫 화면과 다퉜다(크리스 「미루자」).
     규칙은 아직 「감시만」이라 그 몇 초의 요청은 통계에 「확인 안 됨」으로만 찍힌다. 규칙을 조일 땐 첫 화면 자료(manifest·banks·images)를 공개 읽기로 둘 것 */
  (function(){ var _acOn=false; function _acGo(){ if(_acOn) return; _acOn=true; try{ firebase.appCheck().activate(new firebase.appCheck.ReCaptchaV3Provider('6LeSfSQtAAAAAAycXeNoC1nMdIjMAdkh61qT_Dh2'), true); }catch(e){ console.warn('appCheck', e); } }
    window._appCheckGo=_acGo;
    var _later=function(){ setTimeout(_acGo, 3000); };
    if(document.readyState==='complete') _later(); else window.addEventListener('load', _later, {once:true});
    setTimeout(_acGo, 9000);   // load 가 늦어도 9초엔 켠다
  })();
  auth = firebase.auth();
  db = firebase.firestore();
  try{ db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); }catch(e){ console.warn('firestore settings', e); }
  storage = firebase.storage();
  try{ fbFunctions = (firebase.app().functions) ? firebase.app().functions('asia-northeast3') : null; }catch(e){ console.warn('functions init', e); fbFunctions=null; }
  googleProvider = new firebase.auth.GoogleAuthProvider();
  firebaseReady = true;
  // 첫 로드 때 goHome이 db 준비 전에 돌아 공지바가 빈 채 끝나는 경우 보강 — 준비되면 홈에서 한 번 더 로드
  try{ if(mqScreen==='home' && typeof cmLoadNoticeBar==='function') cmLoadNoticeBar(); }catch(_){}
  try{ if(/[?&]perf=1/.test(location.search) || localStorage.getItem('certlab_perf')==='1'){ var _ac0=(window.performance&&performance.now)?performance.now():Date.now(); firebase.appCheck().getToken(false).then(function(){ window.__acMs=((window.performance&&performance.now)?performance.now():Date.now())-_ac0; console.log('[PERF] AppCheck 토큰 '+(window.__acMs/1000).toFixed(1)+'초'); }).catch(function(e){ window.__acFail=(e&&e.code)||String(e); console.log('[PERF] AppCheck 실패', e); }); } }catch(e){}
} catch (e) {
  console.warn('Firebase를 불러오지 못했습니다. 로그인·동기화 없이 학습 기능만 동작합니다.', e);
}

// ===== 사용자 상태 =====
let currentUser = null;
// ===== AI 크레딧 지갑(회원권과 별도, 횟수 충전제): users/{uid}.aiCreditLots =====
// 첨삭(Sonnet)·개념설명(Haiku) 공용. 1회당 1 차감. 첨삭(grade)·해설(explain) 지갑 분리.
// [2026-09-23] 충전분(lot)마다 유효기간이 다를 수 있다(9/23 이후 승인분 365일 · 그 전은 만료 없음).
// 서버(certlab-functions/functions/aiCreditLots.js)와 같은 규칙 — 여기는 브라우저라 읽기용만 작게 옮겨 둔다.
// window._aiCredits 는 옛 코드 호환용 캐시(표시만, 계산은 항상 _aiCreditLots 로 한다).
window._aiCredits = { grade:0, explain:0 };
window._aiCreditLots = { grade:[], explain:[] };
function _aiWalletLots(data, k){
  var L = data && data.aiCreditLots;
  if (L && Array.isArray(L[k])) return L[k];
  var flat = (data && data.aiCredits && Number(data.aiCredits[k])) || 0;
  return flat > 0 ? [{ id:'legacy', a:flat, exp:0, at:0, src:'legacy' }] : [];
}
function _aiCreditBalance(lots, now){
  now = now || Date.now();
  return (lots||[]).reduce(function(s,l){ return s + ((l && (!l.exp||l.exp>now) && Number(l.a)>0) ? Number(l.a) : 0); }, 0);
}
function _aiSoonestExpiry(lots, now){
  now = now || Date.now();
  var exps=(lots||[]).filter(function(l){ return l && l.exp && l.exp>now && Number(l.a)>0; }).map(function(l){ return l.exp; });
  return exps.length ? Math.min.apply(null, exps) : null;
}
function _walletBal(k){ return _aiCreditBalance(window._aiCreditLots && window._aiCreditLots[k]); }
function gradeBal(){ return _walletBal('grade'); }
function explainBal(){ return _walletBal('explain'); }
function gradeExpiry(){ return _aiSoonestExpiry(window._aiCreditLots && window._aiCreditLots.grade); }
function explainExpiry(){ return _aiSoonestExpiry(window._aiCreditLots && window._aiCreditLots.explain); }
// n=잔액 하나만 아는 옛 호출(오류 시 등) 또는 lots=서버가 돌려준 lot 배열(정확한 만료 포함) — lots 있으면 그걸 우선한다.
function _setWallet(k, n, lots){
  if(!window._aiCredits||typeof window._aiCredits!=='object') window._aiCredits={grade:0,explain:0};
  if(!window._aiCreditLots||typeof window._aiCreditLots!=='object') window._aiCreditLots={grade:[],explain:[]};
  if(Array.isArray(lots)){ window._aiCreditLots[k]=lots; window._aiCredits[k]=_aiCreditBalance(lots); }
  else if(typeof n==='number' && n>=0){ window._aiCredits[k]=n; }
  try{ if(typeof _refreshAiCreditUI==='function') _refreshAiCreditUI(); }catch(_){}
}
// ===== 추천/마일리지 =====
const MILE_DAY = 86400000;
// ===== 추천 대기정산 (추천인 본인 로그인 시 자기 문서에 적립) =====
async function settleReferralMileage(ref, data){
  if (!myReferralCode) return;
  let lots = Array.isArray(data.mileageLots) ? data.mileageLots.slice() : [];
  let hist = Array.isArray(data.mileageHistory) ? data.mileageHistory.slice() : [];
  let changed = false;
  let earned = 0;
  const now = Date.now();
  try {
    const snap = await db.collection('referrals').where('referrerCode','==',myReferralCode).get();
    for (const d of snap.docs) {
      const r = d.data();
      if (r.refereeUid === currentUser.uid) continue;   // 자기추천 방지
      // 가입 보상 1,000 (1년)
      if (!r.signupSettled) {
        lots.push({a:1000, t:'ref_signup', at:now, exp:now+365*MILE_DAY});
        hist.push({t:'ref_signup', a:1000, at:now, who:r.refereeEmail||null});
        changed = true; earned += 1000;
        try { await d.ref.update({ signupSettled:true }); } catch(_){}
      }
      // 결제 보상은 결제 시점에서 실입금 50%로 직접 적립함(여기서 처리 안 함)
    }
  } catch(_){}
  if (changed) {
    myMileageLots = lots;
    try { await ref.update({ mileageLots: lots, mileageHistory: hist }); } catch(_){}
    updateAuthBar();
    if (earned > 0 && typeof showPtModal === 'function') {
      setTimeout(function(){ showPtModal('referral', earned); }, 800);
    }
  }
}

let myReferralCode = null;
function _avatarUrl(u){ return u ? String(u).replace(/^http:\/\//i, 'https://') : ''; }
/* [2026-10-12] 크리스 『일구미가 한 포인트 전략 서트랩도 쓰자 파격적으로 친구추가하게』
 *   추천으로 이어진 친구가 문제를 30개 풀면 둘 다 9,900P(스탠다드 한 달 값). 포인트는 전액 결제에 쓸 수 있다.
 *   연결(bindReferral)은 가입 때, 지급(claimReferralReward)은 30문제를 넘긴 뒤 서버가 userData.solveCount 로 확인한다. */
const REF_REWARD_P = 9900, REF_SOLVE_NEED = 30;
let myReferredBy = null;
/* [2026-10-12 크리스] 문제를 30개 넘게 푼 회원에게 친구 초대를 한 번만 띄운다(기기마다 한 번).
 *   다른 창(보상 알림·이용권)이 떠 있으면 이번엔 건너뛰고 다음 저장 때 다시 본다. */
/* ★ [2026-10-15] 브라우저 기본 alert·confirm 대신 자체 창 — UIUX_모바일 5부 다 「alert·confirm 기본 창을 쓰지 않는다」
 *   (화면을 얼리고 폰에서 어색하다 · 크리스 「메뉴얼이랑 다른거 없나 … 어디든」).
 *   alert 은 아흔 곳이 넘어 window.alert 를 이 창으로 돌렸다. ★ 이 창은 멈추지 않는다 —
 *   alert 바로 뒤에 새로고침·이동이 붙은 자리는 `await clNotice(...)` 로 바꿨다(안 바꾸면 글이 뜨자마자 사라진다).
 *   confirm 은 값이 필요해 일곱 곳을 `await clConfirm(...)` 로 바꿨다. */
function _clDlg(msg, okTxt, noTxt){
  return new Promise(function(res){
    var ov=document.createElement('div'); ov.className='cl-dlg-ov';
    ov.innerHTML='<div class="cl-dlg" role="dialog" aria-modal="true"><div class="cl-dlg-msg"></div><div class="cl-dlg-btns">'
      +(noTxt?'<button type="button" class="cl-dlg-no"></button>':'')+'<button type="button" class="cl-dlg-ok"></button></div></div>';
    ov.querySelector('.cl-dlg-msg').textContent=(msg==null?'':String(msg));
    var ok=ov.querySelector('.cl-dlg-ok'), no=ov.querySelector('.cl-dlg-no');
    ok.textContent=okTxt||'확인'; if(no) no.textContent=noTxt;
    function key(e){ if(e.key==='Escape') done(!noTxt); else if(e.key==='Enter'){ e.preventDefault(); done(true); } }
    function done(v){ if(ov.parentNode) ov.parentNode.removeChild(ov); document.removeEventListener('keydown', key, true); res(v); }
    ok.onclick=function(){ done(true); }; if(no) no.onclick=function(){ done(false); };
    ov.onclick=function(e){ if(e.target===ov) done(!noTxt); };
    document.addEventListener('keydown', key, true);
    (document.body||document.documentElement).appendChild(ov);
    try{ ok.focus(); }catch(_){}
  });
}
function clNotice(msg){ return _clDlg(msg, '닫기'); }
function clConfirm(msg, okTxt){ return _clDlg(msg, okTxt||'진행하기', '닫기'); }
function clInput(title, value, action){
  return new Promise(function(resolve){
    var ov=document.createElement('div'); ov.className='cl-dlg-ov';
    ov.innerHTML='<div class="cl-dlg" role="dialog" aria-modal="true"><label class="cl-dlg-msg" for="clInputValue"></label><input id="clInputValue" class="cl-dlg-input" type="text"><div class="cl-dlg-btns"><button type="button" class="cl-dlg-no">닫기</button><button type="button" class="cl-dlg-ok"></button></div></div>';
    ov.querySelector('label').textContent=title; var input=ov.querySelector('input'); input.value=value||'';
    ov.querySelector('.cl-dlg-ok').textContent=action||'저장';
    function done(v){ document.removeEventListener('keydown',key,true); ov.remove(); resolve(v); }
    function key(e){ if(e.key==='Escape') done(null); else if(e.key==='Enter'){ e.preventDefault(); done(input.value); } }
    ov.querySelector('.cl-dlg-no').onclick=function(){done(null);};
    ov.querySelector('.cl-dlg-ok').onclick=function(){
      if(action==='복사하기'){
        input.select();
        try{ if(!document.execCommand('copy')) return; }catch(_){ return; }
      }
      done(input.value);
    };
    ov.onclick=function(e){if(e.target===ov) done(null);};
    document.addEventListener('keydown',key,true); document.body.appendChild(ov); input.focus(); input.select();
  });
}
function clChoice(title, options, action){
  return new Promise(function(resolve){
    var ov=document.createElement('div'); ov.className='cl-dlg-ov';
    ov.innerHTML='<div class="cl-dlg" role="dialog" aria-modal="true"><div class="cl-dlg-msg"></div><div class="cl-choice-list"></div><div class="cl-dlg-btns"><button type="button" class="cl-dlg-no">닫기</button><button type="button" class="cl-dlg-ok"></button></div></div>';
    ov.querySelector('.cl-dlg-msg').textContent=title;
    var list=ov.querySelector('.cl-choice-list');
    options.forEach(function(label,i){ var row=document.createElement('label'); row.className='cl-choice-row'; var radio=document.createElement('input'); radio.type='radio'; radio.name='clChoice'; radio.value=label; radio.checked=i===0; row.appendChild(radio); row.appendChild(document.createTextNode(label)); list.appendChild(row); });
    ov.querySelector('.cl-dlg-ok').textContent=action||'저장';
    function done(v){ document.removeEventListener('keydown',key,true); ov.remove(); resolve(v); }
    function key(e){ if(e.key==='Escape') done(null); }
    ov.querySelector('.cl-dlg-no').onclick=function(){done(null);};
    ov.querySelector('.cl-dlg-ok').onclick=function(){ var pick=ov.querySelector('input:checked'); done(pick?pick.value:null); };
    ov.onclick=function(e){if(e.target===ov) done(null);};
    document.addEventListener('keydown',key,true); document.body.appendChild(ov);
  });
}
window.alert=function(m){ clNotice(m); };
/* ★★ [2026-10-15] 저절로 뜨는 팝업은 한 번에 하나만 — 크리스 「동시에 뜰때는 우선순위 정해서 하나만 뜨게하고
 *   그거 뜨고 문제를 몇문제 더 풀면 팝업 뜨도록 시간텀을 둬」(로그인 뒤 환급 안내와 다른 안내가 위아래로 같이 떴다).
 *   popOffer(이름, 순위, 띄우기) 로 줄에 넣으면 _popTick 이 빈 때에 순위 높은 것 하나만 띄운다.
 *   빈 때 = 다른 창이 없고 · 시간 재는 시험 중이 아니고 · 지난 팝업 뒤 POP_GAP 문제를 더 풀었거나 POP_IDLE_MS 가 지남.
 *   순위: 가입 보너스 80 · 포인트 받음 70 · 앱 혜택 안내 50 · 환급 40 · 체험 기능 안내 35 · 친구 초대 30 · 알림 받기 20
 *   ⚠ 사람이 눌러서 여는 창(로그인·이용권·탈퇴·마이페이지)과 가입 직후 환영 창은 줄에 넣지 않는다 — 바로 뜬다. */
var POP_GAP=5, POP_IDLE_MS=6*3600*1000, _popQ=[], _popNow=false;
function _popKey(){ return 'popLast_'+((typeof currentUser!=='undefined'&&currentUser)?currentUser.uid:'guest'); }
function _popSolved(){ return (typeof totalSolve==='function')?totalSolve():0; }
function popMark(){ try{ localStorage.setItem(_popKey(), JSON.stringify({s:_popSolved(), t:Date.now()})); }catch(_){} }
function _popVis(id){ var e=document.getElementById(id); if(!e || e.classList.contains('hidden')) return false; try{ return getComputedStyle(e).display!=='none'; }catch(_){ return true; } }
function _popBusy(){
  return ['loginPopup','planPopup','inappPopup','guestFeatPopup','refundPopup','ptModalOv','delPopup','paySuccessOv','conceptOfferPopup'].some(_popVis)
    || !!document.getElementById('invitePromptOv') || !!document.getElementById('pushBannerWrap');
}
function popOffer(name, prio, fn){
  if(!_popQ.some(function(x){ return x.name===name; })) _popQ.push({ name:name, prio:prio, fn:fn });
  setTimeout(_popTick, 1500);
}
function _popTick(){
  if(!_popQ.length || _popBusy()) return;
  if(typeof mqTimer!=='undefined' && mqTimer) return;
  var last=null; try{ last=JSON.parse(localStorage.getItem(_popKey())||'null'); }catch(_){}
  if(last && (_popSolved()-last.s) < POP_GAP && (Date.now()-last.t) < POP_IDLE_MS) return;
  _popQ.sort(function(a,b){ return b.prio-a.prio; });
  while(_popQ.length){
    var x=_popQ.shift(), r;
    _popNow=true; try{ r=x.fn(); }catch(_){ r=false; } finally{ _popNow=false; }
    if(r!==false && _popBusy()){ popMark(); return; }   // 정말 떴을 때만 텀을 잰다
  }
}
function maybeInvitePrompt(){
  if(!currentUser || !myReferralCode) return;
  if(/CertlabiOS\//.test(navigator.userAgent)) return false;   // 2026-12-22 아이폰 앱 — 친구 초대 포인트 안내 안 띄움(크리스)
  if(typeof totalSolve==='function' && totalSolve() < REF_SOLVE_NEED) return;
  var k='invitePrompted_'+currentUser.uid;
  try{ if(localStorage.getItem(k)) return; }catch(_){ return; }
  if(!_popNow){ popOffer('invite', 30, maybeInvitePrompt); return; }   // [2026-10-15] 팝업 줄로
  if(document.getElementById('invitePromptOv')) return false;
  try{ localStorage.setItem(k,'1'); }catch(_){}
  try{ clTrackCustom('InvitePromptShown', { solved: (typeof totalSolve==='function'?totalSolve():0) }); }catch(_){}
  var ov=document.createElement('div');
  ov.id='invitePromptOv';
  ov.style.cssText='position:fixed;inset:0;background:rgba(20,28,40,.45);z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.onclick=function(e){ if(e.target===ov) ov.remove(); };
  ov.innerHTML='<div style="background:#fff;border-radius:16px;max-width:360px;width:100%;padding:16px 16px 12px;text-align:center">'
    + '<div style="font-size:16px;font-weight:800;color:#2B3A4B;margin-bottom:4px">벌써 '+REF_SOLVE_NEED+'문제 넘게 푸셨어요 👏</div>'
    + '<div style="font-size:14px;color:#5A6B7C;line-height:1.6">같이 공부할 친구를 부르면 한 달이 무료예요</div>'
    + '<div class="cl-invite-actions"><button onclick="document.getElementById(\'invitePromptOv\').remove()">다음에</button>'
    + '<button onclick="shareReferral(\'solve30\')">친구에게 보내기</button></div>'
    + '</div>';
  document.body.appendChild(ov);
}
/* [2026-10-13] 앱 첫 로그인 혜택 — 앱(플레이스토어 TWA)에서 문제 10개를 풀면 9,900P · 계정당 한 번(서버 claimAppBonus).
 *   ⚠ 「설치하면 지급」이라고 쓰지 않는다 — 플레이 정책이 보상 설치를 막는다. 「앱에서 로그인·학습한 회원 혜택」이다.
 *   앱인지: 앱이 열 때 넘기는 출처 android-app://kr.certlab.app 를 세션에 적어 둔다(크롬과 저장소를 같이 써서 localStorage 는 안 쓴다). */
const APP_BONUS_P = 9900, APP_BONUS_NEED = 10;
function clInApp(){
  try{
    if(/^android-app:\/\/kr\.certlab\.app/.test(document.referrer||'')) sessionStorage.setItem('clInApp','1');
    return sessionStorage.getItem('clInApp')==='1';
  }catch(_){ return false; }
}
clInApp();   // [2026-10-15] referrer 는 첫 화면에만 붙는다 — 읽자마자 세션에 적어 둔다(Play 결제·앱 혜택이 이것으로 가른다)
var _appBase = null;
async function tryAppBonus(){
  if(!currentUser || !fbFunctions || !db || !clInApp()) return;
  var k='appBonusDone_'+currentUser.uid;
  try{ if(localStorage.getItem(k)) return; }catch(_){}
  if(_appBase===null){
    try{
      var ref=db.collection('userData').doc(currentUser.uid), s=await ref.get(), d=s.exists?s.data():{};
      if(typeof d.appBase==='number') _appBase=d.appBase;
      else{
        _appBase=Math.max(0,totalSolve());
        await ref.set({ appBase:_appBase, appSince:firebase.firestore.FieldValue.serverTimestamp() }, {merge:true});
        try{ if(!localStorage.getItem('appIntro_'+currentUser.uid)){ localStorage.setItem('appIntro_'+currentUser.uid,'1'); showPtModal('appintro', APP_BONUS_P); } }catch(_){}
      }
    }catch(_){ _appBase=null; return; }
  }
  if(totalSolve()-_appBase < APP_BONUS_NEED) return;
  try{
    var r=await fbFunctions.httpsCallable('claimAppBonus')({}), d2=(r&&r.data)||{};
    if(d2.granted){
      myMileageLots=(myMileageLots||[]).concat([{a:d2.amount, t:'app_bonus', at:Date.now(), exp:Date.now()+365*MILE_DAY}]);
      updateAuthBar(); showPtModal('appbonus', d2.amount);
    }
    if(d2.granted || d2.reason==='already'){ try{ localStorage.setItem(k,'1'); }catch(_){} }
  }catch(e){ console.warn('앱 혜택 확인 안 됨:', e && e.message); }
}
async function tryClaimReferral(){
  if(!myReferredBy || !currentUser || !fbFunctions) return;
  if(typeof totalSolve==='function' && totalSolve() < REF_SOLVE_NEED) return;
  var k='refClaimed_'+currentUser.uid;
  try{ if(localStorage.getItem(k)) return; }catch(_){}
  try{
    var r=await fbFunctions.httpsCallable('claimReferralReward')({});
    var d=(r&&r.data)||{};
    if(d.granted){
      myMileageLots=(myMileageLots||[]).concat([{a:d.amount, t:'ref_join', at:Date.now(), exp:Date.now()+365*MILE_DAY}]);
      updateAuthBar();
      if(typeof showPtModal==='function') showPtModal('referral', d.amount);
    }
    if(d.granted || d.reason==='already' || d.reason==='expired' || d.reason==='no-referral'){ try{ localStorage.setItem(k,'1'); }catch(_){} }
  }catch(e){ console.warn('추천 보상 확인 안 됨:', e && e.message); }
}
let myMileageLots = [];   // [{a금액, t유형, at적립ms, exp만료ms}]
// ?ref= 캡처 (로그인 팝업/리다이렉트 넘어가도 유지)
try {
  const _ref = new URLSearchParams(location.search).get('ref');
  if (_ref) localStorage.setItem('pendingRef', _ref.trim().toUpperCase());
} catch(_) {}
// ?card=EP_72 딥링크 캡처 (데이터 로드 후 실행)
let pendingCard = null, pendingCardCert = null, pendingLt = null;
try { var _dlp=new URLSearchParams(location.search); pendingCard=_dlp.get('card'); pendingCardCert=_dlp.get('cert'); pendingLt=_dlp.get('lt'); } catch(_) {}
try{ console.log('[CertLab build] 2026-07-01-dl5 (딥링크/이미지캐시 수정본)'); }catch(_){}
function genReferralCode(uid){ return (uid||'').replace(/[^a-zA-Z0-9]/g,'').toUpperCase().slice(0,6) || ('R'+Math.random().toString(36).slice(2,7).toUpperCase()); }
function mileageBalance(lots){
  const now = Date.now(); let s=0;
  (lots||[]).forEach(l=>{ if(l && (!l.exp || l.exp>now) && !l.used) s+=(l.a||0); });
  return s;
}
function myReferralLink(){ return location.origin + location.pathname + '?ref=' + (myReferralCode||''); }

let userPlan = 'GUEST'; // (레거시 미러: 현재 활성 시험의 plan) GUEST | FREE_TRIAL | ACTIVE | EXPIRED
let trialCount = 0;     // (레거시 미러: 현재 활성 시험의 무료 사용 수)
const GUEST_LIMIT = 10;
const TRIAL_LIMIT = 50;
const GUEST_DAILY_DEFAULT = 10, USER_DAILY_DEFAULT = 20;
function _todayKST(){ return new Date(Date.now()+9*3600*1000).toISOString().slice(0,10); }
function _guestDaily(){ return (typeof _pricingCfg!=='undefined'&&_pricingCfg&&+_pricingCfg.guestDaily)||GUEST_DAILY_DEFAULT; }
/*
 * 가입 첫날은 하루치를 몰아 준다.
 *
 * 비가입 5문제를 다 쓰고 가입했는데 그날 5문제만 더 주면 "속았네" 가 된다.
 * 가입한 보람이 없으면 다음 날 다시 오지 않고, 그러면 결제까지 갈 일이 없다.
 * 첫날은 실컷 풀게 해서 해설이 좋다는 걸 알게 만들고, 막히는 것은 그다음부터다.
 *
 * 값은 config/pricing 의 firstDayDaily 로 바꾼다(관리자 › 요금설정).
 */
const FIRST_DAY_DAILY_DEFAULT = 50;
/** 가입 시각(users 문서 createdAt). 로그인할 때 채운다. 비로그인·옛 회원은 null. */
let userJoinedAt = null;
function _firstDayDaily(){ return (typeof _pricingCfg!=='undefined'&&_pricingCfg&&+_pricingCfg.firstDayDaily)||FIRST_DAY_DAILY_DEFAULT; }
/** 가입한 날인가. 가입일을 모르면(옛 회원) 첫날로 보지 않는다. */
function _isFirstDay(){
  try{
    var c=(typeof userJoinedAt!=='undefined'&&userJoinedAt)?userJoinedAt:null;
    if(!c) return false;
    var ms=(c.seconds? c.seconds*1000 : (c.toMillis? c.toMillis() : +c));
    if(!ms) return false;
    return new Date(ms+9*3600*1000).toISOString().slice(0,10)===_todayKST();
  }catch(_){ return false; }
}
function _userDaily(){
  var base=(typeof _pricingCfg!=='undefined'&&_pricingCfg&&+_pricingCfg.userDaily)||USER_DAILY_DEFAULT;
  return _isFirstDay() ? Math.max(base,_firstDayDaily()) : base;
}
function _guestDayGet(){ try{ var o=JSON.parse(localStorage.getItem('certlab_guest_daily')||'{}'); if(o&&o.date===_todayKST()&&o.counts) return o; }catch(_){} return {date:_todayKST(),counts:{}}; }
function _guestDayCount(cert){ return (_guestDayGet().counts||{})[cert]||0; }
function _guestDayBump(cert){ var o=_guestDayGet(); o.counts=o.counts||{}; o.counts[cert]=(o.counts[cert]||0)+1; o.date=_todayKST(); try{ localStorage.setItem('certlab_guest_daily',JSON.stringify(o)); }catch(_){} }
/* [2026-08-05] 관리자 계정은 이용권을 코드에서 열어 둔다.
 * users 문서의 entitlements 가 어떻게 되어 있든(만료·누락·새 자격증 추가) 링크로 바로 들어가면 다 풀리게 하려는 것.
 * 데이터를 고치는 게 아니라 메모리에서만 올려보므로 users 문서는 건드리지 않는다. */
/* 계정의 관리자 표시(users.isAdmin)로 본다 — 이 칸은 서버(adminOp setAdmin)만 바꿀 수 있다 */
var _clAdminUid = null;
function clUnlockAll(){ return !!(currentUser && _clAdminUid && currentUser.uid===_clAdminUid); }
function clApplyUnlock(ent){
  if(!clUnlockAll() || !ent) return ent;
  (typeof ALL_CERTS!=='undefined'?ALL_CERTS:Object.keys(ent)).forEach(function(c){
    if(!ent[c]) ent[c]={trialCount:0,planDays:null};
    ent[c].plan='ACTIVE'; ent[c].expireAt=null;
  });
  return ent;
}
/* [2026-10-12] 무료 사용 기록(하루 한도·결제팝업 집계·체험 횟수)은 users.usage.<cert> 에 쓴다.
 * entitlements 는 결제·이용권 칸이라 규칙 잠금 뒤 브라우저가 못 쓴다. 옛 기록은 entitlements 에 남아 있으므로
 * 읽을 때 둘을 합쳐 userEnt[cert] 하나로 본다 — 횟수는 큰 쪽, 날짜는 늦은 쪽. */
function _usageOverlay(ent, usage){
  if(!ent || !usage || typeof usage!=='object') return ent;
  Object.keys(usage).forEach(function(c){
    var u=usage[c]; if(!u || typeof u!=='object') return;
    if(!ent[c]) ent[c]={plan:'FREE_TRIAL',trialCount:0,expireAt:null,planDays:null};
    var e=ent[c];
    if(u.trialCount!=null) e.trialCount=Math.max(e.trialCount||0, u.trialCount||0);
    if(u.payViewTotal!=null) e.payViewTotal=Math.max(e.payViewTotal||0, u.payViewTotal||0);
    if(u.payViewDate && (!e.payViewDate || u.payViewDate>=e.payViewDate)) e.payViewDate=u.payViewDate;
    if(u.dayDate && (!e.dayDate || u.dayDate>=e.dayDate)){
      e.dayCount = (u.dayDate===e.dayDate) ? Math.max(e.dayCount||0, u.dayCount||0) : (u.dayCount||0);
      e.dayDate = u.dayDate;
    }
  });
  return ent;
}
function _userDayCount(cert){ var e=userEnt[cert]||{}; return (e.dayDate===_todayKST())?(e.dayCount||0):0; }
function _userDayBump(cert){ var e=userEnt[cert]; if(!e) return; if(e.dayDate!==_todayKST()){ e.dayDate=_todayKST(); e.dayCount=0; } e.dayCount=(e.dayCount||0)+1; saveDailyCount(cert); }
async function saveDailyCount(cert){ if(!currentUser||!userEnt[cert]) return; try{ await db.collection('users').doc(currentUser.uid).update({ ['usage.'+cert+'.dayDate']:userEnt[cert].dayDate, ['usage.'+cert+'.dayCount']:userEnt[cert].dayCount }); }catch(e){ console.error('일일카운트 저장 오류:', e); } }
// ===== Elo 반영 게이트: 문제당 하루 1회만 (해설 먼저 본 문제는 차단이 아니라 '오답'으로 반영 → mqPick에서 처리) =====
function _eloPruneToday(m){ if(!m) return; var t=_todayKST(); for(var k in m){ if(m[k]!==t) delete m[k]; } }
function _eloCanApply(cert,q){ try{ if(typeof eloState==='undefined'||!eloState) return true; var id=q&&q.id; if(!id) return true; var k=cert+'|'+id;
  if(eloState._applied && eloState._applied[k]===_todayKST()) return false;   // 오늘 이미 반영 → 재반영 안 함(하루1회)
  return true; }catch(_){ return true; } }
function _eloMarkApplied(cert,q){ try{ if(typeof eloState==='undefined'||!eloState) return; var id=q&&q.id; if(!id) return; eloState._applied=eloState._applied||{}; _eloPruneToday(eloState._applied); eloState._applied[cert+'|'+id]=_todayKST(); }catch(_){} }
function _eloMarkExpSeen(cert,q){ try{ if(typeof eloState==='undefined'||!eloState) return; var id=q&&q.id; if(!id) return; eloState._expSeen=eloState._expSeen||{}; _eloPruneToday(eloState._expSeen); eloState._expSeen[cert+'|'+id]=_todayKST(); }catch(_){} }
// 단원 코드 개편 자동 마이그레이션: eloState의 옛 topic 키 → 새 코드(분할은 다 복사, 1회만)
function _migrateEloTopics(es){ try{
  if(!es || typeof es!=='object' || es._topicMig) return;
  var MIG={ mi_producer:['mi_perfcomp','mi_production','mi_cost'], mi_welfare:['mi_surplus'], mi_oligopoly:['mi_oligopoly','mi_game'], mi_consumer:['mi_consumer','mi_consumer2'], ma_income:['ma_income','ma_consinv','ma_growth','ma_adas'], ma_inflation:['ma_inflation','ma_unemploy'] };
  Object.keys(es).forEach(function(k){
    if(k.charAt(0)==='_') return;                 // _applied/_expSeen/_levelTest 등 메타 스킵
    var sub=es[k]; if(!sub || typeof sub!=='object') return;
    Object.keys(MIG).forEach(function(oldT){
      var rec=sub[oldT]; if(!rec || typeof rec!=='object' || typeof rec.score!=='number') return;
      MIG[oldT].forEach(function(nt){
        var cur=sub[nt];
        if(cur && typeof cur.score==='number'){    // 이미 새 키 존재 → 높은 점수 유지
          if(rec.score>cur.score) sub[nt]={score:rec.score, attempts:Math.max(cur.attempts||0, rec.attempts||0), seeded:!!(cur.seeded||rec.seeded)};
        } else {
          sub[nt]={score:rec.score, attempts:rec.attempts||0, seeded:!!rec.seeded};
        }
      });
      if(MIG[oldT].indexOf(oldT)===-1) delete sub[oldT];   // 옛 키가 타깃에 없으면 삭제(mi_oligopoly는 유지)
    });
  });
  es._topicMig=1;
}catch(_){} }
function _luTimeoutScoreUnanswered(){ try{ (mqQuestions()||[]).forEach(function(q){ if(!q||!q.id) return; if(mqAns[q.id]!==undefined) return; if(typeof adEloUpdate!=='function') return; if(!_eloCanApply(mqCert,q)) return; adEloUpdate(q, false); _eloMarkApplied(mqCert,q); }); }catch(_){} }
// ===== 시험별 이용권(entitlements) =====
const ALL_CERTS = ['bodybuilding','appraiser','realestate1','realestate2','koreanhistory','housing','housing2'];
const CERT_LABELS = { bodybuilding:'스포츠지도사 실기·구술', appraiser:'감평사', realestate1:'중개사 1차', realestate2:'중개사 2차', koreanhistory:'한국사', housing:'주택관리사', housing2:'주택관리사 2차' };
const CERT_FULLNAMES = { bodybuilding:'스포츠지도사 실기·구술', appraiser:'감정평가사', realestate1:'공인중개사 1차', realestate2:'공인중개사 2차', koreanhistory:'한국사능력검정시험(심화)', housing:'주택관리사 1차', housing2:'주택관리사 2차' };
const CERT_ICONS = { bodybuilding:'💪', appraiser:'📐', realestate1:'🏠', realestate2:'🏢', koreanhistory:'📜', housing:'🏢', housing2:'🏢', sport2:'🏅', laborattorney1:'⚖️', firemanager1:'🧯', hesm:'🏃' };
/* [2026-10-29] 그록 통일 아이콘(icons/*.png · _도구/그록/아이콘자르기.py) — 크리스 「서트랩 아이콘 그록이 통일되게」. 표에 없는 시험은 예전 이모지. */
var CERT_IC_IMG={ gov9:'gov', bodybuilding:'medal', sport2:'medal', hesm:'dumbbell', nscacpt:'dumbbell', appraiser:'ruler', appraiser2:'ruler', realestate1:'house', realestate2:'office_key',
  koreanhistory:'scroll', housing:'apt_wrench', housing2:'apt_wrench', laborattorney1:'scale', firemanager1:'extinguisher', fireedu:'extinguisher', franchise:'shop', consultant:'briefcase',
  tourguide:'map_pin', tourinterp:'map_pin', hotelmgr:'hotel', hotelbiz:'hotel', hotelservice:'bell', ohadvisor:'stethoscope', waterfac1:'water', waterfac2:'water', waterfac3:'water',
  curator:'frame', socialworker1:'heart_hands', surveyor:'anchor', measurer:'scale', tallyman:'checklist', logistics:'truck', lossadjuster:'rice', agriqual:'rice',
  ycounselor1:'counsel', ycounselor2:'counsel', ycounselor3:'counsel', youthguide1:'compass', youthguide2:'compass', youthguide3:'compass', klat:'speech_book',
  securityguard:'shield_check', patent:'bulb', fishery:'fish', adminagent:'doc_seal', auctioneer:'gavel', customs:'customs_box', heritage:'heritage_gate', isafety:'hardhat',
  techadvisor:'tools', taxaccountant:'receipt_calc', gov9admin:'gov', gov9career:'briefcase', gov9correct:'scale', gov9customs:'customs_box', gov9edu:'school', gov9immig:'passport',
  gov9labor:'hardhat', gov9prosec:'doc_seal', gov9railpol:'train', gov9tax:'receipt_calc', gov9welfare:'heart_hands', gov9stat:'barchart', gov9elect:'ballot', gov9probation:'dove',
  gov9agri:'rice', gov9arch:'crane', gov9chem:'flask', gov9civil:'bridge', gov9comp:'laptop', gov9elctron:'antenna', gov9elec:'lightning', gov9env:'recycle', gov9forest:'pine',
  gov9infosec:'shield_lock', gov9land:'garden', gov9mech:'gear', gov9safety:'siren', gov9data:'database' };
function certIcHTML(id, emo){ var k=CERT_IC_IMG[id]; return k?'<img src="icons/'+k+'.png" loading="lazy" alt="" class="cert-ic-img">':(emo||''); }
function _certIcon(cert){ return (typeof _pricingCfg!=='undefined'&&_pricingCfg&&_pricingCfg.certIcon&&_pricingCfg.certIcon[cert]) || CERT_ICONS[cert] || ''; }
function applyCertIcons(){ try{
  var ids=Object.keys(CERT_ICONS);
  if(typeof _pricingCfg!=='undefined'&&_pricingCfg&&_pricingCfg.certIcon) Object.keys(_pricingCfg.certIcon).forEach(function(k){ if(ids.indexOf(k)<0) ids.push(k); });
  ids.forEach(function(id){ var ic=_certIcon(id); if(!ic) return; var card=document.getElementById('certCard-'+id); if(!card) return; var el=card.querySelector('.cert-ic'); if(el && !CERT_IC_IMG[id]) el.textContent=ic; });
}catch(_){}}
const LT_CERT_NAMES = { appraiser:'감정평가사 1차', realestate1:'공인중개사 1차', realestate2:'공인중개사 2차', housing:'주택관리사 1차', housing2:'주택관리사 2차', koreanhistory:'한국사 심화', sport2:'스포츠지도사 2급', laborattorney1:'공인노무사 1차', firemanager1:'소방시설관리사 1차', hesm:'건강운동관리사 1차' };
function ltCertName(c){ return LT_CERT_NAMES[c] || (typeof CERT_FULLNAMES!=='undefined' && CERT_FULLNAMES[c]) || (typeof certLabel==='function'?certLabel(c):c); }
// ===== 환급 이벤트 설정 (단일 관리처) — 시험 추가 시 이 객체에 한 줄만 추가 =====
// 환급 이벤트 — 시험 구분 없이 단일 공통 문구(급수 시험은 최고 급수 달성 시)
const REFUND = {
  page:'#post/LOk5j9wje78LqxRt34SW', badge:'합격 환급',
  // [2026-10-12] 6월 현금 환급(계좌번호 메일) 문구가 남아 있던 것을 지금 방식(포인트 자동 적립)으로 맞췄다 — 공지 글과 같은 말
  bannerLine:'합격하면 결제금액 100% 포인트로',
  bannerSub:'CertLab로 공부하고 합격하면, 합격후기에 인증 사진을 붙여 올리면 확인한 뒤 결제하신 금액만큼 포인트로 돌려드려요. (급수가 있는 시험은 가장 높은 급수 달성 시)',
  popTitle:'합격하면 결제금액 100% 포인트로!',
  popSub:'CertLab로 공부하고 <b>합격하면 결제하신 금액만큼 포인트</b>로 돌려드려요. (급수가 있는 시험은 가장 높은 급수 달성 시) <b>자격증별 선착순 30명!</b>',
  popSteps:'① 큐넷·한능검 등에서 합격·점수(급수) 화면 캡처<br>② 커뮤니티 「합격후기」에 CertLab 활용 후기를 쓰고 캡처 사진을 붙여 올리기<br>→ 합격 인증을 확인한 뒤 포인트 적립! (1P=1원 · 자격증마다 한 번 · 다음 이용권 결제에 사용)'
};
function certLabel(c){ return CERT_LABELS[c]||c; }
function certFull(c){ return CERT_FULLNAMES[c]||(typeof LT_CERT_NAMES!=='undefined'&&LT_CERT_NAMES[c])||CERT_LABELS[c]||c; }   // 2026-11-15 표에 없는 시험(9급 건축 gov9arch 등)은 이용권 창에 「gov9arch 이용권」으로 코드가 나왔다 — 매니페스트가 채우는 이름표로 넘겨 받는다(아이폰 앱 이용권 이름도 이 값)
function blankEnt(){ const o={}; ALL_CERTS.forEach(c=>o[c]={plan:'GUEST',trialCount:0,expireAt:null,planDays:null}); return o; }
function blankGuest(){ const o={}; ALL_CERTS.forEach(c=>o[c]=0); return o; }
let userEnt = blankEnt();
let guestCounts = blankGuest();  // 비회원 시험별 푼 수
/* [2027-01-02] 홈·마이페이지에서는 activeCert 가 비어 있어, 보던 시험과 상관없이 스포츠지도사 이용권이 나왔다 — 마지막에 본 시험을 쓴다.
 *   단추·결제 창·실제 결제가 모두 activeCertId() 를 쓰므로 여기 한 곳에서만 정한다. */
function chosenCertId(){
  if(typeof activeCert!=='undefined' && activeCert) return activeCert;
  return (typeof getLastCert==='function' && getLastCert()) || _srvLastCert || null;
}
function activeCertId(){ return chosenCertId() || 'bodybuilding'; }
function syncPlanMirror(){
  const e = userEnt[activeCertId()] || userEnt.bodybuilding;
  userPlan = e.plan; trialCount = e.trialCount || 0;
}
// 공용 중요도 별표(압축): 0=숨김, 1→★, 2+→★n
function impLabel(n){ n=n||0; if(!n) return ''; return n===1 ? '★' : '★'+n; }
let selectedPlanDays = 56;
let selectedPlanPrice = 5900;

// ===== Auth 상태 감지 =====
if (firebaseReady) {
  auth.onAuthStateChanged(async (user) => {
    currentUser = user;
    if (user) {
      await loadUserPlan(user);
    } else {
      userPlan = 'GUEST';
      userEnt = blankEnt();
      guestCounts = blankGuest();
      appWrong={};
      try{ localStorage.setItem('cl_in','0'); }catch(_){}
      updateAuthBar();
      /* [2026-11-15 크리스] 「로그아웃 했으면 랜딩이 떠야지」 — 마이페이지에서 로그아웃하면 그 화면이 남아 있었다 → 홈(손님은 랜딩)으로 */
      try{ var _mp=document.getElementById('myPageView'); if(_mp && !_mp.classList.contains('hidden') && typeof goHome==='function') goHome(); }catch(_){}
    }
    refresh();
    routeAfterAuth();
    try { var _dp=document.getElementById('delPopup'); if(_dp && !_dp.classList.contains('hidden') && typeof _delSyncView==='function') _delSyncView(); } catch(_){}
    setTimeout(function(){ if(typeof maybeShowRefundPopup==='function') maybeShowRefundPopup(); }, 30000);
  });
} else {
  // Firebase 미연결(미리보기/오프라인): 게스트 모드로 콘텐츠만 동작
  userPlan = 'GUEST';
  userEnt = blankEnt();
  updateAuthBar();
}

/* [2026-09-01] 서버에 남아 있는 「마지막으로 보던 시험」.
 * loadUserPlan 이 채우고 index-5-shell.js 의 routeAfterAuth·enterCert 가 쓴다.
 * 선언이 여기 있는 까닭: shell 이 auth 보다 뒤에 실려서, 저기 두면 담아 둔 값을 덮어쓴다. */
var _srvLastCert = null;

function clSignupSource(referredBy) {
  var source = null;
  try {
    var match = document.cookie.match(/(?:^|;\s*)cl_src=([^;]*)/);
    if (match) source = JSON.parse(decodeURIComponent(match[1]));
  } catch(_) {}
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    var ua = navigator.userAgent || '';
    source = {a:/CertlabiOS/.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'web'};
  }
  var clean = {};
  ['r','s','m','c','p','a','i'].forEach(function(key){
    if (typeof source[key] === 'string') clean[key] = Array.from(source[key]).slice(0,80).join('');
  });
  if (referredBy) clean.i = Array.from(referredBy).slice(0,80).join('');
  if (clean.i) clean.invite = true;
  clean.at = firebase.firestore.FieldValue.serverTimestamp();
  return clean;
}

// ===== 사용자 플랜 로드 =====
async function loadUserPlan(user) {
  try {
    const ref = db.collection('users').doc(user.uid);
    const doc = await ref.get();
    if (!doc.exists) {
      /* [2026-10-12] 신규 회원: 문서는 서버(initializeMember)가 만든다 — 가입 포인트·추천코드도 서버가 정한다.
       * 브라우저가 users 를 직접 만들면 지우고 다시 만들어 가입 포인트를 거듭 받을 수 있어서 규칙으로 막았다.
       * 추천코드로 들어왔으면 bindReferral 로 잇는다(추천 포인트는 양쪽 모두 서버가 준다). */
      if (!fbFunctions) throw new Error('functions 준비 안 됨');
      let referredBy = null;
      try { const pr = localStorage.getItem('pendingRef'); if (pr) referredBy = pr; } catch(_){}
      await fbFunctions.httpsCallable('initializeMember')({ requestId:_newRequestId(),
        signupCert:(typeof activeCert!=='undefined' ? (activeCert||null) : null) });
      try { await ref.update({ signupSource:clSignupSource(referredBy) }); }
      catch(e) { console.warn('가입 유입 경로 저장 안 됨:', e && e.message); }
      let refBonus = 0;
      if (referredBy) {
        try {
          const br = await fbFunctions.httpsCallable('bindReferral')({ requestId:_newRequestId(), code:referredBy });
          if (br && br.data && br.data.bound) refBonus = REF_REWARD_P;
        } catch(e) { console.warn('추천 연결 안 됨:', e && e.message); }
      }
      try { localStorage.removeItem('pendingRef'); } catch(_){}
      // 신규 가입 확정 시점(로그인 경로 무관) → Meta CompleteRegistration
      try { if (localStorage.getItem('certlab_lt_pending') && window.clTrackCustom) clTrackCustom('LevelTestSignup', { cert:(typeof activeCert!=='undefined'?(activeCert||''):'') }); } catch(_){}   // 2026-11-07 레벨테스트 결과 벽에서 가입
      try { clTrack('CompleteRegistration', { content_name:'signup', content_category:(typeof activeCert!=='undefined'?(activeCert||''):''), status:true }); } catch(_){}
      // 같은 지점 → Google Ads 전환(회원가입). 신규 가입에만 1회 발화
      try { if (typeof gtag === 'function') gtag('event','conversion',{ 'send_to':'AW-18199166773/5qIECPuRk9scELX-hOZD', 'value':1.0, 'currency':'KRW' }); } catch(_){}
      const nd = (await ref.get()).data() || {};
      const ent = nd.entitlements || {};
      ALL_CERTS.forEach(c=>{ if(!ent[c]) ent[c]={plan:'FREE_TRIAL',trialCount:0,expireAt:null,planDays:null}; });
      myReferralCode = nd.referralCode || null;
      myMileageLots = Array.isArray(nd.mileageLots) ? nd.mileageLots : [];
      // 추천받아 가입했으면 환영 모달로 보너스 안내
      if (refBonus) { myReferredBy = referredBy; setTimeout(function(){ showPtModal('refbound', refBonus); }, 1200); }
      window._aiCredits = { grade:0, explain:0 };
      window._aiCreditLots = { grade:[], explain:[] };
      userJoinedAt = { seconds: Math.floor(Date.now()/1000) };   // 방금 만든 문서 = 오늘 가입 → 첫날 몰아주기
      userEnt = ent; syncPlanMirror(); updateAuthBar(); _marketingConsentUid = user.uid;
      try{ localStorage.setItem('marketingConsentPending_'+user.uid,'1'); }catch(_){}
      document.getElementById('marketingConsentPopup').classList.remove('hidden'); loadUserData();
      if(typeof pwaSignupBanner==='function') pwaSignupBanner();
      return;
    }
    const data = doc.data();
    try{
      if(localStorage.getItem('marketingConsentPending_'+user.uid)==='1'){
        if(data.mailConsent && data.mailConsent.adAt) localStorage.removeItem('marketingConsentPending_'+user.uid);
        else { _marketingConsentUid=user.uid; document.getElementById('marketingConsentPopup').classList.remove('hidden'); }
      }
    }catch(_){}
    _clAdminUid = data.isAdmin===true ? user.uid : null;
    userJoinedAt = data.createdAt || null;   // 첫날 몰아주기 판정용
    /* [2026-09-01] 마지막으로 보던 시험을 서버에서 꺼내 둔다 (routeAfterAuth 가 쓴다).
     * localStorage 는 그 브라우저 안에서만 살아서, 폰을 바꾸거나 기록을 지우면
     * 다시 와도 시험 62개 목록을 처음부터 마주했다.
     * 잰 것(2026-09-01): 회원 137명 · 다시 온 사람 50명 · 문제를 본 사람 9명.
     *   다시 온 50명 중 41명이 문제를 안 봤다.
     *   가입할 때 시험을 고른 19명은 26% 가 풀었고, 안 고른 118명은 3% 만 풀었다.
     * lastCert 가 없으면 가입 때 보던 시험(signupCert)이라도 쓴다. */
    try{ _srvLastCert = data.lastCert || data.signupCert || null; }catch(_){}
    let ent = data.entitlements;
    if (!ent) {
      // 지연 마이그레이션: 기존 평면 plan → entitlements.bodybuilding (레거시 필드는 보존)
      ent = {};
      ALL_CERTS.forEach(c=>ent[c]={plan:'FREE_TRIAL',trialCount:0,expireAt:null,planDays:null});
      ent.bodybuilding = { plan: data.plan || 'FREE_TRIAL', trialCount: data.trialCount || 0,
                           expireAt: data.expireAt || null, planDays: data.planDays || null };
      try { await ref.update({ entitlements: ent }); } catch(_) {}
    }
    // 시험별 ACTIVE 만료 체크
    const now = new Date();
    for (const k of ALL_CERTS) {
      if (!ent[k]) ent[k] = { plan:'FREE_TRIAL', trialCount:0, expireAt:null, planDays:null };
      const e = ent[k];
      if (e.plan === 'ACTIVE' && e.expireAt) {
        const exp = e.expireAt.toDate ? e.expireAt.toDate() : new Date(e.expireAt);
        if (now > exp) {
          e.plan = 'EXPIRED';
          try {
            const upd = { ['entitlements.'+k+'.plan']: 'EXPIRED' };
            if (k === 'bodybuilding') upd.plan = 'EXPIRED'; // 레거시 미러
            await ref.update(upd);
          } catch(_) {}
        }
      }
    }
    window._aiCreditLots = { grade: _aiWalletLots(data, 'grade'), explain: _aiWalletLots(data, 'explain') };
    window._aiCredits = { grade: _aiCreditBalance(window._aiCreditLots.grade), explain: _aiCreditBalance(window._aiCreditLots.explain) };
    _usageOverlay(ent, data.usage);
    userEnt = clApplyUnlock(ent); syncPlanMirror(); updateAuthBar(); loadUserData();
    // 추천코드 없으면 발급(기존 회원 백필) + 마일리지 로드
    myReferralCode = data.referralCode || null;
    myReferredBy = data.referredBy || null;
    myMileageLots = Array.isArray(data.mileageLots) ? data.mileageLots : [];
    if (!myReferralCode) {
      myReferralCode = genReferralCode(user.uid);
      try { await ref.update({ referralCode: myReferralCode }); } catch(_){}
    }
    // settleReferralMileage — 2026-10-12 뺐다. 추천 포인트는 bindReferral 이 서버에서 양쪽에 준다
    try { await ref.update({ lastLoginAt: firebase.firestore.FieldValue.serverTimestamp() }); } catch(_){}
  } catch(e) {
    console.error('플랜 로드 오류:', e);
    userEnt = blankEnt(); userEnt.bodybuilding.plan='FREE_TRIAL'; userEnt.appraiser.plan='FREE_TRIAL';
    clApplyUnlock(userEnt);   /* 로드가 실패해도 관리자는 막히지 않게 */
    syncPlanMirror(); updateAuthBar();
  }
}

// ===== Firestore 오답·즐겨찾기 로드 =====
async function loadUserData() {
  if (!currentUser || !db) return;
  try {
    const doc = await db.collection('userData').doc(currentUser.uid).get();
    if (doc.exists) {
      const data = doc.data();
      // 초기화 후 복원
      D.forEach(c=>{ c.w=false; c.fav=false; });
      appWrong={};
      (data.wrongList||[]).forEach(key => applyMark(key,'w',true));
      (data.favoriteList||[]).forEach(key => applyMark(key,'fav',true));
      // 자동복습 진행상황
      srProgress = (data.cardProgress && typeof data.cardProgress==='object') ? data.cardProgress : {};
      srExamOverride = (data.examDates && typeof data.examDates==='object') ? data.examDates : {};
      srDiagnostics = Array.isArray(data.diagnostics) ? data.diagnostics : [];
      try{ if(Array.isArray(data.sport2subs)&&data.sport2subs.length===5) _sp2SubsMem=data.sport2subs; }catch(_){}
      srMigrateIfNeeded();
      var _merged=mergeGuestProgress();   // 비회원 때 기록을 계정에 병합(계정에 없는 것만)
      srApplyToCards();
      if (data.solveCountByCert && typeof data.solveCountByCert==='object') {
        solveCountByCert = data.solveCountByCert;
      } else if (data.solveCount) {
        solveCountByCert = { bodybuilding: data.solveCount };   // 레거시 단일값 → 생체로 이관
      } else {
        solveCountByCert = {};
      }
      solveCount = totalSolve();
      setStatCountUI();
      var _resync=srRestoreResume(data);   // 이어풀기 동기화: Firestore가 더 최신이면 로컬에 복원
      try{ srMergeOX(data); }catch(e){}    // 내 O/X 동기화: Firestore↔로컬 합치기(union, 로컬 우선)
      try{ if(data && data.eloState && typeof eloState!=='undefined') eloState=data.eloState; }catch(e){}   // 적응형 Elo 트랙 복원
      try{ _migrateEloTopics(eloState); }catch(e){}   // 단원 코드 개편: 옛 topic → 새 코드 자동 이관(1회)
      try{ if(data){ luHistEnsure();
        if(data.luHist){ Object.keys(data.luHist).forEach(function(cert){ var rem=data.luHist[cert]||[], loc=luHistAll[cert]||[], seen={}; loc.forEach(function(r){ seen[(r&&r.ts||0)+'_'+(r&&r.sub||'')]=1; }); rem.forEach(function(r){ var key=(r&&r.ts||0)+'_'+(r&&r.sub||''); if(!seen[key]){ loc.push(r); seen[key]=1; } }); luHistAll[cert]=loc; luHistPrune(cert); }); }
        if(data.luResume){ Object.keys(data.luResume).forEach(function(cert){ var rem=data.luResume[cert], loc=luResumeAll[cert]; if(rem && (!loc || (rem.ts||0)>(loc.ts||0))) luResumeAll[cert]=rem; }); }
        luHistSaveLocal();
      } }catch(e){}   // 레벨업 기록·이어풀기 동기화(로컬과 병합)
      if(_merged && typeof saveUserData==='function') saveUserData();   // 병합분 계정에 저장
      refresh();
      if (activeCert === 'appraiser') renderMCQ();
      if (_resync && typeof activeCert!=='undefined' && activeCert && typeof isMcqCert==='function' && isMcqCert(activeCert) && typeof mqScreen!=='undefined' && mqScreen!=='exam' && typeof renderMCQ==='function') renderMCQ();   // 복원분 회차목록에 '이어풀기' 반영
    } else {
      // 신규 회원(userData 문서 없음): 비회원 때 기록을 계정으로 옮김
      var _m2=mergeGuestProgress();
      srApplyToCards();
      solveCount=totalSolve(); setStatCountUI();
      // 게스트 기록은 startup srLoadLocal로 이미 메모리(srProgress)에 올라와 있어 병합이 no-op(added=0)이 되는 경우가 있음 → 메모리에 진행기록이 있으면 병합 성공 여부와 무관하게 신규 계정에 저장
      if(typeof saveUserData==='function' && (_m2 || Object.keys(srProgress).length>0 || Object.keys(appWrong).length>0)) saveUserData();
      refresh();
      if (activeCert === 'appraiser' && typeof renderMCQ==='function') renderMCQ();
    }
    if(typeof _ltResumeAfterLogin==='function') _ltResumeAfterLogin();   // 게스트 레벨테스트 → 로그인 후 결과 재계산·표시
  } catch(e) { console.error('데이터 로드 오류:', e); }
}

// 이어풀기 동기화 복원: Firestore resumeState가 로컬보다 최신이면(또는 로컬 없으면) localStorage에 복원
function srRestoreResume(data){
  try{
    var rs=data&&data.resumeState;
    if(!rs||!rs.active||!rs.prog) return false;
    var a=rs.active; if(!a.cert||a.sub==null||a.set==null) return false;
    if(typeof isMcqCert==='function' && !isMcqCert(a.cert)) return false;
    var localTs=0;
    try{ var lr=localStorage.getItem('certlab_mcq_active'); if(lr){ var la=JSON.parse(lr); localTs=(la&&la.ts)||0; } }catch(_){}
    if(localTs && localTs>=(rs.ts||0)) return false;   // 이 기기가 더 최신 → 로컬 유지
    localStorage.setItem('certlab_mcq_p_'+a.cert+'_'+a.sub+'_'+a.set, JSON.stringify(rs.prog));
    localStorage.setItem('certlab_mcq_active', JSON.stringify({cert:a.cert,sub:a.sub,set:a.set,ts:(rs.ts||Date.now())}));
    return true;
  }catch(_){ return false; }
}

// 내 O/X 동기화: Firestore oxState를 로컬 mqOX에 합친다(union, 로컬 우선) — 기기 간 O/X 보존
function srMergeOX(data){
  try{
    var fx=data&&data.oxState;
    if(!fx||typeof fx!=='object') return false;
    if(typeof mqOX==='undefined'||!mqOX) return false;
    var changed=false;
    var ftAll=(data&&data.oxTs&&typeof data.oxTs==='object')?data.oxTs:{};
    for(var qid in fx){
      if(!fx.hasOwnProperty(qid)) continue;
      var fEntry=fx[qid]; if(!fEntry||typeof fEntry!=='object') continue;
      // 이 기기에서 더 최근에 해제(다시 풀기)한 문항이면 원격 O/X를 다시 채우지 않음(부활 방지)
      if(!mqOX[qid] && mqOXTs[qid] && mqOXTs[qid]>=(ftAll[qid]||0)) continue;
      if(!mqOX[qid]){ mqOX[qid]=Object.assign({},fEntry); changed=true; continue; }
      for(var k in fEntry){
        if(!fEntry.hasOwnProperty(k)) continue;
        if(!(k in mqOX[qid])){ mqOX[qid][k]=fEntry[k]; changed=true; }   // 로컬에 없는 것만 채움(로컬 우선)
      }
    }
    if(changed && typeof mqOXSave==='function') mqOXSave();
    // 학습완료(oxLearned)·최근시각(oxTs)도 합치기: learned는 union, ts는 큰 값 우선
    try{
      var fl=data&&data.oxLearned;
      if(fl&&typeof fl==='object'){ for(var lq in fl){ if(!fl.hasOwnProperty(lq))continue; mqOXLearned[lq]=mqOXLearned[lq]||{}; for(var lk in fl[lq]){ if(!(lk in mqOXLearned[lq])) mqOXLearned[lq][lk]=fl[lq][lk]; } } }
      var ft=data&&data.oxTs;
      if(ft&&typeof ft==='object'){ for(var tq in ft){ if(!ft.hasOwnProperty(tq))continue; if(!mqOXTs[tq]||ft[tq]>mqOXTs[tq]) mqOXTs[tq]=ft[tq]; } }
      if(typeof mqOXSave==='function') mqOXSave();
    }catch(_){}
    return changed;
  }catch(_){ return false; }
}
function srMigrateIfNeeded(){
  if (srProgress && Object.keys(srProgress).length>0) return; // 이미 있음
  const now=Date.now(); let any=false;
  D.forEach(c=>{ if(c.w && c.id){ srProgress[SR_CERT+'|'+c.id]={st:0,nx:now,lr:now,res:0,rc:1,w:true}; any=true; } });
  if(any) srFlush();
}
// cardProgress의 오답상태(w)를 카드 객체에 반영
function srApplyToCards(){
  cards.forEach(c=>{ const p=srProgress[SR_CERT+'|'+c.id]; c.w=!!(p&&p.w); });
}
// 가입/로그인 시: 비회원 때 localStorage에 쌓인 학습기록을 계정으로 병합
// 정책 = '계정에 없는 문제만' 게스트 기록에서 가져옴(겹치면 계정 우선). 1회성, 병합 후 게스트 기록 정리.
function mergeGuestProgress(){
  try{
    var raw=localStorage.getItem('sr:'+SR_CERT); if(!raw) return false;
    var o=JSON.parse(raw); var gp=(o&&o.p&&typeof o.p==='object')?o.p:null;
    if(!gp) return false;
    var added=0;
    for(var k in gp){
      if(!Object.prototype.hasOwnProperty.call(gp,k)) continue;
      if(srProgress[k]===undefined){          // 계정에 없는 문제만
        srProgress[k]=gp[k]; added++;
      }
    }
    // 게스트 오답(w) 중 계정 srProgress에 새로 들어온 것 → 객관식 오답노트(appWrong)에도 반영
    for(var k2 in srProgress){
      var p=srProgress[k2];
      if(p&&p.w){ var qid=k2.split('|').pop(); if(MCQ_QID2CS[qid] && !appWrong[qid]) appWrong[qid]=true; }
    }
    // 병합한 게스트 기록은 정리(다음 로그인 때 중복 병합 방지)
    if(added>0){
      try{ localStorage.removeItem('sr:'+SR_CERT); }catch(_){}
    }
    return added>0;
  }catch(_){ return false; }
}
// 비로그인(게스트) localStorage 복원
function srLoadLocal(){
  try{ const raw=localStorage.getItem('sr:'+SR_CERT); if(!raw) return;
    const o=JSON.parse(raw); srProgress=o.p||{}; srExamOverride=o.e||{};
    if(o.c){ solveCountByCert.bodybuilding=o.c; solveCount=totalSolve(); setStatCountUI(); }
    srApplyToCards();
  }catch(_){}
}
// 네임스페이스 키 적용: "시험종류‖과목‖문제" (신형) / "과목||문제" (구형=생체, 무손실)
function applyMark(key, field, val) {
  if (typeof key !== 'string') return;
  if (key.indexOf('‖') !== -1) {
    const p = key.split('‖'); const cert = p[0];
    if (isMcqCert(cert)) {
      const qid = p[p.length-1];
      if (field==='w') appWrong[qid]=val;   // 객관식 오답 (즐겨찾기 미사용)
    } else { // bodybuilding
      const sub=p[1], q=p.slice(2).join('‖');
      const i=D.findIndex(c=>c.s===sub && c.q===q); if(i!==-1) D[i][field]=val;
    }
  } else { // 구형 생체 키 "과목||문제"
    const i=D.findIndex(c=>(c.s+'||'+c.q)===key); if(i!==-1) D[i][field]=val;
  }
}

// ===== Firestore 저장 =====
async function saveUserData() {
  if (!currentUser || !db) return;
  try {
    const wrongList = [
      ...D.filter(c=>c.w).map(c=>'bodybuilding‖'+c.s+'‖'+c.q),
      ...Object.keys(appWrong).filter(qid=>appWrong[qid]&&MCQ_QID2CS[qid]).map(qid=>MCQ_QID2CS[qid].cert+'‖'+MCQ_QID2CS[qid].sub+'‖'+qid)
    ];
    const favoriteList = D.filter(c=>c.fav).map(c=>'bodybuilding‖'+c.s+'‖'+c.q);
    // 이어풀기 동기화: 진행 중인 회차 포인터+진도를 함께 저장(없으면 null) — 기기 간 이어풀기
    let resumeState=null;
    try{
      const aRaw=localStorage.getItem('certlab_mcq_active');
      if(aRaw){
        const a=JSON.parse(aRaw);
        if(a&&a.cert&&a.sub!=null&&a.set!=null){
          const pRaw=localStorage.getItem('certlab_mcq_p_'+a.cert+'_'+a.sub+'_'+a.set);
          if(pRaw){ resumeState={ active:{cert:a.cert,sub:a.sub,set:a.set}, prog:JSON.parse(pRaw), ts:(a.ts||Date.now()) }; }
        }
      }
    }catch(_){ resumeState=null; }
    /* ★ [2026-10-13] merge 없이 set 하면 문서가 통째로 바뀌어 **푸시 토큰(fcmTokens)·보낸 기록(pushState)·알림 끔(pushOff)이
     *   저장할 때마다 지워졌다** — 복습 푸시가 로그인 직후 잠깐 말고는 못 갔다.
     *   mergeFields 로 아래 칸만 통째로 바꾼다(merge:true 는 지도 칸을 깊이 섞어 지운 값이 남으므로 쓰지 않는다). */
    const _ud = {
      wrongList, favoriteList, solveCount: totalSolve(), solveCountByCert,
      cardProgress: srProgress, examDates: srExamOverride, diagnostics: srDiagnostics,
      resumeState: resumeState,
      oxState: (typeof mqOX!=='undefined' && mqOX) ? mqOX : {},
      oxLearned: (typeof mqOXLearned!=='undefined' && mqOXLearned) ? mqOXLearned : {},
      oxTs: (typeof mqOXTs!=='undefined' && mqOXTs) ? mqOXTs : {},
      eloState: (typeof eloState!=='undefined' && eloState) ? eloState : {},
      luHist: (typeof luHistAll!=='undefined' && luHistAll) ? luHistAll : {},
      luResume: (typeof luResumeAll!=='undefined' && luResumeAll) ? luResumeAll : {},
      sport2subs: (_sp2SubsMem && _sp2SubsMem.length===5) ? _sp2SubsMem : null,
      lastStudyAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    await db.collection('userData').doc(currentUser.uid).set(_ud, { mergeFields: Object.keys(_ud) });
    tryClaimReferral();   // [2026-10-12] 푼 수가 서버에 올라간 뒤에 추천 보상을 확인한다
    tryAppBonus();        // [2026-10-13] 앱 첫 로그인 혜택
    setTimeout(maybeInvitePrompt, 2500);
    setTimeout(_popTick, 3000);   // [2026-10-15] 문제를 더 풀었으니 기다리던 팝업을 살핀다
  } catch(e) { console.error('저장 오류:', e); }
}

// ===== 로그인/로그아웃 =====
// ===== 인앱 브라우저 팝업 =====
function openInChrome() {
  const url = window.location.href;
  // 카카오톡(아이폰 포함)·안드로이드는 바로 밖으로 — _goOutside
  if (_goOutside()) {
    return;
  } else {
    /* [2026-09-02] 인앱 브라우저에서 경고창은 잘 막힌다. 안내창 안에서 알린다.
     * 복사가 안 될 수도 있으니 주소를 눈에 보이게 함께 놓는다. */
    var _say = function(말){
      var b = document.querySelector('#inappPopup .inapp-desc');
      if(b){ b.textContent = 말; } else { alert(말); }
    };
    var _ok = function(){ _say('주소를 복사했습니다. 브라우저를 열고 주소창에 붙여 넣으세요. ' + url); };
    try{
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(_ok, function(){ _say('주소를 길게 눌러 복사하세요. ' + url); });
      } else {
        _say('브라우저를 열고 이 주소로 들어오세요. ' + url);
      }
    }catch(_){ _say('브라우저를 열고 이 주소로 들어오세요. ' + url); }
  }
}
function closeInappPopup() {
  document.getElementById('inappPopup').classList.add('hidden');
  sessionStorage.setItem('inappDismissed', '1');
}
/* [2026-09-02] 어느 앱 안에서 열렸는지 가려낸다.
 *
 * 왜 —— 안내문이 누구에게나 「카카오톡 내부 브라우저에서는…」이라고 말하고 있었다.
 * 그런데 서트랩 유입은 거의 전부가 **네이버 검색**이다(8월 네이버 클릭 340회,
 * 구글은 3개월 34회). 네이버 앱으로 들어온 사람에게 카톡 이야기를 하고 있던 셈이다.
 * 메뉴 위치 안내도 카톡 것이라 네이버 앱에서는 그런 자리가 없다.
 *
 * 메뉴 경로는 앱마다 다르고 판올림마다 바뀐다. 그래서 **못 박지 않는다.**
 * 앱 이름만 맞게 부르고, 어디서나 통하는 「주소 복사」를 크게 둔다. */
function inAppKind(){
  var ua = (navigator.userAgent || '').toLowerCase();
  if (ua.indexOf('kakaotalk') >= 0)   return { key:'kakao',  name:'카카오톡' };
  if (ua.indexOf('naver') >= 0)       return { key:'naver',  name:'네이버 앱' };
  if (ua.indexOf('instagram') >= 0)   return { key:'insta',  name:'인스타그램' };
  if (ua.indexOf('line') >= 0)        return { key:'line',   name:'라인' };
  if (ua.indexOf('fban') >= 0 || ua.indexOf('fbav') >= 0) return { key:'fb', name:'페이스북' };
  if (ua.indexOf('daum') >= 0)        return { key:'daum',   name:'다음 앱' };
  return { key:'etc', name:'지금 보고 계신 앱' };
}
function isIOSish(){
  var ua = (navigator.userAgent || '').toLowerCase();
  return ua.indexOf('iphone') >= 0 || ua.indexOf('ipad') >= 0;
}
/* 안내창을 지금 앱에 맞게 고쳐 쓴다. checkInAppBrowser 와 signInWithGoogle 이 부른다. */
function dressInappPopup(로그인하려다){
  try{
    var el = document.getElementById('inappPopup'); if(!el) return;
    var k = inAppKind(), ios = isIOSish();
    var t = el.querySelector('.inapp-title');
    var d = el.querySelector('.inapp-desc');
    var s = el.querySelector('.inapp-steps');
    var chrome = el.querySelector('.btn-inapp-chrome');
    var later = el.querySelector('.btn-inapp-later');

    if(t) t.textContent = '카카오로 시작하시면 됩니다';
    if(d){
      d.textContent = k.name + ' 안에서는 구글 로그인이 막혀 있습니다. '
        + (로그인하려다 ? '그래서 구글로는 안 됩니다. ' : '')
        + '「카카오로 시작하기」를 누르시면 여기서 그대로 로그인됩니다. '
        + '구글 계정으로 하시려면 브라우저에서 열어 주세요.';
    }
    if(s){
      s.textContent = '';
      var 줄 = ['이 창을 닫고 「카카오로 시작하기」를 누르세요 — 가장 빠릅니다',
                '구글 계정을 쓰시려면 ' + k.name + ' 메뉴에서 「다른 브라우저로 열기」',
                ios ? '메뉴가 없으면 아래 「주소 복사」를 누르고 브라우저에 붙여 넣으세요'
                    : '안 되면 아래 「크롬으로 열기」를 누르세요'];
      줄.forEach(function(말, i){
        var row = document.createElement('div'); row.className = 'inapp-step';
        var num = document.createElement('div'); num.className = 'inapp-step-num';
        num.textContent = String(i+1);
        row.appendChild(num); row.appendChild(document.createTextNode(말));
        s.appendChild(row);
      });
    }
    if(chrome) chrome.textContent = ios ? '🔗 주소 복사하기' : '🔗 크롬으로 열기';
    if(later) later.textContent = 로그인하려다 ? '닫고 카카오로 할게요' : '나중에 할게요';
  }catch(_){}
}
/* [2026-10-13] 앱 안 브라우저면 **안내 없이 바로 바깥 브라우저로** 보낸다 — 일구미와 같게(크리스 말씀).
 *   카카오톡: kakaotalk://web/openExternal (안드로이드·아이폰 둘 다) · 그 밖의 안드로이드 앱(네이버 등): 크롬 intent.
 *   아이폰의 다른 앱은 밖으로 보낼 길이 없어 안내 창을 띄운다.
 *   ★ 세션마다 한 번만 시도한다(되돌아오면 또 보내는 고리를 막는다).
 *     보낸 뒤에도 이 화면이 그대로 보이면(크롬이 없어 못 넘어감 등) 지금까지의 안내 창을 띄운다. */
function _goOutside(){
  var url = location.href, ua = (navigator.userAgent || '').toLowerCase();
  if (ua.indexOf('kakaotalk') >= 0) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); return true; }
  if (/android/.test(ua)) { location.href = 'intent://' + url.replace(/https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; return true; }
  return false;
}
function _showInappPopup(){
  if (sessionStorage.getItem('inappDismissed')) return;
  dressInappPopup(false);
  document.getElementById('inappPopup').classList.remove('hidden');
}
function checkInAppBrowser() {
  if (!isInAppBrowser()) return;
  var tried = false;
  try { tried = !!sessionStorage.getItem('inappTried'); sessionStorage.setItem('inappTried', '1'); } catch(_) { tried = true; }
  if (!tried) {
    /* 페이지를 다 받은 뒤에 보낸다 — 받는 중에 보내면 남은 스크립트가 끊겨, 앱으로 돌아왔을 때 화면이 반쯤 깨진다 */
    var go = function(){
      if (_goOutside()) setTimeout(function(){ if (document.visibilityState === 'visible') _showInappPopup(); }, 2000);
      else _showInappPopup();
    };
    if (document.readyState === 'complete') setTimeout(go, 300);
    else window.addEventListener('load', function(){ setTimeout(go, 300); }, { once: true });
    return;
  }
  _showInappPopup();
}

function isInAppBrowser() {
  const ua = navigator.userAgent.toLowerCase();
  if (/certlabios\//.test(ua)) return false;   /* 2026-11-15 우리 아이폰 앱(WKWebView·Safari 없음)은 남의 앱 브라우저가 아니다 — 앱 켜자마자 「구글 로그인이 막혀 있습니다」 창이 떴다 */
  return /kakaotalk|naver|instagram|fban|fbav|line|wechat|micromessenger/.test(ua)
    || (ua.includes('android') && ua.includes('wv'))
    || (ua.includes('iphone') && !ua.includes('safari'));
}

async function signInWithGoogle() {
  if (!firebaseReady) { alert('로그인은 배포된 사이트(인터넷 연결)에서 동작합니다. 지금은 미리보기 모드예요.'); return; }
  if (isInAppBrowser()) {
    // 카카오톡(아이폰 포함)·안드로이드는 바로 밖으로 — _goOutside
    if (_goOutside()) {
      /* 밖으로 보냈다 */
    } else {
      /* [2026-09-02] 경고창은 닫으면 제자리라 길이 끊긴다.
       * 앱 이름과 할 일이 적힌 안내창을 그대로 띄운다. */
      try{ sessionStorage.removeItem('inappDismissed'); }catch(_){}
      dressInappPopup(true);
      var _ip = document.getElementById('inappPopup');
      if(_ip) _ip.classList.remove('hidden');
      else alert('로그인하려면 다른 브라우저에서 열어 주세요. 주소: ' + location.href);
    }
    return;
  }
  try {
    await auth.signInWithPopup(googleProvider);
    hideLoginPopup();
    // CompleteRegistration은 loadUserPlan 신규회원 분기에서 발사(로그인 경로 무관 보장)
  } catch(e) {
    if (e.code === 'auth/popup-closed-by-user') return;
    // 팝업 미지원(PC 서드파티 쿠키 차단·인앱·storage 제약) → 리다이렉트 폴백
    if (e.code === 'auth/operation-not-supported-in-this-environment' || e.code === 'auth/popup-blocked' || e.code === 'auth/cancelled-popup-request' || e.code === 'auth/web-storage-unsupported') {
      try { await auth.signInWithRedirect(googleProvider); return; }
      catch(e2) { alert('로그인 오류: ' + (e2 && e2.message || e2)); return; }
    }
    alert('로그인 오류: ' + e.message);
  }
}


/* ===== 이메일+비밀번호 로그인 ==============================================
 * [2026-09-17] 소셜 로그인만 있으면 결제사(토스페이먼츠) 심사가 상품·결제를 확인할 수 없다.
 *   심사 답변에 「일반 로그인 가능」을 적으려면 이 길이 있어야 한다.
 *   소셜을 안 쓰는 이용자에게도 문이 하나 더 생긴다.
 * ⚠ 파이어베이스 콘솔에서 이메일/비밀번호 공급자가 켜져 있어야 동작한다.
 *   안 켜져 있으면 auth/operation-not-allowed 가 온다 — 그 말을 그대로 보여 주지 말고 안내로 바꾼다.
 */
function toggleEmailAuth(){
  var box=document.getElementById('emailAuthBox'); if(!box) return;
  box.classList.toggle('hidden');
  if(!box.classList.contains('hidden')){ var id=document.getElementById('emailAuthId'); if(id) id.focus(); }
}
/* ★ [2026-10-12 크리스] 결제 전 환불 고지를 접는다 — 『이거 다 펼쳐놓지말고 우측 더보기 텍스트버튼 넣어』
   고지가 화면을 덮어 아래 포인트·결제 단추가 안 보였다. 첫 줄만 두고 나머지를 접는다.
   ⚠ 고지 자체는 지우지 않는다 — 결제 전에 보여야 하는 글이다. */
function toggleRefundNotice(){
  var m=document.getElementById('refundMore'), b=document.getElementById('refundMoreBtn');
  if(!m||!b) return;
  var 펼침 = m.hasAttribute('hidden');
  if(펼침) m.removeAttribute('hidden'); else m.setAttribute('hidden','');
  b.textContent = 펼침 ? '▴' : '▾'; b.setAttribute('aria-label', 펼침 ? '접기' : '펼치기');
}
function _emailAuthSay(msg){
  var m=document.getElementById('emailAuthMsg'); if(!m) return;
  if(!msg){ m.style.display='none'; m.textContent=''; return; }
  m.style.display='block'; m.textContent=msg;
}
function _emailAuthFields(){
  var id=(document.getElementById('emailAuthId')||{}).value||'';
  var pw=(document.getElementById('emailAuthPw')||{}).value||'';
  return { email:id.trim(), pw:pw };
}
/* 파이어베이스 오류코드를 사람 말로. 코드를 그대로 보여 주면 이용자가 무엇을 할지 모른다. */
function _emailAuthErr(e){
  var c=(e&&e.code)||'';
  if(c==='auth/invalid-email') return '이메일 주소 형식이 올바르지 않아요.';
  if(c==='auth/missing-password'||c==='auth/weak-password') return '비밀번호는 6자 이상으로 입력해 주세요.';
  if(c==='auth/email-already-in-use') return '이미 가입된 이메일이에요. 로그인을 눌러 주세요.';
  if(c==='auth/user-not-found') return '가입되지 않은 이메일이에요. 가입하기를 눌러 주세요.';
  if(c==='auth/wrong-password'||c==='auth/invalid-credential') return '이메일 또는 비밀번호가 맞지 않아요.';
  if(c==='auth/too-many-requests') return '시도가 많아 잠시 막혔어요. 잠시 후 다시 해 주세요.';
  if(c==='auth/operation-not-allowed') return '이메일 로그인이 아직 열려 있지 않아요. 잠시 후 다시 시도해 주세요.';
  return '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.';
}
async function signInWithEmail(){
  if(!firebaseReady){ _emailAuthSay('지금은 미리보기 모드예요. 배포된 사이트에서 로그인해 주세요.'); return; }
  var f=_emailAuthFields();
  if(!f.email || !f.pw){ _emailAuthSay('이메일과 비밀번호를 입력해 주세요.'); return; }
  _emailAuthSay('');
  try{
    await auth.signInWithEmailAndPassword(f.email, f.pw);
    hideLoginPopup();
  }catch(e){ _emailAuthSay(_emailAuthErr(e)); }
}
async function signUpWithEmail(){
  if(!firebaseReady){ _emailAuthSay('지금은 미리보기 모드예요. 배포된 사이트에서 가입해 주세요.'); return; }
  var f=_emailAuthFields();
  if(!f.email || !f.pw){ _emailAuthSay('이메일과 비밀번호를 입력해 주세요.'); return; }
  if(f.pw.length<6){ _emailAuthSay('비밀번호는 6자 이상으로 입력해 주세요.'); return; }
  _emailAuthSay('');
  try{
    await auth.createUserWithEmailAndPassword(f.email, f.pw);
    hideLoginPopup();   // 신규회원 처리(포인트·CompleteRegistration)는 loadUserPlan 분기가 맡는다 — 로그인 경로와 무관
  }catch(e){ _emailAuthSay(_emailAuthErr(e)); }
}
async function resetEmailPassword(){
  if(!firebaseReady){ _emailAuthSay('지금은 미리보기 모드예요.'); return; }
  var f=_emailAuthFields();
  if(!f.email){ _emailAuthSay('재설정 메일을 받을 이메일 주소를 입력해 주세요.'); return; }
  try{
    await auth.sendPasswordResetEmail(f.email);
    _emailAuthSay('재설정 메일을 보냈어요. 메일함을 확인해 주세요.');
  }catch(e){ _emailAuthSay(_emailAuthErr(e)); }
}

/* ===== 카카오로 시작하기 ==================================================
 * [2026-09-02] 문을 하나 더 낸다.
 *   서트랩 유입은 거의 전부 네이버 검색인데, 네이버 앱·카톡 안에서 열면
 *   **구글이 웹뷰 로그인을 막는다.** 카카오는 안 막는다.
 *
 * ⚠ 팝업(Kakao.Auth.login)이 아니라 **이동**(authorize)으로 간다.
 *   웹뷰에서 팝업이 막히는 것이 애초에 이 단추를 만든 까닭이다.
 * ⚠ 여기 박히는 것은 JavaScript 키다(공개 키). code 를 토큰으로 바꾸는
 *   REST 키는 kakaoLogin 함수의 비밀값에만 있다.
 */
/* ⚠ SDK 의 Kakao.Auth.authorize 를 쓰면 client_id 로 **JavaScript 키**가 나간다.
 *   그런데 code 를 토큰으로 바꿀 때는 REST 키를 써야 해서 둘이 어긋난다
 *   → 카카오가 KOE010 「Bad client credentials」 로 막는다 (2026-09-02 실제로 겪음).
 *   그래서 주소를 직접 만들어 **REST 키**를 client_id 로 보낸다. 두 걸음이 같은 키가 된다.
 *   OAuth 에서 client_id 는 원래 주소창에 드러나는 값이라 비밀이 아니다. */
var KAKAO_REST_KEY = 'e4af37db8f7469e40f75d9ee0641dff6';
function signInWithKakao(){
  try{
    var 되돌아올곳 = location.origin + '/kakao.html';
    var 주소 = 'https://kauth.kakao.com/oauth/authorize'
      + '?client_id=' + encodeURIComponent(KAKAO_REST_KEY)
      + '&redirect_uri=' + encodeURIComponent(되돌아올곳)
      + '&response_type=code'
      /* 선택 동의 항목은 여기에 적어야 동의 화면에 뜬다.
       * 안 적으면 이름도 사진도 안 와서 프로필이 「회」 한 글자가 된다. */
      + '&scope=' + encodeURIComponent('profile_nickname,profile_image');
    location.href = 주소;   // 팝업이 아니라 이동. 웹뷰에서 팝업은 막힌다.
  }catch(e){
    console.error('카카오 로그인 시작 실패', e);
    alert('카카오 로그인을 시작하지 못했습니다: ' + ((e && e.message) || e));
  }
}
async function signOut() {
  if (await clConfirm('로그아웃할까요?', '로그아웃')) {
    auth.signOut();
  }
}

// ===== Auth 바 업데이트 =====
function updateAuthBar() {
  if (typeof lpSync === 'function') lpSync();   // [2026-10-14] 로그인 상태가 바뀌면 랜딩도 따라 숨기거나 보인다
  const bar = document.getElementById('authBar');
  if (!currentUser) {
    bar.innerHTML = '<button class="btn-login" onclick="showLoginPopup()">로그인</button>';
    return;
  }
  const _fb = `<div style="width:40px;height:40px;border-radius:50%;background:#B5D4F4;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700;color:#185FA5">${(currentUser.displayName||'U')[0]}</div>`;
  /* [2026-10-13] 옛 카카오 계정은 http 사진 주소를 줘서 https 화면에서 막힌다 → https 로 바꾼다.
   *   주소가 죽어 깨지면 머리글자 원으로 돌린다(일구미와 함께 UIUX_모바일 「프로필 사진」에 맞춤). */
  const img = currentUser.photoURL
    ? `<img class="user-avatar" src="${_avatarUrl(currentUser.photoURL)}" alt="" onerror="this.onerror=null;this.outerHTML=_avatarFallbackHTML()">`
    : _fb;
  window._avatarFallbackHTML = function(){ return _fb; };
  /* ★ [2026-10-15 크리스] 「마이페이지 클릭시 작은 팝업 형태하지말고 페이지로 해 일구미 마이페이지 형태로」
   *   프로필 원을 누르면 펼침 메뉴 없이 바로 마이페이지(한 화면)로 간다. 펼침에 있던 것
   *   (이용 상태 · 포인트 · 추천 링크 · 앱/홈 화면 · 로그아웃)은 모두 마이페이지 안에 있다. */
  bar.innerHTML = `
    <div class="user-menu" id="userMenu">
      <button class="avatar-btn" onclick="openMyPage()" aria-label="마이페이지">${img}</button>
    </div>`;
}
function toggleUserMenu(e){ if(e){e.stopPropagation();} const d=document.getElementById('userDropdown'); if(d) d.classList.toggle('hidden'); }
function copyReferralLinkW(e){
  if(e){e.stopPropagation();}
  try{ clTrackCustom('InviteLinkCopied', { source:'mypage' }); }catch(_){}
  const inp=document.getElementById('refLinkInputW'); const link=myReferralLink();
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(link).then(()=>alert('추천 링크가 복사되었어요!')).catch(()=>{if(inp){inp.select();document.execCommand('copy');}alert('추천 링크가 복사되었어요!');}); }
  else { if(inp){inp.select(); try{document.execCommand('copy');}catch(_){}} alert('추천 링크가 복사되었어요!'); }
}
/* [2026-09-09] 한도에 막힌 자리에서 친구에게 바로 보내기.
 *
 * 왜 붙였나 — 회원 140명 가운데 118명이 추천 링크를 갖고 있는데 석 달 동안 쓴 사람이 둘뿐이었다
 * (둘 다 6월, 그 뒤 0). 기능이 없어서가 아니라 (1) 메뉴 세 단 깊이에 묻혀 있고
 * (2) '복사' 뿐이라 카톡 열어 붙여넣기까지 손님 몫이고 (3) 아쉽지 않은 자리에 있어서다.
 * 한도에 막힌 순간이 가장 아쉬운 자리라 여기에 문을 하나 더 낸다.
 *
 * ⚠ 카카오 공유 SDK(Kakao.Share)는 JavaScript 키와 도메인 등록이 따로 필요하다.
 *   지금 로그인은 REST 키로 authorize 하는 길이라 JS 키가 없다(위 signInWithKakao 주석 참고).
 *   그래서 navigator.share 를 쓴다 — 폰에서 누르면 카톡·문자·메일 고르는 창이 바로 뜨고
 *   키도 도메인 등록도 필요 없다. 안 되는 자리(PC 등)는 종전대로 복사로 떨어뜨린다.
 */
function shareReferral(source){
  if(!myReferralCode) return;
  var link = myReferralLink();
  var 이름 = (typeof certLabel==='function' && typeof activeCertId==='function')
             ? certLabel(activeCertId()) : '';
  var 글 = (이름 ? 이름+' ' : '') + '기출문제랑 해설 다 있는 서트랩이야. 이 링크로 가입해서 문제 30개 풀면 너도 나도 9,900포인트(한 달 이용권 값) 받아!';
  if(navigator.share){
    try{ clTrackCustom('InviteLinkShared', { source: source||'limit' }); }catch(_){}
    navigator.share({ title:'서트랩', text:글, url:link })
      .catch(function(){});   // 손님이 창을 닫은 것도 여기로 온다 — 아무 말도 하지 않는다
    return;
  }
  try{ clTrackCustom('InviteLinkCopied', { source: source||'limit' }); }catch(_){}
  var 다 = 글 + String.fromCharCode(10) + link;   // 줄바꿈은 코드로 넣는다
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(다).then(function(){ alert('링크를 복사했어요! 카톡에 붙여넣기 하세요.'); })
      .catch(function(){ alert(다); });
  } else { alert(다); }
}

/* 한도 팝업에 끼우는 블록. 로그인해서 추천코드가 있는 사람에게만 보인다.
 * 코드가 없으면(게스트) 빈 문자열 — 그쪽은 로그인 팝업이 따로 받는다. */
function _refShareBlockHTML(source){
  if(!myReferralCode) return '';
  return '<div style="margin:10px 0;padding:12px;background:#fff;border:1px solid #E6EEF8;border-radius:12px;text-align:center">'
    + '<div style="font-size:14px;font-weight:700;color:#0C447C;margin-bottom:2px"><img src="icons/gift.png" alt="" class="ic-img ic-in"> 친구 초대하면 한 달 무료</div>'
    + '<div style="font-size:14px;color:#8A7E70;line-height:1.7;margin-bottom:10px">'
      + '친구가 가입해 문제 30개를 풀면 <b>친구도 나도 9,900P</b><br>(한 달 이용권 값'+((typeof pwaStandalone==='function'&&pwaStandalone())||(typeof CL_IOS_APP!=='undefined'&&CL_IOS_APP)?'':' · 포인트로 전액 결제')+')<br>친구가 결제하면 <b>그 값의 절반</b>도 나에게</div>'
    + '<button onclick="shareReferral(\''+(source||'limit')+'\')" style="width:100%;padding:12px;background:#1D9E75;color:#fff;'
      + 'border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer">'
      + '친구에게 보내기</button></div>';
}

function toggleReferralAcc(e){ if(e){e.stopPropagation();} const a=document.getElementById('refAcc'); if(a) a.classList.toggle('hidden'); }
function copyReferralLink(e){
  if(e){e.stopPropagation();}
  try{ clTrackCustom('InviteLinkCopied', { source:'dropdown' }); }catch(_){}
  const inp=document.getElementById('refLinkInput'); if(!inp) return;
  const link=myReferralLink();
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(link).then(()=>alert('추천 링크가 복사되었어요!')).catch(()=>{inp.select();document.execCommand('copy');alert('추천 링크가 복사되었어요!');}); }
  else { inp.select(); try{document.execCommand('copy');}catch(_){} alert('추천 링크가 복사되었어요!'); }
}
document.addEventListener('click',function(e){ const m=document.getElementById('userMenu'); const d=document.getElementById('userDropdown'); if(d&&m&&!m.contains(e.target)) d.classList.add('hidden'); });

// ===== 팝업 =====
/**
 * 한도에 막혔을 때 붙일 한 줄. '시험까지 며칠 · 남은 문항 · 이 속도면 며칠'.
 *
 * 시험일을 모르거나 이미 지났으면 셈을 생략하고 뒷말만 돌려준다 -
 * 틀린 숫자를 보여 주느니 안 보여 주는 것이 낫다.
 */
function _limitMsg(tail){
  try{
    var cert=(typeof activeCertId==='function')?activeCertId():null;
    if(!cert) return tail;
    var dl=(typeof _planDaysLeft==='function')?_planDaysLeft(cert):null;
    var n=(typeof certQuestionCount==='function')?certQuestionCount(cert):0;
    if(dl==null||dl<=0||!n) return tail;
    /*
     * 겁만 주고 끝내지 않는다. 그리고 회독으로 잰다.
     *
     * 1회독으로 재면 시험이 멀 때 '이 속도로도 다 볼 수 있다' 가 되어 할 말이
     * 없어진다. 수험생은 기출을 한 번만 보고 시험장에 가지 않는다.
     * 필요한 하루치(_planPerDay)를 먼저 말하고, 지금 한도로는 그 절반도 안
     * 된다는 것을 뒤에 붙인다 - 답을 먼저, 문제를 나중에.
     */
    var per=_curDaily(), need=_planPerDay(cert), rounds=_planRounds();
    if(need<=per) return tail;   // 지금 한도로도 회독이 된다 → 겁줄 것이 없다
    return '시험까지 '+dl+'일. '+rounds+'회독 하려면 하루 '+need+'문제는 풀어야 해요. 지금은 하루 '+per+'문제까지만 됩니다.';
  }catch(_){ return tail; }
}
/** 지금 내 하루 한도(비로그인/무료회원). 유료는 이 말을 볼 일이 없다. */
function _curDaily(){
  try{
    var cert=(typeof activeCertId==='function')?activeCertId():null;
    var e=(cert&&typeof userEnt!=='undefined'&&userEnt&&userEnt[cert])||null;
    return (e&&e.plan==='GUEST') ? _guestDaily() : _userDaily();
  }catch(_){ return _guestDaily(); }
}
/** 시험 전에 다 보려면 하루 몇 문제. 합격플랜과 결제 팝업이 같은 값을 쓴다. */
/*
 * 몇 회독을 기준으로 잴 것인가.
 *
 * 처음엔 1회독으로 쟀는데, 그러면 시험이 멀 때 '이 속도로도 다 볼 수 있다' 가
 * 되어 할 말이 없어졌다. 실제로 공인중개사(D-70)에는 아무 말도 못 했다.
 * 수험생은 기출을 한 번만 보고 시험장에 가지 않는다 - 2회독은 하고, 오답은
 * 더 본다. 2회독을 기준으로 삼는다. config/pricing 의 planRounds 로 바꾼다.
 */
const PLAN_ROUNDS_DEFAULT = 2;
function _planRounds(){ return (typeof _pricingCfg!=='undefined'&&_pricingCfg&&+_pricingCfg.planRounds)||PLAN_ROUNDS_DEFAULT; }
function _planPerDay(cert){
  try{
    var dl=(typeof _planDaysLeft==='function')?_planDaysLeft(cert):null;
    var n=(typeof certQuestionCount==='function')?certQuestionCount(cert):0;
    if(dl==null||dl<=0||!n) return 20;
    return Math.max(1,Math.ceil(n*_planRounds()/dl));
  }catch(_){ return 20; }
}
/**
 * 지금 가입·결제 팝업이 떠 있나.
 *
 * 이 둘이 떠 있는데 다른 안내가 위에 겹치면, 정작 눌러야 할 것이 뒤로 깔려
 * 사람은 무엇을 하라는 건지 모른 채 나간다. 실제로 한도 팝업 위에 '연속 3문제를
 * 틀렸어요' 와 '복습 알림 받을까요' 가 연달아 덮여 X 단추만 보였다.
 * 다른 안내는 이 값을 보고 스스로 물러난다.
 */
/**
 * 가입·결제 팝업을 띄우기 직전에, 이미 떠 있는 잔소리들을 치운다.
 *
 * _pushMaybePrompt 는 배너를 '띄우기 전' 에만 다른 팝업을 살핀다. 먼저 떠 있던
 * 배너는 그대로 남아 결제 팝업 위를 덮는다. 뜨는 쪽에서 한 번 더 치운다.
 */
function _hideNudges(){
  try{
    var w=document.getElementById('pushBannerWrap'); if(w&&w.parentNode) w.parentNode.removeChild(w);
    var c=document.getElementById('conceptOfferPopup'); if(c) c.classList.add('hidden');
  }catch(_){}
}
function _payPopupOpen(){
  try{
    var a=document.getElementById('loginPopup'), b=document.getElementById('planPopup');
    var on=function(e){ return e && !e.classList.contains('hidden') && getComputedStyle(e).display!=='none'; };
    return on(a)||on(b);
  }catch(_){ return false; }
}
function showLoginPopup(mode='default') {
  // 게스트가 방금 푼 문제가 4초 디바운스로 아직 localStorage에 안 써졌을 수 있음 → 로그인 직전 즉시 flush(게스트 분기=localStorage 기록)
  try{ if(typeof currentUser!=='undefined' && !currentUser && typeof srDirtyCount!=='undefined' && srDirtyCount>0 && typeof srFlush==='function') srFlush(); }catch(_){}
  const popup = document.getElementById('loginPopup');
  const title = document.getElementById('loginTitle');
  const sub = document.getElementById('loginSub');
  popup.classList.remove('welcome-mode');
  var welcomeSub=document.getElementById('welcomeSub'); if(welcomeSub) welcomeSub.hidden=true;
  var more=document.getElementById('loginMore'); if(more) more.open=false;
  var loginRow=popup.querySelector('.login-row'); if(loginRow) loginRow.style.display='';
  var emailWrap=document.getElementById('emailAuthWrap'); if(emailWrap) emailWrap.style.display='';
  var later=popup.querySelector('.auth-sheet-close'); if(later){ later.textContent='나중에'; later.style.background=''; later.style.color=''; }
  title.textContent = '로그인';
  if (mode === 'guest_limit') {
    /*
     * '내일 오세요' 로 끝내지 않는다.
     *
     * 막혔을 때 다음에 오라고 하면 그냥 나가고 안 돌아온다. 수험생이 움직이는
     * 것은 부족함이 아니라 '이 속도로는 시험날까지 못 끝난다' 는 계산이다.
     * 시험일을 알면 그 셈을 대신 해서 보여 준다.
     */
    sub.textContent = _limitMsg('가입하면 오늘 '+(typeof _firstDayDaily==='function'?_firstDayDaily():50)+'문제까지 이어서 풀 수 있고, 학습 기록도 남아요.');
  } else {
    sub.textContent = '로그인하면 이어서 풀 수 있어요.';
  }
  if(typeof updateEventBanner==='function') updateEventBanner();
  _hideNudges();   // 떠 있는 잔소리 배너를 치우고 이 팝업만 남긴다
  popup.classList.remove('hidden');
  // 기능 안내: 현재 시험명+문제수(위) / 전체 시험·문제수(아래)
  try{
    var cert=(typeof activeCertId==='function')?activeCertId():'bodybuilding';
    var cn=(typeof certQuestionCount==='function')?certQuestionCount(cert):0;
    var nm=(typeof CERT_FULLNAMES!=='undefined'&&CERT_FULLNAMES[cert])?CERT_FULLNAMES[cert]:'';
    var fc=document.getElementById('loginFeatCount');
    if(fc) fc.textContent = cn>0 ? (nm?nm+' ':'')+'전체 '+cn.toLocaleString()+'문제 + 상세 해설' : '전체 기출문제 + 상세 해설';
    var fa=document.getElementById('loginFeatAll');
    if(fa){
      var allN=(typeof totalQuestionCountAll==='function')?totalQuestionCountAll():0;
      var ex=(typeof examCount==='function')?examCount():0;
      fa.textContent = (ex>0&&allN>0) ? '🎓 CertLab 전체 '+ex+'개 시험 · 총 '+allN.toLocaleString()+'문제 수록' : '';
      fa.style.display = fa.textContent ? '' : 'none';
    }
  }catch(_){}
}
var _marketingConsentUid = null;
function hideLoginPopup() {
  var popup=document.getElementById('loginPopup');
  var welcome=popup.classList.contains('welcome-mode');
  popup.classList.add('hidden');
  if(welcome) popup.classList.remove('welcome-mode');
}
async function saveMarketingConsent(allow) {
  if(!currentUser || _marketingConsentUid!==currentUser.uid) return;
  var popup=document.getElementById('marketingConsentPopup');
  var buttons=popup.querySelectorAll('button'); buttons.forEach(function(b){ b.disabled=true; });
  try {
    await db.collection('users').doc(currentUser.uid).update({
      'mailConsent.ad':allow,
      'mailConsent.adAt':firebase.firestore.FieldValue.serverTimestamp(),
      'mailOptOut.ad':!allow
    });
    _marketingConsentUid=null;
    try{ localStorage.removeItem('marketingConsentPending_'+currentUser.uid); }catch(_){}
    popup.classList.add('hidden');
  } catch(e) { alert('저장하지 못했어요. 잠시 후 다시 눌러 주세요.'); }
  finally { buttons.forEach(function(b){ b.disabled=false; }); }
}

// ===== 회원 탈퇴 · 계정 삭제 =====
function showDeletePopup() {
  var p = document.getElementById('delPopup');
  if (!p) return;
  var d = document.getElementById('userDropdown'); if (d) d.classList.add('hidden');
  _delSyncView();
  p.classList.remove('hidden');
}
function hideDeletePopup() {
  var p = document.getElementById('delPopup'); if (p) p.classList.add('hidden');
  // URL 해시 정리(#account-delete로 진입한 경우)
  if ((location.hash || '') === '#account-delete') {
    try { history.replaceState(null, '', location.pathname + location.search); } catch(_){ location.hash=''; }
  }
}
function _delSyncView() {
  var inBox = document.getElementById('delLoggedIn');
  var outBox = document.getElementById('delLoggedOut');
  var sub = document.getElementById('delSub');
  var logged = (typeof currentUser !== 'undefined' && currentUser);
  if (inBox) inBox.style.display = logged ? '' : 'none';
  if (outBox) outBox.style.display = logged ? 'none' : '';
  var acts = document.getElementById('delActions'); if (acts) acts.style.display = logged ? '' : 'none';
  if (sub) sub.textContent = logged
    ? ((currentUser.email || '내') + ' 계정을 삭제합니다.')
    : '아래 내용을 확인하신 뒤 진행해 주세요.';
  var cb = document.getElementById('delAgree'); if (cb) cb.checked = false;
  var btn = document.getElementById('delGoBtn'); if (btn) btn.disabled = true;
}
async function deleteMyAccount() {
  if (!firebaseReady || !db || !currentUser) { alert('로그인 상태에서만 탈퇴할 수 있어요.'); return; }
  if (!(await clConfirm('계정을 영구 삭제할까요?\n삭제된 학습 기록·이용권·포인트는 되돌릴 수 없어요.', '삭제하기'))) return;
  var btn = document.getElementById('delGoBtn');
  if (btn) { btn.disabled = true; btn.textContent = '삭제 중…'; }
  var uid = currentUser.uid;
  /* ★ [2026-10-14] 본인 확인을 **지우기 전에** 한다.
   *   전에는 학습 기록을 먼저 지우고, 계정 삭제가 「최근 로그인 필요」로 막히면 구글로만 재인증했다.
   *   카카오(커스텀 토큰)·이메일 회원은 구글 재인증이 안 맞아 실패 → 기록만 지워지고 계정은 남았다.
   *   이제: 로그인한 지 5분이 넘었으면 구글 회원은 재인증, 그 밖은 다시 로그인하게 하고 멈춘다. */
  /* [2026-11-06] 아이폰 앱의 Apple 회원: 앱에 Apple 재인증(Face ID)을 부탁해 새 인가코드를 받는다 —
   *   그 자격으로 최근 로그인 조건을 채우고, 그 코드로 아래에서 애플 연결을 끊는다(코드는 5분 만료). 취소하면 탈퇴를 멈춘다. */
  var _appleFresh = false;
  if (typeof CL_IOS_APP !== 'undefined' && CL_IOS_APP && (currentUser.providerData || []).some(function(p){ return p && p.providerId === 'apple.com'; })) {
    var _a = await new Promise(function(res){
      window.certlabAppAppleCode = function(x){ res(x || null); };
      if (!clAppCall({ 할일:'애플재인증' })) res(null);
      setTimeout(function(){ res(null); }, 120000);
    });
    if (!_a || !(_a['토큰'] || _a.token)) {
      alert('Apple 확인을 마치지 못해 탈퇴를 멈췄어요. 다시 시도해 주세요.');
      if (btn) { btn.disabled = false; btn.textContent = '탈퇴하기'; }
      return;
    }
    try {
      await currentUser.reauthenticateWithCredential(new firebase.auth.OAuthProvider('apple.com').credential({ idToken: _a['토큰'] || _a.token, rawNonce: _a.nonce }));
      var _c = _a['인가코드'] || _a.authorizationCode; if (_c) localStorage.setItem('clAppleAuthCode', _c);
      _appleFresh = true;
    } catch (eR) {
      alert('Apple 본인 확인을 마치지 못했어요. 다시 시도해 주세요.');
      if (btn) { btn.disabled = false; btn.textContent = '탈퇴하기'; }
      return;
    }
  }
  var lastMs = Date.parse((currentUser.metadata && currentUser.metadata.lastSignInTime) || '') || 0;
  if (!_appleFresh && Date.now() - lastMs > 5 * 60 * 1000) {
    var isGoogle = (currentUser.providerData || []).some(function(p){ return p && p.providerId === 'google.com'; });
    // [11-15 아이폰 앱 R4] 앱 웹뷰에선 구글 팝업·리다이렉트가 사파리로 튕긴다 → 카카오·이메일처럼 앱 로그인으로 다시 로그인한 뒤 지우게 한다
    var _iosApp = (typeof CL_IOS_APP !== 'undefined' && CL_IOS_APP);
    if (!isGoogle || _iosApp) {
      alert('안전을 위해 한 번 더 로그인해 주세요.\n로그인한 뒤 바로 마이페이지 → 회원 탈퇴를 누르면 삭제됩니다.');
      if (btn) { btn.disabled = false; btn.textContent = '탈퇴하기'; }
      try { await auth.signOut(); } catch(_){}
      if (typeof hideDeletePopup === 'function') hideDeletePopup();
      if (typeof showLoginPopup === 'function') showLoginPopup();
      return;
    }
    try { await currentUser.reauthenticateWithPopup(googleProvider); }
    catch (e0) {
      if (e0 && (e0.code === 'auth/operation-not-supported-in-this-environment' || e0.code === 'auth/popup-blocked')) {
        await currentUser.reauthenticateWithRedirect(googleProvider); return;
      }
      alert('본인 확인을 마치지 못했어요. 다시 시도해 주세요.');
      if (btn) { btn.disabled = false; btn.textContent = '탈퇴하기'; }
      return;
    }
  }
  try {
    // 0) [2026-11-06] Apple 로그인 사용자면 애플 쪽 연결부터 끊는다(App Store 심사 규칙) — 아이폰 앱이 로그인 때 준 authorizationCode 로.
    //    코드는 5분이면 만료라 실패할 수 있다 — 실패해도 탈퇴는 계속한다(기록만).
    try {
      var _apple = (currentUser.providerData || []).some(function(p){ return p && p.providerId === 'apple.com'; });
      var _code = _apple ? localStorage.getItem('clAppleAuthCode') : null;
      if (_code && auth && typeof auth.revokeAccessToken === 'function') { await auth.revokeAccessToken(_code); }
      localStorage.removeItem('clAppleAuthCode');
    } catch (eA) { console.warn('Apple 연결 끊기 실패(탈퇴는 계속)', eA && (eA.code || eA.message)); }
    // 1) Firestore 사용자 데이터 삭제 (없는 문서는 무시)
    await Promise.allSettled([
      db.collection('users').doc(uid).delete(),
      db.collection('userData').doc(uid).delete(),
      db.collection('referrals').doc(uid).delete()
    ]);
    // 2) 인증 계정 삭제 (오래된 로그인이면 재인증 후 재시도)
    try {
      await currentUser.delete();
    } catch (e) {
      if (e && e.code === 'auth/requires-recent-login') {
        if (typeof CL_IOS_APP !== 'undefined' && CL_IOS_APP) {   // 아이폰 앱(R4) — 다시 로그인한 뒤 탈퇴
          alert('안전을 위해 한 번 더 로그인해 주세요.\n로그인한 뒤 바로 마이페이지 → 회원 탈퇴를 누르면 삭제됩니다.');
          try { await auth.signOut(); } catch(_){}
          if (typeof hideDeletePopup === 'function') hideDeletePopup();
          if (typeof showLoginPopup === 'function') showLoginPopup();
          return;
        }
        try { await currentUser.reauthenticateWithPopup(googleProvider); }
        catch (e2) {
          if (e2 && (e2.code === 'auth/operation-not-supported-in-this-environment' || e2.code === 'auth/popup-blocked')) {
            await currentUser.reauthenticateWithRedirect(googleProvider); return;
          }
          throw e2;
        }
        await currentUser.delete();
      } else { throw e; }
    }
    // 3) 로컬 상태 정리
    try { Object.keys(localStorage).forEach(function(k){ if (k.indexOf('certlab_') === 0) localStorage.removeItem(k); }); } catch(_){}
    await clNotice('계정과 관련 데이터가 삭제되었습니다. 그동안 이용해 주셔서 감사합니다.');
    try { history.replaceState(null, '', location.pathname + location.search); } catch(_){ location.hash=''; }
    location.reload();
  } catch (e) {
    console.error('계정 삭제 오류:', e);
    alert('삭제 중 오류가 발생했습니다: ' + (e && e.message || e) + '\n잠시 후 다시 시도하거나 문의해 주세요.');
    if (btn) { btn.disabled = false; btn.textContent = '탈퇴하기'; }
  }
}
// #account-delete 진입 시 팝업 오픈 (Play Console 삭제 링크용)
(function(){
  function _delRoute(){
    if ((location.hash || '') === '#account-delete') { if (typeof showDeletePopup === 'function') showDeletePopup(); }
  }
  window.addEventListener('load', function(){ setTimeout(_delRoute, 300); });
  window.addEventListener('hashchange', _delRoute);
})();
// 환급 안내 팝업 — 전 사용자(기존 가입자 포함)에게. X=24시간, '7일간 보지 않기'=7일 숨김
// 헤더 이벤트 배지: 홈→공통 환급글, 이벤트 있는 시험→해당 글, 이벤트 없는 시험→숨김
function updateEventBadge(){
  var b=document.getElementById('eventBadge'); if(!b) return;
  if(/CertlabiOS\//.test(navigator.userAgent)){ b.style.display='none'; return; }   /* 2026-12-22 아이폰 앱은 환급 이벤트를 안 띄운다(애플 3.1.1 · 아이폰방 재심사) */
  var l2=b.querySelector('.eb-l2');
  if(activeCert===null){ b.style.display=''; b.setAttribute('href','#post/LOk5j9wje78LqxRt34SW'); if(l2) l2.textContent='이벤트'; }
  else { b.style.display=''; b.setAttribute('href',REFUND.page); if(l2) l2.textContent=REFUND.badge; }
}
// 로그인/환영 팝업 안의 환급 배너: 이벤트 있는 시험만, 시험별 문구로
function updateEventBanner(){
  var b=document.getElementById('loginRefundBanner'); if(!b) return;
  if(/CertlabiOS\//.test(navigator.userAgent)){ b.style.display='none'; return; }   /* 2026-12-22 아이폰 앱 — 환급 배너 숨김 */
  var ev=REFUND;
  b.style.display='';
  var ti=document.getElementById('loginRbTi'); if(ti) ti.textContent=ev.bannerLine;
  var sb=document.getElementById('loginRbSub'); if(sb) sb.innerHTML=ev.bannerSub;
  var dt=document.getElementById('refundDetail'); if(dt) dt.innerHTML=ev.popSteps;
}
function maybeShowRefundPopup(){
  try{
    if(!currentUser) return;   // 로그인 후에만 노출(비로그인 차단)
    if(/CertlabiOS\//.test(navigator.userAgent)) return false;   // 2026-12-22 아이폰 앱 — 환급 팝업 안 띄움
    var ev=REFUND;   // 시험 구분 없이 단일 공통 문구
    var raw=localStorage.getItem('refundPopupHide');
    if(raw){ var until=parseInt(raw,10); if(until && Date.now()<until) return; }  // 숨김 기간 중
    var p=document.getElementById('refundPopup'); if(!p) return false;
    if(!_popNow){ popOffer('refund', 40, maybeShowRefundPopup); return; }   // [2026-10-15] 다른 팝업과 겹치지 않게 줄로
    // 장점 줄: 지금 보던 시험 문제수 + 전체 통계
    try{
      var rs=document.getElementById('refundStats');
      if(rs){
        var cert=(typeof activeCert!=='undefined' && activeCert) ? activeCert : '';
        var cn=cert?((typeof certQuestionCount==='function')?certQuestionCount(cert):0):0;
        var nm=cert?((typeof CERT_FULLNAMES!=='undefined'&&CERT_FULLNAMES[cert])?CERT_FULLNAMES[cert]:''):'';
        var allN=(typeof totalQuestionCountAll==='function')?totalQuestionCountAll():0;
        var ex=(typeof examCount==='function')?examCount():0;
        var line1 = (cert && cn>0) ? '<img src="icons/book.png" alt="" class="ic-img ic-in"> 지금 보는 '+(nm||'시험')+' <b>'+cn.toLocaleString()+'문제</b>' : '';
        var line2 = (ex>0&&allN>0) ? '<img src="icons/medal.png" alt="" class="ic-img ic-in"> CertLab 전체 '+ex+'개 시험 · 총 <b>'+allN.toLocaleString()+'문제</b>' : '';
        rs.innerHTML = [line1,line2].filter(Boolean).join('<br>');
        rs.style.display = rs.innerHTML ? '' : 'none';
      }
    }catch(_){}
    try{
      var _t=document.getElementById('refundTitle'); if(_t) _t.textContent='합격 100% 포인트 환급';
      var _s=document.getElementById('refundSub'); if(_s) _s.textContent='합격 인증하면 결제금액 전액을 포인트로 돌려드려요.';
      var _full=document.getElementById('refundFullSub'); if(_full) _full.innerHTML=ev.popSub;
      var _st=document.getElementById('refundSteps'); if(_st) _st.innerHTML=ev.popSteps;
      var _l=document.getElementById('refundLink'); if(_l){ if(ev.page){ _l.setAttribute('href',ev.page); _l.style.display=''; } else { _l.style.display='none'; } }
    }catch(_){}
    var _more=document.getElementById('refundMoreDetails'); if(_more) _more.open=false;
    p.classList.remove('hidden');
  }catch(_){}
}
function closeRefundPopup(mode){
  try{
    var ms = mode==='week' ? 7*24*60*60*1000 : 24*60*60*1000;   // 7일 / 24시간
    localStorage.setItem('refundPopupHide', String(Date.now()+ms));
  }catch(_){}
  var p=document.getElementById('refundPopup'); if(p) p.classList.add('hidden');
}

// 게스트 5문제 풀이 시 1회 기능 안내(망각곡선·예상점수·약점분석). 닫기/이동 → 30일 숨김(기존 팝업과 동일 방식)
function bumpGuestSolved(){
  if(!currentUser) return;
  if(typeof mqLevelTest!=='undefined' && (mqLevelTest||mqDiag)) return;
  var n; try{ n=(parseInt(localStorage.getItem('clGuestQ')||'0',10)||0)+1; localStorage.setItem('clGuestQ',String(n)); }catch(_){ return; }
  if(n>=5) maybeShowGuestFeatPopup();
}
function maybeShowGuestFeatPopup(){
  if(!currentUser) return;
  try{ var raw=localStorage.getItem('guestFeatPopupHide'); if(raw){ var u=parseInt(raw,10); if(u && Date.now()<u) return; } }catch(_){}
  var p=document.getElementById('guestFeatPopup'); if(!p || !p.classList.contains('hidden')) return false;
  if(!_popNow){ popOffer('guestfeat', 35, maybeShowGuestFeatPopup); return; }   // [2026-10-15] 팝업 줄로
  p.classList.remove('hidden');
}
function closeGuestFeatPopup(){
  try{ localStorage.setItem('guestFeatPopupHide', String(Date.now()+30*24*60*60*1000)); }catch(_){}
  var p=document.getElementById('guestFeatPopup'); if(p) p.classList.add('hidden');
}
var _cmReturn=null;   // 커뮤니티 진입 전 진행중 시험 상태(돌아올 때 이어풀기)
function goGuestFeatNotice(){
  closeGuestFeatPopup();
  // [2026-07-20] 안내 게시글은 새 탭으로 — 풀던 시험 상태를 그대로 두므로 _cmReturn 복원 불필요
  window.open('/#post/XSVOWwoSkxFanqOqbFJX', '_blank');
}
function cmBack(){
  if(_cmReturn && _cmReturn.cert){
    var r=_cmReturn; _cmReturn=null;
    try{
      var cmv=document.getElementById('communityView'); if(cmv) cmv.classList.add('hidden');
      var hv=document.getElementById('homeView'); if(hv) hv.classList.add('hidden');
      var hd=document.querySelector('.header'); if(hd) hd.classList.add('hidden');
      var csw=document.getElementById('certSwitch'); if(csw) csw.classList.remove('hidden');
      var mcv=document.getElementById('mcqView'); if(mcv) mcv.classList.remove('hidden');
      mqCert=r.cert;
      if(r.diag||r.lt){ if(typeof diagResume==='function'){ diagResume(); return; } }
      else if(typeof resumeMcqExam==='function' && r.sub!=null && r.sub!==''){ resumeMcqExam(r.sub, r.set||0); mqIdx=r.idx||0; mqShow={}; if(typeof renderMCQ==='function') renderMCQ(); window.scrollTo(0,0); return; }
    }catch(e){ console.error('cmBack', e); }
  }
  goHome();
}
function toggleRefundDetail(){ var d=document.getElementById('refundDetail'); if(!d) return; var btn=event&&event.target; var open=d.classList.toggle('hidden')===false; if(btn) btn.textContent= open?'접기 ▲':'자세히 ▾'; }

function certQuestionCount(cert){
  try{
    if(typeof isMcqCert==='function' && isMcqCert(cert)){
      const qb=qbOf(cert); let n=0;
      Object.keys(qb).forEach(s=>(qb[s].sets||[]).forEach(st=>n+=(st.questions||[]).length));
      // [2026-10-15] 나머지 회차를 아직 받는 중이면 받은 것만 센다 → banks 머리 문서의 전체 수와 견줘 큰 쪽
      let m=0; try{ const mc=(typeof QB_META_COUNT!=='undefined'&&QB_META_COUNT[cert])||{}; Object.keys(mc).forEach(k=>m+=mc[k]||0); }catch(_){}
      return Math.max(n, m);
    }
    return (typeof D!=='undefined') ? D.length : 0;   // 플래시카드
  }catch(_){ return 0; }
}
/* ★ [2026-10-15] 「전체 몇 시험 · 몇 문제」는 **불러온 시험만** 세면 「전체 1개 시험 · 총 300문제」가 된다(시험은 들어갈 때 받는다).
 *   시험 수는 manifest, 문항 수는 랜딩과 같은 실측값(2026-10-14 · index.html lp-num)을 아래로 깐다. */
var CL_TOTAL_Q = 31470;
function totalQuestionCountAll(){
  return Math.max(CL_TOTAL_Q, _loadedQuestionCountAll());
}
function _loadedQuestionCountAll(){
  let n=0;
  try{ if(typeof D!=='undefined') n+=D.length; }catch(_){}
  try{ (MCQ_CERTS||[]).forEach(c=>{ n+=certQuestionCount(c); }); }catch(_){}
  return n;
}
function examCount(){
  try{ if(typeof MANIFEST!=='undefined' && MANIFEST && Array.isArray(MANIFEST.exams) && MANIFEST.exams.length) return MANIFEST.exams.length; }catch(_){}
  let c=0;
  try{ if(typeof D!=='undefined' && D.length>0) c++; }catch(_){}      // 플래시카드(생체)
  try{ (MCQ_CERTS||[]).forEach(cert=>{ if(certQuestionCount(cert)>0) c++; }); }catch(_){}
  return c;
}
function featureCompareHTML(totalTxt){
  // 무료/유료 2장 카드. 같은 순서의 줄끼리 같은 기능(아이콘으로 매칭).
  const ico=function(name){return '<img src="icons/'+name+'.png" alt="" class="ic-img ic-in"> ';};
  const free=[
    ico('book')+'50문제 체험',
    ico('books')+'기출·해설 <b class="cmp-warn">△ 체험분</b>',
    ico('chart_up')+'예상점수 <b class="cmp-warn">△ 체험분</b>',
    ico('repeat')+'복습 <b class="cmp-warn">△ 제한</b>',
    ico('speaker')+'음성·암기 <b class="cmp-warn">△ 체험분</b>',
    ico('database')+'학습기록 <b class="cmp-no">✕ 종료</b>'
  ];
  const paid=[
    ico('book')+'전체 '+totalTxt+' <b>✓</b>',
    ico('books')+'전 과목 기출·해설 <b>✓</b>',
    ico('chart_up')+'예상점수 전체 <b>✓</b>',
    ico('repeat')+'무제한 복습 <b>✓</b>',
    ico('speaker')+'음성·암기 <b>✓</b>',
    ico('database')+'학습기록 계속 <b>✓</b>'
  ];
  return '<div class="cmp2">'
    + '<div class="cmp2-card cmp2-free"><div class="cmp2-h">무료 체험</div>'
      + free.map(t=>'<div class="cmp2-li">'+t+'</div>').join('') + '</div>'
    + '<div class="cmp2-card cmp2-paid"><div class="cmp2-badge">추천</div><div class="cmp2-h">유료 이용권</div>'
      + paid.map(t=>'<div class="cmp2-li">'+t+'</div>').join('') + '</div>'
    + '</div>';
}
function _togglePayUI(show){
  /* ★ [2026-10-14] #btnCardPay(토스 카드 결제)가 빠져 있어 앱(TWA)에서도 카드 결제 단추가 보였다 — 플레이 정책 위반 자리. 더한다. */
  var els=['.plan-cards','.plan-more','.discount-row','.bank-info','.pay-ref-line','#mileUseBox','#depositorName','#btnCardPay','.payment-note'];
  els.forEach(function(sel){ document.querySelectorAll(sel).forEach(function(el){ el.style.display=show?'':'none'; }); });
  if(!show){ var m=document.querySelector('.discount-msg'); if(m) m.style.display='none'; }
}
function showAppWebPay(){
  document.getElementById('planPopup').classList.add('app-brief');
  _togglePayUI(false);
  var t=document.getElementById('planSheetTitle'); if(t) t.innerHTML='<img src="icons/target.png" alt="" class="ic-img ic-in"> 멤버십 이용권';
  var sub=document.getElementById('planSub'); if(sub) sub.textContent='맞춤 합격플랜과 무제한 문제풀이는 멤버십에서 이용할 수 있어요.';
  var st=document.getElementById('planStats');
  /* [2026-10-14] 플레이 정책 — 앱 안에서 바깥(웹) 결제로 이끄는 말을 쓰지 않는다(안티 스티어링).
   *   크리스 「앱스토어 결제 가잖아 · 일구미처럼」 → 구글 플레이 결제를 붙일 때까지 앱에서는 안내만 한다. */
  if(st) st.innerHTML='<div style="text-align:center;padding:16px 8px;font-size:14px;color:#3A4A5E;line-height:1.9">이용권이 있으면 모든 문제와 해설을<br>제한 없이 볼 수 있어요.<br><span style="font-size:12px;color:#8A7D6E">앱 안 결제는 곧 열려요.</span></div>'
    +'<button onclick="hidePlanPopup()" style="width:100%;padding:12px;margin-top:6px;background:#185FA5;color:#fff;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer">닫기</button>';
  _planPopupShow();
}
function showAppDailyDone(){
  document.getElementById('planPopup').classList.add('app-brief');
  _togglePayUI(false);
  var t=document.getElementById('planSheetTitle'); if(t) t.innerHTML='<img src="icons/checklist.png" alt="" class="ic-img ic-in"> 오늘 무료 학습 완료!';
  var sub=document.getElementById('planSub'); if(sub) sub.textContent=_limitMsg('내일 다시 오면 새 문제로 이어서 풀 수 있어요.');
  var st=document.getElementById('planStats'); if(st) st.innerHTML='<div style="text-align:center;padding:20px 8px;font-size:14px;color:#3A4A5E;line-height:1.9"><img src="icons/check.png" alt="" class="ic-img ic-in"> 매일 꾸준히가 합격의 지름길!<br>오늘도 수고했어요</div>'+_refShareBlockHTML()+'<button onclick="hidePlanPopup()" style="width:100%;padding:12px;margin-top:6px;background:#185FA5;color:#fff;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer">닫기</button>';
  _planPopupShow();
}
function showPlanPopup(membership) {
  document.getElementById('planPopup').classList.remove('app-brief');
  const cert = activeCertId();
  const _inApp = (typeof pwaStandalone==='function' && pwaStandalone());
  if (_inApp && !_playReady()) {   // 설치앱: Play 정책 — 구글 결제가 안 붙은 판이면 가격/결제 노출 금지
    if (membership) { showAppWebPay(); } else { showAppDailyDone(); }
    return;
  }
  _togglePayUI(true);
  _playMode(_inApp);   // [2026-10-14] 앱이면 구글 플레이 결제만(토스·포인트·할인코드 숨김)
  const titleEl = document.getElementById('planSheetTitle');
  if (titleEl) titleEl.innerHTML = '<img src="icons/target.png" alt="" class="ic-img ic-in"> '+(membership?'멤버십 이용권':'합격까지 가는 가장 빠른 길');
  /* ★★ [2026-10-12] **어느 시험 이용권인지 적는다.** 마이페이지에서 바로 열 수 있게 되면서
   *   「무료 한도가 끝나 뜬 팝업」이 아니라 맥락 없이 열리는 때가 생겼다. 시험 이름이 없으면
   *   엉뚱한 시험을 결제할 수 있다(크리스 2026-10-12 지적). 돈이 잘못 나가는 자리라 꼭 보인다. */
  const nameEl = document.getElementById('planCertName');
  if (nameEl) nameEl.textContent = (typeof certFull === 'function' ? certFull(cert) : cert) + ' 이용권';
  const subEl = document.getElementById('planSub');
  /*
   * 무료 한도로 막힌 쪽은 기능을 늘어놓지 않는다.
   *
   * 예전 문구는 '전체 기출·해설·학습 기록을 이용할 수 있어요' 처럼 다 담으려다
   * 빽빽해져서 아무것도 안 읽힌다. 막힌 사람에게 필요한 것은 목록이 아니라
   * '이대로면 시험날까지 못 끝난다' 는 셈 하나다.
   */
  if (subEl) subEl.textContent = membership
    ? `어느 과목을 며칠씩 잡아야 하는지 합격플랜이 짜 드려요.`
    : _limitMsg('이용권을 시작하면 문제 수 제한이 없어져요.');
  const n = certQuestionCount(cert);
  const totalTxt = n>0 ? n.toLocaleString()+'문제' : '전체 기출문제';
  /* [2026-10-15] 「깔끔하게」 — 큰 제목 칸 · 학습법 칸 · 무료/유료 비교표 · 친구 초대 큰 칸을 장점 한 칸으로 합쳤다.
   *   친구 초대는 결제 단추 위 한 줄(.pay-ref-line)이 맡는다. 비교표의 「무료는 체험분」은 끝 한 줄로. */
  const stats = document.getElementById('planStats');
  if (stats) {
    const ben=['<img src="icons/books.png" alt="" class="ic-img ic-in"> '+(n>0?'전체 '+totalTxt:'전체 기출')+' · 보기마다 해설',
               '<img src="icons/target.png" alt="" class="ic-img ic-in"> 레벨테스트 + 레벨업 — 약점만 5문제씩',
               '<img src="icons/repeat.png" alt="" class="ic-img ic-in"> 변형문제 · OX진술 학습',
               '<img src="icons/chart_up.png" alt="" class="ic-img ic-in"> 예상점수 · 약점 분석',
               '<img src="icons/brain.png" alt="" class="ic-img ic-in"> 망각곡선 자동복습 · 오답노트',
               '<img src="icons/speaker.png" alt="" class="ic-img ic-in"> 음성 · 암기 · 학습기록 계속'];
    stats.innerHTML = '<div class="plan-ben"><div class="plan-ben-h">이용권으로 열리는 것</div>'
      + ben.map(function(t){ return '<div class="plan-ben-li"><span>'+t+'</span><b>✓</b></div>'; }).join('')
      + '<div class="plan-ben-free">무료 체험은 50문제까지예요. 체험이 끝나면 학습기록도 멈춰요.</div></div>';
  }
  _planPopupShow();
  renderPlanCards(cert);
  mileApplyOn=mileageBalance(myMileageLots)>0; renderMileUse(); recalcPay();   // [2026-10-12] 포인트가 있으면 기본으로 쓴다
}
/* [2026-08-25] 결제창을 몇 명이 봤는지 센다.
 * 깔때기에서 여기만 비어 있었다 - 가입·문제풀이·한도도달·결제는 다 남는데
 * '결제창을 봤는가' 만 기록이 없어, 안 산 것인지 못 본 것인지를 못 갈랐다.
 * 하루 한 번만 쓴다(문항 하루한도와 같은 방식). 실패해도 화면은 그대로 뜬다. */
function _payViewLog(){
  try{
    if(typeof currentUser==='undefined' || !currentUser || typeof db==='undefined') return;
    var cert=activeCertId(); var e=userEnt&&userEnt[cert]; if(!e) return;
    var t=_todayKST(); if(e.payViewDate===t) return;
    e.payViewDate=t; e.payViewTotal=(e.payViewTotal||0)+1;
    var u={}; u['usage.'+cert+'.payViewDate']=t; u['usage.'+cert+'.payViewTotal']=e.payViewTotal;
    db.collection('users').doc(currentUser.uid).update(u).catch(function(){});
  }catch(_){}
}
function _planPopupShow(){ var pp=document.getElementById('planPopup'); if(!pp) return; var more=document.getElementById('planMore'); if(more) more.open=false; _hideNudges(); var ov=document.getElementById('passPlanOverlay'); pp.style.zIndex=(ov && ov.style.display==='block')?'9300':''; pp.classList.remove('hidden'); _payViewLog(); }  /* [FIX 2026-07] 합격플랜 전체화면(z9000) 위로 결제팝업을 올려 가려짐 방지 */
function hidePlanPopup() { var pp=document.getElementById('planPopup'); if(pp){ pp.classList.add('hidden'); pp.style.zIndex=''; } }

function showWelcomePopup() {
  const popup = document.getElementById('loginPopup');
  popup.classList.add('welcome-mode');
  document.getElementById('loginTitle').innerHTML = '<img src="icons/gift.png" alt="" class="ic-img ic-in"> 환영합니다!';
  var welcomeSub=document.getElementById('welcomeSub'); if(welcomeSub){ welcomeSub.textContent='50문제 무료 체험이 시작되었습니다.'; welcomeSub.hidden=false; }
  var more=document.getElementById('loginMore'); if(more) more.open=false;
  var later=popup.querySelector('.auth-sheet-close'); if(later){ later.textContent='학습 시작'; ['background:#185FA5','color:#fff','height:52px','min-height:52px','padding:14px','font-size:16px','font-weight:700','border:0','border-radius:6px'].forEach(function(d){ var i=d.indexOf(':'); later.style.setProperty(d.slice(0,i),d.slice(i+1),'important'); });   /* [2026-12-23] 앱 전체 작은 단추 규칙(!important)이 바탕을 연한 회색으로 덮어 흰 글자가 안 보였다(크리스 폰 사진) — 받을게요처럼 큰 파란 단추로 */ }
  _hideNudges();   // 떠 있는 잔소리 배너를 치우고 이 팝업만 남긴다
  popup.classList.remove('hidden');
}

// ===== 이용권 선택 & 신청 =====
let _pricingCfg=null;   // config/pricing: {tiers:{premium/standard/light:{m1,m3,m6,m12}}, certTier:{cert:tier}, freeDays}
const _LEGACY_PLAN_NAMES={7:'1주 이용권',14:'2주 이용권',28:'4주 이용권',56:'8주 이용권',30:'1개월 이용권',90:'3개월 이용권',180:'6개월 이용권',365:'1년 이용권'};
function _certTier(cert){ return (_pricingCfg&&_pricingCfg.certTier&&_pricingCfg.certTier[cert]) || 'standard'; }
function _tierPlans(tier){
  var t=(_pricingCfg&&_pricingCfg.tiers&&_pricingCfg.tiers[tier])||null; if(!t) return null;
  /* [2026-08-22] 기본 선택을 1개월로 내렸다.
   * 처음 막힌 사람에게 먼저 보이는 숫자가 1년치(49,000~119,000원)라 그 자리에서 나갔다.
   * '가장 경제적' 배지는 1년에 그대로 두고, 고르는 자리만 1개월로 옮긴다. */
  return [ {d:30,p:+t.m1||0,name:'1개월 이용권',desc:'30일 전체 이용',sel:1},
           {d:90,p:+t.m3||0,name:'3개월 이용권',desc:'90일 전체 이용'},
           {d:180,p:+t.m6||0,name:'6개월 이용권',desc:'180일 전체 이용'},
           {d:365,p:+t.m12||0,name:'1년 이용권',desc:'365일 전체 이용',pop:'⭐ 가장 경제적',green:1} ];
}
/* [2026-11-17 크리스 승인] 옛 주 단위 상품표(1·2·4·8주)를 지웠다 — 설정(config/pricing)을 못 읽으면 그 표로 엉뚱한 값을 팔 수 있었다.
 *   설정이 없으면 빈 목록 → renderPlanCards 가 「이용권을 불러오지 못했어요」+다시 시도를 보이고 결제 단추는 숨긴다. */
function plansFor(cert){ if(_pricingCfg){ var tp=_tierPlans(_certTier(cert)); if(tp) return tp; } return []; }
function planLabelOf(days){ const s=plansFor(activeCertId()).find(x=>x.d===days); return s?s.name:(days+'일 이용권'); }
function renderPlanCards(cert){
  const set=plansFor(cert), box=document.querySelector('.plan-cards'); if(!box) return;
  const pp=document.getElementById('planPopup');
  if(!set.length){   // 설정을 못 읽음 — 결제 단추·할인코드는 숨긴다(style.css #planPopup.load-err)
    if(pp) pp.classList.add('load-err');
    box.classList.add('plan-cards-err');
    box.innerHTML='<div class="plan-load-err" role="alert"><div class="plan-load-err-t">이용권을 불러오지 못했어요.</div><div class="plan-load-err-s">다시 열어 주세요.</div><button type="button" class="btn-payment plan-load-retry" onclick="_planRetry(this)">다시 시도</button></div>';
    return;
  }
  if(pp) pp.classList.remove('load-err');
  box.classList.remove('plan-cards-err');
  /* [2026-11-15 크리스 「이용권 구매 이렇게 한 줄로 지금처럼 가는 게 좋다 · 웹을 이렇게 바꾸라고 해」] 아이폰 앱 이용권 화면처럼 한 줄 목록 —
     왼쪽 「3개월」+초록 「16% 할인」(가장 짧은 상품의 하루값 대비), 오른쪽 가격. 칸 모양은 style.css .plan-cards */
  const base=set[0], perMon=base?base.p/Math.max(1,Math.round(base.d/30)):0;
  box.innerHTML=set.map((pl,i)=>{
    const mon=Math.max(1,Math.round(pl.d/30)), nm=(pl.d>=28?(mon+'개월'):(pl.d+'일'));
    const off=(i>0&&perMon)?Math.round((1-pl.p/(perMon*mon))*100):0;
    return '<div class="plan-card" id="plan'+pl.d+'" onclick="selectPlan('+pl.d+','+pl.p+')">'
      +'<div class="plan-card-top"><span class="plan-card-name">'+nm+(off>0?' <span class="plan-card-off">'+off+'% 할인</span>':'')+'</span>'
      +'<span class="plan-card-price">'+pl.p.toLocaleString()+'원</span></div></div>';
  }).join('');
  const mid=set.find(x=>Math.round(x.d/30)===3)||set.find(x=>x.sel)||set[1]||set[0]; selectPlan(mid.d, mid.p);   // 기본 선택 = 3개월(크리스 11-16), 없으면 sel 지정 또는 가운데
}
async function _planRetry(btn){   // 다시 시도 — 설정을 다시 읽고 다시 그린다
  if(btn){ btn.disabled=true; btn.textContent='불러오는 중…'; }
  try{
    var c=(typeof _fsRestDoc==='function') ? await _fsRestDoc('config/pricing') : null;
    if(!(c && c.tiers) && typeof db!=='undefined' && db){ var s=await db.collection('config').doc('pricing').get(); if(s.exists) c=s.data(); }
    if(c && c.tiers) _pricingCfg=c;
  }catch(e){ console.warn('가격 설정 다시 읽기 실패', e); }
  renderPlanCards(activeCertId()); recalcPay();
}
function selectPlan(days, price) {
  selectedPlanDays = days;
  selectedPlanPrice = price;
  document.querySelectorAll('.plan-card').forEach(c=>c.classList.remove('selected'));
  document.getElementById('plan'+days).classList.add('selected');
  recalcPay();
}
let mileApplyOn = false;
function renderMileUse(){
  const box=document.getElementById('mileUseBox'); if(!box) return;
  const bal=mileageBalance(myMileageLots);
  if(bal<=0){ box.innerHTML=''; mileApplyOn=false; return; }
  box.innerHTML='<label class="mile-use"><input type="checkbox" id="mileChk" '+(mileApplyOn?'checked':'')+' onchange="onMileToggle()"> <img src="icons/medal.png" alt="" class="ic-img ic-in"> 보유 포인트 <b>'+bal.toLocaleString()+'P</b> 사용</label>';
}
function onMileToggle(){ const c=document.getElementById('mileChk'); mileApplyOn=!!(c&&c.checked); recalcPay(); }
/* [2026-10-12] 포인트 한도가 없어졌다(전액 가능). 카드로 낼 돈이 남으면 토스 최소 100원 이상이어야 해서
 * 1~99원이 남는 값은 100원이 남게 줄인다 — 서버 pricing.quote 와 같은 셈. */
function _pointsFor(price){
  const bal=mileageBalance(myMileageLots);
  let applied=mileApplyOn?Math.min(bal,price):0;
  if(price-applied>0 && price-applied<100) applied=Math.max(0,price-100);
  return applied;
}
function recalcPay(){
  const card=document.getElementById('btnCardPay');
  const price0=selectedPlanPrice||0, applied0=_pointsFor(price0), payable0=price0-applied0;
  if(card && !card.disabled){
    card.innerHTML = '<img src="icons/card.png" alt="" class="ic-img ic-in"> 결제하기';
    var detail=document.getElementById('payAmountDetail');
    if(detail) detail.textContent='낼 금액 '+payable0.toLocaleString()+'원'+(applied0>0?' · 포인트 '+applied0.toLocaleString()+'P 사용':'');
  }
}

function consumeMileage(lots, amount){
  const now=Date.now();
  const active=lots.filter(l=>l && !l.used && (l.a>0) && (!l.exp||l.exp>now))
    .sort((a,b)=>(a.exp||9e15)-(b.exp||9e15));   // 빨리 만료되는 것부터
  let need=amount;
  for(const l of active){ if(need<=0) break; const take=Math.min(l.a, need); l.a-=take; need-=take; if(l.a<=0) l.used=true; }
  return lots.filter(l=>l && !l.used && (l.a>0));   // 소진된 lot 제거
}
/* ===== 카드 결제(토스페이먼츠) =========================================
 * [2026-09-17] 토스 심사가 「결제창 연동 상태」를 보기 때문에 카드 결제 길을 연다.
 *   흐름: initializeMember(가입 초기화) → createPaymentOrder(주문·금액은 서버가 정함)
 *        → 토스 결제창 → 성공하면 /pay-result.html 로 돌아와 confirmTossPayment.
 * ⚠ 금액을 클라이언트가 정하지 않는다. 서버가 config/pricing 으로 계산한 payableAmount 로만 띄운다.
 * ⚠ 지금은 서버가 결제 시험 명단(PAY_TESTERS)·관리자에게만 주문을 내준다. 나머지는 「준비 중」으로 막힌다.
 *   심사가 끝나고 실제로 열 때 PAY_OPEN=true 로 바꾸는 것은 사장님 결정이다. */
/* ★★ [2026-10-12] 일구미 상점(MID q_certlagi5t) 라이브 공개 키. 시크릿은 서버 비밀값에만 있다.
 *   ⚠ 토스는 클라이언트 키와 시크릿 키를 **쌍으로** 본다. 한쪽만 바꾸면 결제창은 떠도
 *     승인(confirm)에서 「인증되지 않은 키」로 막힌다. 서버 PAY_ENV 와 이 줄은 같이 움직인다.
 *   ★★ **상점이 둘이라 헷갈린 자리다**(2026-10-11 밤 내내 헛돌았다).
 *       일구미(서트랩)      dashboard 1817435 · MID q_certlagi5t · 계약완료 9/22
 *       개발 연동 체험 상점  developers 1817465 ← ★ 여기 키를 쓰면 전부 거절된다
 *   ★★ **키는 쌍이 둘이다. 섞으면 토스가 401 UNAUTHORIZED_KEY 로 거절한다**(2026-10-12 실측).
 *       gck ↔ gsk   「주문서형·결제창형 연동 키」  ← ★ 이 쌍을 쓴다
 *       ck  ↔ sk    「API 개별 연동 키」
 *   ★ ck+sk 쌍으로도 맞춰 봤지만 **401 로 거절됐다.** 이 상점은 결제창형(g) 쌍이라야 한다 —
 *     9/17 에 test_gsk_ 로 v1 /payments/confirm 이 통한 기록과 맞는다.
 *   서버 시크릿 접두어는 `processPaymentEvents` 로그의 `[키] 접두어=…` 로 확인한다.
 *   되돌릴 값(테스트) : test_ck_ORzdMaqN3wqnYz2LLpBNr5AkYXQG */
var TOSS_CLIENT_KEY = 'live_gck_Z1aOwX7K8mX5BnyomaXjryQxzvNP';
function _newRequestId(){
  try{
    var a=new Uint8Array(16); crypto.getRandomValues(a);
    return Array.from(a).map(function(x){ return x.toString(16).padStart(2,'0'); }).join('');
  }catch(_){ return 'r'+Date.now()+Math.random().toString(36).slice(2,10); }
}
/* ===== 구글 플레이 결제(앱 TWA) — 2026-10-14 크리스 「앱스토어 결제 가잖아 · 일구미처럼」 =====
 * 앱 안 디지털 상품은 Play 결제만(Play 결제 정책). 웹 브라우저는 토스 그대로.
 * 흐름: PaymentRequest(https://play.google.com/billing · sku) → 구매 토큰 → 서버 confirmPlayPurchase 가 Play API 로 확인·지급·consume.
 * 상품 ID cl_<등급>_m<개월> — 등급은 config/pricing.certTier(서버가 시험 등급과 같은지 다시 본다). 값은 Play Console(웹과 같게).
 * 포인트·할인코드는 Play 결제에 못 쓴다. 결제는 됐는데 서버가 못 받았으면(앱이 닫힘 등) 다음에 이용권 창을 열 때 이어서 켠다. */
var PLAY_BILLING='https://play.google.com/billing';
/* ★ [2026-10-15] getDigitalGoodsService 는 크롬(홈 화면 바로가기 등)에도 있어, 그것만 보고 Play 결제 단추를 띄웠더니
 *   「only supported in Trusted Web Activity」로 실패했다(크리스 폰). Play 결제는 **플레이스토어 앱(TWA)으로 열렸을 때만** —
 *   앱이 넘겨 주는 referrer android-app://kr.certlab.app 를 세션에 적어 둔 clInApp() 로 가른다. */
function _playReady(){ return (typeof clInApp==='function' && clInApp()) && ('getDigitalGoodsService' in window) && ('PaymentRequest' in window); }
function _playMode(on){
  ['#btnCardPay','#mileUseBox','.plan-more','.discount-row','.pay-ref-line','.payment-note'].forEach(function(sel){
    document.querySelectorAll(sel).forEach(function(el){ el.style.display = on ? 'none' : ''; }); });
  var b=document.getElementById('btnPlayPay'); if(b) b.style.display = on ? '' : 'none';
  if(on) _playRestore();
}
function _playSku(cert, days){ var m={30:1,90:3,180:6,365:12}[days]; return m ? ('cl_'+_certTier(cert)+'_m'+m) : null; }
function _playPendSave(o){ try{ localStorage.setItem('clPlayPend', JSON.stringify(o)); }catch(_){} }
function _playPendClear(){ try{ localStorage.removeItem('clPlayPend'); }catch(_){} }
async function _playConfirm(examId, sku, token){
  var r=await fbFunctions.httpsCallable('confirmPlayPurchase')({ examId:examId, sku:sku, purchaseToken:token });
  _playPendClear();
  return (r&&r.data)||{};
}
async function _playRestore(){
  if(!currentUser || !fbFunctions) return;
  var p=null; try{ p=JSON.parse(localStorage.getItem('clPlayPend')||'null'); }catch(_){}
  if(!p || !p.token) return;
  try{ var d=await _playConfirm(p.examId, p.sku, p.token); if(d.status==='PAID'){ await clNotice('앞서 결제하신 '+certFull(p.examId)+' 이용권을 켰어요.'); location.reload(); } }
  catch(e){ console.warn('플레이 결제 이어 켜기 안 됨:', e && e.message); }
}
async function startPlayPayment(){
  if(!currentUser){ showLoginPopup(); return; }
  if(!_playReady()){ alert('앱을 업데이트하면 결제할 수 있어요. Play 스토어에서 CertLab 을 업데이트해 주세요.'); return; }
  var cert=activeCertId(), sku=_playSku(cert, selectedPlanDays);
  if(!sku){ alert('이용권을 먼저 선택해주세요.'); return; }
  var btn=document.getElementById('btnPlayPay'); if(btn) btn.disabled=true;
  try{
    await fbFunctions.httpsCallable('initializeMember')({ requestId:_newRequestId(), signupCert:cert });
    var req=new PaymentRequest([{ supportedMethods:PLAY_BILLING, data:{ sku:sku } }],
      { total:{ label:'합계', amount:{ currency:'KRW', value:'0' } } });   // 값은 Play 가 정한다
    var res=await req.show();
    var token=res.details && res.details.purchaseToken;
    _playPendSave({ examId:cert, sku:sku, token:token, at:Date.now() });   // 서버 확인 전에 적어 둔다 — 앱이 닫혀도 이어서 켠다
    try{
      var d=await _playConfirm(cert, sku, token);
      await res.complete('success');
      await clNotice(certFull(cert)+' '+planLabelOf(selectedPlanDays)+'이 켜졌어요.');
      location.reload();
    }catch(e){ await res.complete('fail'); throw e; }
  }catch(e){
    var em=(e&&e.message)||'';
    if(/Trusted Web Activity|not supported/i.test(em)) alert('이 화면에서는 Google Play 결제를 쓸 수 없어요.\nPlay 스토어에서 설치한 CertLab 앱으로 열어 주세요.');
    else if(!(e && e.name==='AbortError')) alert('결제를 마치지 못했어요.\n'+em+'\n결제가 됐다면 다음에 이용권 창을 열 때 이어서 켜 드려요.');
  }finally{ if(btn) btn.disabled=false; }
}
async function startCardPayment(){
  if(typeof pwaStandalone==='function' && pwaStandalone()) return;   // [2026-10-14] 앱(TWA)에서는 토스 결제를 띄우지 않는다 — 플레이 정책
  if(!currentUser){ showLoginPopup(); return; }
  if(!firebaseReady || !fbFunctions){ alert('지금은 결제를 열 수 없어요. 잠시 후 다시 시도해 주세요.'); return; }
  if(typeof TossPayments!=='function'){   // [2026-10-29] 토스 결제 코드는 결제할 때 받는다(첫 화면에서 안 받음) — 받고 나서 확인
    if(!document.getElementById('tossJs')){ var _tj=document.createElement('script'); _tj.id='tossJs'; _tj.src='https://js.tosspayments.com/v1/payment'; document.head.appendChild(_tj); }
    for(var _tw=0; _tw<100 && typeof TossPayments!=='function'; _tw++) await new Promise(function(r){ setTimeout(r,100); });
  }
  if(typeof TossPayments!=='function'){ alert('결제창을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.'); return; }
  /* ★★ [2026-10-12] 고른 값이 **지금 파는 표에 없으면** 표의 기본값으로 맞춘다.
   *   `selectedPlanDays` 의 초기값이 56(옛 주 단위)인데, 이용권 팝업을 한 번도 안 열면
   *   renderPlanCards() 가 안 돌아 그 56 이 그대로 서버에 간다 → 「없는 이용권입니다」로
   *   거절되고 결제창까지 못 간다. 2026-10-11 밤에 이것으로 여러 번 헛돌았다.
   *   ⚠ selectPlan() 은 쓰지 않는다 — 팝업이 닫혀 있으면 `#plan<일수>` 가 없어 터진다. */
  var _ps = (typeof plansFor === 'function') ? (plansFor(activeCertId()) || []) : [];
  if(!_ps.length){ alert('이용권을 불러오지 못했어요. 이용권 창을 다시 열어 주세요.'); return; }   // 설정 없음(2026-11-17) — 옛 값 56 이 서버로 가지 않게
  if(!_ps.some(function(p){ return p.d === selectedPlanDays; })){
    var _m = _ps.filter(function(x){ return Math.round(x.d/30)===3; })[0] || _ps.filter(function(x){ return x.sel; })[0] || _ps[1] || _ps[0];   // 3개월 먼저(크리스 11-16)
    selectedPlanDays = _m.d; selectedPlanPrice = _m.p;
  }
  if(!selectedPlanDays){ alert('이용권을 먼저 선택해주세요.'); return; }
  var btn=document.getElementById('btnCardPay');
  if(btn){ btn.disabled=true; btn.textContent='결제창 여는 중…'; }
  var cert=activeCertId();
  try{
    // 1) 가입 초기화 — 주문 서버가 memberStates 문서를 먼저 요구한다.
    //    이미 초기화된 회원이 다시 불러도 서버가 오류 없이 {created:false} 를 돌려준다(members.js 120~125행).
    //    그래서 오류를 삼키지 않는다 — 여기서 나는 오류는 진짜 오류다.
    await fbFunctions.httpsCallable('initializeMember')({ requestId:_newRequestId(), signupCert:cert });
    // 2) 주문 만들기 — 금액은 보내지 않는다(서버가 정한다)
    var r=await fbFunctions.httpsCallable('createPaymentOrder')({
      requestId:_newRequestId(), examId:cert, planDays:selectedPlanDays, pointsToUse:_pointsFor(selectedPlanPrice||0)
    });
    var o=(r&&r.data)||{};
    // [2026-10-12] 포인트로 전액 — 서버가 결제창 없이 바로 켰다
    if(o.orderId && o.status==='PAID' && o.fulfillmentStatus==='APPLIED' && !(o.payableAmount>0)){
      await clNotice('포인트로 결제했어요. '+certFull(cert)+' '+planLabelOf(selectedPlanDays)+'이 바로 켜졌어요.');
      location.reload(); return;
    }
    if(!o.orderId || !(o.payableAmount>0)) throw new Error('주문을 만들지 못했어요.');
    // 3) 결제창 — 돌아올 곳은 우리 쪽 pay-result.html
    var back=location.origin+'/pay-result.html';
    if(typeof TossPayments==='undefined' && !document.getElementById('tossJs')){ var _tj=document.createElement('script'); _tj.id='tossJs'; _tj.src='https://js.tosspayments.com/v1/payment'; document.head.appendChild(_tj); }   // 결제할 때 받는다(2026-10-29)
    if(typeof TossPayments==='undefined'){ await new Promise(function(res,rej){ var t=0, iv=setInterval(function(){ if(typeof TossPayments!=='undefined'){ clearInterval(iv); res(); } else if(++t>100){ clearInterval(iv); rej(new Error('결제 모듈을 못 불러왔어요. 잠시 뒤 다시 눌러 주세요.')); } },100); }); }   /* 2026-10-22 토스 스크립트를 async 로 미뤄서 — 다 받기 전에 눌렀으면 10초까지 기다린다 */
    await TossPayments(TOSS_CLIENT_KEY).requestPayment('카드', {
      amount:o.payableAmount,
      orderId:o.orderId,
      orderName:certFull(cert)+' '+planLabelOf(selectedPlanDays),
      customerEmail:currentUser.email||undefined,
      successUrl:back,
      failUrl:back
    });
  }catch(e){
    var m=(e&&e.message)||'';
    if(/취소|USER_CANCEL/i.test(m)||(e&&e.code==='USER_CANCEL')) { /* 이용자가 닫은 것 — 조용히 */ }
    else if(/준비 중/.test(m)) alert('카드 결제를 잠시 쓸 수 없어요. 조금 뒤 다시 시도해 주세요.\n계속 안 되면 certlab.team@gmail.com 으로 알려 주세요.');   // 계좌이체는 없앴다(10-12)
    else if(/보유 포인트가 부족/.test(m) && mileApplyOn) alert('조금 전에 연 결제창이 포인트를 잡아 두고 있어요(30분 뒤 풀려요).\n지금 바로 결제하려면 「보유 포인트 사용」을 끄고 다시 눌러 주세요.');
    else alert('결제를 시작하지 못했어요.\n' + m);
  }finally{
    if(btn){ btn.disabled=false; btn.innerHTML='<img src="icons/card.png" alt="" class="ic-img ic-in"> 결제하기'; recalcPay(); }
  }
}

// ===== AI 심층첨삭(주관식 별도 애드온) =====
// onCall 호출: 서버가 로그인·이용권·일일한도 확인 후 Claude(Sonnet) 채점 → {score,perNode,feedback,pt}
async function callGradeSubjective(payload){
  if(!fbFunctions){ var e=new Error('AI 채점 서버에 연결할 수 없어요.'); e.code='unavailable'; throw e; }
  var fn = fbFunctions.httpsCallable('gradeSubjective');
  var res = await fn(payload||{});
  return res.data;   // { score, perNode:[{h,level,comment}], feedback, pt }
}
// 첨삭·해설은 지갑이 분리 → 각 1건당 각자 지갑에서 1회 차감
function _aiCost(){ return 1; }
// ===== AI 개념설명(객관식 해설 심화 · 같은 크레딧 지갑) =====
async function callExplainConcept(payload){
  if(!fbFunctions){ var e=new Error('AI 서버에 연결할 수 없어요.'); e.code='unavailable'; throw e; }
  var fn = fbFunctions.httpsCallable('explainConcept');
  var res = await fn(payload||{});
  return res.data;   // { text, creditsLeft }
}
window._aiExpReg = {};   // qid → { subject, question, whole, cards:[{t,text}] }
function aiExpRegister(qid, data){ if(qid) window._aiExpReg[String(qid)]=data; }
function _aiEsc(s){ return String(s==null?'':s).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c];}); }
function _aiMd(md){ var t=_aiEsc(md);
  t=t.replace(/^\s*#{1,6}\s*(.+)$/gm,'<b>$1</b>');
  t=t.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  t=t.replace(/^\s*[-*]\s+(.+)$/gm,'• $1');
  t=t.replace(/\n{2,}/g,'<br><br>').replace(/\n/g,'<br>');
  return t; }
async function _aiRunExplain(payload, boxId, btn){
  if(!currentUser){ if(typeof showLoginPopup==='function') showLoginPopup(); return; }
  if(explainBal() < 1){ openAiBuy('explain'); return; }
  var box=document.getElementById(boxId);
  if(box){ box.style.display='block'; box.innerHTML='<div class="ai-exp-load">🤖 AI가 자세히 설명 중…</div>'; }
  if(btn) btn.disabled=true;
  try{
    var out=await callExplainConcept(payload);
    if(out&&typeof out.creditsLeft==='number') _setWallet('explain', out.creditsLeft, out.lotsLeft);
    if(box) box.innerHTML='<div class="ai-exp-hd">🤖 AI 설명 <span class="ai-exp-left">해설 남은 '+explainBal().toLocaleString()+'회</span></div><div class="ai-exp-body">'+_aiMd(out&&out.text||'')+'</div>';
  }catch(err){ var e=String((err&&err.code)||'')+' '+String((err&&err.message)||'');
    if(/permission-denied|충전/.test(e)){ if(box) box.style.display='none'; openAiBuy('explain'); }
    else if(/unauthenticated|로그인/.test(e)){ if(box) box.style.display='none'; if(typeof showLoginPopup==='function') showLoginPopup(); }
    else if(box) box.innerHTML='<div class="ai-exp-load">설명을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</div>';
  } finally{ if(btn) btn.disabled=false; }
}
// 맨 아래 자유질문 위젯(객관식·주관식 공용 형식)
function _aiAskWidget(qid){
  if(typeof AI_OFF!=='undefined' && AI_OFF) return '';   // AI 결제 막힌 동안 객관식 '더 물어보기'도 숨김
  return '<div class="ai-ask-wrap">'
    +'<div class="ai-ask-hd">🤖 AI에게 더 물어보기</div>'
    +'<div class="ai-ask-guide">더 알고 싶은 게 있으면 여기 적으세요. 위 <b>📋복사</b>를 누르면 그 항목이 여기로 들어와요. 문제 전체가 궁금하면 아래 <b>＋문제전체</b>를 누르거나 직접 <b>문제전체</b>라고 적으면 돼요.</div>'
    +'<div class="ai-chip-row"><button type="button" class="ai-chip" onclick="aiAskInsertWhole(\''+qid+'\')">＋ 문제전체</button></div>'
    +'<textarea class="ai-ask" id="aiask_'+qid+'" placeholder="예: 이 부분이 왜 그런지 더 자세히 설명해줘"></textarea>'
    +'<button class="ai-exp-btn ai-exp-whole" id="aiaskbtn_'+qid+'" onclick="aiAskSubmit(\''+qid+'\')">🤖 AI에게 질문 <span class="ai-exp-cost">'+_aiCost('explain')+'회</span></button>'
    +'<div class="ai-exp-box" id="aiexp_'+qid+'_ask" style="display:none"></div>'
    +'</div>';
}
function aiAskInsert(qid, i){ var r=window._aiExpReg[String(qid)]; if(!r) return; var c=(r.cards||[])[i]; if(!c) return;
  var ta=document.getElementById('aiask_'+qid); if(!ta) return;
  ta.value=(ta.value?ta.value.replace(/\s+$/,'')+'\n':'')+c.text+'\n'; ta.focus();
  try{ ta.scrollIntoView({block:'center',behavior:'smooth'}); }catch(_){}
}
function aiAskInsertWhole(qid){ var ta=document.getElementById('aiask_'+qid); if(!ta) return;
  if(!/문제전체/.test(ta.value)) ta.value=(ta.value?ta.value.replace(/\s+$/,'')+'\n':'')+'문제전체'; ta.focus();
}
function aiAskSubmit(qid){ var r=window._aiExpReg[String(qid)]||{}; var ta=document.getElementById('aiask_'+qid); var t=(ta&&ta.value||'').trim();
  if(!t){ alert('물어볼 내용을 적어주세요. (위 📋복사로 항목을 넣거나 직접 입력)'); return; }
  var whole=/문제전체/.test(t);
  _aiRunExplain({ subject:r.subject, question:r.question, ask:t, context:(r.whole||''), mode:(whole?'all':'ask') }, 'aiexp_'+qid+'_ask', document.getElementById('aiaskbtn_'+qid));
}

// AI 충전 팩(첨삭·해설 분리) — config/pricing.aiCredits = { grade:[{n,p}...], explain:[{n,p}...] }
var AICREDIT_DEFAULT={ grade:[{n:10,p:29000},{n:30,p:79000},{n:50,p:120000},{n:100,p:220000}], explain:[{n:50,p:900},{n:100,p:1700},{n:300,p:4900},{n:500,p:7900}] };
function _aiPacks(kind){ var c=(_pricingCfg&&_pricingCfg.aiCredits&&_pricingCfg.aiCredits[kind]); var a=Array.isArray(c)?c:AICREDIT_DEFAULT[kind]; a=a.filter(function(x){return x&&+x.n>0;}); return a.length?a:AICREDIT_DEFAULT[kind]; }
var _aiBuyKind='grade', _aiBuyIdx=0;
function openAiBuy(kind){
  /* [2026-12-24 크리스 「ai기능은 안써 숨겨」「입금받는 형태도 안해」] AI 충전(계좌 입금) 창은 어디서도 열지 않는다 */
  if(typeof AI_OFF!=='undefined'&&AI_OFF) return;
  if(!currentUser){ if(typeof showLoginPopup==='function') showLoginPopup(); return; }
  _aiBuyKind=(kind==='explain'?'explain':'grade'); _aiBuyIdx=0;
  var isG=_aiBuyKind==='grade', packs=_aiPacks(_aiBuyKind);
  var ti=document.getElementById('aiBuyTitle'); if(ti) ti.textContent=isG?'✍️ AI 첨삭 충전':'💡 AI 개념설명 충전';
  var sub=document.getElementById('aiBuySub'); if(sub) sub.innerHTML=(isG?'주관식 답안을 채점위원 수준으로 첨삭받는 이용권이에요.':'객관식 해설을 AI가 더 자세히 설명해주는 이용권이에요.')+'<br><span style="display:inline-block;margin-top:4px;background:#F5F3FF;color:#6D28D9;font-weight:700;font-size:12px;padding:2px 8px;border-radius:8px">⚠️ 회원권과 별개 · 첨삭/해설 충전은 서로 따로예요</span>';
  var bal=document.getElementById('aiBuyBal'); if(bal){
    var _b=(isG?gradeBal():explainBal()), _exp=(isG?gradeExpiry():explainExpiry());
    bal.innerHTML='현재 '+(isG?'첨삭':'해설')+' 잔액: <b>'+_b.toLocaleString()+'회</b>'
      +(_exp?(' <span style="color:#9A8AB8;font-weight:600">· 가장 빨리 만료 '+new Date(_exp).toLocaleDateString('ko-KR')+'</span>'):'');
  }
  var wrap=document.getElementById('aiBuyPacks'); if(wrap){ wrap.innerHTML=packs.map(function(p,i){ var n=+p.n, pr=+p.p||0, per=n?Math.round(pr/n):0;
    return '<label style="display:flex;align-items:center;gap:10px;border:1.5px solid '+(i===_aiBuyIdx?'#6D28D9':'#E8E8E8')+';background:'+(i===_aiBuyIdx?'#FAF7FF':'#fff')+';border-radius:12px;padding:10px 12px;cursor:pointer" onclick="_aiPickPack('+i+')">'
      +'<input type="radio" name="aiPack" '+(i===_aiBuyIdx?'checked':'')+' style="accent-color:#6D28D9">'
      +'<span style="flex:1;text-align:left"><b style="font-size:14px">'+n+'회</b> <span style="font-size:12px;color:#9A8AB8">회당 '+per.toLocaleString()+'원</span></span>'
      +'<b style="font-size:14px;color:#6D28D9">'+pr.toLocaleString()+'원</b></label>';
  }).join(''); }
  var nm=document.getElementById('aiBuyName'); if(nm) nm.value=(currentUser&&currentUser.displayName)||'';
  var ov=document.getElementById('aiBuyOv'); if(ov && !(typeof CL_IOS_APP!=='undefined' && CL_IOS_APP)) ov.classList.remove('hidden');
}
function _aiPickPack(i){ _aiBuyIdx=i; openAiBuy(_aiBuyKind); }
function closeAiGradeBuy(){ var ov=document.getElementById('aiBuyOv'); if(ov) ov.classList.add('hidden'); }
async function submitAiBuy(){
  if(!currentUser){ closeAiGradeBuy(); return; }
  var packs=_aiPacks(_aiBuyKind); var pk=packs[_aiBuyIdx]||packs[0]||{n:0,p:0};
  var packN=+pk.n||0, price=+pk.p||0, kind=_aiBuyKind;
  var depositorName=(document.getElementById('aiBuyName').value||'').trim();
  if(!depositorName){ alert('입금자 이름을 입력해 주세요.'); return; }
  var btn=document.getElementById('aiBuyBtn'); if(btn){ btn.disabled=true; btn.textContent='처리 중…'; }
  try{
    if(!fbFunctions) throw new Error('서버에 연결할 수 없어요.');
    var res=await fbFunctions.httpsCallable('buyAiCredits')({ kind:kind, packIndex:_aiBuyIdx, depositorName:depositorName });
    var out=res.data||{};
    var gotN=out.granted||packN, gotP=(out.price!=null?out.price:price);
    var lb=(kind==='grade'?'AI 첨삭':'AI 개념설명')+' '+gotN+'회 충전 신청';
    try{ clTrack('InitiateCheckout', { value:gotP, currency:'KRW', content_name:lb, content_category:'aigrade_'+kind, content_type:'product', contents:[{id:'aigrade_'+kind+'_'+gotN, quantity:1}], num_items:1 }); }catch(_){}
    closeAiGradeBuy();
    // 즉시 지급이 아니라 1시간 뒤 일괄 승인 → 잔액은 승인 후 반영
    showPaySuccess({ certName: lb, planLabel:'관리자 입금 확인 후 승인 → 잔액 반영', expireAt: null, payable: gotP, depositorName: depositorName, sub:'충전 신청이 접수됐어요. 관리자가 입금을 확인한 뒤 승인하면 잔액에 반영됩니다.' });
  }catch(e){ var m=(e&&e.message)||String(e); alert('충전 실패: '+m); }
  finally{ if(btn){ btn.disabled=false; btn.textContent='충전 신청'; } }
}
// 주관식 시험 마운트(재사용 — 진입 시·구매 후 리마운트)
// ===== 주관식 무료 한도 게이트 (A안) — 비로그인 1 / 로그인무료 3 / 유료 무제한 · 문제단위 · 재열람 무료 =====
function _subjDayKey(cert){
  var d=new Date(Date.now()+9*3600*1000).toISOString().slice(0,10);   // KST
  var who=(typeof auth!=='undefined'&&auth&&auth.currentUser)?('u_'+auth.currentUser.uid):'guest';
  return 'subjOpen:'+who+':'+cert+':'+d;
}
function _subjOpenedSet(cert){
  try{ return new Set(JSON.parse(localStorage.getItem(_subjDayKey(cert))||'[]')); }catch(e){ return new Set(); }
}
function _subjMarkOpened(cert,qid){
  if(!qid) return;
  try{ var s=_subjOpenedSet(cert); s.add(qid); localStorage.setItem(_subjDayKey(cert), JSON.stringify([].slice.call(s))); }catch(e){}
}
/*
 * 주관식도 객관식과 같은 하루 한도를 쓴다.
 *
 * 게스트 1개·회원 2개로 따로 놀고 있었다. 그러면 '하루 5문제' 라고 안내해 놓고
 * 실제로는 1개에서 막히는 일이 생긴다 - 말과 화면이 다르면 속았다고 느낀다.
 * config/pricing 에 subjGuestDaily·subjUserDaily 를 따로 넣으면 그 값이 이긴다.
 */
function _subjGuestLimit(){ return (typeof _pricingCfg!=='undefined'&&_pricingCfg&&+_pricingCfg.subjGuestDaily)||_guestDaily(); }
function _subjFreeLimit(){ return (typeof _pricingCfg!=='undefined'&&_pricingCfg&&+_pricingCfg.subjUserDaily)||_userDaily(); }
function canAccessSubjective(cert, qid){
  cert = cert || (typeof activeCertId==='function'?activeCertId():cert);
  var e=(userEnt&&userEnt[cert])||{plan:'GUEST'};
  var plan=e.plan;
  if(plan==='ACTIVE') return true;                     // 유료 = 무제한
  var opened=_subjOpenedSet(cert);
  if(qid && opened.has(qid)) return true;              // 재열람 무료
  if(plan==='GUEST'){
    if(opened.size >= _subjGuestLimit()){ showLoginPopup('guest_limit'); return false; }
    return true;
  }
  if(plan==='EXPIRED'){ showPlanPopup(); return false; }
  if(opened.size >= _subjFreeLimit()){ showPlanPopup(); return false; }
  return true;
}
function mountSubjExam(id){
  if(!window.CLSubj || !SUBJ_EXAMS[id]) return;
  CLSubj.mount(document.getElementById('subjMount'), SUBJ_EXAMS[id], {
    mountId:'subjMount',
    canOpen:function(qid){ var ok=canAccessSubjective(id, qid); if(ok) _subjMarkOpened(id, qid); return ok; },
    aiSell:(!AI_OFF && SUBJ_EXAMS[id].aiSell!==false),
    aiCost:1, explainCost:1,
    creditBalance:function(){ return gradeBal(); },
    explainBalance:function(){ return explainBal(); },
    hasEntitlement:function(){ return gradeBal() >= 1; },
    gradeAi:function(payload){ return callGradeSubjective(payload).then(function(out){ if(out&&typeof out.creditsLeft==='number') _setWallet('grade', out.creditsLeft, out.lotsLeft); return out; }); },
    explainAi:(AI_OFF? null : function(payload){ return callExplainConcept(payload).then(function(out){ if(out&&typeof out.creditsLeft==='number') _setWallet('explain', out.creditsLeft, out.lotsLeft); return out; }); }),
    buyAi:function(){ openAiBuy('grade'); },
    buyExplain:function(){ openAiBuy('explain'); },
    needLogin:function(){ if(typeof showLoginPopup==='function') showLoginPopup(); },
    onGraded:function(rec){ saveGradeLog(id, rec); },
    onRate:function(qid,n,r){ try{ if(typeof srRateK==='function') srRateK(id, qid, r, false, false); }catch(_){} }
  });
  renderSubjHeader(id);
}
// 주관식 화면 상단: 크레딧 잔액 + 첨삭 기록 버튼
var _subjHeaderCert=null;
function renderSubjHeader(cert){ _subjHeaderCert=cert; var el=document.getElementById('subjHeader'); if(!el) return;
  /* [2026-12-24 크리스 「ai기능은 안써 숨겨」「어디든 안나오게」] 첨삭·해설 충전·기록 머리줄을 통째로 숨긴다 */
  if(typeof AI_OFF!=='undefined'&&AI_OFF){ el.innerHTML=''; return; }
  el.innerHTML='<div class="subj-hdrbar">'
    +((typeof AI_OFF!=='undefined'&&AI_OFF)?'':'<span class="subj-bal">🤖 첨삭 <b id="subjBalG">'+gradeBal().toLocaleString()+'</b>회 · 해설 <b id="subjBalE">'+explainBal().toLocaleString()+'</b>회</span>')
    +'<span style="flex:1"></span>'
    +'<button class="subj-hbtn" onclick="openAiBuy(\'grade\')">＋첨삭</button>'
    +'<button class="subj-hbtn" onclick="openAiBuy(\'explain\')">＋해설</button>'
    +'<button class="subj-hbtn primary" onclick="openGradeLogs(\''+cert+'\')">📋 기록</button>'
    +'</div>'; }
function _refreshAiCreditUI(){ var g=document.getElementById('subjBalG'); if(g) g.textContent=gradeBal().toLocaleString(); var e=document.getElementById('subjBalE'); if(e) e.textContent=explainBal().toLocaleString(); }
async function saveGradeLog(cert, rec){ if(!currentUser||!db||!rec) return;
  try{ await db.collection('users').doc(currentUser.uid).collection('gradeLogs').add({
    cert:cert, qid:rec.qid||'', question:rec.question||'', answer:rec.answer||'',
    score:(rec.score!=null?rec.score:null), pt:(rec.pt!=null?rec.pt:null),
    perNode:Array.isArray(rec.perNode)?rec.perNode:[], feedback:rec.feedback||'',
    createdAt: firebase.firestore.FieldValue.serverTimestamp() }); }catch(e){ console.warn('gradeLog save', e); }
}
async function openGradeLogs(cert){ if(!currentUser){ if(typeof showLoginPopup==='function') showLoginPopup(); return; }
  var ov=document.getElementById('gradeLogOv'), body=document.getElementById('gradeLogBody'); if(!ov||!body) return;
  ov.classList.remove('hidden'); body.innerHTML='<div style="text-align:center;color:#8A7D6E;padding:20px">불러오는 중…</div>';
  try{
    var snap=await db.collection('users').doc(currentUser.uid).collection('gradeLogs').where('cert','==',cert).get();
    var logs=snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
    logs.sort(function(a,b){ var ta=a.createdAt&&a.createdAt.seconds||0, tb=b.createdAt&&b.createdAt.seconds||0; return tb-ta; });
    if(!logs.length){ body.innerHTML='<div style="text-align:center;color:#8A7D6E;padding:24px">아직 채점 기록이 없어요.<br>답안을 쓰고 AI 심층채점을 받아보세요.</div>'; return; }
    window._gradeLogsCache=logs;
    body.innerHTML=logs.map(function(l,i){ var pct=(l.pt?Math.round((l.score/l.pt)*100):0); var col=pct>=70?'#0F6E56':pct>=40?'#B7791F':'#C0322F';
      var dt=l.createdAt&&l.createdAt.seconds?new Date(l.createdAt.seconds*1000).toLocaleString('ko-KR',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
      return '<div class="glog-item" onclick="openGradeLogDetail('+i+')">'
        +'<div class="glog-score" style="color:'+col+'">'+(l.score!=null?l.score:'-')+'<span>/'+(l.pt||'-')+'</span></div>'
        +'<div class="glog-mid"><div class="glog-q">'+cmEsc((l.question||'').slice(0,60))+'…</div><div class="glog-dt">'+dt+'</div></div>'
        +'<span class="glog-arr">›</span></div>'; }).join('');
  }catch(e){ body.innerHTML='<div style="text-align:center;color:#C0322F;padding:20px">불러오기 실패: '+cmEsc(e.message||String(e))+'</div>'; }
}
function openGradeLogDetail(i){ var l=(window._gradeLogsCache||[])[i]; if(!l) return; var body=document.getElementById('gradeLogBody'); if(!body) return;
  var pct=(l.pt?Math.round((l.score/l.pt)*100):0), col=pct>=70?'#0F6E56':pct>=40?'#B7791F':'#C0322F';
  var nodes=(l.perNode||[]).map(function(p){ var lv=p.level||0; var mk=lv>=2?'✓':lv===1?'△':'✕'; var cls=lv>=2?'hit':lv===1?'amb':'miss';
    return '<div class="subj-chk '+cls+'"><span class="mk">'+mk+'</span><span>'+cmEsc(p.h||'')+'</span></div>'+(p.comment?'<div class="subj-why">'+cmEsc(p.comment)+'</div>':''); }).join('');
  body.innerHTML='<button class="subj-hbtn" style="margin-bottom:10px" onclick="openGradeLogs(\''+cmEsc(l.cert||_subjHeaderCert||'')+'\')">‹ 목록</button>'
    +'<div class="subj-scorebox"><div class="ring" style="background:#F6F6F4;color:'+col+'">'+(l.score!=null?l.score:'-')+'</div><div class="stx"><b>'+(l.score!=null?l.score:'-')+' / '+(l.pt||'-')+'점</b><br>'+cmEsc((l.question||'')).slice(0,80)+'</div></div>'
    +(l.feedback?'<div class="subj-sect">채점 총평</div><div class="subj-feed">'+cmEsc(l.feedback)+'</div>':'')
    +(l.answer?'<div class="subj-sect">내가 쓴 답안</div><div class="subj-feed" style="background:#F8FAFC;border-color:#E3EDF7;color:#334155">'+cmEsc(l.answer)+'</div>':'')
    +(nodes?'<div class="subj-sect">논점별 채점 근거</div>'+nodes:'');
}
function closeGradeLogs(){ var ov=document.getElementById('gradeLogOv'); if(ov) ov.classList.add('hidden'); }

// ===== 결제 완료 + 입금 안내 모달 =====
function showPaySuccess(info){
  var ov=document.getElementById('paySuccessOv'); if(!ov) return;
  var pointOnly = !(info.payable>0);
  document.getElementById('psuccSub').textContent = info.sub || (pointOnly ? '포인트로 결제 완료! 즉시 활성화되었습니다.' : '이용권이 즉시 활성화되었습니다.');
  document.getElementById('psuccPlan').innerHTML = '<b>['+cmEsc(info.certName)+'] '+cmEsc(info.planLabel)+'</b>'+(info.expireAt?('<br>만료일: '+info.expireAt.toLocaleDateString('ko-KR')):'');
  var wrap=document.getElementById('psuccDepositWrap');
  /* [2026-12-24 크리스 「입금받는 형태도 안해」] 계좌 입금 안내는 늘 숨긴다 — 카드 결제만 받는다 */
  if(true){ wrap.style.display='none'; }
  else {
    wrap.style.display='';
    document.getElementById('psuccAmt').innerHTML = '입금액: <b>'+(info.payable||0).toLocaleString()+'원</b>';
    document.getElementById('psuccName').innerHTML = info.depositorName ? ('입금자명: <b>'+cmEsc(info.depositorName)+'</b>') : '';
  }
  ov.classList.remove('hidden');
}
function closePaySuccess(){ var ov=document.getElementById('paySuccessOv'); if(ov) ov.classList.add('hidden'); }
// 포인트 적립/차감 안내 모달
function showPtModal(kind, points, certLabel){
  var ov=document.getElementById('ptModalOv'); if(!ov) return false;
  // [2026-10-15] 저절로 뜨는 포인트 안내는 팝업 줄로(글쓰기 적립·회수처럼 사람이 한 일의 답은 바로)
  var _prio={refbound:80, referral:70, appbonus:70, appintro:50}[kind];
  if(_prio && !_popNow){ popOffer('pt_'+kind+'_'+points, _prio, function(){ return showPtModal(kind, points, certLabel); }); return; }
  var ic=document.getElementById('ptModalIc'), ti=document.getElementById('ptModalTi'), sub=document.getElementById('ptModalSub');
  var icName={referral:'gift',appintro:'laptop',appbonus:'medal',refbound:'heart_hands',earn:'medal'}[kind]||'repeat';
  ic.innerHTML='<img src="icons/'+icName+'.png" alt="" class="popup-hero-ico">';
  /* [2026-10-15] 앱(TWA)에선 「포인트로 결제」를 말하지 않고 안내글 링크도 숨긴다 — 앱 결제는 구글 플레이라 포인트가 안 들고(플레이 정책),
   *   링크는 새 창 대신 앱 안에서 열려 게시글이 문제 화면 밑에 붙었다(크리스 폰 2026-10-15). */
  var _app=(typeof pwaStandalone==='function' && pwaStandalone()) || (typeof CL_IOS_APP!=='undefined' && CL_IOS_APP);   /* 2026-11-15 아이폰 앱도 「포인트로 전액 결제」 안내를 뺀다(애플 3.1.1) */
  var _use=_app ? '' : ' 이용권 결제에 전액 쓸 수 있어요.';
  var _gl=ov.querySelector('button[onclick="ptGoGuide()"]'); if(_gl) _gl.style.display=_app?'none':'';
  if(kind==='referral'){
    ti.textContent='추천 보상 '+points.toLocaleString()+'포인트!';
    sub.textContent='친구 초대 보상이에요.'+_use+' (1P = 1원 · 유효기간 1년)';
  } else if(kind==='appintro'){
    ti.textContent='앱 첫 로그인 혜택';
    sub.textContent='앱에서 문제를 '+APP_BONUS_NEED+'개 풀면 '+points.toLocaleString()+'포인트(한 달 이용권 값)를 드려요.'+(_app?'':' 포인트로 이용권을 전액 결제할 수 있어요.');
  } else if(kind==='appbonus'){
    ti.textContent='앱 혜택 '+points.toLocaleString()+'포인트!';
    sub.textContent='앱으로 공부해 주셔서 고마워요.'+_use+' (1P = 1원 · 유효기간 1년)';
  } else if(kind==='refbound'){
    ti.textContent='친구 초대로 가입했어요!';
    sub.textContent='문제를 '+REF_SOLVE_NEED+'개 풀면 나도, 초대한 친구도 '+points.toLocaleString()+'포인트(한 달 이용권 값)를 받아요.';
  } else if(kind==='earn'){
    ti.textContent=points.toLocaleString()+'포인트 적립되었어요';
    if(certLabel && points>1000){
      sub.textContent='합격 후기 보상! '+certLabel+' 결제금액 '+points.toLocaleString()+'원 전액 환급이에요. (유효기간 1년)';
    } else {
       sub.textContent=(_app?'':'이용권 결제에 쓸 수 있어요. ')+'(1P = 1원 · 유효기간 1년)';
    }
  } else {
    ti.textContent=points.toLocaleString()+'포인트가 차감되었어요';
    sub.textContent='글을 삭제해서 적립됐던 포인트가 회수됐어요.';
  }
  ov.classList.remove('hidden');
}
function closePtModal(){ var ov=document.getElementById('ptModalOv'); if(ov) ov.classList.add('hidden'); }
var POINT_GUIDE_POST='7fui5XC7CRKXLZqmlx9X';   // 💰 포인트 안내 공지글 (수정 기능으로 ID 유지)
function ptGoGuide(){
  closePtModal();
  // [2026-07-20] 안내 게시글은 새 탭으로 — 앱 내 이동 시 백버튼으로 시험→커뮤니티→메인으로 빠지는 문제 방지
  if(POINT_GUIDE_POST) window.open('/#post/'+POINT_GUIDE_POST, '_blank');
}
function copyDepositAcc(){
  var txt='1000-2406-0293';
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){alert('계좌번호가 복사되었어요!');}).catch(function(){alert('계좌번호: '+txt);}); }
  else { alert('계좌번호: '+txt); }
}

// ===== FREE_TRIAL 카운트 저장 =====
async function saveTrialCount(cert) {
  if (!currentUser) return;
  cert = cert || activeCertId();
  try {
    const upd = { ['usage.'+cert+'.trialCount']: userEnt[cert].trialCount };
    await db.collection('users').doc(currentUser.uid).update(upd);
  } catch(e) { console.error('trialCount 저장 오류:', e); }
}

// ===== 할인코드 =====
async function applyDiscount() {
  if (!currentUser) { showLoginPopup(); return; }
  const code = document.getElementById('discountInput').value.trim().toUpperCase();
  const msgEl = document.getElementById('discountMsg');
  if (!code) return;
  msgEl.style.display = 'none';
  /* [2026-10-12] 확인·사용 처리·이용권 지급·결제 기록을 서버(redeemDiscountCode)가 한 트랜잭션으로 한다.
   * 브라우저가 하던 때는 코드 used 표시와 이용권 지급이 따로 돌아, 둘이 동시에 쓰면 둘 다 받을 수 있었다. */
  const cert = activeCertId();
  try {
    if (!fbFunctions) throw new Error('functions 준비 안 됨');
    const r = await fbFunctions.httpsCallable('redeemDiscountCode')({ requestId:_newRequestId(), code:code, examId:cert });
    const d = (r && r.data) || {};
    const expireAt = d.expireAt ? new Date(d.expireAt) : null;
    const nd = (await db.collection('users').doc(currentUser.uid).get()).data() || {};
    const se = (nd.entitlements || {})[cert] || {};
    userEnt[cert] = Object.assign(userEnt[cert] || {}, { plan: se.plan || 'ACTIVE', expireAt: se.expireAt || expireAt, planDays: se.planDays || null });
    syncPlanMirror();
    updateAuthBar();
    hidePlanPopup();
    msgEl.style.display = 'none';
    alert('이용권이 적용되었습니다!' + (expireAt ? ' 만료일: ' + expireAt.toLocaleDateString('ko-KR') : ''));
    refresh();
  } catch(e) {
    msgEl.className = 'discount-msg error';
    // 서버가 돌려준 까닭(없는 코드·이미 사용·다른 시험 전용·기간 지남)을 그대로 보여 준다
    msgEl.textContent = (e && e.message && !/internal|INTERNAL/.test(e.message)) ? e.message : '오류가 발생했습니다. 다시 시도해주세요.';
    msgEl.style.display = 'block';
  }
}

