// ===== 약점 개념(B): 오답노트(appWrong) → 개념(exp.c) 집계 =====
function mqEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function cQTitles(q){ return (((q.exp&&q.exp.c)||[]).map(function(c){return (c&&c.t||'').trim();}).filter(Boolean)); }
function gatherConceptQs(cert, title){      // 그 개념이 든 전 회차 문항 모음
  var qb=qbOf(cert), out=[];
  Object.keys(qb).forEach(function(sub){ qb[sub].sets.forEach(function(st){ st.questions.forEach(function(q){
    if(cQTitles(q).indexOf(title)>=0) out.push(q);
  }); }); });
  return out;
}
function mqWeakConcepts(cert){              // 2번 이상 틀린 개념만, 틀린 수 내림차순 (정답 오답 + OX 자가체크 오답, 독립 집계)
  var qb=qbOf(cert), tally={};
  Object.keys(qb).forEach(function(sub){ qb[sub].sets.forEach(function(st){ st.questions.forEach(function(q){
    var wrongAns = !!appWrong[q.id];
    var wrongOX = false;
    try{ var ox=(typeof mqOX!=='undefined')&&mqOX[q.id]; if(ox && Object.keys(ox).length && typeof oxAllMatch==='function' && !oxAllMatch(q)) wrongOX=true; }catch(_){}
    if(!wrongAns && !wrongOX) return;
    var seen={};
    cQTitles(q).forEach(function(t){ if(seen[t]) return; seen[t]=1; (tally[t]=tally[t]||{t:t,n:0}).n++; });
  }); }); });
  var list=Object.keys(tally).map(function(k){return tally[k];}).filter(function(x){return x.n>=1;});
  list.sort(function(a,b){return b.n-a.n;});
  list.forEach(function(c){ c.total=gatherConceptQs(cert,c.t).length; });
  return list;
}
function gatherConcept(i){
  var c=mqWeakCache[i]; if(!c) return;
  var list=gatherConceptQs(mqCert, c.t);
  if(!list.length){ alert('해당 개념 문항이 없습니다.'); return; }
  startGatherExam(c.t, list);
}
function startGatherExam(label, list){      // 개념 모아풀기 (복습류 커스텀 세션)
  mqStopTimer(); mqStopOverTimer();
  mqReview=true; mqInReview=false; mqDiag=false; mqConcept=false; mqGather=true; mqGatherLabel=label;
  mqMode='review'; mqSub=''; mqSet=0; mqShow={}; mqGuess={}; mqAns={}; mqIdx=0;
  mqList=list.slice(); mqOXClearList(mqList);   // 모아풀기 재풀이: 내 O/X 해제(동기화 부활 방지 포함)
  mqTimeLeft=_sessionSecs(mqList, mqCert);
  mqScreen='exam'; renderMCQ(); mqStartTimer(); window.scrollTo(0,0);
}
function _mcqTopicLevel(cert, subCode, q){   // 문제의 단원(topic) Elo 점수(낮을수록 약함). 목차·점수 없으면 뒤로(9999)
  try{
    var tp = q && q.topic;
    if(!tp && typeof adLookup==='function'){ var info=adLookup(cert, subCode, q&&q.id); tp=info&&info.topic; }
    if(!tp) return 9999;
    var st=(typeof eloState!=='undefined'&&eloState[cert+'|'+subCode])||{};
    var rec=st[tp];
    var dv=(typeof _eloScoreOf==='function')?_eloScoreOf(rec):null;
    return (dv!=null) ? dv : ((rec&&typeof rec.score==='number') ? rec.score : 9999);
  }catch(_){ return 9999; }
}
function startMcqReview(){
  /* [2026-07-14] 이어풀기: 오늘 저장된 미완료 복습 세션이 있으면 그 위치에서 재개(1번부터 새로 시작하지 않음) */
  try{
    var _rv=JSON.parse(localStorage.getItem(_reviewKey())||'null');
    if(_rv && _rv.date===_todayKST() && _rv.ids && _rv.ids.length && (_rv.idx||0)>0 && (_rv.idx||0)<_rv.ids.length){
      var _rl=_reviewResolve(_rv.ids);
      if(_rl.length>=2){
        mqStopTimer();
        mqReview=true; mqInReview=false; mqConcept=false; mqMode='review'; mqSub=''; mqSet=0; mqShow={}; mqGuess={};
        mqList=_rl; mqAns=_rv.ans||{}; mqIdx=Math.min(_rv.idx||0, _rl.length-1);
        mqTimeLeft=_sessionSecs(_rl, mqCert);
        mqScreen='exam'; renderMCQ(); mqStartTimer(); window.scrollTo(0,0); return;
      }
    }
  }catch(_){}
  const qb=curQB(); let due=[];
  const _sord={}; curOrder().forEach((id,i)=>{ _sord[id]=i; });   // 과목 순서 인덱스
  curOrder().forEach(id=>{ qb[id].sets.forEach(st=>st.questions.forEach(q=>{ if(srDueK(mqCert,q.id)){ q._subj=qb[id].name||id; q._subCode=id; q._grp=(_sord[id]||0); due.push(q); } })); });
  // 하루 상한 선정: ①복습일 급한 순 → ②레벨 낮은(약한) 목차 우선 → ③중요도 높은 순
  due.sort(function(a,b){
    var pa=srProgress[mqCert+'|'+a.id]||{}, pb=srProgress[mqCert+'|'+b.id]||{};
    return (pa.nx||0)-(pb.nx||0)
        || _mcqTopicLevel(mqCert,a._subCode,a)-_mcqTopicLevel(mqCert,b._subCode,b)
        || ((typeof _impStarOfQ==='function'?_impStarOfQ(b):(b.star||0))-(typeof _impStarOfQ==='function'?_impStarOfQ(a):(a.star||0)));
  });
  if(due.length>REVIEW_MCQ_CAP){
    // [2026-07-20] 과목 균일 출제: 우선순위(급한순→약한목차→중요도)를 과목 안에서 유지하되,
    // 과목별로 돌아가며 뽑아 상한 40개가 한 과목에 쏠리지 않게 한다.
    var _bySub={}, _subSeq=[];
    due.forEach(function(q){ var k=q._subCode||''; if(!_bySub[k]){ _bySub[k]=[]; _subSeq.push(k); } _bySub[k].push(q); });
    var _picked=[];
    while(_picked.length<REVIEW_MCQ_CAP){
      var _got=false;
      for(var _i=0;_i<_subSeq.length && _picked.length<REVIEW_MCQ_CAP;_i++){
        var _arr=_bySub[_subSeq[_i]]; if(_arr.length){ _picked.push(_arr.shift()); _got=true; }
      }
      if(!_got) break;
    }
    due=_picked;
  }
  due.sort((a,b)=>((a._grp||0)-(b._grp||0)));   // 표시는 과목별로 묶어서(선정은 위 우선순위 유지)
  if(!due.length){
    const root=document.getElementById('mcqRoot');
    if(root) root.innerHTML='<div class="mcq-result"><div class="em">🎉</div>'
      +'<div class="rt">오늘 복습할 문제가 없어요!</div>'
      +'<div class="rs">복습일이 된 문제가 생기면 여기에 모아드려요.<br>새 문제를 더 풀면 복습 일정이 쌓입니다.</div>'
      +'<div class="rbtns"><button onclick="mqBackHome()">과목 선택</button></div></div>';
    return;
  }
  mqStopTimer();
  mqReview=true; mqInReview=false; mqConcept=false; mqMode='review'; mqSub=''; mqSet=0; mqShow={}; mqGuess={}; mqAns={}; mqIdx=0;
  mqList=due; mqOXClearList(due);   // 복습 재풀이: 내 O/X 해제(학습완료 mqOXLearned는 유지, 동기화 부활 방지 포함)
  mqTimeLeft=_sessionSecs(due, mqCert);
  mqScreen='exam'; renderMCQ(); mqStartTimer(); window.scrollTo(0,0);
}
function startMcqExam(id,si,mode){
  // (2026-07-02) 기출은 게스트도 자유 풀이(10문제 한도) — 레벨테스트 강제 제거
  mqReview=false; mqDiag=false; mqInReview=false; mqConcept=false;
  mode=mode||'all';
  mqStopTimer();
  mqSub=id; mqSet=si; mqMode=mode; mqShow={};
  const all=curQB()[id].sets[si].questions;
  if(mode==='wrong') mqList=all.filter(q=>appWrong[q.id]);
  else if(mode==='unans') mqList=all.filter(q=>srMasteryK(mqCert,q.id)==='new');
  else mqList=all;
  if(!mqList.length){ alert(mode==='unans'?'미응답 문항이 없습니다. 모두 푸셨어요! 👍':'오답이 없습니다. 모두 맞히셨어요! 🎉'); mqList=null; return; }
  if(mode==='all'){ mqClearProgress(id,si); }   // 처음부터: 저장 삭제
  mqOXClearList(mqList);   // 다시 풀기(전체·오답·미응답 공통) → 내 O/X 해제
  mqWrongStreak=0; mqConceptOffered=false;
  mqAns={}; mqGuess={}; mqIdx=0; mqTimeLeft=_sessionSecs(mqList, mqCert);
  mqScreen='exam'; renderMCQ(); mqStartTimer(); window.scrollTo(0,0);
}
function resumeMcqExam(id,si){
  // (2026-07-02) 기출은 게스트도 자유 풀이(10문제 한도) — 레벨테스트 강제 제거
  mqReview=false; mqDiag=false; mqInReview=false; mqConcept=false;
  mqStopTimer();
  const saved=mqLoadProgress(id,si);
  if(!saved){ startMcqExam(id,si,'all'); return; }
  mqSub=id; mqSet=si; mqMode='all'; mqShow={}; mqGuess={};
  mqWrongStreak=0; mqConceptOffered=false;
  mqList=curQB()[id].sets[si].questions;
  mqAns=saved.ans||{}; mqIdx=saved.idx||0; mqTimeLeft=(saved.t!=null&&saved.t>0?saved.t:_sessionSecs(mqList, mqCert));
  if(saved.up){   // 시간종료 후 이어풀던 세션 → 오버타임으로 복원
    mqTimeUp=true; mqOvertimeSec=saved.os||0; mqOvertimeCount=saved.oc||0; mqOverStart=0;
    mqScreen='exam'; renderMCQ(); window.scrollTo(0,0); mqStartOverTimer(); return;
  }
  mqScreen='exam'; renderMCQ(); mqStartTimer(); window.scrollTo(0,0);
}
// ===== 개념학습 모드: 개념 카드 → 문제 풀기 → 다음 개념 → ... =====
function startConceptStudy(id,si,startIdx){
  // (2026-07-02) 개념학습도 게스트 자유(10문제 한도) — 레벨테스트 강제 제거
  mqReview=false; mqDiag=false; mqInReview=false;
  mqStopTimer(); mqStopOverTimer();
  mqSub=id; mqSet=si; mqMode='all'; mqShow={}; mqGuess={};
  mqList=curQB()[id].sets[si].questions;
  if(!mqList || !mqList.length){ alert('문제 준비 중입니다.'); mqList=null; return; }
  mqOXClearList(mqList);   // 개념학습 재풀이(mqAns 리셋) → 내 O/X 해제
  mqAns={}; mqIdx=(typeof startIdx==='number'&&startIdx>0&&startIdx<mqList.length)?startIdx:0;
  mqTimeUp=false; mqTimeLeft=_sessionSecs(mqList, mqCert);   // 개념학습은 타이머 미사용(값만 보관)
  mqConcept=true; mqConceptPhase='learn';
  mqScreen='exam'; renderMCQ(); window.scrollTo(0,0);
}
// 개념 카드 → 문제 풀이로
function mqConceptSolve(){ if(mqLevelUp){ mqConcept=false; mqConceptPhase=''; renderMCQ(); window.scrollTo(0,0); return; } mqConceptPhase='solve'; renderMCQ(); window.scrollTo(0,0); }
// 문제 풀이 → 다시 개념 카드(현재 문항)로
function mqConceptBackToLearn(){ mqConceptPhase='learn'; renderMCQ(); window.scrollTo(0,0); }

// ===== 연속 오답 → 개념학습 권유 =====
let mqWrongStreakSubject='';
// 회차(세트)의 모든 문항에 전용 개념학습 데이터(exp.learn)가 있는지
function setConceptReady(cert,sub,si){
  try{
    var qb=MCQ_EXAMS[cert]&&MCQ_EXAMS[cert].qb; if(!qb||!qb[sub]) return false;
    var st=(qb[sub].sets||[])[si]; if(!st) return false;
    var qs=st.questions||[]; if(!qs.length) return false;
    for(var i=0;i<qs.length;i++){
      var e=qs[i].exp||{};
      var L=e.learn;
      var okL=L&&(L.title||L.sum||(Array.isArray(L.secs)&&L.secs.length));
      var okC=_hasConcept(e);           // 전용 학습데이터 없어도 개념카드(exp.c) 있으면 인정
      if(!okL&&!okC) return false;
    }
    return true;
  }catch(_){ return false; }
}
// 일반 풀이 모드(생체·오답재풀이·진단·복습·개념학습 제외)에서 연속 3오답 시 권유. 세트당 1회.
function maybeOfferConcept(q,n,firstTime){
  if(!firstTime) return false;
  /* 가입·결제 팝업이 떠 있으면 그 위에 겹치지 않는다. 그쪽이 먼저다. */
  if(typeof _payPopupOpen==='function' && _payPopupOpen()) return false;
  if(mqScreen!=='exam'||mqInReview||mqDiag||mqLevelTest||mqConcept) return false;
  if(mqMode==='wrong') return false;
  if(mqCert==='bodybuilding') return false;
  if(!q||!mqHasAnswer(q)) return false;
  var sub=(mqReview||mqGather)?(q._subCode||q._subj):mqSub;
  var streakSubject=mqCert+'|'+sub;
  if(mqWrongStreakSubject!==streakSubject){ mqWrongStreak=0; mqWrongStreakSubject=streakSubject; }
  if(isCorr(q.ans,n)){ mqWrongStreak=0; return false; }
  mqWrongStreak++;
  if(mqWrongStreak<3) return false;
  mqWrongStreak=0;
  if(typeof bsStreakHasDeck==='function' && bsStreakHasDeck(mqCert,sub)){
    var noLevelRecord=typeof ltDone==='function' && !ltDone(mqCert);
    var lv=(!noLevelRecord && typeof luSubjectLevel==='function')?luSubjectLevel(mqCert,sub):null;
    if(noLevelRecord || lv==null || lv===1) return bsStreakAfterPick(q);
  }
  if(mqConceptOffered) return false;
  if(!setConceptReady(mqCert,mqSub,mqSet)) return false;
  mqConceptOffered=true;
  var el=document.getElementById('conceptOfferPopup'); if(el) el.classList.remove('hidden');
  return true;
}
function conceptOfferAccept(){
  var el=document.getElementById('conceptOfferPopup'); if(el) el.classList.add('hidden');
  startConceptStudy(mqSub,mqSet);
}
function conceptOfferDismiss(){
  var el=document.getElementById('conceptOfferPopup'); if(el) el.classList.add('hidden');
  var qs=mqQuestions();
  if(mqIdx<qs.length-1){ mqIdx++; mqSaveProgress(); window.scrollTo(0,0); renderMCQ(); }
  else { mqResult(); }
}
// 풀이 화면에서 현재 문항의 개념학습으로 이동 (그 회차에 exp.learn 다 있을 때만)
function _qHasConcept(q){ if(!q||!q.exp) return false; var e=q.exp, L=e.learn;
  return !!((L&&(L.title||L.sum||(Array.isArray(L.secs)&&L.secs.length))) || _hasConcept(e)); }
function goConceptFromQuestion(){
  if(mqInReview||mqDiag||mqConcept) return;
  if(mqLevelUp){                                   // (2026-07-02) 레벨업: 현재 레벨업 문제의 자기 개념(exp.c/learn)만 표시 — 기출 세트 로드 안 함(mqList 유지)
    if(!_qHasConcept(mqQuestions()[mqIdx])) return;
    mqConcept=true; mqConceptPhase='learn'; renderMCQ(); window.scrollTo(0,0); return;
  }
  if(!setConceptReady(mqCert,mqSub,mqSet)) return;
  var cur=mqQuestions()[mqIdx];
  var setQs=((curQB()[mqSub]||{}).sets||[])[mqSet]; setQs=setQs?setQs.questions:[];
  var si=cur?setQs.findIndex(function(x){return x.id===cur.id;}):-1;
  startConceptStudy(mqSub, mqSet, si>0?si:0);
}

// mode==='all'(일반): 맞힘→오답제거, 틀림→오답추가 / mode==='wrong'(오답노트): 맞힘→오답제거만
function mqFlushAnsweredToWrong(){
  if(mqReview||mqDiag) return;                 // 복습·진단 세션은 오답노트 미반영
  const list=(mqList&&mqList.length)?mqList:null; if(!list) return;
  let changed=false;
  list.forEach(q=>{
    const a=mqAns[q.id]; if(a===undefined) return;   // 응답한 것만
    if(mqCorrect(q,a)){ if(appWrong[q.id]){ delete appWrong[q.id]; changed=true; } }
    else if(mqMode==='all'){ if(!appWrong[q.id]){ appWrong[q.id]=true; changed=true; } }
  });
  if(changed && currentUser) saveUserData();
}
function mqBackHome(){ _luReviewReturn=null; const wasReview=mqInReview; var _wasDiag=(mqDiag||mqLevelTest); mqInReview=false; mqStopTimer(); mqStopOverTimer(); if(mqScreen==='exam'&&!mqReview&&!mqDiag&&!mqLevelUp&&!wasReview){ mqFlushAnsweredToWrong(); mqSaveProgress(); if(currentUser && typeof srFlush==='function') srFlush(); } if(mqScreen==='exam'&&mqDiag) saveDiagProgress(); if(mqLevelUp && currentUser && typeof srFlush==='function') srFlush(); mqReview=false; mqDiag=false; mqGather=false; mqLevelUp=false; mqScreen='home'; mqList=null; if(_wasDiag && typeof goHome==='function'){ goHome(); return; } try{ if(mqCert) history.replaceState(null,'',location.pathname+location.search+'#'+mqCert); }catch(_){} renderMCQ(); window.scrollTo(0,0); }

const IMG_PH='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const imgCache={};
var IMG_TTL_MS = 6*60*60*1000;   // 6h — 이미지 갱신 반영(무기한 캐시 방지). 구 포맷(raw base64)은 파싱 실패로 자동 재요청(1회 마이그레이션)
function imgInner(v){
  if(!v) return '';
  if(v.indexOf('img://')===0) return '<img data-imgkey="'+v.slice(6)+'" alt="" src="'+IMG_PH+'">';
  // 실제 URL·절대경로·데이터/블롭 URI는 그대로 src
  if(/^(https?:)?\/\//.test(v) || v.indexOf('/')===0 || v.indexOf('data:')===0 || v.indexOf('blob:')===0)
    return '<img src="'+v+'" alt="">';
  // 그 외 = Firestore 이미지 키(맨 키, img:// 접두사 누락분 방어) → images/{키} 조회
  return '<img data-imgkey="'+v+'" alt="" src="'+IMG_PH+'">';
}

/* [2026-08-28] 「읽는 법」을 그림 밖으로.
   그림(SVG) 안에 글자를 박아 두면 그림이 화면 폭에 맞춰 늘어날 때 글자도 같이 늘어나
   폰에서 17px, 넓은 화면에서 23px 로 널뛴다. 문제 글씨는 13.5px 붙박이라 늘 안내가 더 컸다.
   q.imgnote 로 빼내어 앱이 직접 그린다 — 선지와 같은 13.5px 붙박이다.
   없으면 지금까지처럼 그림만 나온다. */
function imgBlock(q){
  if(!q || !q.img) return '';
  var h = '<div class="qimg">'+imgInner(q.img)+'</div>';
  if(q.imgnote) h += '<p class="imgnote">'+mqEsc(q.imgnote)+'</p>';
  return h;
}
/* [2026-12-24 크리스 「그 기호 부분이 너무 큰데 글씨가?」 메뉴 「식처럼 넓고 낮은 그림 전부」] PDF 에서 잘라 낸 식·한 줄 자료 그림(가로가 세로의 4배 이상)은
   폭에 꽉 차면 글자가 문제 글자보다 커진다 → 폭을 78%로 줄인다(gov9safety saf22_s5_19 Safe-T-Score 식) */
document.addEventListener('load', function(e){
  var t = e.target;
  if(!t || t.tagName !== 'IMG' || !t.closest || !t.closest('.qimg') || !t.naturalHeight) return;
  t.classList.toggle('qimg-wide', t.naturalWidth / t.naturalHeight >= 4);
}, true);
/* [2026-10-22] 그림이 느리다(크리스 「문제보기 이미지 뜨는게 느리다」 한국사) — 한 장씩 차례로 받던 것을 한꺼번에 받고,
   같은 그림을 두 번 부르지 않게 받는 중인 것을 묶고, 다음 문항 셋의 그림을 미리 받아 둔다. */
const _imgInflight={};
/* [2026-10-22 저녁] 그림을 localStorage(5MB)에 넣으면 30장쯤에서 가득 차 그 뒤로 조용히 안 남았다 — Cache Storage(한도 큼)에 둔다. 못 쓰면 종전대로 localStorage */
var _imgCachePromise=null;
function _imgCacheOpen(){ if(_imgCachePromise) return _imgCachePromise; try{ _imgCachePromise=(window.caches&&caches.open)?caches.open('certlab-img-v1').then(function(c){ try{ if(c && !localStorage.getItem('imgLsPurged1')){ for(var i=localStorage.length-1;i>=0;i--){ var kk=localStorage.key(i); if(kk&&kk.indexOf('img:')===0) localStorage.removeItem(kk); } localStorage.setItem('imgLsPurged1','1'); } }catch(_){} return c; }).catch(function(){ return null; }):Promise.resolve(null);   /* 옛 localStorage 그림은 한 번 비운다 — 5MB 를 채워 다른 저장까지 막았다 */ }catch(_){ _imgCachePromise=Promise.resolve(null); } return _imgCachePromise; }
function _imgCacheGet(k){ return _imgCacheOpen().then(function(c){ if(!c) return ''; return c.match('/__img/'+encodeURIComponent(k)).then(function(r){ if(!r) return ''; var ts=+(r.headers.get('x-ts')||0); if(IMG_TTL_MS && ts && (Date.now()-ts)>IMG_TTL_MS) return ''; return r.text(); }); }).catch(function(){ return ''; }); }
function _imgCachePut(k,b64){ _imgCacheOpen().then(function(c){ if(c) return c.put('/__img/'+encodeURIComponent(k), new Response(b64,{headers:{'x-ts':String(Date.now()),'content-type':'text/plain'}})); }).catch(function(){}); }
function _imgFetch(k){
  if(imgCache[k]) return Promise.resolve(imgCache[k]);
  try{ var _raw=localStorage.getItem('img:'+k); if(_raw){ var _w=JSON.parse(_raw); if(_w && _w.d && (!IMG_TTL_MS || (Date.now()-(_w.__ts||0))<=IMG_TTL_MS)){ imgCache[k]=_w.d; return Promise.resolve(_w.d); } } }catch(_){}
  if(_imgInflight[k]) return _imgInflight[k];
  _imgInflight[k]=_imgCacheGet(k).then(function(hit){ if(hit){ imgCache[k]=hit; return hit; }
    /* [2026-10-22 저녁] SDK 연결이 시험 자료를 받느라 바빠 그림이 문항보다 11초 늦게 떴다 — 그림은 REST 주소로 바로 받는다(못 받으면 SDK) */
    var _sdk=function(){ return db.collection('images').doc(k).get().then(function(d){ return (d.exists && d.data().data)||''; }); };
    var _rest=function(){ var key=(firebase.app().options||{}).apiKey, pid=(firebase.app().options||{}).projectId; if(!key||!pid||!window.fetch) return _sdk();
      return fetch('https://firestore.googleapis.com/v1/projects/'+pid+'/databases/(default)/documents/images/'+encodeURIComponent(k)+'?key='+key+'&mask.fieldPaths=data').then(function(r){ if(!r.ok) throw new Error('rest '+r.status); return r.json(); }).then(function(j){ return (j&&j.fields&&j.fields.data&&j.fields.data.stringValue)||''; }).catch(function(){ return _sdk(); }); };
    return _rest().then(function(b64){ if(b64){ imgCache[k]=b64; _imgCachePut(k,b64); } return b64; }); })
    .catch(function(){ return ''; }).finally(function(){ delete _imgInflight[k]; });
  return _imgInflight[k];
}
async function resolveImages(scope){
  const els=Array.prototype.slice.call((scope||document).querySelectorAll('img[data-imgkey]'));
  await Promise.all(els.map(function(el){
    const k=el.getAttribute('data-imgkey'); if(!k) return null;
    el.removeAttribute('data-imgkey');
    return _imgFetch(k).then(function(b64){ if(b64) el.src=b64; });
  }));
}
function _imgKeysOf(q){ var out=[]; var add=function(v){ if(typeof v!=='string'||!v) return; if(v.indexOf('img://')===0) out.push(v.slice(6)); else if(!/^(https?:)?\/\/|^\/|^data:|^blob:/.test(v) && /^[A-Za-z0-9_\-]+$/.test(v)) out.push(v); };
  if(!q) return out; add(q.img); var oi=q.optImg; if(Array.isArray(oi)) oi.forEach(add); else if(oi&&typeof oi==='object') Object.keys(oi).forEach(function(k){ add(oi[k]); }); return out; }
/* 다음 문항 셋은 바로, 그 회차의 나머지 그림은 넷씩 뒤에서 받아 둔다(한 번만) */
var _imgPrefetchedLists=(typeof WeakSet!=='undefined')?new WeakSet():null;
/* [2026-10-22] 개념 카드·연표가 해설보다 몇 초 늦게 붙었다 — 카드 모음 전체(수천 장)를 다 받은 뒤에야 그렸다(크리스 「당겨」).
   지금 문항·다음 문항에 걸린 카드·연표·암기·표만 REST 로 바로 받아 넣고, 지금 문항이 그대로면 한 번 다시 그린다. 전체 모음은 종전대로 뒤에서 받는다 */
var _mInflight={};
function _mRest(col, id){ if(typeof _mGet==='function') return _mGet(col, id); var key=col+'/'+id; if(_mInflight[key]) return _mInflight[key];
  _mInflight[key]=(typeof _fsRestDoc==='function'?_fsRestDoc(col+'/'+encodeURIComponent(id)):Promise.resolve(null)).catch(function(){ return null; }); return _mInflight[key]; }
function _mIds(v, pfx){ var out=[]; (Array.isArray(v)?v:(v?[v]:[])).forEach(function(x){ if(typeof x!=='string'||!x) return; out.push(x.indexOf(pfx)===0?x.slice(pfx.length):x); }); return out; }
function _mastersFor(q, rerender){
  try{ if(!q||!q.exp) return; var e=q.exp, jobs=[];
    var cptIds=_mIds(e.cpt,'cpt://'); (e.ot||[]).forEach(function(t){ if(t&&t.cpt) cptIds=cptIds.concat(_mIds(t.cpt,'cpt://')); });
    var itvIds=_mIds(e.itv,'itv://');
    var putC=function(c,id){ if(!c) return; _cptCache[id]=c; var sub=[]; _mIds(c.mn,'mn://').forEach(function(m){ if(typeof _mnemCache!=='undefined' && !_mnemCache[m]) sub.push(_mRest('mnemonics',m).then(function(d){ if(d){ _mnemCache[m]=d; return 1; } })); });
      _mIds(c.tbl,'tbl://').forEach(function(t){ if(typeof _tblCache!=='undefined' && !_tblCache[t]) sub.push(_mRest('tables',t).then(function(d){ if(d){ if(typeof d.rows==='string'){ try{ d.rows=JSON.parse(d.rows); }catch(_){ d.rows=[]; } } _tblCache[t]=d; return 1; } })); });
      _mIds(c.grp,'grp://').forEach(function(g){ if(typeof _grpCache!=='undefined' && !_grpCache[g]) sub.push(_mRest('graphs',g)); });   /* [2026-12-30] 그림도 카드와 같이 받는다 — 그린 뒤에야 받기 시작해 한 박자 더 늦었다 */
      return Promise.all(sub).then(function(){ return 1; }); };
    cptIds.forEach(function(id){ if(typeof _cptCache!=='undefined' && !_cptCache[id]) jobs.push(_mRest('concepts',id).then(function(c){ return putC(c,id); })); });
    itvIds.forEach(function(id){ if(typeof _itvCache!=='undefined' && !_itvCache[id]) jobs.push(_mRest('interactives',id).then(function(d){ if(d){ _itvCache[id]=d; return 1; } })); });
    if(!jobs.length) return;
    return Promise.all(jobs).then(function(r){ if(!rerender || !r.some(Boolean) || _mqRxBusy || (typeof mqScreen!=='undefined' && mqScreen!=='exam')) return; if(typeof mqCurId!=='undefined' && mqCurId===q.id && typeof renderMCQ==='function' && ((typeof mqShow!=='undefined' && mqShow[q.id]) || (typeof mqInReview!=='undefined' && mqInReview))) renderMCQ(); }).catch(function(){});
  }catch(_){}
}
function _imgPrefetch(qs, idx){ try{ for(var i=idx+1;i<=idx+3&&i<(qs||[]).length;i++) _imgKeysOf(qs[i]).forEach(function(k){ if(!imgCache[k]) _imgFetch(k); });
  if(!qs||!_imgPrefetchedLists||_imgPrefetchedLists.has(qs)) return; _imgPrefetchedLists.add(qs);
  var rest=[]; qs.forEach(function(q){ _imgKeysOf(q).forEach(function(k){ if(!imgCache[k]) rest.push(k); }); });
  var _cn=navigator.connection||{}; if(_cn.saveData || /(^|-)2g|3g/.test(String(_cn.effectiveType||''))) return;   /* 느린 망에서는 회차 전부 미리 받기가 지금 볼 그림과 다툰다 — 다음 셋만 */
  var run=function(){ var k=rest.shift(); if(!k) return; _imgFetch(k).then(run, run); }; setTimeout(function(){ for(var n=0;n<2;n++) run(); }, 1500);
}catch(_){} }
// 해설 줄 판정 색 (빨강 우선 → 초록 → 중립). '정답'은 '정답이다'만 초록(결론단일 중립 유지)
function splitVerdict(ex){
  // 해설 끝의 판정어(옳다/옳지 않다 등)를 분리 → {v:판정, vc:색클래스, rest:교정문}
  if(!ex) return {v:'', vc:'', rest:''};
  // [2026-10-17] 발문 말로 맺은 판정(「고려 사항이다 / 고려 사항이 아니다」)을 먼저 본다 — 크리스 「맞다 표시가 없네」(아래 일반 판정어가 「아니다」만 떼어 갔다)
    var m2=ex.match(/\s*((?:[가-힣]{1,4}\s?)?(?:사항|장점|단점|특징|특성|원칙|요건|기능|역할|요소|조건|방법|내용|성격|사례|효과|목적|대상|시장)(?:이|가)\s*아니다|(?:[가-힣]{1,4}\s?)?(?:사항|장점|단점|특징|특성|원칙|요건|기능|역할|요소|조건|방법|내용|성격|사례|효과|목적|대상|시장)이다)(\s*\(정답\))?[.。]?\s*$/);
  if(m2){ var v2=m2[1].replace(/\s+/g,' ').trim(), b2=ex.slice(0,m2.index), st2=(b2===''||/[.。]\s*$/.test(b2));
    return {v:v2, vc:/아니다/.test(v2)?'eo-red':'eo-grn', rest:(st2?b2.replace(/[\s.·,]+$/,'').trim():ex.trim()).replace(/\s*\(정답\)/g,'')}; }
  // [2026-12-22] 「…이 다른 것은?」 문항 보기 판정 「다르다(정답) / 같다」(크리스 heritage2023_arch_045). 본문 「…와 같다.」와 헷갈리지 않게 마침표 뒤 독립 판정문만. 물음이 찾는 쪽(다르다)이 초록.
  var m3=ex.match(/[.。]\s*(다르다|같다)(\s*\(정답\))?\.?\s*$/);
  if(m3){ return {v:m3[1], vc:m3[1]==='다르다'?'eo-grn':'eo-red', rest:ex.slice(0,m3.index+1).replace(/[\s.·,]+$/,'').trim()}; }
  var m=ex.match(/\s*(옳지\s*않다|옳지않다|적절하지\s*않다|적절하지않다|부적절하다|해당하지\s*않는다|해당되지\s*않는다|옳다|적절하다|맞다|틀리다|틀린다|해당한다|해당된다|아니다|아니라)(\s*\([^)]*\))?\.?\s*$/);

  if(!m) return {v:'', vc:'', rest:ex.trim()};
  var v=m[1].replace(/\s+/g,' ');
  // 판정어가 문장 맨앞(^)이거나 마침표 바로 뒤(=독립 판정문)일 때만 본문에서 제거.
  // 문장에 붙은 판정어("…쓴 이 보기는 옳지 않다")는 본문에 남겨 끊김 방지(배지는 그대로 표시).
  var before=ex.slice(0, m.index);
  var standalone=(before===''||/[.。]\s*$/.test(before));
  var rest=standalone ? before.replace(/[\s.·,]+$/,'').trim() : ex.trim();
  return {v:v, vc:verdictColor(v), rest:String(rest).replace(/\s*\(정답\)/g,'')};   // (정답) 글자는 ✅ 정답 딱지와 겹쳐 뺀다
}
// 판정 배지 표시 문구를 표준 축(옳음/옳지 않음)으로 정규화 — 표시 전용(로직 verdictIsO는 원본 v 사용)
function verdictLabel(v){ if(!v) return v; if(/^\s*맞다\s*$/.test(v)) return '맞다'; if(/^\s*아니다\s*$/.test(v)) return '아니다'; if(/^\s*(다르다|같다)\s*$/.test(v)) return v.trim(); if(/옳지|적절하지|부적절|틀리|틀린/.test(v)) return '옳지 않음'; if(/옳다|적절하다|맞다/.test(v)) return '옳음'; if(/해당하지\s*않|해당되지\s*않/.test(v)) return '해당하지 않음'; if(/해당한다|해당된다/.test(v)) return '해당'; return v; }   // [2026-10-19] 「해당하는 것은 모두 몇 개」 개수형 배지(intro25_18)
// O/X 자가체크 → 실제 정답 판정 비교 (1단계)
function verdictIsO(v){
  if(!v) return null;
  if(/옳지|적절하지|부적절|틀리|해당하지\s*않|해당되지\s*않|아니다|아니라/.test(v)) return false;
  if(/옳다|적절하다|맞다|해당한다|해당된다/.test(v)) return true;
  return null;
}
function oxCompareHTML(q, oArr){
  try{
    var st = (typeof mqOX!=='undefined') && mqOX[q.id]; if(!st) return '';
    var rows=[];
    function cell(isO){ return '<td class="'+(isO?'oxc-o':'oxc-x')+'">'+(isO?'O':'X')+'</td>'; }
    function pushRow(label, key, oraw, optText){
      var mark=st[key]; if(!mark) return;                          // 안 찍은 건 비교 제외
      var sv=splitVerdict(stripRepeatedOpt(oraw, optText));
      var actO=verdictIsO(sv.v); if(actO===null) return;           // 판정 못 뽑으면 제외
      var myO=(mark==='O'), miss=(myO!==actO);
      rows.push('<tr'+(miss?' class="oxc-miss"':'')+'><td class="oxc-k">'+label+'</td>'+cell(myO)+cell(actO)+'</tr>');
    }
    var stmts=comboStmtList(q);
    if(stmts.length){ stmts.forEach(function(s,i){ pushRow(s.k, 's'+s.k, oArr[i]||'', s.t); }); }
    else { (q.opts||[]).forEach(function(opt,i){ pushRow(String(i+1), 'o'+i, oArr[i]||'', opt); }); }
    if(!rows.length) return '';
    return '<div class="oxcmp"><div class="oxcmp-h">🔎 내 O/X vs 정답</div>'+
      '<table class="oxc-tbl"><thead><tr><th>항목</th><th>내 선택</th><th>정답</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
  }catch(_){ return ''; }
}
// 표시한 O/X가 정답(exp.o 판정)과 전부 일치하면 true. 틀린 표시가 하나라도 있으면 false.
// 안 찍은 항목·판정 못 뽑는 항목(계산형 등)은 제외 → O/X를 아예 안 하면 불이익 없음.
function oxAllMatch(q){
  try{
    var st = (typeof mqOX!=='undefined') && mqOX[q.id]; if(!st) return true;
    var oArr = (q.exp && q.exp.o) || [];
    var stmts = comboStmtList(q);
    var items = stmts.length
      ? stmts.map(function(s,i){ return {key:'s'+s.k, oraw:oArr[i]||'', txt:s.t}; })
      : (q.opts||[]).map(function(opt,i){ return {key:'o'+i, oraw:oArr[i]||'', txt:opt}; });
    for(var j=0;j<items.length;j++){
      var mark=st[items[j].key]; if(!mark) continue;
      var sv=splitVerdict(stripRepeatedOpt(items[j].oraw, items[j].txt));
      var actO=verdictIsO(sv.v); if(actO===null) continue;
      if((mark==='O')!==actO) return false;
    }
    return true;
  }catch(_){ return true; }
}
function stripRepeatedOpt(exp, opt){
  if(!exp) return '';
  if(!opt) return exp.trim();
  // 공백 정규화 후, 해설이 보기 문장으로 시작하면 그 반복분을 제거
  /* [2026-08-23] 
 은 살려 둔다. 예전엔 \s+ 를 통째로 공백 하나로 바꿔
     해설에 있던 단계 줄바꿈이 여기서 사라졌다(계산형 해설이 한 문단으로 뻗친 진짜 이유).
     보기 문장과 앞맞춤만 하면 되므로 줄바꿈은 그대로 둔다. */
  var norm=function(s){ return String(s).replace(/[^\S\n]+/g,' ').replace(/[ \t]*\n[ \t]*/g,'\n').trim(); };
  var e=norm(exp), o=norm(opt);
  var orig=e;   // 잘라내기 취소용 원본
  // 보기 끝의 마침표 유무 차이를 흡수
  var oNoDot=o.replace(/[.\s]+$/,'');
  if(/^[\d.,]+$/.test(oNoDot) && e.indexOf(oNoDot)===0 && /^[가-힣]/.test(e.slice(oNoDot.length))) return orig;   // [2026-12-29] 보기가 숫자뿐이면 「84개는」에서 84만 떼지 않는다
  if(e.indexOf(o)===0){ e=e.slice(o.length); }
  else if(e.indexOf(oNoDot)===0){ e=e.slice(oNoDot.length); }
  if(e !== orig && /^\s*\(/.test(e)) return orig;   // [2026-12-23] 보기 「TEU」 + 해설 「TEU(Twenty-foot …)는」 → 「(Twenty-foot …)는」만 남던 것(검수사 tm2_lv_container_port_terms_c1_04, 크리스) — 괄호 풀이가 바로 붙으면 떼지 않는다
  e=e.replace(/^[\s.·,)\]]+/,'').trim();   // 남은 앞쪽 구두점 정리
  // 잘라낸 결과가 조사로 시작하면(보기+조사로 이어진 문장) 잘라내기 취소 → 주어 보존
  // 예: 보기 '…전입금' + 해설 '…전입금은 재원이다' → '은 재원이다'가 되는 것을 방지
  // 조사 뒤에 공백이 오는 경우만 조사로 판정(‘은 재원’=조사 / ‘은행’=명사 일부 → 제외)
  if(e !== orig && /^(이다|이며|이고|이므로|이라서|이어서|이었|였다|이니|입니다|이에요|다[.\s]|며\s|고\s)/.test(e)) return orig;   // [2026-10-20] 「18,000원이다」 → 「이다.」만 남던 것(hotelservice hs21_18) — 선지 뒤 서술 꼬리면 떼지 않는다
  if(e !== orig && /^(은|는|이|가|을|를|과|와|도|의|에|에서|으로|로|만|뿐|께|까지|부터|이나|나|이라도|라도|이라는|라는|라고|이라고|으로서|로서|으로써|로써|에게|한테|에는|에서는|으로는|로는|와는|과는|에게는|에도|에서도|처럼|보다)\s/.test(e)){   // [2026-10-26] 「에는 천으로 덮은…」처럼 겹조사로 시작하면 떼던 것(ycounselor yc325_1_21 등 35곳)
    return orig;
  }
  return e;
}
// [2026-09-25 ASTRA 승인] 14자 컷은 전역 유지. 마커 6개 이상 조합형(「ㄱ, ㄴ, ㄷ, ㄹ, ㅁ, ㅂ」 16자)처럼 컷에 걸린
// 진짜 조합형만, 문항(q)이 주어졌을 때 문항 단위로 예외를 준다: 모든 보기가 자모 마커 쉼표 나열이고 마커 집합이
// 자료 진술 키 집합과 같으며, 해설 exp.o 채움 수가 진술 수와 같을 때(보기번호 단위 해설이면 O/X 채점이 어긋나므로 제외).
function _longComboOK(opts, q){
  try{
    var pure=/^[ㄱ-ㅎ㉠-㉩]([,\s]+[ㄱ-ㅎ㉠-㉩])*$/, set={}, n=0;
    for(var i=0;i<opts.length;i++){
      var o=String(opts[i]||'').trim();
      if(!pure.test(o)) return false;
      (o.match(/[ㄱ-ㅎ㉠-㉩]/g)||[]).forEach(function(c){ if(!set[c]){ set[c]=1; n++; } });
    }
    var st=parseJaryoStmts(q.q, q.jaryo), keys={}, m=0;
    st.forEach(function(s){ if(!keys[s.k]){ keys[s.k]=1; m++; } });
    if(m<2 || n!==m) return false;
    for(var k in set) if(!keys[k]) return false;
    var oArr=(q.exp && Array.isArray(q.exp.o)) ? q.exp.o : [];
    return oArr.filter(Boolean).length===st.length;
  }catch(_){ return false; }
}
function isComboQuestion(opts, q){
  // 보기들이 ㄱ/ㄴ/ㄷ/ㄹ/ㅁ·가/나/다/라/마 조합(+구분자)으로만 이루어진 문제인지
  if(!Array.isArray(opts) || opts.length<2) return false;
  /* [2026-10-20] 순서 맞추기 보기(「ㄴ → ㄱ → ㄹ」)는 해설을 진술마다 쓴 문항(exp.comboByStmt)만 조합형으로 본다 — 다른 시험 순서형 30여 개는 선지마다 해설이 달려 있어 모두 조합형으로 보면 짝이 흐트러진다(h22_29 · 크리스 「1234 선지랑 선지 해설 다 없애자」) */
  if(q && q.exp && q.exp.comboByStmt===true && opts.every(function(x){ return /^[ㄱ-ㅎ㉠-㉩\s,·、ㆍ\/→>\-]+$/.test(String(x||'').trim()) && /→|>/.test(String(x||'')); })) return true;
  /* [2026-10-21] 짝 맞추기 보기(「ㄱ: 고흥, ㄴ: 이문진」)도 진술마다 쓴 문항이면 조합형 — ㄱ 해설이 선지 1번 머리 밑에 붙었다(t21_2 · 크리스 「ㄱ ㄴ 각각 하나씩 설명하면 끝이잖아」) */
  if(q && q.exp && q.exp.comboByStmt===true && opts.every(function(x){ var s=String(x||'').trim(); return /^[ㄱ-ㅎ㉠-㉩A-E]\s*[:：]/.test(s) && (s.match(/(?:^|[,\s])[ㄱ-ㅎ㉠-㉩A-E]\s*[:：]/g)||[]).length>=2; })) return true;   // [2026-10-22] 「A: 지역적 자치성, B: …」 영문 대문자 짝도(크리스 「A B 하나씩만 설명」 sw24_2_52) — 글자+콜론 꼴만 보니 SWOT 같은 낱말 속 대문자는 안 잡힌다
  if(q && q.exp && q.exp.comboByStmt===true && opts.every(function(x){ var s=String(x||'').trim(); return /^[A-E\s,·、ㆍ\/]+$/.test(s) && /[A-E]/.test(s); })) return true;   /* [2026-12-06] 「A, B」「A, C」처럼 영문 대문자만 묶은 보기도 진술마다 쓴 문항이면 조합형 — A 해설이 1번 선지 밑에 붙었다(크리스 「이런 건 a b c 한 번만 설명」 aqm2024_hort_036) */
  var _longOK=null;   // 14자 초과 보기가 나올 때만 한 번 계산(q 가 있을 때)
  var markerOnly=/^[ㄱ-ㅎ㉠-㉩가나다라마바사아\s,·、ㆍ/]+$/;   // 한글 자모/조합 마커 + 구분자 ([2026-07-20] 원문자 ㉠~㉩ 추가)
  var hasJamo=/[ㄱ-ㅎ㉠-㉩]/, comboCnt=0, ok=0;
  for(var i=0;i<opts.length;i++){
    var o=String(opts[i]||'').trim();
    if(!o) return false;
    /* [2026-10-19] 「[ㄱ, ㄴ, ㄹ] / [ㄷ, ㅁ, ㅂ]」 처럼 묶음 괄호를 두른 보기, 「자기관리방식 - ㄱ, ㄴ, ㄷ, ㄹ」 처럼 앞에 이름표를 단 보기도 조합형이다 — 못 알아봐 ㄱ~ㅂ 진술 해설이 선지 1~5번 자리에 붙었다(크리스 「ㄱ ㄴ ㄷ ㄹ ㅁ 하나식 설명하라니까」 intro25_7·intro23_32) */
    o=o.replace(/^[\uAC00-\uD7A3A-Za-z]{2,}\s*[-\u2013:]\s*(?=[\u3131-\u314E])/,'').replace(/[\[\]()]/g,'').trim();
    if(o.replace(/[\s,·、ㆍ\/]/g,'').length>14){   // 마커 조합은 짧음(일반 서술 보기 배제) — [2026-10-19] 띄어쓰기·쉼표는 빼고 잰다(「ㄱ, ㄴ, ㄹ / ㄷ, ㅁ, ㅂ」 가 17자라 떨어졌다)
      if(!q) return false;
      if(_longOK===null) _longOK=_longComboOK(opts, q);
      if(!_longOK) return false;
    }
    if(!markerOnly.test(o)) return false;
    if(hasJamo.test(o) || /[가나다라마바사아]/.test(o)) ok++;
    if(o.replace(/[\s,·、ㆍ/]/g,'').length>=2) comboCnt++;  // 2글자 이상 = 조합
  }
  return ok===opts.length && comboCnt>=1;           // 모든 보기가 마커형 + 최소 1개는 조합
}
// 조합 변형형: 보기는 일반형(서술)이나 '옳은 묶음 1개만 고르는' 유형(예 형성권으로만 연결된 것).
// 판별 = exp.ex 내용칸이 정확히 1개 & 그 인덱스 == ans-1. 데이터에 새 필드 안 넣음.
// 계산형 분리: 계산형은 exp.o가 정답 1칸만(oFilled<=1)·그래프 동반 → oFilled>=2 & 그래프없음으로 배제.
function isComboVariant(q){
  if(!q||!q.exp) return false;
  if(Array.isArray(q.ans)) return false;                         // 단일 정답만
  var ans=q.ans|0; if(!ans) return false;
  var ex=Array.isArray(q.exp.ex)?q.exp.ex:[];
  var idx=-1, cnt=0;
  for(var i=0;i<ex.length;i++){ if(ex[i]&&String(ex[i]).trim()){ cnt++; idx=i; } }
  if(cnt!==1 || idx!==ans-1) return false;                       // ex 내용 정확히 1칸 & 정답칸
  if(q.exp.graph && String(q.exp.graph).trim()) return false;    // 그래프 있으면 계산형
  if(String(ex[idx]||'').indexOf('\u2192')<0) return false;      // CV는 정답 예시에 '→' 항목분해가 있어야 함(일반 SC 정답-only 예시 오분류 방지)
  var o=q.exp.o||[];
  return o.filter(Boolean).length>=2;                            // 계산형(oFilled<=1) 배제
}
function verdictColor(t){
  if(!t) return '';
  // 색은 '선지 내용의 참/거짓'만 판정 (정답 여부는 ✅ 아이콘이 따로 표시 — '정답이다'는 색 마커 아님)
  // 거짓(빨강): 옳지 않다/적절하지 않다/틀리다/다르다/아니다(판정)/부적절 등
  const red=['옳지 않다','옳지않다','옳지 못','옳지 않은','옳지않은','적절하지 않다','적절하지않다','적절하지 않은','부적절','틀리다','틀린','맞지 않','일치하지 않','다르다','바르지 않','해당하지 않','해당되지 않','아니다'];   // [2026-12-19] 「맞다 / 아니다」 짝(크리스 heritage2022_chem_026) — 「아니다」 딱지 빨강
  // 참(초록): 옳다/적절하다/맞다/바르다/일치한다 등
  const grn=['옳다','옳은','적절하다','적절한','맞다','맞는','바르다','일치한다','참이다','해당한다','해당된다'];   // [2026-12-05] 「해당」 딱지가 색 없이 떴다(크리스 「해당 초록색 색칠 안 했다」 heritage2026_law_001) — 「해당하지 않」은 red 쪽 lastIndexOf 가 같은 자리를 잡아 동률 빨강
  // '부적절'이 있으면 그 안의 '적절'이 초록으로 잡히지 않도록 제거 후 초록 판정
  const tg=t.replace(/부적절/g,'').replace(/적절하지\s*않/g,'');
  let rPos=-1, gPos=-1;
  for(const m of red){ const i=t.lastIndexOf(m); if(i>rPos) rPos=i; }
  for(const m of grn){ const i=tg.lastIndexOf(m); if(i>gPos) gPos=i; }
  if(rPos<0 && gPos<0) return '';        // 판정어 없으면 중립(색 없음)
  return rPos>=gPos ? 'eo-red' : 'eo-grn';   // 동률이면 빨강 우선(부정 우선)
}
// 경제 수식 렌더링: 표시 직전에만 _아래첨자·^윗첨자·분수로 변환(데이터는 불변)
// allowBareFraction(맨분수 a/b)은 경제(econ)에서만 — 회계 콤마숫자·법규 축척 오변환 방지
function renderMath(text, allowBareFraction){
  if(text==null) return '';
  var s=String(text);
  var _stash=[];
  function _st(m){ _stash.push(m); return '\u0007'+(_stash.length-1)+'\u0008'; }
  // (00) <svg>…</svg> 보호
  s = s.replace(/<svg[\s\S]*?<\/svg>/gi, _st);
  // dia relation-diagram -> fixed-width <pre class="cc-dia"> (arrow alignment). stashed whole.
  // [2026-08-04] \s* 는 첫 줄의 들여쓰기까지 먹는다(전각 공백 U+3000 도 \s 에 걸린다).
  //   그래서 라벨을 화살표 위 가운데로 맞춘 패딩이 통째로 사라져 첫 줄만 왼쪽으로 밀렸다(기존 68건 중 7건).
  //   여는/닫는 태그 옆의 줄바꿈 하나만 걷어내고 들여쓰기는 그대로 둔다.
  s = s.replace(/\[dia\][ \t]*\r?\n?([\s\S]*?)\r?\n?[ \t]*\[\/dia\]/g, function(_m, inner){ var body=String(inner).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\r?\n/g,"<br>"); return _st('<pre class="cc-dia">'+body+'</pre>'); });
  /* [2026-11-29] 주고받기 관계도 [rel] — 사람은 네모 상자, 화살표는 길이 같게, 오가는 것은 화살표 한가운데(크리스 「화살표 길이는 내용이 적더라도 많더라도 균일하게」 「화살표 중간 정도에」).
     줄: 「乙 > 甲 : 토지」(→) · 「乙 < 甲 : 대금」(←) · 「乙 ..> 甲 : 등기(아직)」(점선 →) · 「↓ 그래서」(이음) · 「= 결과」(붉게). 같은 두 사람이 이어지면 상자 한 쌍 사이에 화살표를 겹친다. 글자로 그리던 [dia] 는 폰 글꼴마다 길이가 들쭉날쭉했다. */
  s = s.replace(/\[rel\][ \t]*\r?\n?([\s\S]*?)\r?\n?[ \t]*\[\/rel\]/g, function(_m, inner){ var e=function(t){ return String(t).trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }; var out=[], g=null;
    var flush=function(){ if(!g) return; out.push('<div class="cc-rel-g"><div class="cc-rel-p">'+e(g.a)+'</div><div class="cc-rel-as">'+g.r.map(function(r){ return '<div class="cc-rel-a '+r.k+'"><i></i><span>'+e(r.t)+'</span></div>'; }).join('')+'</div><div class="cc-rel-p">'+e(g.b)+'</div></div>'); g=null; };
    String(inner).split(/\r?\n/).forEach(function(l){ l=l.trim(); if(!l) return; var m=l.match(/^(.+?)\s*(\.\.>|<|>)\s*(.+?)\s*[:：]\s*(.+)$/);
      if(m){ var k=m[2]==='<'?'bw':(m[2]==='..>'?'fw dash':'fw'); if(!g||g.a!==m[1]||g.b!==m[3]){ flush(); g={a:m[1],b:m[3],r:[]}; } g.r.push({k:k,t:m[4]}); return; }
      flush(); if(/^↓/.test(l)) out.push('<div class="cc-rel-c">'+e(l)+'</div>'); else if(/^=/.test(l)) out.push('<div class="cc-rel-r">'+e(l.slice(1))+'</div>'); else out.push('<div class="cc-rel-t">'+e(l)+'</div>'); });
    flush(); return _st('<div class="cc-rel">'+out.join('')+'</div>'); });
  /* [2026-10-17] 루트 √(…)·√숫자 → 괄호 안을 덮는 가로줄 — 글자 「√(3²+3²)」 그대로 나와 깨져 보였다(크리스 「루트 깨졌다」). 안쪽은 아래 변환(첨자 등)을 그대로 탄다. */
  s = s.replace(/([×÷=+−][ \t]*)?√\(((?:[^()]|\([^()]*\))*)\)/g, function(_m, op, inner){ return _st('<span class="sqrt">'+(op||'')+'<span class="sq-r">√</span><span class="sq-b">')+inner+_st('</span></span>'); }).replace(/([×÷=+−][ \t]*)?√([0-9]+(?:\.[0-9]+)?)/g, function(_m, op, n){ return _st('<span class="sqrt">'+(op||'')+'<span class="sq-r">√</span><span class="sq-b">')+n+_st('</span></span>'); });
  s = s.replace(/\[u\]/g, function(){ return _st('<span class="ul">'); }).replace(/\[\/u\]/g, function(){ return _st('</span>'); });   // 밑줄 — 짝·순서도 안에서도 쓰게 먼저 바꾼다
  /* [2026-10-17] 짝 블록 [pair]틀린 것|맞는 것[/pair] → 위(✕)·화살표·아래(○)로 짝을 맞춘다 — 크리스 「원문 고침 위 아래로 짝이 맞게 화살표로 보여줄까? 지금 산만해보여」 「O x도 위아래 짝이 맞게」.
     [dia] 는 고정폭이라 긴 문장이 폰에서 옆으로 넘친다 — 이 칸은 줄을 접는다. 통째로 stash 해 아래 변환에 안 걸린다. */
  /* [2026-10-17] 기준 표 [tbl]제목|머리1: 머리2|줄이름: 값|*줄이름: 값[/tbl] — 제목 있는 진짜 표, 맨 앞 * 줄은 그 선지에 맞는 줄이라 붉게(크리스 「이게 무슨표인지 타이틀이 없고 표로 만들어 해당 선지 내용은 붉은색표시」). */
  s = s.replace(/\[tbl\]([^]*?)\[\/tbl\]/g, function(_m, body){ var e=function(t){ return String(t).trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/&lt;br\s*\/?&gt;/gi,'<br>'); };   /* [2026-11-30] 칸 안 <br> 은 줄바꿈으로(크리스 「한 줄씩 개행해서 지역별로」 중앙도매시장 표) */ var p=String(body).split('|').map(function(x){ return x.trim(); }).filter(Boolean); var ti=p.shift()||''; var _hdRaw=(p.shift()||''); if(/[;；]/.test(_hdRaw)){ var _hc=_hdRaw.split(/\s*[;；]\s*/); var _ox=function(v){ return /^\s*[OXox○×✕]\s*($|<br|[(（])/.test(String(v||'')); };   /* [2026-12-05] O·X 칸(뒤에 줄바꿈·괄호 덧말 있어도)과 그 칸 머리는 가운데 — 크리스 「공제랑 OX랑 라인이 맞아야지」 */ var _colOX=_hc.map(function(_h,ci){ return ci>0 && p.length>0 && p.some(function(x){   /* [2026-12-05] O·X 칸이 하나라도 있는 열은 머리 가운데(크리스 「영세율, 면세 타이틀 중앙정렬」) */ var c=(x.charAt(0)==='*'?x.slice(1):x).split(/\s*[;；]\s*/); return _ox(c[ci]); }); }); var _c0=p.map(function(x){ return String((x.charAt(0)==='*'?x.slice(1):x).split(/\s*[;；]\s*/)[0]||'').trim(); });   /* [2026-12-05] 첫 칸이 위 줄과 같으면 한 칸으로 합침(rowspan) — 크리스 「근본적 두 칸을 합쳐서 하나로」 */ var _tr=p.map(function(x,ri){ var hl=x.charAt(0)==='*'; if(hl) x=x.slice(1); var c=x.split(/\s*[;；]\s*/); return '<tr'+(hl?' class=\"hl\"':'')+'>'+_hc.map(function(_h,ci){ if(ci===0){ if(ri>0 && _c0[ri] && _c0[ri]===_c0[ri-1]) return ''; var _sp=1; while(ri+_sp<_c0.length && _c0[ri+_sp]===_c0[ri] && _c0[ri]) _sp++; } return ci===0?'<th'+(_sp>1?' rowspan="'+_sp+'"':'')+' style="'+(String(c[0]||'').trim().length<=6?'white-space:nowrap;':'')+(_colOX.some(Boolean)?'text-align:center;':'')+(_sp>1?'vertical-align:middle':'')+'">'+e(c[0]||'')+'</th>':'<td'+((_colOX.some(Boolean)||_ox(c[ci]))?' style="text-align:center"':'')+'>'+e(c[ci]||'')+'</td>'; }).join('')+'</tr>'; }).join(''); var _cw=_hc.map(function(h,ci){ var m=String(h||'').length; p.forEach(function(x){ var c=(x.charAt(0)==='*'?x.slice(1):x).split(/\s*[;；]\s*/); String(c[ci]||'').split(/<br\s*\/?>/i).forEach(function(l){ m=Math.max(m,l.trim().length); }); }); return Math.max(4,Math.min(m,40)); }); var _cwS=_cw.reduce(function(a,b){ return a+b; },0); var _cg='<colgroup>'+_cw.map(function(v){ return '<col style="width:'+Math.round(v*100/_cwS)+'%">'; }).join('')+'</colgroup>';   /* [2026-12-07] 칸 너비를 글 길이에 맞춤 · 글이 많으면(30자 넘게) 표를 화면보다 넓게 하고 좌우 스크롤(크리스 「이런건 표를 좀더 넓히자 하단 좌우 스크롤생겨도」) — 짧은 칸 좁게, 긴 칸 넓게(크리스 「이런건 내용 적은 칸 너비를 줄여야지」 taxacc_2024_taxlaw_036) */ return _st('<div class=\"cc-tbl\"><div class=\"cc-tbl-ti\">'+e(ti)+'</div><table'+(_cwS>30?' style="min-width:'+Math.min(40,Math.round(_cwS*0.6))+'em"':'')+'>'+_cg+'<thead><tr>'+_hc.map(function(h,hi){ return '<th'+(_colOX.some(Boolean)/* [2026-12-06] O·X 칸이 하나라도 있으면 여러 칸 표의 모든 칸·머리 가운데(크리스 「근거 중앙정렬」 taxacc_2022_taxlaw_002) */?' style="text-align:center"':'')+'>'+e(h)+'</th>'; })   /* [2026-12-05] 가운데 열이 생기면 그 열의 모든 칸과 첫 머리(구분)도 가운데(크리스 「어떤 연유로든 중앙정렬을 하면 … 하위 항목들도 다」) */.join('')+'</tr></thead><tbody>'+_tr+'</tbody></table></div>'); }   /* [2026-10-20] 여러 칸 표 — 머리줄을 ; 로 나누면 칸이 셋 이상(크리스 「표는 이것들의 공통 차별점을 구분해서 한눈에」 추정·간주·준용·부적용) */ var hd=_hdRaw.split(/[:：]/); var _ox2=p.length>0&&p.every(function(x){ var c=(x.charAt(0)==='*'?x.slice(1):x).split(/[:：]\s*/); c.shift(); return /^\s*[OXox○×✕]\s*$/.test(c.join(': ')); }); var _cs=_ox2?'text-align:center;':'';   /* [2026-12-05] 두 칸 표도 값 칸이 모두 O·X 면 머리·줄 이름 칸까지 가운데(여러 칸 표와 같게 · 크리스 「o x 들어가면 다 중앙정렬하기로 규칙 정했어」 heritage2026_soil_027) */ var tr=p.map(function(x){ var hl=x.charAt(0)==='*'; if(hl) x=x.slice(1); var c=x.split(/[:：]\s*/); var k=c.shift(); return '<tr'+(hl?' class="hl"':'')+'><th'+((String(k||'').trim().length<=12||_cs)?' style="'+(String(k||'').trim().length<=12?'white-space:nowrap;':'')+_cs+'"':'')+'>'+e(k)+'</th><td'+(/^\s*[OXox○×✕]\s*$/.test(c.join(': '))?' style="text-align:center"':'')+'>'+e(c.join(': '))+'</td></tr>';   /* [2026-12-05] O·X 한 글자 칸은 가운데(크리스 「OX 중앙정렬」) */ }).join(''); return _st('<div class="cc-tbl"><div class="cc-tbl-ti">'+e(ti)+'</div><table><thead><tr><th'+(_cs?' style="'+_cs+'"':'')+'>'+e(hd[0]||'')+'</th><th'+(_cs?' style="'+_cs+'"':'')+'>'+e(hd.slice(1).join(': '))+'</th></tr></thead><tbody>'+tr+'</tbody></table></div>'); });
  /* [2026-10-17] 기간 화살표 [span]시작 이름: 날짜|어떤 일 (기간)|끝 이름: 날짜[/span] — 시작일 왼쪽 끝·종료일 오른쪽 끝, 날짜 위에 무슨 날인지, 긴 화살표 위에 어떤 일·아래에 (기간)(크리스 「시작일 좌측 끝 종료일 우측 끝 시작종료일 위에 무슨날짜인지설명 긴 화살표 중간에 어떤일 기간()표시」). */
  s = s.replace(/\[span\]([^]*?)\[\/span\]/g, function(_m, body){ var e=function(t){ return String(t).trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }; var p=String(body).split('|'); var end=function(x,r){ var m=String(x||'').match(/^([^:：]*)[:：]\s*([^]*)$/); var lb=m?m[1]:'', d=m?m[2]:x; return '<div class="cc-span-end'+(r?' r':'')+'"><small>'+e(lb)+'</small><b>'+e(d)+'</b></div>'; }; var _four=p.length>=4; var mid=String(p[1]||'').trim(), pm=_four?null:mid.match(/^([^]*?)\s*([(（][^()（）]*[)）])\s*$/), mt=pm?pm[1]:mid, mp=_four?String(p[2]||'').trim():(pm?pm[2]:''); return _st('<div class="cc-span">'+end(p[0])+'<div class="cc-span-mid"><span class="t">'+e(mt)+'</span><span class="ar"></span><span class="p">'+e(mp)+'</span></div>'+end(_four?p[3]:p[2],1)+'</div>'); });   /* 네 칸이면 시작|위 글|아래 글|끝 — 「경과기간 (4년 5개월)」처럼 아래에도 이름을 단다(크리스 2026-10-17) */
  /* [2026-10-17] 면적 겹침 [area]실제 이름: 가로m × 세로m|기준 이름: 넓이m²[/area] — 실제는 실선 네모(치수·넓이), 기준은 점선 네모로 같은 비율에 겹쳐 모자라는지 남는지 보인다(크리스 「면적을 표시하는 좋은 방법?」 「네모로 그릴까」 → 겹침 고름). */
  s = s.replace(/\[area\]([^]*?)\[\/area\]/g, function(_m, body){ var e=function(t){ return String(t).trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }; var p=String(body).split('|'); var sp=function(x){ var m=String(x||'').match(/^([^:：]*)[:：]([^]*)$/); return m?[m[1].trim(),m[2]]:['',String(x||'')]; }; var a=sp(p[0]), b=sp(p[1]); var am=a[1].match(/([0-9.]+)\s*m?\s*[×xX*]\s*([0-9.]+)/), bm=b[1].match(/([0-9.]+)/); if(!am||!bm) return _m; var w=+am[1], h=+am[2], A=w*h, S=+bm[1]; if(!(w>0&&h>0&&S>0)) return _m; var r=Math.sqrt(S/A), sw=w*r, sh=h*r, k=Math.min(150/Math.max(w,sw),160/Math.max(h,sh)); var f=function(n){ return Math.round(n*100)/100; }; var px=function(n){ return Math.round(n*k); }; var big=Math.max(h,sh); var res=A>=S?('실제 '+f(A)+'m² ≥ '+e(b[0]||'기준')+' '+f(S)+'m² — 채움'):('실제 '+f(A)+'m² < '+e(b[0]||'기준')+' '+f(S)+'m² — '+f(S-A)+'m² 모자람'); return _st('<div class="cc-area"><div class="cc-area-cap">'+e(a[0])+'</div><div class="cc-area-fig" style="width:'+(px(Math.max(w,sw))+40)+'px;height:'+(px(big)+24)+'px">'+'<span class="cc-area-w" style="width:'+px(w)+'px">'+f(w)+'m</span><span class="cc-area-h" style="height:'+px(h)+'px">'+f(h)+'m</span>'+'<div class="cc-area-act" style="width:'+px(w)+'px;height:'+px(h)+'px"><span>실제 '+f(A)+'m²</span></div>'+'<div class="cc-area-std" style="width:'+px(sw)+'px;height:'+px(sh)+'px"><span>'+e(b[0]||'기준')+' '+f(S)+'m²</span></div>'+'</div><div class="cc-area-res">'+res+'</div></div>'); });
  /* [2026-10-17] 예시 안 그래프 [grp]grp_id[/grp] — 그 선지에 맞는 그래프 마스터를 예시 칸에 바로 그린다(크리스 「예시마다 그래프 넣어주라 · 그 선지에 맞는」). 그래프가 아직 안 받아졌으면 자리만 두고 받은 뒤 채운다. */
  s = s.replace(/\[grp\]\s*(grp_[a-z0-9_]+)\s*\[\/grp\]/g, function(_m, id){ var h=(typeof _grpCache!=='undefined'&&_grpCache[id]&&typeof grpRenderOne==='function')?grpRenderOne(_grpCache[id]):''; if(!h && typeof _mGet==='function'){ try{ _mGet('graphs', id).then(function(){ document.querySelectorAll('.grp-ph[data-grp="'+id+'"]').forEach(function(el){ if(!el.innerHTML && _grpCache[id]) el.innerHTML=grpRenderOne(_grpCache[id]); }); }); }catch(_){} } return _st('<div class="grp-ph" data-grp="'+id+'">'+h+'</div>'); });
  s = s.replace(/\[pair\]([\s\S]*?)\[\/pair\]/g, function(_m, body){ var e=function(t){ return String(t).trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }; var p=String(body).split('|'); var dflt = p.length>=3 ? ['지문','선지','바른 고침'] : ['틀린 예','바른 예']; var _allLb=p.length>3 && p.every(function(x){ return /^\s*[^:：\n]{1,8}?\s*[:：]\s+/.test(x); }); var rows=(_allLb?p:p.slice(0,3)).map(function(x,k){ if(!_allLb&&k===2&&p.length>3) x=p.slice(2).join('|'); var m=String(x).match(/^\s*([^:：\n]{1,8}?)\s*[:：]\s+([\s\S]*)$/); var lb=m?m[1]:dflt[k], t=m?m[2]:x; var tone=/^(틀린 예|잘못)/.test(lb)?'x':(/^바른/.test(lb)?'o':'src'); return '<div class="cc-pair-'+tone+'"><b>'+e(lb)+'</b>'+e(t)+'</div>'; }); return _st('<div class="cc-pair">'+rows.join('')+'</div>'); });   /* [2026-10-17] 칸마다 이름이 있으면 몇 줄이든 다 그린다(기준 표) — 셋까지만 그려 넷째 줄이 셋째에 뭉쳤다(크리스 「표가 어딨어?」) */   /* 이름표가 있으니 화살표는 뺀다(크리스 「이런형태는 화살표 빼자」) */   // 이름표 짝 칸 — 칸마다 「이름: 내용」(이름 없으면 두 칸=틀린 예→바른 예, 세 칸=지문→선지→바른 고침). ○✕ 는 헷갈려 쓰지 않는다(크리스 「지문 선지가 맞겠다」)
  /* [2026-10-17] 밑줄 [u]…[/u] — 지문의 ㉠~㉣ 범위처럼 원래 시험지의 밑줄을 살린다(크리스 「ㄱ 부터 ㄹ 이 어디까지인지는 밑줄로할까?」). */
  /* [2026-10-17] 순서도 블록 [flow]단계|단계|…[/flow] → 번호 칸과 ↓ 로 내려가는 순서도 — 크리스 「이거 계산형 5단계처럼 표시하자 순서도처럼」(SQL 실행 차례).
     칸마다 「머리: 내용」이면 머리를 굵게. 통째로 stash 해 아래 변환에 안 걸린다. */
  s = s.replace(/\[flow\]([\s\S]*?)\[\/flow\]/g, function(_m, body){ var e=function(t){ return String(t).trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }; var st=String(body).split('|').map(function(x){return x.trim();}).filter(Boolean); var h=st.map(function(x,i){ var m=x.match(/^([^:：]{1,40})[:：]\s*([\s\S]*)$/); var t=m?('<b>'+e(m[1])+'</b> '+e(m[2])):e(x); return (i?'<div class="cc-flow-ar">↓</div>':'')+'<div class="cc-flow-st"><span class="cc-flow-n">'+(i+1)+'</span><span class="cc-flow-t">'+t+'</span></div>'; }).join(''); return _st('<div class="cc-flow">'+h+'</div>'); });
  /* [2026-08-07] 수식 블록 [eq]…[/eq] → 가운데 정렬 <div class="cc-eq">.
     왜 태그가 필요한가: 분수 렌더는 이미 아래에 있지만 (변수/한글단위)·맨분수는 **경제 전용**이다
     (전 과목에 풀면 1/3000 축척·회계 콤마숫자·날짜가 분수로 깨진다 — allowBareFraction 주석 참조).
     그래서 한글 분모 수식은 지금껏 SVG 그래프로 그려야 했다.
     [eq] 안에서만 allowBareFraction 을 켜면 밖은 그대로 두고 수식만 제대로 나온다.
     관계도 [dia] 와 같은 방식 — 새 컬렉션·마스터 없이 본문 텍스트 안에 산다.
     ⚠ 통째로 stash 한다. 안 그러면 만들어 낸 <span class="frac"> 을 아래 태그 보호 규칙이 다시 훑는다. */
  /* 분수는 **{분자 / 분모}** 로 적는다. 기존 괄호분수 (a/b) 도 블록 안에서는 그대로 먹지만,
     분모에 괄호가 또 있으면(계획기간(년)) 괄호 규칙이 못 읽는다 — 중괄호는 그걸 확실히 가른다.
     분자·분모는 따로 renderMath 를 돌려 첨자·중첩분수까지 살리고, 자리표시자로 빼 둬
     바깥 렌더가 이미 만든 태그를 다시 훑지 않게 한다. */
  s = s.replace(/\[eq\][ \t]*\r?\n?([\s\S]*?)\r?\n?[ \t]*\[\/eq\]/g, function(_m, inner){
    var _fr=[];
    /* [2027-01-01] 앞에서 빼 둔 √·밑줄 자리표시를 안쪽 renderMath 가 제 것으로 읽어 지웠다 → 다른 글자로 숨겼다가 되돌린다(chm24_s4_19) */
    var body=String(inner).replace(/\u0007/g,'\uE001').replace(/\u0008/g,'\uE002').replace(/\{([^{}]*?)\s*\/\s*([^{}]*?)\}/g, function(_x,a,b){ _fr.push([a,b]); return '@@FR'+(_fr.length-1)+'@@'; });
    var out=renderMath(body, true).replace(/@@FR(\d+)@@/g, function(_x,i){
      return '<span class="frac"><span class="fn">'+renderMath(_fr[+i][0],true)+'</span><span class="fd">'+renderMath(_fr[+i][1],true)+'</span></span>'; });
    return _st('<div class="cc-eq">'+out.replace(/\uE001/g,'\u0007').replace(/\uE002/g,'\u0008')+'</div>');
  });
  // (0) 절댓값 |…/…| → nowrap span(내부 / 는 \u0004). 통째로 보호(태그 슬래시가 분수로 오인되는 것 방지)
  s = s.replace(/\|([^|]*\/[^|]*)\|/g, function(m, inner){ return _st('<span style="white-space:nowrap">|'+inner.replace(/\//g,'\u0004')+'|</span>'); });
  // (00b) 남은 정상 HTML 태그(표·div·br·b 등) 보호 → 태그 내부 / 가 분수로 안 잡힘
  s = s.replace(/<\/?[A-Za-z][A-Za-z0-9]*(?:\s[^<>]*)?\/?>/g, _st);
  // (00c) 태그 밖 수학 부등호 < > → 엔티티(오파싱 방지)
  s = s.replace(/</g,'&lt;').replace(/>/g,'&gt;');
  /* [2026-10-19] 「정답은 ④.」 의 원번호는 「4번」으로 — 「4. 」로 바꾸면 뒤 마침표와 겹쳐 「4..」가 되고 번호 목록처럼 줄이 끊겼다(크리스 「정답은 4번 이렇게 끝내면 되는데 4.. 왜 이렇게하지?」 intro25_37) */
  /* [2026-12-05 저녁 크리스 「원래대로 돌리자」 「원안에 숫자 안돼」 메뉴 「지문까지 전부 빼기」] 낮의 ①②③ 그대로를 되돌려 다시 1. 2. 3.·「3번」으로 */ s = s.replace(/(정답(?:은|는|:)?\s*[^\s\u2460-\u2473]{0,24}?)([\u2460-\u2473])/g, function(_m, pre, c){ return pre+(c.charCodeAt(0)-9311)+'번'; });
  s = s.replace(/[\u2460-\u2473]\s*/g, function(m){ return (m.charCodeAt(0)-9311)+'. '; });   // ①②③ 원번호 → 1. 2. 3. (답답함 완화)
  // (1) 괄호 분수 (a/b) 숫자/숫자 [전 과목]
  s = s.replace(/\((\d+)\/(\d+)\)/g, '\u0001$1\u0002$2\u0003');
  if(allowBareFraction){
    // (1b) 괄호 분수(변수·한글단위 분모) (P_X/P_Y),(150/시간) [econ]
    s = s.replace(/\(([^()\/\u0001-\u0003\u0007\u0008]+)\/([^()\/\u0001-\u0003\u0007\u0008]+)\)/g, '\u0001$1\u0002$2\u0003');
    // (1c) 변수/변수 경제 비율 → 분수 [econ]: 양변이 수학변수(문자+선택 _첨자·^첨자), 이미지·날짜·한글분모·∂·√·and/or 제외
    s = s.replace(/(?<![A-Za-z0-9_^:\/\u221A\u2202\uAC00-\uD7A3])([A-Za-z][A-Za-z0-9]{0,3}(?:_[A-Za-z0-9]+)?(?:\^[A-Za-z0-9]+)?)\/([A-Za-z][A-Za-z0-9]{0,3}(?:_[A-Za-z0-9]+)?(?:\^[A-Za-z0-9]+)?)(?![A-Za-z0-9_:\/\u221A\uAC00-\uD7A3])/g, function(m,a,b){ var stop=/^(and|or|per|the|of|to|in|on|km|kg|cm|mm)$/i; if(stop.test(a)||stop.test(b)) return m; return '\u0001'+a+'\u0002'+b+'\u0003'; });
    // (2) 맨 분수 숫자/숫자 [econ]
    s = s.replace(/(?<![\d\/.,])(\d+)\/(\d+)(?![\d\/])/g, '\u0001$1\u0002$2\u0003');
  }
  // (3) 윗첨자
  s = s.replace(/\^(\([^)]*\)|\u0001[^\u0003]*\u0003|[A-Za-z0-9]+)/g, function(m,g){ return '<sup>'+g.replace(/^\(|\)$/g,'')+'</sup>'; });
  // (4) 아래첨자
  s = s.replace(/_([A-Za-z0-9]+)/g, '<sub>$1</sub>');
  // (5) 분수 플레이스홀더 → HTML
  s = s.replace(/\u0001([^\u0002]+)\u0002([^\u0003]+)\u0003/g, '<span class="frac"><span class="fn">$1</span><span class="fd">$2</span></span>');
  // 복원: 보호분(태그·svg·절댓값), \u0004→/
  /* [2026-08-23] 수식이 줄 끝에서 잘리는 문제.
     `Y = 2,200 + 5G −` 에서 줄이 끊기고 다음 줄이 `100r이다` 로 시작하면 식이 두 동강 난다.
     연산자와 뒤따르는 항을 붙여 두면(공백 → nbsp) 줄바꿈이 연산자 앞에서만 일어나,
     끊겨도 `+ 0.8(Y−200)` 처럼 온전한 조각으로 넘어간다.
     복원 직전에서 돌리는 이유: 진짜 태그는 모두 스태시로 빠져 있어 태그 속을 건드리지 않는다. */
  s = s.replace(/([=+−×÷])[ 	]+(?=\S)/g, '$1 ');   // 연산자+다음항 묶기(nbsp)
  /* [2026-12-23] 숫자와 단위 묶기(nbsp) — 「15 ℃」「30.0 kL」가 줄 끝에서 갈라졌다(크리스 「15도 이것도 한 단어잖아 끊기지 않게 묶어서 개행해」). 모든 시험에 한 번에. [2027-01-01] 빈칸 하나일 때만 — 표 보기 「100  A」의 A를 단위로 읽어 열 사이 두 칸이 줄어 표가 안 나왔다(dat24_s4_15) */
  s = s.replace(/(\d)[ \t](?=(?:℃|°C?|%|‰|㎡|㎥|[kKmMμµnGc]?(?:L|l|m|g|t|W|V|A|Hz|Pa|N|J|Wh|VA|bar|s|in|ft|lb|ppm|ppb|rpm|dB|lx|cal|mol|Ω|bps|B))(?:[²³]|\/[A-Za-z²³]+)?(?![A-Za-z]))/g, '$1 ');
  /* [2026-10-17] 가운뎃점(ㆍ·) 뒤에서 줄을 바꿀 수 있게 — 크리스 「개행시 단어만 안 끊기게 꽉 채워야지」.
     word-break:keep-all 이라 「전기차충전ㆍ소규모전력중개ㆍ재생에너지전기공급을」이 한 낱말로 묶여 통째로 다음 줄로 넘어가 앞줄이 비었다. */
  s = s.replace(/([ㆍ·・])(?!\s)/g, '$1<wbr>');
  /* [2026-10-17] ㉠~㉻ 를 표시 칸으로 — 지문에선 색 칩, 해설에선 누르면 지문의 같은 표시로 올라간다(크리스 「㉠·㉡ 표시를 눈에 띄게」). */
  s = s.replace(/\[m\]([\s\S]*?)\[\/m\]/g, '<span class="mw">$1</span>');   // [2026-12-05] ㉠이 가리킨 단어 [m]…[/m] 를 ㉠과 같은 색으로(크리스 「선택한 거 색깔 넣으라니까」)
  s = s.replace(/([㉠-㉻])/g, '<span class="mk" data-mk="$1">$1</span>');
  /* [2026-12-23] 데이터의 굵은 글씨(<b>·<strong>)는 빼고 보통 글씨로 — 계산형 끝 줄이 통째로 굵게 보였다(크리스 「갑자기 볼드를 왜 넣어? 볼드 쓰지 마.」). 화면이 만든 굵게(표·짝 칸 이름표)는 아직 스태시 안이라 안 건드린다. */
  s = s.replace(/<\/?(?:b|strong)(?:\s[^>]*)?>/gi, '');
  for(var _k=0; _k<3 && /\u0007\d+\u0008/.test(s); _k++) s = s.replace(/\u0007(\d+)\u0008/g, function(m,i){ return _stash[+i]||''; });   // 짝·순서도 안에 밑줄이 들어 있으면 두 겹 — 다 풀릴 때까지
  s = s.replace(/\u0004/g, '/');
  return s;
}
// 문항이 경제(econ)인지 — id 접두 'e' 또는 과목코드 econ
function isEconQ(q){
  if(!q) return false;
  if(q._subj==='경제학원론') return true;
  var id=String(q.id||'');
  return /^e\d/.test(id);   // e22_1, e26_2 …
}
// 문항 텍스트 렌더: renderMath 적용(경제면 맨분수 허용)
/* [2026-10-19] 「…다」로 맺지 않는 문장 끝에는 마침표를 찍지 않는다 — 「정답은 2번.」 → 「정답은 2번」, 「단가 2,500,000원/m².」 → 마침표 없음(크리스 「문장이 뭐뭐다 이렇게 맺음말로 끝나지 않을때는 마침표를 넣지말자」 intro24_37).
   「다」「요」 끝·「…다(제5조).」 처럼 괄호 앞이 「다」인 것·줄머리 번호표(1. ㄱ. A.)·소수점·말줄임은 그대로 둔다. 화면 전용 — 원문은 안 바꾼다. */
function _dropNonFinalDot(h){ try{ h=String(h==null?'':h);
  return h.replace(/([^\s>.])((?:<\/[a-zA-Z]+>)*)\.(?=\s|$|<)/g, function(m, c, tags, off){
    if(c==='다'||c==='요') return m;
    // [2026-12-26] 「…고 하자. 건물이」처럼 다·요 말고 다른 끝말(자·라·까·지·네·죠·오)로 끝난 문장 뒤에 글이 더 이어지면 점을 남긴다 — 두 문장이 붙어 보였다(기출2 techadvisor2025_s1_015). 맨 끝 「정답은 2번.」은 지금대로 뺀다
    if('자라까지네죠오'.indexOf(c)>=0 && /[가-힣A-Za-z0-9]/.test(h.slice(off+m.length).replace(/<[^>]*>/g,''))) return m;
    // [2026-11-17] 날짜 「2024. 2. 1」의 연·월 점은 지우지 않는다 — 「2024 2 1」로 나왔다(크리스 변리사 patent2026_ip_003)
    if(/[0-9]/.test(c)){ var _bf=h.slice(0, off+1).replace(/<\/?(?:td|th|tr|br|div|p|li)\b[^>]*>/gi,' ').replace(/<[^>]*>/g,''), _af=h.slice(off+m.length).replace(/<[^>]*>/g,'');
      if((/(^|[^\d])(?:\d{4}|\d{2}[×xX]\d)$/.test(_bf) || /(?:\d{4}|\d{2}[×xX]\d)\.\s?\d{1,2}$/.test(_bf)) && /^\s?\d{1,2}(?!\d)/.test(_af)) return m; }   // 연·월 뒤 점만 남기고 일 뒤 끝 점은 뺀다(크리스 「끝 점은 빼고」) · [2026-11-18] 일 뒤 끝 점이 없어도 연·월 점은 남긴다(ip2026_005 그래프)
    var before=h.slice(0, off+1).replace(/<[^>]*>/g,'');
    // [2026-10-22] 영문 이름 머리글자 「N. Gilbert」「A. Bandura」의 점은 지우지 않는다 — 「(N Gilbert & H Specht)」로 나왔다(기출1번방 sw20_2_52)
    if(/[A-Z]/.test(c) && !tags && /(^|[^A-Za-z])[A-Z]$/.test(before)) return m;
    // [2026-11-25] 영어 문장 끝 점은 둔다 — 무역영어 지문이 「too high The price … market We would」로 붙어 나왔다(크리스 customs2026_trade_001). 앞 40자에 한글이 없고 영문·%·따옴표로 끝나면 영어 문장(숫자 끝은 날짜 규칙 때문에 빼 둔다)
    if(/[A-Za-z%'"’”]/.test(c) && !/[가-힣]/.test(before.slice(-40))) return m;
    if(c===')'){ var t=before.replace(/\s*\([^()]*\)$/,''); if(/[다요]$/.test(t)) return m; }
    var line=before.split(/\n/).pop();
    var raw=h.slice(0, off+1); var cut=Math.max(raw.lastIndexOf('<br'), raw.lastIndexOf('<div'), raw.lastIndexOf('<p'), raw.lastIndexOf('<li'), raw.lastIndexOf('\n'));
    var seg=(cut>=0? raw.slice(cut) : raw).replace(/^<[^>]*>/,'').replace(/<[^>]*>/g,'');
    if(/^\s*[0-9A-Za-z\u3131-\u314E\uAC00-\uD7A3]{1,2}$/.test(seg) || /^\s*[0-9A-Za-z\u3131-\u314E\uAC00-\uD7A3]{1,2}$/.test(line)) return m;
    return c+tags; });
}catch(e){ return h; } }
/* [2027-01-01] 프로그램 코드의 이름 속 밑줄(get_average·__init__)·^ 이 첨자로, 빈 괄호 main() 이 빈칸 괄호로 바뀌지 않게 잠깐 다른 글자로 바꿔 둔다(기출2 cmp22_s4_6·cmp24_s4_18). 코드가 아닌 글에서는 밑줄 든 함수 이름만 지킨다. */
function _codeKeep(t){
  var call=/\b(?!(?:while|if|for|switch|return)\()([A-Za-z_]\w*)\(\)/g, us=function(m){ return m.replace(/_/g,'\uE003'); };
  if(/#include\b|\bprintf\s*\(|\bdef\s+\w+\s*\(|\bSystem\.out\.|\bpublic\s+(?:static|class|void|int)\b|\b(?:int|void)\s+main\s*\(/.test(t))
    return t.replace(call,'$1\uE005').replace(/[A-Za-z0-9_]*_[A-Za-z0-9_]*/g, us).replace(/\^/g,'\uE004');
  return t.replace(/\b[A-Za-z]{2,}(?:_[A-Za-z0-9]{2,})+(?=\()|\b__[a-z]+__\b|\b(?!MRTS_)(?=\w*[A-Z]{4})[A-Z]{2,}(?:_[A-Z]{2,})+\b/g, us).replace(/\b([A-Za-z_]\w*\.[A-Za-z_]\w*)\(\)/g,'$1\uE005').replace(/([A-Za-z]\uE003\w+)\(\)/g,'$1\uE005');
}
function _codeBack(h){ return h.replace(/\uE003/g,'_').replace(/\uE004/g,'^').replace(/\uE005/g,'()'); }
function rm(text, q){ text=_codeKeep(String(text==null?'':text)).replace(/\([  ]?\)/g,'(  )');   /* [2026-11-26] 빈칸 괄호 「()」가 들여올 때 붙어 버림 — 화면에서만 넓혀 보인다(크리스 「괄호가 너무 붙어 있어」 customs2026_trade_003). 글자는 그대로 */
  return _codeBack(_dropNonFinalDot(renderMath(text, isEconQ(q)).replace(/(^|[^A-Za-z0-9_])(m|cm|km)([23])(?![0-9A-Za-z_])/g, '$1$2<sup>$3</sup>'))); }   /* [2026-10-18] 원문 「145.450m2」 같은 넓이·부피 단위를 윗첨자로(크리스 「제곱미터 윗첨자가 없네」 「m2 말이야」 re2 taxreg23_4) — 숫자 바로 뒤 m2·m3·cm2·km2 만. 원문 글자는 그대로 둔다 */
/* [2026-08-23] 해설(exp.o) 전용 — 줄바꿈을 살린다.
   데이터에는 ①②③ 단계마다 
 이 들어 있는데 rm 은 그대로 흘려 버려 한 문단으로 뭉쳤다.
   단계가 여럿인 계산형 해설이 통째로 붙어 읽기 어려웠다. */
function rmML(text, q){
  /* 줄바꿈이 있으면 그대로 살리고, 없더라도 **번호별로는** 끊는다.
     예전 해설은 줄바꿈 없이 `…이다. 2. LM곡선…` 처럼 이어 쓴 것이 많다.
     마침표 뒤의 `숫자. ` 앞에서만 끊어 소수점(0.8)·천단위(1,500)는 건드리지 않는다. */
  return expNoteHTML(text, q).replace(/([^\d])([.\u3002])(?:<br>|\s)+(?=\d+\.\s)/g, '$1$2<br>');   /* [2026-10-16] 마침표 앞이 숫자면(판례 날짜 2024. 7. 18.) 끊지 않는다 — 크리스 「해설 날짜가 개행이 이상한데」 */
}
function expNoteHTML(text, q){
  return rm(text, q)
    .replace(/\r\n?/g, '\n')
    .replace(/(^|\n)\s*([↓→])\s*(?=\n|$)/g, '$1<span class="note-arrow">$2</span>')
    .replace(/\n/g, '<br>');
}
// q 본문에서 ○로 시작하는 연속 줄을 문단 불릿으로(원문 텍스트 보존, 보이는 모양만 정리). ○ 없으면 그대로 통과.
/* [2026-10-17] 긴 지문 보기 좋게 — 줄 첫머리의 <제목> 마다 칸을 나누고 제목을 굵은 머리로(크리스 「〈제목〉마다 칸 나누기」).
   제목이 하나도 없으면 원문 그대로 둔다. 공문서 칸은 「수신 · 제목」 앞에서 줄을 바꾼다. 데이터(jaryo)는 손대지 않는다. */
function _jaryoSections(html){
  var lines=String(html==null?'':html).split('\n'), secs=[], cur={ti:null, body:[]}, hit=0;
  lines.forEach(function(ln){
    var m=ln.match(/^\s*(?:&lt;|<)([^&<>]{1,40})(?:&gt;|>)\s*(.*)$/);   // 지문의 <제목> 은 날글자로 들어오기도, &lt; 로 들어오기도 한다
    if(m && !/[가-힣]/.test(m[1])) m=null;   // <u>·<b> 같은 HTML 태그는 제목이 아니다 — 한글이 든 <제목> 만(2026-10-17 한국사 「<u>그</u>」가 「u」 칸이 됨)
    if(m){ hit++; if(cur.ti!==null||cur.body.join('').trim()) secs.push(cur); cur={ti:m[1], body:m[2]?[m[2]]:[]}; }
    else cur.body.push(ln);
  });
  secs.push(cur);
  if(!hit) return html;
  return secs.map(function(sc){
    var bd=sc.body.join('\n').replace(/^\n+|\n+$/g,'');
    if(sc.ti && /공문/.test(sc.ti)) bd=bd.replace(/\s(수신|제목)\s/g, function(_m,k){ return '\n<b class="jr-k">'+k+'</b> '; });
    if(sc.ti===null) return bd;
    var mono=/SQL|코드|릴레이션|테이블|프로그램|의사\s*코드/i.test(sc.ti) ? ' jr-mono' : '';
    // [2026-10-17] 릴레이션·테이블 칸은 진짜 표로 — 띄어쓰기로 맞춘 열은 폰 글꼴에서 한글 폭이 달라 어긋났다(크리스 2026-10-17 화면).
    //   두 칸 이상 띄운 곳을 열 경계로 읽고, 열 수가 같은 줄이 둘 이상 이어지면 표로 바꾼다. 첫 줄 한 낱말(릴레이션 이름)은 표 위 머리로 둔다.
    if(/릴레이션|테이블/.test(sc.ti)){
      var L=bd.split('\n'), nm='', rows=[];
      L.forEach(function(x){ var c=x.trim().split(/\s{2,}/); if(c.length>=2) rows.push(c); else if(x.trim()&&!rows.length) nm=x.trim(); });
      if(rows.length>=2 && rows.every(function(r){return r.length===rows[0].length;})){
        var th='<tr>'+rows[0].map(function(c){return '<th>'+c+'</th>';}).join('')+'</tr>';
        var tb=rows.slice(1).map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>';}).join('')+'</tr>';}).join('');
        return '<div class="jr-sec"><div class="jr-sec-ti">'+sc.ti+(nm?' · '+nm:'')+'</div><div class="jr-tbl"><table><thead>'+th+'</thead><tbody>'+tb+'</tbody></table></div></div>';
      }
    }   // 코드·표 칸은 고정폭 — 띄어쓰기로 맞춘 열이 줄을 선다
    return '<div class="jr-sec'+mono+'"><div class="jr-sec-ti">'+sc.ti+'</div><div class="jr-sec-bd">'+bd+'</div></div>';
  }).join('');
}
/* [2026-10-17] 표 선지 — 선지 글이 여러 줄이고 줄마다 두 칸 이상 띄운 곳으로 열이 같게 나뉘면 작은 표로 그린다(크리스 「선지도 작은 표로」 · SQL 실행 결과 문항).
   데이터는 줄바꿈·띄어쓰기만 바꾼다(글자 그대로). 조건이 안 맞으면 원래대로 둔다. */
function _optTbl(html){
  var L=String(html==null?'':html).split('\n').map(function(x){return x.trim();}).filter(Boolean); if(L.length<2) return html;
  var R=L.map(function(x){return x.split(/\s{2,}/);}); if(R[0].length<2 || !R.every(function(r){return r.length===R[0].length;})) return html;
  return '<table class="opt-tbl"><thead><tr>'+R[0].map(function(c){return '<th>'+c+'</th>';}).join('')+'</tr></thead><tbody>'+R.slice(1).map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';
}
/* [2026-10-17] 지문 해석 칸 — exp.s 가 「[지문 해석] … ▶ 풀이」 꼴이면 위에 별도 칸(지문 원문 · 해석)을, 아래에 풀이를 따로 그린다.
   크리스 「지문 해석 위에 지문도 보여주자 · 지문 해석 별도로 영역 잡아서 · ▶ 하고 해설 시작하는데 그냥 별도 해설 공간 마련해 · 아까 국어 문제 정리하듯」. 데이터는 그대로. */
function _noteWithTr(q){
  var s=String((q.exp&&q.exp.s)||''), m=s.match(/^\s*\[지문\s*해석\]\s*([\s\S]*?)(?:\s*▶\s*([\s\S]*))?$/);
  if(!m) return '<div class="note">'+expNoteHTML(s,q)+'</div>';
  var src=q.jaryo?String(q.jaryo).replace(/\[\/?u\]/g,''):'';
  var box='<div class="tr-box"><div class="tr-ti">지문 해석</div>'+(src?'<div class="tr-row"><b>지문</b><div class="tr-src">'+_jaryoDots(rm(src,q))+'</div></div>':'')+'<div class="tr-row"><b>해석</b><div>'+_jaryoDots(rm(((m[1].match(/[①-⑳]/g)||[]).length>=2?m[1].replace(/(\S)\s*([①-⑳])/g,'$1<br>$2'):m[1]).replace(/(\S)\s*○/g,'$1<br>○'),q))+'</div></div></div>';   /* [2026-11-26] 지문·해석의 ○ 진술은 문제 자료와 같은 작은 점으로, 해석도 ○마다 줄을 나눈다(크리스 「문제랑 해설에 표시된 점이 달라」 customs2026_trade_003) */
  return box+(m[2]&&m[2].trim()?'<div class="note">'+_exSecs(m[2],q)+'</div>':'');
}
/* [2026-11-27] 해석 뒤 「▶ 구문: … ▶ 정답 근거: …」를 제목 붙은 칸으로 나눈다 — 같은 제목이 여럿이면 1·2 번호(크리스 「해설 보기가 너무 어렵다」 customs2026_trade_001) */
/* [2026-11-30] 지문 문장 풀이: 문장 · 끊어 읽기(덩어리마다 한 줄) · 단어(낱말마다 한 줄) · 뜻 을 이름 붙여 나눈다(크리스 「단어랑 끊어읽기 구분하고 · 너무 붙어 있잖아」 customs2026_trade_020) */
function _trLines(b,q){
  var _L=String(b).split('\n'), _ko=''; _L=_L.filter(function(l){ var mm=l.trim().match(/^·\s*뜻\s*[:：]\s*([\s\S]*)$/); if(mm){ _ko=mm[1]; return false; } return true; });   /* 영어 문장 바로 밑에 우리말 문장을 짝으로(크리스 「영어랑 대칭으로 나와야지」) */
  return _L.map(function(l){ l=l.trim(); if(!l) return '';
    var m;
    if(/^["“]/.test(l)) return '<div class="tr-pair"><div class="tr-sent">'+rm(l,q)+'</div>'+(_ko?'<div class="tr-sent-ko">'+rm(_ko,q)+'</div>':'')+'</div>';
    if((m=l.match(/^·\s*끊어\s*읽기\s*[:：]\s*([\s\S]*)$/))) return '<div class="ex-h tr-lab">끊어 읽기</div><div class="tr-chunks">'+m[1].split(/\s+\/\s+/).map(function(x){ return '<div>'+rm(x,q)+'</div>'; }).join('')+'</div>';
    if((m=l.match(/^·\s*([\s\S]*=[\s\S]*)$/))) return '<div class="ex-h tr-lab">단어</div><div class="tr-chunks">'+m[1].split(/\s*,\s*(?=[A-Za-z])/).map(function(x){ return '<div>'+rm(x,q)+'</div>'; }).join('')+'</div>';
    return '<div>'+expNoteHTML(l,q)+'</div>'; }).join('');
}
function _exSecs(t,q){
  var secs=String(t).split(/\s*▶\s*/).filter(function(x){return x.trim();}).map(function(x){var h=x.match(/^([^:：\n]{1,12})[:：]\s*([\s\S]*)$/);return h?{h:h[1].trim(),b:h[2]}:{h:'',b:x};});
  var cnt={},no={}; secs.forEach(function(s){cnt[s.h]=(cnt[s.h]||0)+1;});
  return secs.map(function(s){no[s.h]=(no[s.h]||0)+1;var h=s.h?(s.h+(cnt[s.h]>1?' '+no[s.h]:'')):'';return '<div class="ex-sec">'+(h?'<div class="ex-h">'+h+'</div>':'')+(/풀이|구문/.test(s.h)?_trLines(s.b.trim(),q):expNoteHTML(s.b.trim(),q))+'</div>';}).join('');
}
/* [2026-10-17] 예시 첫머리 「예를 들어 / 예컨대 / 가령」은 「예)」 표시와 겹쳐 뗀다 — 크리스 「예를 들어 또 중복 · 예)가 있잖아」 */
function _exTrim(t){ return String(t==null?'':t).trim().replace(/^(예를\s*들어|예를\s*들면|예컨대|가령)\s*[,，]?\s*/,''); }
function _jaryoDots(html){
  /* [2026-10-19] 자료 상자 보기 좋게(크리스 「문제보기 보기 좋게」 intro24_37) — 「- 」로 시작하는 줄은 한 칸 들여 묶음 아래 항목으로, 「• 대상토지」「• 거래사례」처럼 콜론 없는 짧은 머리줄은 굵게. 글자는 그대로 */
  /* [2026-10-19] 표를 감싼 「[ … ]」 대괄호는 지운다 — 원문 시험지의 표 테두리 흔적(크리스 「표 위아래 대괄호 불필요」 intro25_16) */
  html=String(html==null?'':html).replace(/\[\s*(?:<br\s*\/?>|\n)*\s*(<(?:div[^>]*>\s*)?<table)/g,'$1').replace(/(<\/table>(?:\s*<\/div>)?)\s*(?:<br\s*\/?>|\n)*\s*\]/g,'$1');
  html=String(html==null?'':html).replace(/(^|\n|<br>)- /g,'$1&emsp;- ').replace(/(^|\n|<br>)([•·∙])\s*([^:：\n<]{1,14})(?=\n|<br>|$)/g,'$1$2 <b>$3</b>');
  // 자료(선행학습) ○ 마커 → 작은 중앙점(줄 세로 가운데 정렬). 큰 빈 동그라미 대체.
  return String(html==null?'':html).replace(/\u25CB\s*/g,'<span class="jr-dot" style="display:inline-block;color:#94A3B8;font-size:.6em;line-height:1;vertical-align:middle;margin:0 4px 0 2px;position:relative;top:-1px">\u25CF</span>');
}
// [ADD 2026-07] 현가/연금 계수 블록을 표로 렌더 — q(불변)는 그대로 두고 화면만 (기간×이자율) 표로 정리.
//  대괄호 안에 '현가계수/연금현가/할인계수' + 'N기간 R%값' 항목이 있을 때만 변환. 파싱 실패 시 원문 유지(안전).
function _coefParse(inner){
  var rawGroups=String(inner).split(/\s+\/\s+/), groups=[], periodSet={};
  for(var gi=0; gi<rawGroups.length; gi++){
    var part=rawGroups[gi], ci=part.indexOf(':'); if(ci<0) continue;
    var label=part.slice(0,ci).replace(/현가계수[.．]?/,'').replace(/￦?\s*1\b/,'').replace(/[￦\s]+/g,' ').trim(); if(!label) label='계수';
    var body=part.slice(ci+1), rows={}, entries=body.split(/,\s*/);
    for(var ei=0; ei<entries.length; ei++){
      var em=entries[ei].match(/(\d+)\s*기간\s*(.+)/); if(!em) continue;
      var per=em[1], rk=em[2].split('/'), cells={};
      for(var ri=0; ri<rk.length; ri++){ var vm=rk[ri].match(/(\d+(?:\.\d+)?)\s*%\s*([\d.]+)/); if(vm) cells[vm[1]]=vm[2]; }
      if(Object.keys(cells).length){ rows[per]=cells; periodSet[per]=1; }
    }
    if(Object.keys(rows).length) groups.push({label:label, rows:rows});
  }
  return {groups:groups, periods:Object.keys(periodSet).map(Number).sort(function(a,b){return a-b;})};
}
function _coefTable(g){
  g.groups.forEach(function(gr){ var rs={}; g.periods.forEach(function(p){ var c=gr.rows[p]||{}; Object.keys(c).forEach(function(r){rs[r]=1;}); }); gr.rates=Object.keys(rs).map(Number).sort(function(a,b){return a-b;}).map(String); });
  var h='<table class="qcoef"><thead><tr><th rowspan="2">기간</th>';
  g.groups.forEach(function(gr){ h+='<th colspan="'+gr.rates.length+'">'+gr.label+'</th>'; });
  h+='</tr><tr>';
  g.groups.forEach(function(gr){ gr.rates.forEach(function(r){ h+='<th>'+r+'%</th>'; }); });
  h+='</tr></thead><tbody>';
  g.periods.forEach(function(p){ h+='<tr><td>'+p+'</td>'; g.groups.forEach(function(gr){ var c=gr.rows[p]||{}; gr.rates.forEach(function(r){ h+='<td>'+(c[r]!=null?c[r]:'')+'</td>'; }); }); h+='</tr>'; });
  return h+'</tbody></table>';
}
function _coefGridHTML(html){
  if(!html || html.indexOf('기간')<0) return html;
  if(!/현가계수|현재가치계수|연금현가|할인계수|현가율/.test(html)) return html;
  return String(html).replace(/\[([^\[\]]*?(?:현가계수|현재가치계수|연금현가|할인계수)[^\[\]]*?)\]/g, function(whole, inner){
    try{ var g=_coefParse(inner); if(!g||g.groups.length<1||g.periods.length<1) return whole; return _coefTable(g); }catch(e){ return whole; }
  });
}
/* [ADD 2026-07-17] 표 줄글 → HTML 표 렌더(앱 전용 · q 불변 · qid별 숫자검증 완료). */
var TP_MAP={"a2021_19":{"region":"- 벌과금 손금불산입 ₩20,000\n- 접대비한도초과액 15,000\n- 감가상각비한도초과액 15,000","html":"<table class=\"qtbl\"><tr><th>항목</th><th>금액</th></tr><tr><td>벌과금 손금불산입</td><td>₩20,000</td></tr><tr><td>접대비한도초과액</td><td>15,000</td></tr><tr><td>감가상각비한도초과액</td><td>15,000</td></tr></table>"},"a24_18":{"region":"단일금액 ￦1: 3기간 8%0.7938/10%0.7513, 4기간 8%0.7350/10%0.6830 / 정상연금 ￦1: 3기간 8%2.5771/10%2.4868, 4기간 8%3.3120/10%3.1698","html":"<table class=\"qtbl\"><caption>단일금액 ￦1의 현가</caption><tr><th>기간</th><th>8%</th><th>10%</th></tr><tr><td>3기간</td><td>0.7938</td><td>0.7513</td></tr><tr><td>4기간</td><td>0.7350</td><td>0.6830</td></tr></table><table class=\"qtbl\"><caption>정상연금 ￦1의 현가</caption><tr><th>기간</th><th>8%</th><th>10%</th></tr><tr><td>3기간</td><td>2.5771</td><td>2.4868</td></tr><tr><td>4기간</td><td>3.3120</td><td>3.1698</td></tr></table>"},"a26_20":{"region":"○ 연도별 노동시간: 당기투입노동시간 20×1년 1,000시간, 20×2년 2,000시간, 20×3년 3,000시간 / 추가예정노동시간 20×1년 4,000시간, 20×2년 3,000시간\n○ 연도별 계약원가: 당기발생원가 20×1년 ₩200,000, 20×2년 ₩300,000, 20×3년 ₩500,000 / 추가예정원가 20×1년 ₩600,000, 20×2년 ₩500,000","html":"<table class=\"qtbl\"><tr><th>구분</th><th>20×1년</th><th>20×2년</th><th>20×3년</th></tr><tr><td>당기투입노동시간</td><td>1,000시간</td><td>2,000시간</td><td>3,000시간</td></tr><tr><td>추가예정노동시간</td><td>4,000시간</td><td>3,000시간</td><td></td></tr><tr><td>당기발생원가</td><td>₩200,000</td><td>₩300,000</td><td>₩500,000</td></tr><tr><td>추가예정원가</td><td>₩600,000</td><td>₩500,000</td><td></td></tr></table>"},"r26_28":{"region":"연금의 현가계수(8 %, 5년): 3.9927, 연금의 현가계수(8 %, 6년): 4.6229 ○ 연금의 내가계수(8 %, 5년): 5.8666, 연금의 내가계수(8 %, 6년): 7.3359","html":"<table class=\"qtbl\"><caption>연금 현가/내가 계수 (8%)</caption><tr><th>구분</th><th>5년</th><th>6년</th></tr><tr><td>현가계수</td><td>3.9927</td><td>4.6229</td></tr><tr><td>내가계수</td><td>5.8666</td><td>7.3359</td></tr></table>"},"taxreg23_40":{"region":"구분 기준시가 실지거래가액 양도시 18억원 25억원 취득시 13억5천만원 19억5천만원","html":"<table class=\"qtbl\"><tr><th>구분</th><th>기준시가</th><th>실지거래가액</th></tr><tr><td>양도시</td><td>18억원</td><td>25억원</td></tr><tr><td>취득시</td><td>13억5천만원</td><td>19억5천만원</td></tr></table>"},"laborattorney1_mgmt_r33_110":{"region":"구분        1월    2월    3월    4월    5월\n실제 수요   680만  820만  720만  540만  590만","html":"<table class=\"qtbl\"><tr><th>구분</th><th>1월</th><th>2월</th><th>3월</th><th>4월</th><th>5월</th></tr><tr><td>실제 수요</td><td>680만</td><td>820만</td><td>720만</td><td>540만</td><td>590만</td></tr></table>"},"a22_12":{"region":"단일금액 ₩1의 현재가치: 6% 0.83962 / 10% 0.75131, 정상연금 ₩1의 현재가치: 6% 2.67301 / 10% 2.48685","html":"<table class=\"qtbl\"><thead><tr><th>구분</th><th>6%</th><th>10%</th></tr></thead><tbody><tr><td>단일금액 ₩1의 현재가치</td><td>0.83962</td><td>0.75131</td></tr><tr><td>정상연금 ₩1의 현재가치</td><td>2.67301</td><td>2.48685</td></tr></tbody></table>"},"a24_19":{"region":"단일금액 ￦1: 1기간 5%0.9524/6%0.9434, 2기간 5%0.9070/6%0.8900, 3기간 5%0.8638/6%0.8396 / 정상연금 ￦1: 1기간 5%0.9524/6%0.9434, 2기간 5%1.8594/6%1.8334, 3기간 5%2.7232/6%2.6730","html":"<table class=\"qtbl\"><caption>단일금액 ￦1의 현재가치</caption><thead><tr><th>기간</th><th>5%</th><th>6%</th></tr></thead><tbody><tr><td>1기간</td><td>0.9524</td><td>0.9434</td></tr><tr><td>2기간</td><td>0.9070</td><td>0.8900</td></tr><tr><td>3기간</td><td>0.8638</td><td>0.8396</td></tr></tbody></table><table class=\"qtbl\"><caption>정상연금 ￦1의 현재가치</caption><thead><tr><th>기간</th><th>5%</th><th>6%</th></tr></thead><tbody><tr><td>1기간</td><td>0.9524</td><td>0.9434</td></tr><tr><td>2기간</td><td>1.8594</td><td>1.8334</td></tr><tr><td>3기간</td><td>2.7232</td><td>2.6730</td></tr></tbody></table>"},"intro23_11":{"region":"구분 X지역 Y지역 전지역 A산업 30 50 80 B산업 50 40 90 C산업 60 50 110 D산업 100 20 120 E산업 80 60 140 전산업 고용자수 320 220 540","html":"<table class=\"qtbl\"><thead><tr><th>구분</th><th>X지역</th><th>Y지역</th><th>전지역</th></tr></thead><tbody><tr><td>A산업</td><td>30</td><td>50</td><td>80</td></tr><tr><td>B산업</td><td>50</td><td>40</td><td>90</td></tr><tr><td>C산업</td><td>60</td><td>50</td><td>110</td></tr><tr><td>D산업</td><td>100</td><td>20</td><td>120</td></tr><tr><td>E산업</td><td>80</td><td>60</td><td>140</td></tr><tr><td>전산업 고용자수</td><td>320</td><td>220</td><td>540</td></tr></tbody></table>"},"intro25_16":{"region":"매장면적(2022년 기준): A 500㎡, B 2,000㎡, C 1,000㎡ / 거리: A 5km, B 10km, C 5km","html":"<table class=\"qtbl\"><thead><tr><th>구분</th><th>점포 A</th><th>점포 B</th><th>점포 C</th></tr></thead><tbody><tr><td>매장면적(2022년 기준)</td><td>500㎡</td><td>2,000㎡</td><td>1,000㎡</td></tr><tr><td>거리</td><td>5km</td><td>10km</td><td>5km</td></tr></tbody></table>"},"taxreg24_40":{"region":"건물 구분 토지A 토지B (주택아님) 양도차익 15,000,000원 (20,000,000원) 25,000,000원 (차손) 양도일자 2024.3.10. 2024.5.20. 2024.6.25. 보유기간 1년 8개월 4년 3개월 3년 5개월","html":"<table class=\"qtbl\"><thead><tr><th>구분</th><th>토지A</th><th>건물(주택아님)</th><th>토지B</th></tr></thead><tbody><tr><td>양도차익</td><td>15,000,000원</td><td>20,000,000원(차손)</td><td>25,000,000원</td></tr><tr><td>양도일자</td><td>2024.3.10.</td><td>2024.5.20.</td><td>2024.6.25.</td></tr><tr><td>보유기간</td><td>1년 8개월</td><td>4년 3개월</td><td>3년 5개월</td></tr></tbody></table>"},"a25_18":{"region":"단일 6%0.8396/9%0.7722, 연금 6%2.6730/9%2.5313","html":"<table class=\"qtbl\"><tr><th>구분</th><th>이자율</th><th>현가계수</th></tr><tr><td>단일</td><td>6%</td><td>0.8396</td></tr><tr><td>단일</td><td>9%</td><td>0.7722</td></tr><tr><td>연금</td><td>6%</td><td>2.6730</td></tr><tr><td>연금</td><td>9%</td><td>2.5313</td></tr></table>"},"r22_19":{"region":"연금현가계수(6%, 5): 4.212\nㅇ 연금현가계수(6%, 6): 4.917\nㅇ 연금내가계수(6%, 5): 5.637\nㅇ 연금내가계수(6%, 6): 6.975","html":"<table class=\"qtbl\"><tr><th>구분</th><th>이자율</th><th>기간</th><th>계수</th></tr><tr><td>연금현가계수</td><td>6%</td><td>5</td><td>4.212</td></tr><tr><td>연금현가계수</td><td>6%</td><td>6</td><td>4.917</td></tr><tr><td>연금내가계수</td><td>6%</td><td>5</td><td>5.637</td></tr><tr><td>연금내가계수</td><td>6%</td><td>6</td><td>6.975</td></tr></table>"},"intro23_12":{"region":"구분 점포 A 점포 B 점포 C 면적 750 m2 2,500 m2 500 m2 X지역 거주지 5 km 10 km 5 km 로부터의 거리","html":"<table class=\"qtbl\"><tr><th>구분</th><th>점포 A</th><th>점포 B</th><th>점포 C</th></tr><tr><td>면적</td><td>750 m2</td><td>2,500 m2</td><td>500 m2</td></tr><tr><td>X지역 거주지로부터의 거리</td><td>5 km</td><td>10 km</td><td>5 km</td></tr></table>"},"hm25_acct_40":{"region":"1월 400단위 / 2월 600단위 / 3월 800단위","html":"<table class=\"qtbl\"><tr><th>월</th><th>예상판매량</th></tr><tr><td>1월</td><td>400단위</td></tr><tr><td>2월</td><td>600단위</td></tr><tr><td>3월</td><td>800단위</td></tr></table>"},"a23_24":{"region":"감가상각비한도초과액 ₩55,000\n− 정기예금 미수이자 ₩25,000\n− 접대비한도초과액 ₩10,000\n− 자기주식처분이익 ₩30,000","html":"<table class=\"qtbl\"><tr><th>세무조정사항</th><th>금액</th></tr><tr><td>감가상각비한도초과액</td><td>₩55,000</td></tr><tr><td>정기예금 미수이자</td><td>₩25,000</td></tr><tr><td>접대비한도초과액</td><td>₩10,000</td></tr><tr><td>자기주식처분이익</td><td>₩30,000</td></tr></table>"},"a26_11":{"region":"단일금액: 7% 0.8163, 10% 0.7513 / 정상연금: 7% 2.6243, 10% 2.4868","html":"<table class=\"qtbl\"><caption>단일금액</caption><tr><th>7%</th><th>10%</th></tr><tr><td>0.8163</td><td>0.7513</td></tr></table><table class=\"qtbl\"><caption>정상연금</caption><tr><th>7%</th><th>10%</th></tr><tr><td>2.6243</td><td>2.4868</td></tr></table>"},"r24_39":{"region":"1월 ∼ 7월: 8만원/㎡, 8월 ∼ 12월: 20만원/㎡","html":"<table class=\"qtbl\"><tr><th>기간</th><th>예상매출액</th></tr><tr><td>1월 ∼ 7월</td><td>8만원/㎡</td></tr><tr><td>8월 ∼ 12월</td><td>20만원/㎡</td></tr></table>"},"intro23_35":{"region":"기 공시지가 소재지 용도지역 이용상황 호 (원/m2) 1 C동 110 준주거지역 상업용 6,000,000 2 C동 130 일반상업지역 상업용 8,000,000","html":"<table class=\"qtbl\"><tr><th>기호</th><th>소재지</th><th>용도지역</th><th>이용상황</th><th>공시지가 (원/m2)</th></tr><tr><td>1</td><td>C동 110</td><td>준주거지역</td><td>상업용</td><td>6,000,000</td></tr><tr><td>2</td><td>C동 130</td><td>일반상업지역</td><td>상업용</td><td>8,000,000</td></tr></table>"},"hm26_acct_28":{"region":"10% 2기간 단일금액 0.8264 정상연금 1.7355 / 3기간 단일금액 0.7513 정상연금 2.4868","html":"<table class=\"qtbl\"><caption>10%</caption><tr><th>기간</th><th>단일금액</th><th>정상연금</th></tr><tr><td>2</td><td>0.8264</td><td>1.7355</td></tr><tr><td>3</td><td>0.7513</td><td>2.4868</td></tr></table>"},"a24_12":{"region":"단일금액 ￦1: 1기간 5%0.9524/12%0.8928, 2기간 5%0.9070/12%0.7972, 3기간 5%0.8638/12%0.7118 / 정상연금 ￦1: 1기간 5%0.9524/12%0.8928, 2기간 5%1.8594/12%1.6900, 3기간 5%2.7232/12%2.4018","html":"<table class=\"qtbl\"><caption>단일금액 ￦1의 현가</caption><tr><th>기간</th><th>5%</th><th>12%</th></tr><tr><td>1기간</td><td>0.9524</td><td>0.8928</td></tr><tr><td>2기간</td><td>0.9070</td><td>0.7972</td></tr><tr><td>3기간</td><td>0.8638</td><td>0.7118</td></tr></table><table class=\"qtbl\"><caption>정상연금 ￦1의 현가</caption><tr><th>기간</th><th>5%</th><th>12%</th></tr><tr><td>1기간</td><td>0.9524</td><td>0.8928</td></tr><tr><td>2기간</td><td>1.8594</td><td>1.6900</td></tr><tr><td>3기간</td><td>2.7232</td><td>2.4018</td></tr></table>"},"a26_12":{"region":"연도말 표시이자지급액: 20×1년 ₩10,000, 20×2년 ₩10,000, 20×3년 ₩10,000 / 포괄손익계산서상 이자비용: 20×1년 13,288, 20×2년 13,781, 20×3년 14,348","html":"<table class=\"qtbl\"><tr><th>연도</th><th>표시이자지급액</th><th>이자비용</th></tr><tr><td>20×1년</td><td>₩10,000</td><td>13,288</td></tr><tr><td>20×2년</td><td>₩10,000</td><td>13,781</td></tr><tr><td>20×3년</td><td>₩10,000</td><td>14,348</td></tr></table>"},"hm28_acct_20":{"region":"단일금액 8%=0.7938 10%=0.7513 / 정상연금 8%=2.5771 10%=2.4869","html":"<table class=\"qtbl\"><caption>단일금액 현재가치계수</caption><tr><th>8%</th><th>10%</th></tr><tr><td>0.7938</td><td>0.7513</td></tr></table><table class=\"qtbl\"><caption>정상연금 현재가치계수</caption><tr><th>8%</th><th>10%</th></tr><tr><td>2.5771</td><td>2.4869</td></tr></table>"},"a24_17":{"region":"토지A: 20×1말 ￦1,100 / 20×2말 ￦950 / 20×3말 ￦920, 토지B: 20×1말 1,700 / 20×2말 2,000 / 20×3말 2,100","html":"<table class=\"qtbl\"><tr><th></th><th>20×1말</th><th>20×2말</th><th>20×3말</th></tr><tr><td>토지A</td><td>￦1,100</td><td>￦950</td><td>￦920</td></tr><tr><td>토지B</td><td>1,700</td><td>2,000</td><td>2,100</td></tr></table>"},"a26_13":{"region":"단일금액: 5% 0.8638, 8% 0.7938 / 정상연금: 5% 2.7232, 8% 2.5771","html":"<table class=\"qtbl\"><caption>단일금액 ￦1의 현가</caption><tr><th>5%</th><th>8%</th></tr><tr><td>0.8638</td><td>0.7938</td></tr></table><table class=\"qtbl\"><caption>정상연금 ￦1의 현가</caption><tr><th>5%</th><th>8%</th></tr><tr><td>2.7232</td><td>2.5771</td></tr></table>"},"r26_27":{"region":"연금의 현가계수(2.4 %, 15년): 12.4729, 연금의 현가계수(2.4 %, 20년): 15.7374 ○ 연금의 현가계수(6.0 %, 15년): 9.7122, 연금의 현가계수(6.0 %, 20년): 11.4699","html":"<table class=\"qtbl\"><caption>연금의 현가계수</caption><tr><th>이자율</th><th>15년</th><th>20년</th></tr><tr><td>2.4 %</td><td>12.4729</td><td>15.7374</td></tr><tr><td>6.0 %</td><td>9.7122</td><td>11.4699</td></tr></table>"},"intro24_28":{"region":"1월 ∼ 6월: 매월 10만원/m2 - 7월 ∼ 12월: 매월 19만원/m2","html":"<table class=\"qtbl\"><tr><td>1월 ∼ 6월</td><td>매월 10만원/m2</td></tr><tr><td>7월 ∼ 12월</td><td>매월 19만원/m2</td></tr></table>"},"taxreg23_35":{"region":"구분 보증금 월세1) 기준시가 (주거전용면적) A주택(85 m2) 3억원 5십만원 5억원 B주택(40 m2) 1억원 - 2억원 C주택(109 m2) 5억원 1백만원 7억원","html":"<table class=\"qtbl\"><tr><th>구분(주거전용면적)</th><th>보증금</th><th>월세1)</th><th>기준시가</th></tr><tr><td>A주택(85 m2)</td><td>3억원</td><td>5십만원</td><td>5억원</td></tr><tr><td>B주택(40 m2)</td><td>1억원</td><td>-</td><td>2억원</td></tr><tr><td>C주택(109 m2)</td><td>5억원</td><td>1백만원</td><td>7억원</td></tr></table>"},"laborattorney1_econ_r33_87":{"region":"B국 높은보조금   B국 중간보조금   B국 낮은보조금\nA국 높은보조금  (600, 100)      (400, 200)      (100, 650)\nA국 중간보조금  (300, 300)      (550, 500)      (350, 350)\nA국 낮은보조금  (100, 750)      (300, 350)      (200, 550)","html":"<table class=\"qtbl\"><tr><th></th><th>B국 높은보조금</th><th>B국 중간보조금</th><th>B국 낮은보조금</th></tr><tr><td>A국 높은보조금</td><td>(600, 100)</td><td>(400, 200)</td><td>(100, 650)</td></tr><tr><td>A국 중간보조금</td><td>(300, 300)</td><td>(550, 500)</td><td>(350, 350)</td></tr><tr><td>A국 낮은보조금</td><td>(100, 750)</td><td>(300, 350)</td><td>(200, 550)</td></tr></table>"}};
var _TP_SENT='\u2063\u2063TPTBL\u2063\u2063';
/* [2026-08-22] region 은 원래 '완전 일치'로만 찾았다. 그런데 데이터 정리로 항목 불릿이
   ○(U+25CB)·ㅇ(U+3147) → ·(U+00B7) 로 통일되면서 맵이 **조용히 죽는** 일이 있었다
   (r22_19·a26_20 — 표가 안 뜨는데 오류도 안 난다). 완전 일치가 빗나가면 불릿과 공백만
   느슨하게 본 정규식으로 한 번 더 찾는다. 기존 항목은 완전 일치에서 그대로 걸리므로 영향이 없다. */
var _TP_BUL='\u25CB\u3147\u00B7\u2022\u25CF\u25AA';
var _TP_BULCLS='[\\s\\u25CB\\u3147\\u00B7\\u2022\\u25CF\\u25AA]+';
function _tpRegionRe(region){
  var s=String(region), out='', i, c;
  var isLoose=function(ch){ return /\s/.test(ch) || _TP_BUL.indexOf(ch)>=0; };
  var META='.*+?^${}()|[]\\/';
  for(i=0;i<s.length;i++){
    c=s.charAt(i);
    if(isLoose(c)){
      while(i+1<s.length && isLoose(s.charAt(i+1))) i++;
      out+=_TP_BULCLS;
    } else if(META.indexOf(c)>=0){ out+='\\'+c; }
    else out+=c;
  }
  return new RegExp(out);
}
/* [2026-11-30] 발문에 「칸 | 칸 | 칸」 줄로 적힌 표를 표로 그린다 — q(불변)는 그대로, 화면만. 같은 칸 수(2칸 이상) 줄이 둘 이상 이어지면 첫 줄을 머리로.
   크리스 「문제의 용기 l 이게 뭐야?」 patent2026_science_020 — 「[A⁻]」의 [ 에서 자료가 잘려 머리줄 「용기 |」만 발문에 남고 표가 글자 그대로 나왔다. */
function _tpAutoPipe(qt){ try{
  var L=String(qt==null?'':qt).split('\n'), best=null, i=0;
  var cells=function(x){ return /\s\|\s/.test(x)? x.split('|').map(function(c){ return c.trim(); }) : null; };
  while(i<L.length){ var c=cells(L[i]); if(!c||c.length<2){ i++; continue; }
    var j=i+1; while(j<L.length){ var d=cells(L[j]); if(!d||d.length!==c.length) break; j++; }
    if(j-i>=2){ best=[i,j]; break; } i=j; }
  if(!best) return null;
  var e=function(t){ return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
  var rows=L.slice(best[0],best[1]), hd=cells(rows[0]);
  var html='<table class="qtbl"><thead><tr>'+hd.map(function(h){ return '<th>'+e(h)+'</th>'; }).join('')+'</tr></thead><tbody>'+rows.slice(1).map(function(r){ return '<tr>'+cells(r).map(function(c){ return '<td>'+e(c)+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table>';
  return {region:rows.join('\n'), html:html};
}catch(e){ return null; } }
function tpPrepQ(q){ try{ if(q&&q.id&&!TP_MAP[q.id]){ var _ap=_tpAutoPipe(q.q); if(_ap) TP_MAP[q.id]=_ap; } if(!q||!q.id||!TP_MAP[q.id]) return q&&q.q; var m=TP_MAP[q.id], str=(q.q==null?"":String(q.q));
    if(!m.region) return str;
    if(str.indexOf(m.region)>=0) return _tpDropBr(str.replace(m.region,_TP_SENT));
    var re=_tpRegionRe(m.region); if(re.test(str)) return _tpDropBr(str.replace(re,_TP_SENT));
    return str; }catch(e){ return q&&q.q; } }
/* [2026-10-19] 표로 바뀐 자리를 감싼 「[ … ]」 는 같이 지운다 — 표 위아래에 대괄호만 남았다(크리스 「문제보기 표 위아래 대괄호 없애」 intro25_16) */
function _tpDropBr(str){ var i=str.indexOf(_TP_SENT); if(i<0) return str; var a=str.slice(0,i).replace(/\[\s*$/,''), b=str.slice(i+_TP_SENT.length).replace(/^\s*\]/,''); return (a.length<i&&b.length<str.length-i-_TP_SENT.length)? a+_TP_SENT+b : str; }
function tpSwap(html,qid){ try{ if(!qid||!TP_MAP[qid]) return html; var h=String(html==null?"":html);
    if(h.indexOf(_TP_SENT)<0) return html; try{ if(typeof itvEnsureCSS==='function') itvEnsureCSS(); }catch(_e){}   /* [2026-09-26] .qtbl 규칙은 itvEnsureCSS 안에만 있어 인터랙티브가 안 그려진 화면에는 표 스타일이 없었다 — 표를 끼울 때 한 번 주입(idempotent) */ return h.replace(_TP_SENT, "<div class=\"qtbl-wrap\">"+TP_MAP[qid].html+"</div>"); }catch(e){ return html; } }
function stemHTML(html){
  // 순수 산문 스템만 문장(…다.) 단위로 단락 분리. ○/ㄱㄴㄷ 조합·자료형, 1문장은 기존 그대로.
  if(!html) return html;
  html=_coefGridHTML(html);   // [ADD 2026-07] 계수 블록 → 표(화면 전용)
  // [ADD] 발문 진술형 원문자 마커(㉠~㉭ + 따옴표) 앞 줄바꿈 — 질문머리(㉠~㉣이)·괄호빈칸(( ㉠ ))은 제외
  html=String(html).replace(/\s*([\u3260-\u326D])(\s*["\u201C\u201F\u300C])/g, '<br>$1$2');
  if(html.indexOf('\u25CB')>=0 || /(^|\n)\s*[ㄱ-ㅎ]\s*[.\u00B7)\]]/.test(html)) return bulletStem(html);
  var marked=String(html).replace(/(다[.])\s+/g,'$1\u0001');
  var parts=marked.split('\u0001').filter(function(s){return s.trim();});
  if(parts.length<2) return html;
  return parts.map(function(s){return '<div class="qpara">'+s.trim()+'</div>';}).join('');
}
function bulletStem(html){
  if(!html || html.indexOf('\u25CB')<0) return html;
  var lines=String(html).split('\n'), out='', buf=[], textRun=[];
  function flushText(){ if(textRun.length){ out+=(out?'\n':'')+textRun.join('\n'); textRun=[]; } }
  function flushBul(){
    if(!buf.length) return;
    out+='<div class="qbul-wrap">'+buf.map(function(t){
      return '<div class="qbul"><span class="qbul-m" style="color:#94A3B8;font-size:.6em;line-height:1;vertical-align:middle">\u25CF</span><span class="qbul-t">'+t+'</span></div>';
    }).join('')+'</div>';
    buf=[];
  }
  for(var i=0;i<lines.length;i++){
    var m=lines[i].match(/^\s*\u25CB\s*(.*)$/);
    if(m){ flushText(); buf.push(m[1]); }
    else { flushBul(); textRun.push(lines[i]); }
  }
  flushText(); flushBul();
  return out;
}
// 한 줄짜리 인라인 조합형: "( ㄱ. … ㄴ. … ㄷ. … ㄹ. … )"처럼 괄호 안에 ㄱ.지문이 묶인 그룹을
// 자료(jaryo)로 떼어낸다. 진술 내부 괄호 대비 → 괄호 균형으로 그룹 끝을 잡고,
// 단서 괄호 등 그 외 텍스트(앞+뒤)는 stem으로 합친다.
function extractInlineComboGroup(qt){
  var s=String(qt||'');
  if(!/[ㄱ-ㅎ]\s*[.\u00B7)\]]/.test(s)) return null;       // 진술 마커 자체가 없으면 패스
  for(var i=0;i<s.length;i++){
    if(s[i]!=='(') continue;
    var depth=0, j=i;
    for(; j<s.length; j++){
      if(s[j]==='(') depth++;
      else if(s[j]===')'){ depth--; if(depth===0) break; }
    }
    if(depth!==0) return null;                              // 닫는 괄호 불균형 → 시도 중단
    var inner=s.slice(i+1, j);
    var marks=inner.match(/(^|\s)[ㄱ-ㅎ]\s*[.\u00B7)\]]/g); // 그룹 내 진술 마커들
    if(/(^|\s)ㄱ\s*[.\u00B7)\]]/.test(inner) && marks && marks.length>=2){
      var before=s.slice(0,i).trim();
      var after=s.slice(j+1).trim();                        // 단서 "(단, …)" 등 — stem 유지
      var stem=(before+(after?' '+after:'')).trim();
      return {q:stem, jaryo:inner.trim()};
    }
    i=j;                                                    // 이 괄호 그룹은 자료 아님 → 건너뛰고 계속
  }
  return null;
}
// ===== OX진술 학습: 내가 틀린 OX진술(자가체크 오답) → 문제+진술+개념 카드, 최근순 =====
// 틀린 진술 0개일 때 띄우는 안내 배너가 연결될 게시글 id. ★크리스: 커뮤니티에 안내글 작성 후 그 글 id를 여기에 넣으세요(예: 'AbC123...'). 비우면 커뮤니티 홈으로 이동.
var OX_GUIDE_POST='p0dNwHXmeTus8NNPAxOM';
function oxGuideOpen(){
  try{
    // [2026-07-20] 안내 게시글은 새 탭으로 — 앱 내 이동 시 백버튼 꼬임 방지
    if(OX_GUIDE_POST){ window.open('/#post/'+OX_GUIDE_POST, '_blank'); }
    else if(typeof openCommunity==='function') openCommunity();
  }catch(_){}
}
// 한 문항의 '틀린 + 미완료' OX진술 항목 추출. oxAllMatch와 같은 판정(splitVerdict/verdictIsO).
function oxWrongItems(q){
  var out=[];
  try{
    var st=mqOX[q.id]; if(!st) return out;
    var oArr=(q.exp&&q.exp.o)||[];
    var stmts=comboStmtList(q);
    var items = stmts.length
      ? stmts.map(function(s,i){ return {key:'s'+s.k, idx:i, label:s.k, txt:s.t, oraw:oArr[i]||''}; })
      : (q.opts||[]).map(function(opt,i){ return {key:'o'+i, idx:i, label:String(i+1), txt:opt, oraw:oArr[i]||''}; });
    var learned=mqOXLearned[q.id]||{};
    items.forEach(function(it){
      var mark=st[it.key]; if(!mark) return;          // 안 누른 진술 제외
      if(learned[it.key]) return;                      // 학습 완료된 진술 제외
      var sv=splitVerdict(stripRepeatedOpt(it.oraw, it.txt));
      var actO=verdictIsO(sv.v); if(actO===null) return;
      if((mark==='O')!==actO){
        it.myO=(mark==='O'); it.actO=actO; out.push(it);
      }   // 표시 ≠ 정답 = 틀림 (개념 유무와 무관하게 노출, 개념은 있으면 표시·없으면 '준비 중')
    });
  }catch(_){}
  return out;
}
// ot 태그 → 관련 개념(마스터) 조회
function oxConceptsFor(q, idx){
  var out=[];
  try{
    var ot=(q.exp&&q.exp.ot)||[]; var e=ot[idx]; if(!e||e.skip) return out;
    (e.cpt||[]).forEach(function(c){ var cc=cptResolve(c); if(cc) out.push(cc); });
  }catch(_){}
  return out;
}
// 좁은 OX 카드 안전 렌더: 표/SVG/이미지/figure 등 카드 폭을 깨거나 미닫힘으로 다음 카드를 삼킬 수 있는 마크업이
// 섞이면 텍스트만 추출(개념 비교표 등은 OX 카드엔 부적합). 그 외엔 기존 rm()(분수·첨자) 유지.
// 카드 텍스트 안전 렌더: 표·SVG·이미지가 섞이면 좁은 카드에서 세로로 깨지므로 텍스트만 추출
function oxSafeHTML(t,q){
  var h=rm(t,q);
  try{
    if(/<(table|svg|img|figure|thead|tbody|tr|td|th)\b/i.test(h)){
      var d=document.createElement('div'); d.innerHTML=h;
      h=(d.textContent||d.innerText||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\s+/g,' ').trim();
    }
  }catch(_){}
  return h;
}
function oxLearnCards(cert){
  var qb=qbOf(cert), cards=[], seen={};
  Object.keys(qb).forEach(function(sub){ (qb[sub].sets||[]).forEach(function(stt){ (stt.questions||[]).forEach(function(q){
    var w=oxWrongItems(q); if(w.length){ cards.push({q:q, subName:qb[sub].name||sub, wrong:w, ts:mqOXTs[q.id]||0}); seen[q.id]=1; }
  }); }); });
  Object.keys(qb).forEach(function(sub){   // 변형(레벨업) 풀도 스캔
    try{
      var b=(typeof AD_DATA!=='undefined')&&AD_DATA[cert+'|'+sub]; var vp=(b&&b.variantPool)||[];
      vp.forEach(function(v){ if(!v||!v.id||seen[v.id]) return;
        var w=oxWrongItems(v); if(w.length){ cards.push({q:v, subName:(v._topicName||qb[sub].name||sub), wrong:w, ts:mqOXTs[v.id]||0}); seen[v.id]=1; }
      });
    }catch(e){}
  });
  cards.sort(function(a,b){ return (b.ts||0)-(a.ts||0); });   // 최근순
  return cards;
}
function oxLearnCount(cert){ var n=0; oxLearnCards(cert).forEach(function(c){ n+=c.wrong.length; }); return n; }
function oxLearnGo(){ mqScreen='oxlearn'; renderMCQ(); window.scrollTo(0,0); }
function oxLearnBack(){ mqScreen='home'; renderMCQ(); window.scrollTo(0,0); }
function oxLearnComplete(qid){
  var qb=qbOf(mqCert), q=null;
  Object.keys(qb).some(function(sub){ return (qb[sub].sets||[]).some(function(stt){ return (stt.questions||[]).some(function(x){ if(x.id===qid){q=x;return true;} return false; }); }); });
  if(!q){ Object.keys(qb).some(function(sub){ try{ var b=(typeof AD_DATA!=='undefined')&&AD_DATA[mqCert+'|'+sub]; var vp=(b&&b.variantPool)||[]; return vp.some(function(v){ if(v&&v.id===qid){q=v;return true;} return false; }); }catch(e){ return false; } }); }   // 변형 풀 폴백
  if(!q) return;
  mqOXLearned[qid]=mqOXLearned[qid]||{};
  oxWrongItems(q).forEach(function(it){ mqOXLearned[qid][it.key]=1; });   // 현재 틀린 진술들 완료 처리
  mqOXSave();
  renderOxLearn(document.getElementById('mcqRoot'));
}
function renderOxLearn(root){
  var cards=oxLearnCards(mqCert);
  var html='<div class="oxl-wrap"><div class="oxl-top"><button class="oxl-back" onclick="oxLearnBack()" aria-label="홈">'+BACK_ARROW+'</button><div class="oxl-title">OX진술 학습</div><div class="oxl-cnt">'+cards.reduce(function(s,c){return s+c.wrong.length;},0)+'개</div></div>';
  if(!cards.length){
    html+='<div class="oxl-empty">틀린 OX진술이 없어요.<br>문제 풀 때 보기 옆 O/X 자가체크에서 틀린 진술이 여기 모여요.</div></div>';
    root.innerHTML=html; return;
  }
  cards.forEach(function(cd){
    var q=cd.q, stem=splitJaryo(q.q, q.jaryo).q || q.q;
    html+='<div class="oxl-card">';
    html+='<div class="oxl-sub">'+mqEsc(cd.subName)+(q.set?(' · '+mqEsc(q.set)):'')+'</div>';
    html+='<div class="oxl-q">'+oxSafeHTML(stem,q)+'</div>';
    cd.wrong.forEach(function(it){
      html+='<div class="oxl-stmt"><div class="oxl-stmt-h"><span class="oxl-k">'+mqEsc(it.label)+'</span>'+
        '<span class="oxl-badge">내 답 '+(it.myO?'O':'X')+' · 정답 '+(it.actO?'O':'X')+'</span></div>';
      var _st=it.txt||'', _ex=it.oraw||'';
      if(_st){
        html+='<div class="oxl-stmt-t">'+oxSafeHTML(_st,q)+'</div>';
        if(_ex && _ex!==_st) html+='<div class="oxl-exp"><span class="oxl-exp-ti">해설</span> '+oxSafeHTML(_ex,q)+'</div>';
      } else if(_ex){
        html+='<div class="oxl-stmt-t">'+oxSafeHTML(_ex,q)+'</div>';
      }
      var cs=oxConceptsFor(q, it.idx);
      if(cs.length){
        html+='<div class="oxl-cpt"><div class="oxl-cpt-ti">관련 개념</div>';
        cs.forEach(function(cc){ (cc.cards||[]).forEach(function(card){
          html+='<div class="oxl-cpt-row"><div style="font-weight:500;color:#0C447C;margin-bottom:6px">'+oxSafeHTML(card.t||cc.name||'',q)+'</div>'+(card.d?('<div>'+oxSafeHTML(card.d,q)+'</div>'):'')+'</div>';
        }); });
        html+='</div>';
      } else {
        html+='<div class="oxl-cpt oxl-cpt-none">관련 개념 태그 준비 중</div>';
      }
      html+='</div>';   // .oxl-stmt 닫기 (누락 시 진술 박스가 중첩되어 좌측 테두리가 쌓임)
    });
    html+='<button class="oxl-done" onclick="oxLearnComplete(\''+q.id+'\')">학습 완료</button>';
    html+='</div>';
  });
  html+='</div>';
  root.innerHTML=html;
}
function splitJaryo(qt, explicitJaryo){
  // 데이터에 jaryo 필드가 명시돼 있으면 추측 파싱을 하지 않고 그대로 쓴다(발문 q는 안 자름).
  // (ㄱ)·○·[ 등을 발문 안에서 추측해 자르던 로직의 오인을 근본 차단. SA가 쓰던 q.jaryo 컨벤션을 MCQ로 확장.
  if(explicitJaryo!=null && String(explicitJaryo).trim()!==''){
    return {q:String(qt||'').trim(), jaryo:String(explicitJaryo).trim()};
  }
  if(!qt) return {q:qt||'', jaryo:''};
  /* [2026-12-30 크리스 「문제가 맺은 말 없이 끝난 게 맞아?」] 물음 속 단위 「10 [dB] 증가한다는」의 [ 는 자료 머리가 아니다 → 건너뛴다 */
  var b=-1, _br=/\[([^\[\]\n]{0,90})\]|\[/g, _bm;
  while((_bm=_br.exec(qt))){
    var _pre=qt.slice(0,_bm.index), _post=qt.slice(_br.lastIndex);
    var _in=_bm[1]==null?null:_bm[1].replace(/<[^>]*>/g,'').trim();
    if(_in!=null && (_in.length<=15 || (_in.length<=40 && !/[가-힣]/.test(_in))) && _pre && !/(?:\n|[.?!:：])\s*$/.test(_pre) && !/^\s*(?:\n|$)/.test(_post) && (_pre.indexOf('?')<0 || (_pre.match(/\(/g)||[]).length>(_pre.match(/\)/g)||[]).length)) continue;
    b=_bm.index; break;
  }
  if(b>0) return {q:qt.slice(0,b).trim(), jaryo:qt.slice(b).trim()};
  const nl=qt.indexOf('\n');
  if(nl>0) return {q:qt.slice(0,nl).trim(), jaryo:qt.slice(nl+1).trim()};
  const inl=extractInlineComboGroup(qt);                   // 인라인 조합형 폴백
  if(inl) return inl;
  // 괄호 라벨 빈칸 ( ㄱ )( ㄴ ): 첫 라벨 빈칸부터 자료로 (질문 끝 (단,…) 조건 grab보다 우선)
  // 단, 답 자리표시 (ㄱ)(ㄴ)는 발문 안(물음표 앞)에 오는 인라인 라벨이므로 자료로 떼지 않는다.
  // 예) "균형가격(ㄱ)과 균형거래량(ㄴ)의 변화는? ○ 수요함수…" → (ㄱ)에서 자르면 발문이 잘리고 ○자료가 망가짐.
  // 진짜 빈칸 자료는 물음표 뒤에 온다(예 "…옳은 것은? ( ㄱ ): …"). 물음표 앞 라벨이면 건너뛰고 아래 ? 분리로 처리.
  var _bk=qt.match(/\(\s*[\u3131-\u314E]\s*\)/);
  if(_bk){
    var _qm=qt.indexOf('?');
    var _inlineLabel=(_qm>=0 && _bk.index<_qm);   // 물음표 앞 (ㄱ) = 답 자리표시 → 자료 아님
    if(!_inlineLabel){
      var _h=qt.slice(0,_bk.index).trim(), _r=qt.slice(_bk.index).trim();
      if(_h && _r.length>=6) return {q:_h, jaryo:_r};
    }
  }
  const qm=qt.indexOf('?');
  if(qm>0 && qm<qt.length-1){
    let head=qt.slice(0,qm+1); let rest=qt.slice(qm+1);
    const m=rest.match(/^\s*(\((?:[^()]|\([^()]*\))*\))/); /* [2026-12-25 기출2] 단서 안 한 겹 괄호(h(t) 등)에서 안 끊기게 */
    if(m){ head+=' '+m[1]; rest=rest.slice(m[0].length); }
    rest=rest.trim();
    if(rest.length>=10) return {q:head.trim(), jaryo:rest};
  }
  return {q:qt, jaryo:''};
}
// ㄱ~ㅁ 지문 마커를 줄바꿈/인라인 모두 인식해 분리 → {intro, stmts:[{k,t}]}
function splitStmtMarkers(text){
  var s=String(text||'').replace(/<br\s*\/?>/gi,'\n');
  // ★★ [2026-10-11] **괄호 빈칸 ( ㉠ ) 을 마커로 잡지 않는다.**
  //   크리스가 sport2 sped2026_3 에서 찾았다 — 화면이 이렇게 깨졌다.
  //     자료  지식(기억) -> ( ㉠ ) -> ( ㉡ ) -> ( ㉢ ) -> 종합 -> 평가
  //     화면  지식(기억) -> (  /  ㉠.-> (  /  ㉡.-> (  /  ㉢.-> 종합 -> 평가
  //   ㉠ 뒤의 닫는 괄호를 마커 끝으로 보고 그 뒤를 진술로 잘라 세 줄로 쪼갰다.
  //   591줄에는 「괄호빈칸은 제외」가 있는데 이 자리에는 없었다.
  //   -> 앞에 여는 괄호가 있으면 마커가 아니다. ㉠. ㉠- ㉠· ㉠] 은 그대로 마커로 본다.
  //   ★ sport2 기출 560문항 중 42개가 이 꼴 (다른 60개 시험은 표본 3,042문항에 1개)
  var re=/(^|\s)(?:([ㄱ-ㅎ])[.\u00B7)\]]|(?<![(\uFF08]\s)([㉠-㉩])\s*[-–.\u00B7)\]])/g, m, hits=[];  // [2026-07-20] 원문자 ㉠~㉩ 인라인 지문마커 인식
  while((m=re.exec(s))){ hits.push({k:m[2]||m[3], mAt:m.index+m[1].length, tAt:re.lastIndex}); }
  if(!hits.length) return {intro:s.trim(), stmts:[]};
  var intro=s.slice(0, hits[0].mAt).trim();
  var stmts=[];
  for(var i=0;i<hits.length;i++){
    var end=(i+1<hits.length)?hits[i+1].mAt:s.length;
    stmts.push({k:hits[i].k, t:s.slice(hits[i].tAt, end).replace(/\s+/g,' ').trim().replace(/\s*\/$/,'')});   // [2026-10-20] 진술 끝에 딸려 든 원문 구분자 「/」는 뗀다(호텔관리사 h21_26 「푸드 마일스(food miles) /」)
  }
  return {intro:intro, stmts:stmts};
}
function parseJaryoStmts(qt, explicitJaryo){
  // 자료 영역에서 ㄱ/ㄴ/ㄷ/ㄹ/ㅁ 지문 추출(줄·인라인 모두) → [{k,t}, ...]
  var jaryo=(splitJaryo(qt, explicitJaryo).jaryo)||qt||'';
  var st=splitStmtMarkers(jaryo).stmts;
  // [FIX] 조합형이 표(explicit jaryo)를 함께 가지면 splitJaryo가 표를 자료로 잡아
  //       표 안에서 ㄱㄴㄷ 진술을 못 찾는다(진술은 발문 qt에 있음).
  //       → 자료에 진술 마커가 없고 explicit jaryo가 있을 때만 발문 qt에서 재탐색.
  /* [2026-10-19] 발문 끝 「[유량변수 / 저량변수]」 같은 머리표도 자료로 잡혀 진술을 0개로 셌다 — 자료에 진술이 없으면 늘 발문에서 다시 찾는다(크리스 「ㄱ ㄴ ㄷ ㄹ ㅁ 하나식 설명하라니까」 intro25_7) */
  if(!st.length){
    st=splitStmtMarkers(String(qt||'')).stmts;
  }
  return st;
}

// 괄호빈칸 짝맞추기형: 질문의 ( ㄱ )( ㄴ ) 빈칸과 그 설명 추출 → [{k,t}]
function parseBlankStmts(qt){
  var s=String(qt||''), re=/\(\s*([\u3131-\u314E])\s*\)/g, m, hits=[];
  while((m=re.exec(s))){ hits.push({k:m[1], at:m.index, end:re.lastIndex}); }
  if(!hits.length) return [];
  var out=[];
  for(var i=0;i<hits.length;i++){
    var st=hits[i].end, en=(i+1<hits.length)?hits[i+1].at:s.length;
    var t=s.slice(st,en).replace(/^[\s:\uFF1A]+/,'').replace(/\s+/g,' ').trim();
    out.push({k:hits[i].k, t:t});
  }
  return out;
}
// 정답 보기("ㄱ: 제외지, ㄴ: 체비지")에서 빈칸별 정답 용어 추출 → {ㄱ:'제외지', ㄴ:'체비지'}
function blankPairTerms(opt){
  var map={};
  String(opt||'').split(/[,\uFF0C\u00B7\/]/).forEach(function(seg){
    var mm=seg.match(/([\u3131-\u314E])\s*[:\uFF1A]\s*(.+)/);
    if(mm) map[mm[1]]=mm[2].trim();
  });
  return map;
}

// ( ㄱ )( ㄴ ) 빈칸 자료를 빈칸마다 줄내림(hanging). 빈칸 2개 미만이면 null.
function jaryoBlanksHTML(jaryoText, q){
  var bs=parseBlankStmts(jaryoText);
  if(bs.length<2) return null;
  /* [2026-10-18] 한 문장 안에 빈칸이 이어지면(「2. ( ㄱ ), ( ㄴ ) 및 …」) 줄로 쪼개지 않는다 — 빈칸 뒤가 쉼표뿐이라 ( ㄱ ), 한 줄이 따로 떴다(크리스 「보기 괄호 ㄱ 다음에 왜 빈공간이」 re2 publiclaw22_50). */
  if(bs.slice(0,-1).some(function(st){ return st.t.replace(/[\s,，·및와과]/g,'').length<2; })) return null;
  if(/\n/.test(String(jaryoText||''))) return null;   // [2026-10-21] 원문 줄바꿈이 든 자료(○ 진술·각 호)는 빈칸마다 줄을 끊지 않고 원래 줄대로 — 「( ㄱ ) 으로 한다. ○ …」로 이어 붙어 깨졌다(크리스 「문제보기이상해」 h24_9)
  /* [2026-08-22] 두 가지를 고친다.
     ① 첫 빈칸 앞 도입부가 통째로 사라졌다. parseBlankStmts 는 ( ㄱ ) 뒤부터만 잘라 주므로
        그 앞 글("사업주는 사업장에 … 사업주 또는")이 화면에서 없어져 문항이 성립하지 않았다.
     ② 줄 구분자 ' / ' 가 글자 그대로 보였다. 일반 자료 렌더처럼 <br> 로 바꾼다. */
  var s=String(jaryoText||''), m=s.match(/\(\s*[ㄱ-ㅎ]\s*\)/);
  var lead=m?s.slice(0,m.index).trim():'';
  var br=function(t){ return String(t).replace(/ \/ /g,'<br>'); };
  return '<div class="jaryo">'
    +(lead?'<div class="jr-lead">'+br(rm(lead,q))+'</div>':'')
    +bs.map(function(st){
      return '<div class="jr-stmt"><span class="jr-stmt-t">( '+st.k+' ) '+br(rm(st.t,q))+'</span></div>';
    }).join('')+'</div>';
}
// 보기("ㄱ, ㄴ" 등)에서 쓰인 ㄱ~ㅁ 글자를 순서대로 추출
function comboLettersFromOpts(opts){
  var order='ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ㉠㉡㉢㉣㉤㉥㉦㉧㉨㉩', seen={};   // [2026-07-20] 원문자 순서 추가
  (opts||[]).forEach(function(o){ (String(o).match(/[ㄱ-ㅎ㉠-㉩]/g)||[]).forEach(function(c){ seen[c]=1; }); });
  return order.split('').filter(function(c){ return seen[c]; });
}
// 조합형 지문 목록: 자료 텍스트에 지문이 있으면 그걸, 없으면(이미지형) 보기 글자로 — exp.o 순서와 1:1
// ===== 배정형(참거짓 ㄱㄴㄷㄹ / 매칭 ㉠㉡㉢㉣) =====
/* ⚠ [#9 2026-07-30] qc-core.js 의 CALC_HIDDEN_BY_TYPE 규칙이 아래 _assignPairs·_splitExpByMarker 판정을
   복제해 '계산 패널이 가려지는가'를 판정한다. 두 함수를 고치면 qc-core 의 그 블록도 함께 볼 것. */
function _assignPairs(q){
  var opts=q.opts||[]; var ans=Array.isArray(q.ans)?q.ans[0]:q.ans; if(!ans) return null;
  var opt=opts[ans-1]; if(!opt) return null;
  if(isComboQuestion(opts, q)) return null;
  var parts=String(opt).split('/'); if(parts.length<2) return null;
  var out=[];
  for(var i=0;i<parts.length;i++){
    var m=parts[i].trim().match(/^([\u3131-\u314E\u3260-\u326D])\s*(.+)$/);
    if(!m) return null;
    out.push({k:m[1], v:m[2].trim()});
  }
  return out;
}
function _tfAssign(q){ var ap=_assignPairs(q); if(!ap) return null; return ap.every(function(p){ return /^(참|거짓|옳음|옳지\s*않음|옳지않음|맞다|틀리다|틀린다)/.test(p.v); }) ? ap : null; }
function _splitExpByMarker(text, order){
  var s=String(text||''); if(!s||!order||order.length<2) return null;
  var starts=[], from=0;
  for(var i=0;i<order.length;i++){
    var re=new RegExp('(^|[\\s,(\\uFF08])('+order[i]+')(?=[\\s(\\uFF08])','g'); re.lastIndex=from;
    var m=re.exec(s);
    if(m){ var at=m.index+m[1].length; starts.push(at); from=at+1; } else starts.push(-1);
  }
  if(starts.filter(function(x){return x>=0;}).length<2) return null;
  var segs=[];
  for(var j=0;j<order.length;j++){
    if(starts[j]<0) continue;
    var nx=s.length;
    for(var k=j+1;k<order.length;k++){ if(starts[k]>=0){ nx=starts[k]; break; } }
    segs.push({k:order[j], t:s.slice(starts[j], nx).trim().replace(/[,\uFF0C\s]+$/,'')});
  }
  return segs;
}
function comboStmtList(q){
  var st=parseJaryoStmts(q.q, q.jaryo);
  // [2026-09-24 ASTRA·서트랩헤드방·OWNER 3자 논의] isComboQuestion 확인 없이 parseJaryoStmts만 보면
  // 순서형·짝맞추기형(하이픈·화살표·콜론 등)도 진술로 뽑혀, O/X 비교(oxCompareHTML·oxAllMatch·
  // oxWrongItems)가 실제 위젯 키('o'+i)와 다른 키('s'+글자)를 찾아 늘 스킵됐다(약점집계·SR등급·
  // 오답학습카드도 영향). 해설 렌더링(exp-opts 블록)은 이 함수를 안 쓰고 독립 계산이라 영향 없음.
  if(st.length && isComboQuestion(q.opts, q)) return st;
  if(isComboQuestion(q.opts, q)) return comboLettersFromOpts(q.opts).map(function(k){ return {k:k, t:''}; });
  return [];
}
function mnBoxHTML(mn){
  if(!mn) return '';
  var cards=mnBoxCards(mnResolve(mn));
  if(!cards.length || cards[0].broken) return '';
  return cards.map(function(cd,i){
    var num=cd.num?'<span class="mn-num">'+cd.num+'</span> ':'';
    return '<div class="mn-box'+(i>0?' mn-box-extra':'')+'">'+(i===0?'<div class="mn-ti">암기코드</div>':'')+num+mnChantHTML(cd.code,null,cd.kind)+'<div class="mn-code">'+cd.code+'</div>'+(cd.desc?'<div class="mn-desc'+((cd.desc&&(cd.desc.match(/↓/g)||[]).length>=2&&cd.desc.indexOf('↑')<0)?' mn-flow':'')+'">'+cd.desc+'</div>':'')+'</div>';
  }).join('');
}
// exp.cpt(참조 개념) → 마스터 카드 펼침. 없으면 exp.c(인라인) 폴백. (개념 마스터 마이그레이션 이중지원)
function _conceptCards(q){
  var e=q&&q.exp; if(!e) return [];
  if(Array.isArray(e.cpt) && e.cpt.length){
    var out=[], seenG={};   // [2026-12-29] 두 개념이 같은 그래프를 쓰면 처음 한 번만(부동산학 레벨업 26문항에서 두 번 나옴)
    var fresh=function(g){ var l=(Array.isArray(g)?g:(g?[g]:[])).filter(function(r){ var k=(typeof r==='string')?r:JSON.stringify(r); if(seenG[k]) return false; seenG[k]=1; return true; }); return l.length?(Array.isArray(g)?l:g):null; };
    e.cpt.forEach(function(r){ var c=cptResolve(r); if(c&&Array.isArray(c.cards)) c.cards.forEach(function(cd,k){ /* [2026-12-06] 개념에 걸린 사진(grp)은 그 개념 마지막 카드의 설명·예시 밑에 — 크리스 「이미지는 해당 개념 설명, 상세 설명 밑에 이미지가 들어가야지」 */ var _g=(k===c.cards.length-1)?fresh(c.grp):null; out.push(_g ? Object.assign({}, cd, {_grp:_g}) : cd); }); });
    if(out.length) return out;
  }
  return Array.isArray(e.c)?e.c:[];
}
/* [2026-11-30] 개념카드 실제 사진 — 카드에 img:{src,cap,cr} 가 있으면 정의(d) 밑에 사진·한 줄 설명·출처를 붙인다.
   크리스 「천궁 같은 거 실제 생긴 모양을 개념에다가 보여주면 안 되나」 → 경매사 약용·화훼·양곡. 사진은 cptimg/ (위키미디어 공용 CC0·CC BY·CC BY-SA). */
/* [2026-12-25] 카드 사진은 상세 개념(cx·ex) 밑, 표 위 — 개념 → 상세 개념 → 사진(크리스 「개념, 상세 개념, 그 밑에 사진」 → 미리보기 cco=1 보고 「바꿔」). 표·그래프 사진(12-23)과 같은 자리 */
function _ccImg(it){
  var m=it&&it.img; if(!m||!m.src) return '';
  var src=String(m.src); if(!/^cptimg\/[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp)$/.test(src)) return '';
  var es=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  return '<figure class="cc-img"><img src="'+src+'?v=1227" loading="lazy" alt="'+es(m.cap||it.t||'')+'"><figcaption>'+es(m.cap||'')+(m.cr?'<span class="cc-img-cr">'+es(m.cr)+'</span>':'')+'</figcaption></figure>';
}
function _hasConcept(e){ return !!(e && ((Array.isArray(e.cpt)&&e.cpt.length) || (Array.isArray(e.c)&&e.c.length))); }
// 개념(exp.cpt)이 묶은 하위 마스터 참조(mn/tbl/grp) 수집 — "개념=마스터의 마스터" 체인
/* [2026-10-19] 분류형 조합(진술을 두 갈래로 나눠 묶는 문항)은 진술마다 「옳음/옳지 않음」이 아니라 갈래 이름을 단다 — ㄱ 통화량이 저량인데 「옳음」으로 떠 헷갈렸다(크리스 「새로운유형이다 이건 해설을 유량이다 저량이다 라고 표현되어야해 옳다 옳지 않다가 아니라」 intro25_7).
   두 꼴을 본다. ① 정답 보기가 「[ㄴ, ㄹ, ㅁ] / [ㄱ, ㄷ, ㅂ]」이고 발문 끝에 「[유량변수 / 저량변수]」 머리표 ② 정답 보기가 「위탁관리방식 - ㄴ, ㄹ, ㅁ, ㅂ」이고 다른 보기에 다른 이름(자기관리방식)이 있을 때. 둘 다 아니면 '' — 종전대로 옳음/옳지 않음. */
/* [2026-11-13] ③ 표 머리가 자료 끝에 붙은 분류형 — 발문 「스키마와 인스턴스에 관한 …」, 자료 끝 줄 「… 스키마 인스턴스」, 보기 「ㄱ, ㄹ ㄴ, ㄷ」(앞 묶음·뒤 묶음).
   진술마다 「옳음」이 떠 왜 ㄱ·ㄹ, ㄴ·ㄷ로 묶이는지 안 보였다(크리스 「이런건 2개씩 묶는거니까 해설이 좀 달라야지」 「처음나온형태네」 gov9data dat23_s4_6). 머리 두 말을 돌려준다. */
function _comboHdr3(q){ try{
  var jl=String((q&&q.jaryo)||'').replace(/\s+$/,'').split('\n').pop()||'';
  var qm=jl.match(/\s([가-힣A-Za-z]{2,})\s+([가-힣A-Za-z]{2,})$/); if(!qm) return null;
  if(String((q&&q.q)||'').indexOf(qm[1]+(/[가-힣]/.test(qm[1].slice(-1)) && (qm[1].charCodeAt(qm[1].length-1)-0xAC00)%28 ? '과 ' : '와 ')+qm[2])<0) return null;
  var ok=((q.opts||[]).length>0) && (q.opts||[]).every(function(o){ var g=String(o||'').replace(/[,，]\s+/g,',').trim().split(/\s+/); return g.length===2 && g.every(function(x){ return /^[ㄱ-ㅎ](,[ㄱ-ㅎ])*$/.test(x); }); });   // 묶음 둘 다 자모(ㄱ,ㄹ)일 때만 — 「감소 상승」 같은 보기(sta26_s5_4)는 아니다
  return ok ? [qm[1], qm[2]] : null;
}catch(e){ return null; } }
/* [2026-11-13 크리스 「빼」] 묶음으로 나누는 문제(분류형)는 진술마다 O/X 가 맞지 않는다 — 문제 화면 진술 O/X 단추를 안 단다 */
function _isCatCombo(q){ try{ if(_comboHdr3(q)) return true; var a=ansArr(q.ans); return ['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ'].some(function(k){ return !!_comboCatOf(q, a, k); }); }catch(e){ return false; } }
/* [2026-11-13 크리스 「문제 보기가 이상한데?」] 자료 글 끝에 보기 표의 칸 머리 「(가) (나)」가 붙어 「…판단하는 것 (가)」 「(나)」로 보였다(saf22_s5_1).
   앞 글에 같은 칸 이름이 이미 나오면 끝의 칸 머리 줄은 뗀다. 자료가 칸 이름뿐이면 그대로 둔다(ifs24_s5_5). */
function _jrTailHdr(t){ var s=String(t==null?'':t), m=s.match(/\s+((?:\([가-하]\)\s*){2,})$/); if(!m) return s; var body=s.slice(0, s.length-m[0].length);
  return (m[1].match(/\([가-하]\)/g)||[]).every(function(l){ return body.indexOf(l)>=0; }) ? body : s; }
/* [12-05 크리스 「밑줄 어디 갔는데?」] 문제가 「밑줄 친 strain의 …」처럼 단어를 짚는데 지문에 <u> 가 없으면, 지문·직독직해에서 그 단어(통째)를 밑줄로 — 데이터(jaryo)는 그대로 */
function _qUlW(q){ var m=String(q&&q.q||'').match(/밑줄\s*친\s*([A-Za-z][A-Za-z'’\- ]{0,40}?)\s*의\s*(?:의미|뜻)/); return m?m[1].trim():''; }
function _qUl(q,t,all){ t=String(t==null?'':t); var w=_qUlW(q); if(!w||/<u>/i.test(t)) return t;
  var re=new RegExp('(^|[^A-Za-z])('+w+')(?![A-Za-z])', all?'gi':'i');   // w 는 영문자·띄어쓰기·'·- 만 (_qUlW)
  return t.replace(re,function(_m,p,x){ return p+'<u>'+x+'</u>'; }); }
function _jr3Strip(t, q){ t=_jrTailHdr(t); var h=_comboHdr3(q); return h ? String(t==null?'':t).replace(new RegExp('\\s+'+h[0]+'\\s+'+h[1]+'\\s*$'),'') : t; }   // ③ 자료 끝 표 머리 「스키마 인스턴스」를 문제 화면에서 뗀다
function _opt3(o, q){ var h=_comboHdr3(q); if(!h) return o; var g=String(o||'').replace(/[,，]\s+/g,',').trim().split(/\s+/); return g.length===2 ? '<b>'+h[0]+'</b> '+g[0].replace(/,/g,', ')+'  /  <b>'+h[1]+'</b> '+g[1].replace(/,/g,', ') : o; }   // ③ 보기 「ㄱ, ㄹ ㄴ, ㄷ」 → 「스키마 ㄱ, ㄹ / 인스턴스 ㄴ, ㄷ」
function _comboCatOf(q, ansN, k){ try{
  var a=String(((q&&q.opts)||[])[((ansN&&ansN[0])||0)-1]||''); if(!a||!k) return '';
  var h3=_comboHdr3(q); if(h3){ var g3=a.replace(/[,，]\s+/g,',').trim().split(/\s+/); if((g3[0].match(/[ㄱ-ㅎ]/g)||[]).indexOf(k)>=0) return {n:h3[0], i:0}; if((g3[1].match(/[ㄱ-ㅎ]/g)||[]).indexOf(k)>=0) return {n:h3[1], i:1}; return ''; }
  var hm=String(q.q||'').match(/\[\s*([^\[\]\/\n]+?)\s*\/\s*([^\[\]\/\n]+?)\s*\]\s*$/);
  var gs=a.split('/');
  if(hm && gs.length===2){ var g0=gs[0].match(/[\u3131-\u314E]/g)||[], g1=gs[1].match(/[\u3131-\u314E]/g)||[];
    if(g0.length && g1.length){ if(g0.indexOf(k)>=0) return {n:hm[1], i:0}; if(g1.indexOf(k)>=0) return {n:hm[2], i:1}; } return ''; }
  var nm=/^\s*([\uAC00-\uD7A3A-Za-z]{2,})\s*[-\u2013:]\s*/, m=a.match(nm); if(!m) return '';
  var other=(q.opts||[]).map(function(o){ var x=String(o||'').match(nm); return x?x[1]:''; }).filter(function(n){ return n && n!==m[1]; })[0]||'';
  var mk=a.slice(m[0].length).match(/[\u3131-\u314E]/g)||[];
  var first=(q.opts||[]).map(function(o){ var x=String(o||'').match(nm); return x?x[1]:''; }).filter(Boolean)[0]||m[1];
  var nmK=mk.indexOf(k)>=0 ? m[1] : other; return nmK ? {n:nmK, i:(nmK===first?0:1)} : '';
}catch(e){ return ''; } }
/* [2026-10-19] 분류형 머리표 「[유량변수 / 저량변수]」는 「 / 」 줄바꿈에 갈려 두 줄로 보였다 — 「[유량변수] / [저량변수]」 한 줄로(크리스 「[유량변수]/[저량변수] 이렇게 표시되어야지 문제보기에」 「그래야 학습자가 이해가 되지」 intro25_7) */
function _jrHdr(t){ return String(t==null?'':t).replace(/^\s*\[\s*([^\[\]\/\n]+?)\s*\/\s*([^\[\]\/\n]+?)\s*\]\s*$/m,'[$1]\u00a0/\u00a0[$2]'); }
function _conceptChain(q, field){
  var e=q&&q.exp; if(!e || !Array.isArray(e.cpt) || !e.cpt.length) return [];
  var out=[]; e.cpt.forEach(function(r){ var c=cptResolve(r); if(c){ var v=c[field]; if(v){ (Array.isArray(v)?v:[v]).forEach(function(x){ if(x!=null) out.push(x); }); } } }); return out;
}
function conceptBoxHTML(c){
  if(!Array.isArray(c) || !c.length) return '';
  const rows=c.map(it=> (it&&it.t)?('<div class="cc-row"><b style="display:block;margin-bottom:2px">'+it.t+'</b>'+(it.d||'')+'</div>'):'').join('');
  if(!rows) return '';
  return '<div class="concept-box"><div class="concept-ti">개념</div>'+rows+'</div>';
}
// 개념 카드 HTML: exp.learn 있으면 그걸로, 없으면 exp.c로 폴백
function conceptCardHTML(q){
  const L=(q.exp&&q.exp.learn)?q.exp.learn:null;
  let body='';
  if(L){
    if(L.title) body+='<div class="ltitle">'+rm(L.title,q)+'</div>';
    if(L.sum)   body+='<div class="lsum"><img class="mq-ico" src="icons/bulb.png" loading="lazy" alt=""> '+rm(L.sum,q)+'</div>';   // v1 호환(신규엔 없음)
    (L.secs||[]).forEach((s,i)=>{
      body+='<div class="lsec"><div class="lsec-t"><span class="lico">'+(i+1)+'</span>'+rm(s.t||'',q)+'</div><div class="lsec-d">'+rm(s.d||'',q)+'</div></div>';
    });
    // 연표 (timeline): {y,e}
    if(Array.isArray(L.timeline)&&L.timeline.length){
      body+='<div class="lblk"><div class="lblk-h">연표</div>';
      L.timeline.forEach(it=>{ body+='<div class="lrow"><span class="lk">'+rm(it.y||'',q)+'</span><span class="ldot">·</span>'+rm(it.e||'',q)+'</div>'; });
      body+='</div>';
    }
    // 인물/장소/조약 (n,d 공통)
    const ndBlock=(arr,label)=>{
      if(!Array.isArray(arr)||!arr.length) return '';
      let h='<div class="lblk"><div class="lblk-h">'+label+'</div>';
      arr.forEach(it=>{ h+='<div class="lrow"><span class="lk">'+rm(it.n||'',q)+'</span><span class="ldot">·</span>'+rm(it.d||'',q)+'</div>'; });
      return h+'</div>';
    };
    body+=ndBlock(L.people,'인물');
    body+=ndBlock(L.places,'장소·유적');
    body+=ndBlock(L.treaties,'조약');
    // 판별 단서 (cue) / 마무리·오답 정리 (wrap)
    if(L.cue)  body+='<div class="lcue"><span class="lcue-tag">이렇게 나오면</span>'+rm(L.cue,q)+'</div>';
    if(L.wrap) body+='<div class="lwrap"><span class="lwrap-tag">정리</span>'+rm(L.wrap,q)+'</div>';
    if(L.trap) body+='<div class="ltrap"><div class="lsec-t"><span class="lico">!</span>함정 포인트</div><div class="lsec-d">'+rm(L.trap,q)+'</div></div>';   // v1 호환
  } else {
    // 폴백: 기존 exp.c(개념) 나열
    const cs=_conceptCards(q);
    if(!cs.length){ body+='<div class="lsum">이 문제의 개념 설명이 아직 준비 중입니다. 바로 문제를 풀어볼까요?</div>'; }
    cs.forEach((c,i)=>{
      var sec='<div class="lsec"><div class="lsec-t"><span class="lico">'+(i+1)+'</span>'+rm(c.t||'',q)+'</div><div class="lsec-d">'+rm(_ccD(c.d),q)+'</div>';
      if(c.cx && String(c.cx).trim()) sec+='<div class="cc-ex">'+rm(String(c.cx).trim(),q)+'</div>';
      else if(mqCert==='bodybuilding' && c.exd && String(c.exd).trim()) sec+='<div class="cc-exd"><img class="mq-ico" src="icons/bulb.png" loading="lazy" alt=""> '+rm(String(c.exd).trim(),q)+'</div>';
      if(c.ex && String(c.ex).trim()) sec+='<div class="cc-ex">'+rm(String(c.ex).trim(),q)+'</div>';
      sec+=_ccImg(c);
      sec+=_ccT(c.d,q);
      body+=sec+'</div>';
    });
  }
  return body;
}
// 조합형 ㄱㄴㄷㄹ 텍스트 진술 끝에 O/X 자가체크 버튼(기능 없음·펜 대용). 이미지 진술은 마커 없어 자동 제외.
// 개수형(COUNT): type==="COUNT" 또는 "몇 개"+○진술 2개↑. 채점=일반 SC(①~⑤ 선택), O/X=진술 자가체크.
function isCountType(q){
  if(!q || !Array.isArray(q.opts)) return false;
  if(q.type==='COUNT') return true;
  if(!/몇\s*개/.test(String(q.q||''))) return false;
  return (String(q.q||'').match(/○/g)||[]).length>=2;
}
// q에서 ○ 또는 줄 첫머리 ·/• 마커로 진술 분리 → {head, stmts[]}. q 글자 불변(렌더타임 파서).
/* [2026-12-29] 「몇 개」 문항의 해설이 진술(○)마다 쓰였는지, 보기(2개·3개…)마다 쓰였는지 가린다 — 보기마다 쓴 해설을 진술에 붙여
   맞는 「상표권」에 「옳지 않음」, 끝줄 「1개 → 정답 5번(6개)」이 나왔다(공인중개사 intro23_37 등 29문항).
   진술마다면 {n:개수, neg:틀린 것을 세는 문제인지}, 아니면 null(보통 보기별 해설로 그린다). */
function cntByStmt(q, stmts, oArr, ansNo){
  var want=parseInt((String((q.opts||[])[ansNo-1]||'').match(/\d+/)||[])[0],10); if(!stmts.length || !(want>=0)) return null;
  var v=stmts.map(function(_,i){ return verdictIsO(splitVerdict(oArr[i]||'').v)===true; }), t=v.filter(Boolean).length;
  var neg=/옳지\s*않|틀린|적절하지\s*않/.test(splitCountStmts(q.q).head), n=neg?stmts.length-t:t;
  if(n!==want || (neg && t===1 && v[ansNo-1] && oArr.length===(q.opts||[]).length)) return null;
  return {n:n, neg:neg};
}
function splitCountStmts(text){
  var s=String(text||''); var i=s.indexOf('○');
  if(i>=0){
    var head=s.slice(0,i).trim();
    var stmts=s.slice(i).split('○').map(function(t){return t.trim();}).filter(function(t){return t;});
    return {head:head, stmts:stmts};
  }
  var lines=s.split(/\r?\n/), first=-1;
  for(var n=0;n<lines.length;n++){ if(/^\s*[·•]\s*/.test(lines[n])){ first=n; break; } }
  if(first<0) return {head:s.trim(), stmts:[]};
  var head=lines.slice(0,first).join('\n').trim(), stmts=[];
  lines.slice(first).forEach(function(line){
    if(/^\s*[·•]\s*/.test(line)) stmts.push(line.replace(/^\s*[·•]\s*/, '').trim());
    else if(stmts.length && line.trim()) stmts[stmts.length-1]+=' '+line.trim();
  });
  stmts=stmts.filter(Boolean);
  return {head:head, stmts:stmts};
}
// 개수형 스템: 질문머리 + ○진술 각 줄(withOX면 진술별 O/X data-oxk=b+i). 선지(1개~5개)는 opts에서 답 선택만.
function countStemHTML(rawStem, q, withOX){
  var sp=splitCountStmts(rawStem);
  var head=sp.head ? '<div class="qpara">'+rm(sp.head,q)+'</div>' : '';
  // 각 진술은 기존 O/X 버튼만 사용한다.
  var rows=sp.stmts.map(function(t,i){
    var oxb=withOX?('<span class="jr-ox" data-oxk="b'+i+'"><button type="button" class="jox jox-o" onclick="joxToggle(this)">O</button><button type="button" class="jox jox-x" onclick="joxToggle(this)">X</button></span>'):'';
    // [2026-08-06] 인라인 style(line-height:1·vertical-align:middle)이 CSS를 눌러, 두 줄 진술에서
    //   점이 첫 줄이 아니라 진술 세로 가운데(≈둘째 줄)에 붙었다. 정렬은 style.css 의 .qbul/.qbul-m 에서만 잡는다.
    return '<div class="qbul"><span class="qbul-m">●</span><span class="qbul-t">'+rm(t,q)+oxb+'</span></div>';
  }).join('');
  return head+'<div class="qbul-wrap">'+rows+'</div>';
}
/* [2026-11-13 크리스 「선지 개행해야지 이런경우」] 자료가 (가)로 시작하고 (나)·(다)… 가 한 문단에 이어 붙어 있으면 각자 줄로 */
/* [2026-11-14 크리스 「클라이언트 복지사 문단 개행 구분」] 대화 자료(「클라이언트: … 사회복지사: …」)는 말하는 사람마다 줄을 나누고 이름을 굵게(prb26_s5_6).
   자료가 「이름:」으로 시작하고 서로 다른 이름이 둘 이상 「이름:」 꼴로 나올 때만. */
/* [2026-11-15 크리스 「한줄로」] 수식 칸(.cc-eq)이 칸보다 넓으면 글자를 1px씩 줄여 한 줄에 맞춘다(11px 아래로는 안 줄임 — 그래도 넘치면 가로 스크롤) */
function _eqFit(root){ try{ (root||document).querySelectorAll('.cc-eq').forEach(function(e){ e.style.fontSize=''; var px=parseFloat(getComputedStyle(e).fontSize)||14; var n=0; while(e.scrollWidth>e.clientWidth+1 && px>11 && n++<10){ px-=1; e.style.fontSize=px+'px'; } }); }catch(_){} }
/* [2026-12-05 크리스 시안 ㅌ 「한 줄짜리는 직독직해 하지 마 · 선지가 문장이면 밑에다 직독직해」]
   _jrShort: 한 줄에 들어가는 짧은 영어 문장(40자 이하)은 직독직해 줄을 빼고 해석만 둔다.
   _optJd: 해설(한 줄 이유) 밑 상세해설 칸에, exp.jr 가운데 그 선지 안에 든 문장의 직독직해를 차례대로 붙인다. 단어 하나짜리 선지는 안 붙인다. */
/* [2026-12-05 크리스 「1 2 3 개행」] 지문 글 중간에 ①②③ 표시가 둘 이상 있으면 그 앞에서 줄을 바꾼다(adm23_s2_17 흐름 어색 문항) */
function _jrNumBreak(t){ t=String(t==null?'':t); if((t.match(/[▪■•●]/g)||[]).length>=2) t=t.replace(/[ \t]+([▪■•●])\s*/g,'\n$1 ');   /* [12-05 크리스 「reduce랑 help 문장 앞에 점 있잖아. 그건 개행해야」] 글머리 점(2개 이상)은 줄 앞으로 */
  return (t.match(/[①-⑳]/g)||[]).length>=2 ? t.replace(/[ \t]+(\(\s*)?([①-⑳])/g,'\n$1$2') : t; }   // [2026-12-05 크리스 「괄호가 왜 이래?」] 「( ① )」 자리 표시는 괄호째 줄 앞으로(adm25_s2_16)
/* [2026-12-05] 직독직해 문장의 영어 밑줄 단어는 끊어 읽기 줄에서도 <u>로 감싸 주황으로. (①②③ 그대로 두던 것은 크리스 「원안에 숫자 안돼」로 되돌림 — rm 이 1. 2. 3.으로 바꾼다) */
function _jrRm(s,q){ return rm(String(s==null?'':s).replace(/\(\s*([①-⑳])\s*\)/g,function(_m,c){ return '( '+(c.charCodeAt(0)-9311)+' )'; }),q); }   // 「( ① )」 자리 표시는 「( 1. )」이 되지 않게 「( 1 )」로(크리스 「괄호가 왜 이래?」 · 「원안에 숫자 안돼」)
function _jrUl(jd,en){ jd=String(jd==null?'':jd); var ws=[]; String(en||'').replace(/<u>([\s\S]*?)<\/u>/gi,function(_m,w){ w=w.replace(/<[^>]+>/g,'').trim(); if(w) ws.push(w); return _m; });
  ws.forEach(function(w){ if(jd.indexOf('<u>'+w+'</u>')>=0) return; var depth=0, i=0, esc=w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), re=new RegExp('(^|[^A-Za-z])('+esc+')(?![A-Za-z])','g'), m;
    while((m=re.exec(jd))){ var p=m.index+m[1].length, pre=jd.slice(0,p); depth=(pre.match(/\(/g)||[]).length-(pre.match(/\)/g)||[]).length; if(depth<=0){ jd=jd.slice(0,p)+'<u>'+m[2]+'</u>'+jd.slice(p+m[2].length); break; } } });
  return jd; }
/* [2026-12-05 크리스 「일 번 선지 왜 번호가 1번, 2번이 다 있어?」] 「주어진 문장이 들어갈 위치」 문항 — 선지가 「( ① ) 문장 ( ② )」처럼 지문 조각으로 들어와 있다.
   선지는 「그 문장 앞 자리」로 짧게 보이고, 지문은 맨 앞 주어진 문장(빈 줄 앞)과 본문을 「주어진 문장」「지문」 칸으로 나눈다. 데이터 글자는 그대로 */
function _isPosQ(q){ return !!(q && /주어진\s*문장이\s*들어갈/.test(q.q||'')); }
function _posOpt(q,o){ if(!_isPosQ(q)) return ''; var m=String(o||'').match(/^\s*\(\s*([①-⑳])\s*\)\s*([\s\S]*?)\s*(?:\(\s*[①-⑳]\s*\)\s*)?$/); if(!m) return '';
  var w=m[2].replace(/<[^>]+>/g,'').split(/\s+/).filter(Boolean); return '( '+(m[1].charCodeAt(0)-9311)+' ) 자리 · '+w.slice(0,6).join(' ')+(w.length>6?' …':'')+' 앞'; }
function _jrGiven(q,t){ t=String(t==null?'':t); if(!_isPosQ(q)) return t; var p=t.indexOf('\n\n'); if(p<0) return t; return '<주어진 문장>\n'+t.slice(0,p).trim()+'\n<지문>\n'+t.slice(p).trim(); }
function _jrPlain(s){ return String(s||'').replace(/<[^>]+>|\[\/?m\]/g,'').replace(/^\s*[\u2460-\u2473]\s*/,'').replace(/\s+/g,' ').trim(); }
function _jrShort(en){ return _jrPlain(en).length<=40; }
/* [2026-12-05 크리스 「주어진 문장이 들어가면 어떻게 연결되는지도 보여줘야지」] 위치 문항 정답 선지 밑에 「앞 문장 → 주어진 문장 → 뒤 문장」을 영어·번역으로 이어 보여 준다(주어진 문장은 주황). jr 에서 뽑는다 — 데이터는 그대로 */
function _posLink(q,i){
  if(!_isPosQ(q) || (+q.ans)!==i+1) return ''; var jr=q.exp&&q.exp.jr; if(!Array.isArray(jr)||jr.length<3) return '';
  var cn=String.fromCharCode(0x2460+i), mk=new RegExp('^\\s*\\(\\s*'+cn+'\\s*\\)'), k=-1;
  jr.forEach(function(r,j){ if(k<0 && mk.test((r&&r.en)||'')) k=j; });
  var g=jr[0], prev=(k>1)?jr[k-1]:(k<0?jr[jr.length-1]:null), next=(k>0)?jr[k]:null; if(!g||!prev) return '';
  var cut=function(t){ return String(t||'').replace(/^\s*\(\s*[①-⑳]\s*\)\s*/,''); };
  /* [2026-12-05 크리스 「해설은 직독직해 있으니까 상세 해설 좀 심플하게」] 영어는 직독직해 창에 있으니 여기선 번역만 한 줄씩 — 앞 -> 주어진 문장 -> 뒤 */
  /* [크리스 「앞 화살표 이렇게 복잡하게 하지 말고 … ( 주어진 문장 ) 주황 … ( 4 ) … 하나가 쭉 이어지게」] 번역 한 문단: 앞 문장 ( 주어진 문장 ) … ( n ) 뒤 문장 */
  var ko=function(r){ return r?rm(cut(r.ko),q):''; }, gk=ko(g); if(!gk) return '';
  return '<div class="eo-ex eo-jd"><div class="jt-ko">'+ko(prev)+' <span class="jt-gv">( 주어진 문장 ) '+gk+'</span>'+(next&&ko(next)?' ( '+(i+1)+' ) '+ko(next):'')+'</div></div>';
}
/* [12-05 크리스 「이런 순서 찾는 문제들은 정답 하나만 보여줬었잖아」] 순서 배열 문항은 시험 가리지 않고 해설에서 정답 선지만 — 선지가 모두 「(A) – (C) – (B)」「ㄴ → ㄱ → ㄹ」처럼 기호 나열이면 */
function _isSeqQ(q){ if(!q||!/순서|차례|순으로|나열/.test(q.q||'')) return false; var o=q.opts||[]; if(o.length<2) return false;
  var re=/^[\s(（]*[A-Eㄱ-ㅎ㉠-㉩가-마][)）]?\s*(?:[-–—→>]\s*[\s(（]*[A-Eㄱ-ㅎ㉠-㉩가-마][)）]?\s*){1,}$/;
  return o.every(function(x){ return re.test(String(x||'').replace(/<[^>]+>/g,'').trim()); }); }
/* [12-05 크리스 「선지 이렇게 한두 단어인 것들 해석은 해서 한 줄로 써줘」] 짧은 영어 선지(60자 이하)는 해설 선지 머리 옆에 뜻을 괄호로 — 직독직해(jr)의 같은 문장 번역을 가져온다 */
function _optKo(q,i){ var o=q&&q.opts&&q.opts[i], jr=q&&q.exp&&q.exp.jr; if(!o||!Array.isArray(jr)) return '';
  var on=_jrPlain(o); if(!on||on.length>60||!/[A-Za-z]/.test(on)||/[가-힣]/.test(on)) return '';
  var hit=null; jr.forEach(function(r){ if(!hit && r && _jrPlain(r.en)===on) hit=r; }); if(!hit||!hit.ko) return '';
  return ' <span class="eo-oko">('+rm(String(hit.ko).replace(/^\s*[①-⑳]\s*/,''),q)+')</span>'; }
function _optJd(q,i){
  var jr=q.exp&&q.exp.jr, o=q.opts&&q.opts[i]; if(!Array.isArray(jr)||!jr.length||!o) return '';
  var on=_jrPlain(o); if(!/\s/.test(on)) return '';
  var jn=_jrPlain(q.jaryo||''), oc=on.replace(/^\(\s*[①-⑳]\s*\)\s*/,'').replace(/\s*\(\s*[①-⑳]\s*\)\s*$/,'');   // [2026-12-05 크리스 「직독직해에 있으니까 해설, 상세 해설에서는 직독직해 내용은 빼자」] 선지가 지문 속 문장이면 직독직해 창에 이미 있으니 상세해설 칸에 다시 넣지 않는다
  if(oc.length>=6 && jn.replace(/[①-⑳()\s]/g,'').indexOf(oc.replace(/[①-⑳()\s]/g,''))>=0) return '';
  var hits=[]; jr.forEach(function(r){ var e=_jrPlain(r&&r.en); if(!e || (e.length<6 && e!==on)) return; var p=on.indexOf(e); if(p>=0) hits.push({p:p,r:r}); });
  if(!hits.length) return ''; hits.sort(function(a,b){ return a.p-b.p; });
  if(hits.every(function(h){ return _jrShort(h.r.en); })) return '';   // [2026-12-05 크리스 「이렇게 간단한 건 상세 해설 넣을 필요 없지」] 선지가 짧은 용어·구뿐이면 상세해설 칸을 안 붙인다(sv22_78)
  /* [2026-12-05 크리스 메뉴 「상세해설 칸에 따로」] 해설(한 줄 이유) 밑 상세해설 칸에 문장마다 직독직해 → 번역. 짧은 문장은 번역만 */
  var out=hits.map(function(h){ var r=h.r, sh=_jrShort(r.en); return '<div class="eo-jd-st">'+((!sh&&r.jd)?'<div class="jt-jd">'+_jrRm(_jrUl(r.jd,r.en),q)+'</div>':'')+(r.ko?'<div class="jt-ko">'+_jrRm(r.ko,q)+'</div>':'')+'</div>'; }).join('');
  return out?'<div class="eo-ex eo-jd">'+out+'</div>':'';
}
function _jrDialog(h){ /* [2026-12-05 크리스 「A, B 이거 대화야? A 한 줄, B 한 줄」] A:·B: 처럼 한 글자 대문자 이름도 말하는 사람으로 본다(adm24_s2_10) */
  var t=String(h||''), m=t.match(/^\s*([가-힣A-Za-z]{2,8}|[A-Z])\s*[:：]/); if(!m) return t;
  var names={}; (t.match(/(?:^|[\s.?!…])([가-힣A-Za-z]{2,8}|[A-Z])\s*[:：]\s/g)||[]).forEach(function(x){ names[x.replace(/^[\s.?!…]+/,'').replace(/\s*[:：]\s*$/,'')]=1; });
  var L=Object.keys(names).filter(function(n){ return n!=='예' && n!=='단'; }); if(L.length<2 || !names[m[1]]) return t;
  var re=new RegExp('(^|[\\s.?!…])('+L.join('|')+')\\s*[:：]\\s','g');
  return t.replace(re, function(all, pre, n, i){ return (i===0&&!pre?'':pre.replace(/\s+$/,'')+'<br>')+'<b>'+n+':</b> '; }).replace(/^<br>/,'');
}
function _jrGaNaBreak(h){ h=_jrDialog(h);
  var t=String(h||''); if(!/^\s*(?:<[^>]+>\s*)*\(가\)/.test(t) || !/\(나\)/.test(t)) return t;
  /* [2026-11-13 크리스 「문제보기 나 다 가 붙어있다고」] 「(가) (나) (다)」 처럼 칸 이름이 이어지면 (다)가 (나) 옆에 붙어 남았다 — 앞 글자를 소비하지 않게 하고 글 끝의 칸 이름도 나눈다(ifs24_s5_5) */
  return t.replace(/[ \t]+\((나|다|라|마|바)\)(?=\s|$)/g, function(m, k, i){ var p=t.charAt(i-1); return (p==='>'||p==='\n') ? m : '<br>('+k+')'; });
}
function markComboStmts(scope, addOX){
  (scope||document).querySelectorAll('#mcqView .jaryo').forEach(function(root){
    if(root.dataset.oxed) return;
    /* [2026-12-22] <보기 1>·<보기 2> 처럼 칸(.jr-sec)으로 나뉜 자료는 칸마다 따로 진술을 나눈다 — 통째로 하면 칸 머리 뒤 첫 줄 「ㄱ.」만 진술로 못 읽어 들여쓰기가 어긋났다(크리스 「보기 1 2 레벨 안맞아」 ycounselor3 yc324_2_27) */
    var _bds=root.querySelectorAll('.jr-sec-bd');
    (_bds.length?[].slice.call(_bds):[root]).forEach(function(el){
    if(el.dataset.oxed) return;
    function stmtHTML(inner, letter){
      var ox = addOX ? ('<span class="jr-ox" data-oxk="s'+letter+'"><button type="button" class="jox jox-o" onclick="joxToggle(this)">O</button>'+
        '<button type="button" class="jox jox-x" onclick="joxToggle(this)">X</button></span>') : '';
      var body=inner, labHTML='';
      if(letter){ var _m=inner.match(new RegExp('^\\s*'+letter+'\\s*[.\\s\u00b7)\\]]+\\s*')); if(_m){ labHTML='<span class="jr-stmt-k">'+letter+'.</span>'; body=inner.slice(_m[0].length); } }
      var _dotFix = labHTML ? '' : ' style="padding-left:2px;text-indent:0"';   // ○ 점 문장: 내어쓰기 제거(점이 박스 밖으로 나가는 것 방지). ㄱㄴㄷ(labHTML)는 기존 유지
      return '<div class="jr-stmt"'+_dotFix+'>'+(labHTML?labHTML+'<span class="jr-stmt-t">'+body+'</span>':'<span class="jr-stmt-t">'+inner+'</span>')+ox+'</div>';
    }
    var html=el.innerHTML;
    var hasTag=/<(?!br\s*\/?>|wbr\s*\/?>)[a-zA-Z]/.test(html);   // <br> 외 태그(이미지·표 등) 포함 여부 — [2026-12-06] <wbr>(가운뎃점 줄바꿈 자리)는 태그로 치지 않는다: 세무사 자료가 통째로 ㄱ 한 진술이 됐다(크리스 「ㄱㄴㄷㄹ 위아래 정렬 안 맞네」 taxacc_2022_taxlaw_002)
    if(hasTag){
      // 태그 섞인 자료: 기존 줄 기준 처리(안전)
      var mk=/^\s*([\u3131-\u3141])[.\s·)\]]/;
      /* [2026-10-18] 한 줄에 「ㄱ. … ㄴ. … ㄷ. …」 가 이어 붙은 자료는 줄이 하나라 통째로 한 진술이 됐다 — 마커 앞에서 줄을 나눈다(크리스 「문제보기 ㄱㄴㄷ각 개행」 re2 publiclaw23_10). */
      html=html.replace(/<br\s*\/?>\s*(?=[\u3131-\u314E][.\s\u00b7)\]])/gi, '\n');   // [2026-12-06] <br> 뒤 ㄱ.~ㅎ. 도 진술 줄로(세무사 자료는 <br> 로 나눔)
      html=html.replace(/([^\n])\s+([\u3131-\u3141])\.(?=\s)/g, '$1\n$2.');
      var lines=html.split(/\r?\n/);
      /* [2026-11-13 크리스 「Ox체크가 그 선지 우측에 있어야지」] 「• 혜인 씨에게 ㉠ 무정타 …」처럼 원문자 마커가 줄 가운데 하나씩 든 자료 —
         줄마다 그 마커로 O/X 를 붙이고, 아래 따로 그리던 「내 O/X 체크」(.oximg) 칸은 뺀다. 채점 키(s㉠)는 그 칸과 같다. */
      var _cl=lines.filter(function(l){ return l.replace(/<[^>]+>/g,'').trim(); });
      if(!lines.some(function(l){ return mk.test(l); }) && _cl.length>=2 &&
         _cl.every(function(l){ return (l.match(/data-mk="[\u3260-\u3269]"/g)||[]).length===1; })){
        el.innerHTML=_cl.map(function(l){
          var h=stmtHTML(l, (l.match(/data-mk="([\u3260-\u3269])"/)||[])[1]||''), i=h.indexOf('<span class="jr-ox"'), t=h.indexOf('<span class="jr-stmt-t">');
          return (i>t && t>=0) ? h.slice(0,t)+h.slice(i,h.length-6)+h.slice(t,i)+'</div>' : h;   // O/X 를 글 앞에 둬야 긴 줄도 같은 줄 오른쪽에 붙는다(float)
        }).join('');
        el.dataset.oxed=1;
        if(addOX){ try{ var _ob=(scope||document).querySelector('#mcqView .oximg'); if(_ob) _ob.remove(); }catch(_){} }
        return;
      }
      if(!lines.some(function(l){ return mk.test(l); })){ el.dataset.oxed=1; return; }
      var groups=[], cur=null;
      lines.forEach(function(ln){
        if(mk.test(ln)){ cur={lines:[ln]}; groups.push(cur); }
        else if(cur && ln.trim()){ cur.lines.push(ln); }
        else groups.push({intro:ln});
      });
      el.innerHTML=groups.map(function(g){
        if(g.intro!=null) return g.intro.trim()?'<div class="jr-line">'+g.intro+'</div>':'';
        return stmtHTML(g.lines.join('<br>'), (g.lines[0].match(mk)||[])[1]||'');
      }).join('');
      el.dataset.oxed=1; return;
    }
    // 평문 자료: 인라인·줄 모두 마커 단위로 분리
    var res=splitStmtMarkers(html);
    if(!res.stmts.length){ el.dataset.oxed=1; return; }
    var out='';
    if(res.intro) out+='<div class="jr-line">'+res.intro.replace(/\n/g,'<br>')+'</div>';
    out+=res.stmts.map(function(s){ return stmtHTML(s.k+'. '+s.t, s.k); }).join('');
    el.innerHTML=out; el.dataset.oxed=1;
    });
    root.dataset.oxed=1;
  });
}
// 이미지형 조합형(지문이 이미지에 있는 경우): 이미지 아래 ㄱㄴㄷㄹ O/X 줄
/* [2026-10-22] 짝 맞추기 선지(「ㄱ: 생산·분배·소비, ㄴ: 사회통제」)는 빈칸에 들어갈 말을 고르는 것이라 옳고 그름이 없다 — O/X 칸을 그리지 않는다(크리스 「ㄱㄴ ox는 아니고」 sw20_2_52). 해설의 ㄱ·ㄴ 머리는 그대로 */
function _isPairOpts(q){ try{ var o=(q&&q.opts)||[]; return o.length>=2 && o.every(function(x){ return /^\s*[ㄱ-ㅎA-E]\s*[:：]/.test(String(x||'')); }); }catch(_){ return false; } }
function imgComboOXRow(q){
  try{
    if(mqInReview) return '';
    if(_isPairOpts(q)) return '';
    if(!isComboQuestion(q.opts, q)) return '';
    if(q && q.jaryo && /<table/i.test(String(q.jaryo))) return '';   // [2026-07-20] 문제보기가 표면 표 안 O/X 칸(injectTableOX)으로 처리 → 아래 줄 억제
    if(parseJaryoStmts(q.q, q.jaryo).length) return '';     // 자료 텍스트에 지문 있으면 기존(지문별) 방식 ([2026-08-11] jaryo 인자 누락 수정 — 지문이 jaryo에만 있으면 0으로 읽혀 O/X 줄이 중복 렌더됐다)
    var letters=comboLettersFromOpts(q.opts);
    if(letters.length<2) return '';
    var groups=letters.map(function(k){
      return '<span class="oxg" data-oxk="s'+k+'"><span class="oxg-k">'+k+'</span>'+
        '<button type="button" class="jox jox-o" onclick="joxToggle(this)">O</button>'+
        '<button type="button" class="jox jox-x" onclick="joxToggle(this)">X</button></span>';
    }).join('');
    return '<div class="oximg"><div class="oximg-hd">내 O/X 체크</div>'+groups+'</div>';
  }catch(_){ return ''; }
}
// [2026-07-20] 조합형인데 문제보기가 표(jtbl)일 때: 표 오른쪽에 '테두리 없는 O/X 칸' 추가(표가 행 높이를 자동 정렬 → 항상 딱 맞음). 채점은 지문 순서(letters)대로 매칭.
function injectTableOX(scope, q){
  try{
    if(mqInReview) return;
    if(!q || !isComboQuestion(q.opts, q)) return;
    var letters=comboLettersFromOpts(q.opts); if(letters.length<2) return;
    (scope||document).querySelectorAll('#mcqView .jaryo table.jtbl').forEach(function(tbl){
      if(tbl.dataset.oxcol) return;
      var rows=[].slice.call(tbl.querySelectorAll('tr'));
      var dataRows=rows.filter(function(r){ return r.querySelector('td'); });
      var headRow=null;
      for(var j=0;j<rows.length;j++){ if(rows[j].querySelector('th') && !rows[j].querySelector('td')){ headRow=rows[j]; break; } }
      if(dataRows.length!==letters.length) return;   // 안전: 표 데이터행 수 = 보기 마커 수 일치할 때만
      if(headRow){ var th=document.createElement('th'); th.className='jtbl-oxc'; headRow.appendChild(th); }
      dataRows.forEach(function(r,i){
        var td=document.createElement('td'); td.className='jtbl-oxc';
        td.innerHTML='<span class="oxstack jr-ox" data-oxk="s'+letters[i]+'"><button type="button" class="jox jox-o" onclick="joxToggle(this)">O</button><button type="button" class="jox jox-x" onclick="joxToggle(this)">X</button></span>';
        r.appendChild(td);
      });
      tbl.dataset.oxcol=1;
    });
  }catch(_){}
}
function joxToggle(btn){
  var on=btn.classList.contains('on');
  var wrap=btn.parentNode;
  wrap.querySelectorAll('.jox').forEach(function(b){ b.classList.remove('on'); });
  if(!on) btn.classList.add('on');   // 켜진 걸 다시 누르면 해제(토글)
  // 문항별 저장(이전/다음 이동 후에도 유지). 키 = data-oxk(대상), 값 = O|X
  try{
    var k=wrap.getAttribute('data-oxk');
    if(k && mqCurId){
      if(!mqOX[mqCurId]) mqOX[mqCurId]={};
      if(on) delete mqOX[mqCurId][k];                                   // 껐으면 제거
      else mqOX[mqCurId][k]= btn.classList.contains('jox-o')?'O':'X';   // 켰으면 O/X 저장
      if(!Object.keys(mqOX[mqCurId]).length) delete mqOX[mqCurId];
      mqOXTs[mqCurId]=Date.now();                                 // 최근 상호작용 시각(OX진술 학습 최근순)
      if(mqOXLearned[mqCurId]) delete mqOXLearned[mqCurId][k];    // 그 진술 다시 건드림 → 완료 해제(다시 틀리면 재등장)
      mqOXSave();
    }
  }catch(_){}
  // OX 자가체크는 복습에 미반영 — O/X 토글은 위에서 표시 저장(mqOX)만 하고, 복습 채점(srRateK)은 트리거하지 않음.
  //  복습 = 오답 + 찍음만. (진술별 개념 태그가 붙으면 OX 정밀 반영 재검토)
}
// 저장된 O/X를 현재 문항 화면에 다시 칠하기
function restoreOX(root){
  if(!mqCurId) return;
  var st=mqOX[mqCurId]; if(!st) return;
  (root||document).querySelectorAll('#mcqView [data-oxk]').forEach(function(wrap){
    var v=st[wrap.getAttribute('data-oxk')]; if(!v) return;
    var b=wrap.querySelector(v==='O'?'.jox-o':'.jox-x'); if(b) b.classList.add('on');
  });
}
// 자료박스(.jaryo): "항목명\t금액" 줄을 flex 2열로 정렬(금액 ₩ 세로 정렬). TAB 없는 줄은 그대로.
function fmtJaryo(scope){
  (scope||document).querySelectorAll('#mcqView .jaryo').forEach(function(el){
    if(el.dataset.aligned) return;
    var html=el.innerHTML;
    if(html.indexOf('\t')<0){ el.dataset.aligned=1; return; }
    var lines=html.split(/\n/);
    var meas=document.createElement('span');
    meas.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:inherit';
    el.appendChild(meas);
    var maxW=0;
    lines.forEach(function(ln){ var i=ln.indexOf('\t'); if(i>=0){ meas.textContent=ln.slice(0,i); if(meas.offsetWidth>maxW) maxW=meas.offsetWidth; } });
    meas.textContent='   '; var pad3=meas.offsetWidth;   // 공백 3칸
    el.removeChild(meas);
    var labelW=maxW+pad3;
    el.innerHTML=lines.map(function(ln){
      var i=ln.indexOf('\t');
      if(i<0) return '<div class="jr-line">'+ln+'</div>';
      return '<div class="jr-row"><span class="jr-l" style="min-width:'+labelW+'px">'+ln.slice(0,i)+'</span><span class="jr-r">'+ln.slice(i+1)+'</span></div>';
    }).join('');
    el.dataset.aligned=1;
  });
}
// ===== 주관식(SA) 단답형 빈칸 — blanks[] 보유 문항. 객관식 경로와 완전 분리 =====
function isSA(q){ return !!(q && Array.isArray(q.blanks) && q.blanks.length); }
function saNormTerm(s){
  s=String(s==null?'':s).normalize('NFC').trim().replace(/\s+/g,'');
  s=s.replace(/['"\u201C\u201D\u2018\u2019()\u300C\u300D\u300E\u300F\u00B7\u318D]/g,'');
  s=s.replace(/[A-Za-z]+/g,function(m){return m.toLowerCase();});
  return s;
}
function saNumTok(s){ var m=String(s==null?'':s).match(/-?\d+(?:\.\d+)?/); return m?Number(m[0]):null; }
function saBlankOK(b, val){
  if(b==null) return false;
  if(val==null || String(val).trim()==='') return false;
  var acc=(Array.isArray(b.accept)&&b.accept.length)?b.accept:[b.ans];
  var nv=saNormTerm(val);
  for(var i=0;i<acc.length;i++){ if(nv!=='' && saNormTerm(acc[i])===nv) return true; }   // 정규화 문자열 일치(공통)
  if(b.kind==='num'){                                                                       // 수치 비교
    var iv=saNumTok(val); if(iv===null) return false;
    for(var j=0;j<acc.length;j++){ var av=saNumTok(acc[j]); if(av!==null && av===iv) return true; }
  }
  return false;
}
function saGrade(q, ansObj){
  ansObj=(ansObj&&typeof ansObj==='object')?ansObj:{};
  var per=q.blanks.map(function(b){ return saBlankOK(b, ansObj[b.label]); });
  var n=per.filter(Boolean).length;
  return { per:per, n:n, m:q.blanks.length, allOK:(n===q.blanks.length) };
}
function saAnswered(q, ansObj){
  ansObj=(ansObj&&typeof ansObj==='object')?ansObj:{};
  return q.blanks.every(function(b){ var v=ansObj[b.label]; return v!=null && String(v).trim()!==''; });
}
// 중앙 채점 분기: SA면 saGrade(전부 정답일 때만 정답), 아니면 기존 isCorr
function mqCorrect(q, a){ return isSA(q) ? saGrade(q, a).allOK : isCorr(q.ans, a); }
// 빈칸 입력 → mqAns[qid]={label:value}. 재렌더 안 함(입력 포커스 유지)
function saInput(qid, label, val){
  if(!mqAns[qid] || typeof mqAns[qid]!=='object') mqAns[qid]={};
  mqAns[qid][label]=val;
  if(typeof mqSaveProgress==='function') mqSaveProgress();
}
function renderSaExam(root, q, qs, pct, examName, examSet){
  var qid=q.id;
  var ansObj=(mqAns[qid]&&typeof mqAns[qid]==='object')?mqAns[qid]:{};
  var showExp=mqShow[qid];
  var stem=q.q||''; var jaryo=q.jaryo||'';
  var curSubj=(q&&q._subj)?q._subj:'';
  var tags=(mqInReview?mcqMasteryBadge(q):'')+impBadge(q)+timeBadge(q);
  var guessOn=!!mqGuess[qid];
  var guessToggle = mqInReview ? (guessOn?'<span class="guess-tag-r"><img class="mq-ico mq-ico-dice" src="icons/dice.png" alt=""> \uCC0D\uC74C</span>':'')
    : '<button class="guess-toggle'+(guessOn?' on':'')+'" onclick="mqToggleGuess(\''+qid+'\')"><img class="mq-ico mq-ico-dice" src="icons/dice.png" alt=""> \uCC0D\uC5C8\uC5B4\uC694</button>';
  var mqReportBtn = mqInReview ? '' : '<button class="mq-report" onclick="openReportMcq(\''+qid+'\')" aria-label="문제 오류 신고" title="문제 오류 신고"><img class="mq-ico" src="icons/warning.png" alt=""></button>';
  var inputs=q.blanks.map(function(b){
    var v=(ansObj[b.label]!=null)?String(ansObj[b.label]):'';
    var ok=showExp?saBlankOK(b,v):null;
    var cls='sa-in'+(showExp?(ok?' cor':' wr'):'');
    var im=(b.kind==='num')?' inputmode="numeric"':'';
    var dis=showExp?' disabled':'';
    var mark=showExp?(ok?'<span class="sa-ok">\u2713</span>':'<span class="sa-no">\u2717</span>'):'';
    var ansShow=showExp?'<div class="sa-ans">\uC815\uB2F5: '+rm(String(b.ans||''),q)+'</div>':'';
    return '<div class="sa-row"><span class="sa-lab">'+b.label+'</span>'+
      '<input class="'+cls+'" data-no-mic type="text"'+im+dis+' value=""'+v.replace(/"/g,'&quot;')+'" oninput="saInput(\''+qid+'\',\''+b.label+'\',this.value)" placeholder="\uB2F5 \uC785\uB825">'+
      mark+ansShow+'</div>';
  }).join('');
  var expHTML='';
  if(showExp){
    var g=saGrade(q,ansObj);
    var statusTxt=g.allOK?'\uC815\uB2F5':(saAnswered(q,ansObj)?'\uC624\uB2F5':'\uBBF8\uC751\uB2F5');
    var statusCol=g.allOK?'#0F6E56':'#A32D2D';
    var body='';
    if(q.exp && q.exp.s && !(q.exp.exSum&&q.exp.exSum.length)) body+=_noteWithTr(q);
    var oArr=(q.exp&&q.exp.o)||[];
    if(oArr.length){
      body+='<div class="exp-opts">'+q.blanks.map(function(b,i){
        var ex=oArr[i]||'';
        return '<div class="eo"><div class="eo-q">'+b.label+'. '+rm(String(b.ans||''),q)+'</div>'+(ex?'<div class="eo-a">'+rm(String(ex),q)+'</div>':'')+'</div>';
      }).join('')+'</div>';
    }
    var _cc=_conceptCards(q); if(_cc.length){
      body+=tipBlockHTML(q);   // SA: 개념설명 앞 → ⚡ 시험 포인트
      body+='<div class="concept-box"><div class="concept-ti">\uAC1C\uB150\uC124\uBA85</div>'+_cc.map(function(it){
        if(!it||!it.t) return '';
        var row='<div class="concept-row"><div style="font-weight:500;color:#0C447C;margin-bottom:6px">'+rm(it.t,q)+'</div>'+(_ccD(it.d)?'<div>'+rm(_ccD(it.d),q)+'</div>':'')+'</div>';
        if(it.cx && String(it.cx).trim()) row+='<div class="cc-ex">'+rm(String(it.cx).trim(),q)+'</div>';
        if(it.ex && String(it.ex).trim()) row+='<div class="cc-ex">'+rm(String(it.ex).trim(),q)+'</div>';
        row+=_ccImg(it);
        row+=_ccT(it.d,q);
        if(it._grp) row+=(Array.isArray(it._grp)?it._grp:[it._grp]).map(grpResolve).filter(Boolean).join('');   // [2026-12-06] 개념 사진은 그 개념 밑
        return row;
      }).join('')+'</div>';
    }
    body+=grpBlockHTML(q, _cc.length>0);   // 개념 뒤 → 그래프 (개념 사진은 카드 안)
    body+=itvBlockHTML(q);   // 개념 뒤 → 인터랙티브
    body+=tblBlockHTML(q);   // → 표 (해설 순서: 암기코드→개념→그래프→표)
    expHTML='<div class="exp"><div class="exp-note-hd">\uD559\uC2B5 \uB178\uD2B8</div><div class="exp-hd"><span class="exp-ti">\uD574\uC124</span><span class="exp-st" style="color:'+statusCol+'">'+statusTxt+' \u00B7 '+g.n+'/'+g.m+' \uC815\uB2F5</span></div>'+body+'</div>';
  }
  var _pinAll=!!showExp && !_mqWide();   // [2026-12-30] 객관식과 같은 위 고정 상자(renderMCQ _pinAll)
  var _srcHTML=(jaryo?'<div class="jaryo">'+_jaryoSections(_jaryoDots(_jrGaNaBreak(_jrRm(_jrHdr(_jrNumBreak(_jrGiven(q,_qUl(q,_jr3Strip(jaryo,q))))),q)).replace(/ \/ /g,'<br>')))/* [2026-10-19] 분류형 머리표 「[유량변수 / 저량변수]」는 「 / 」 줄바꿈에 갈려 두 줄로 보였다 — 「[유량변수] / [저량변수]」 한 줄로(크리스 「[유량변수]/[저량변수] 이렇게 표시되어야지 문제보기에」 intro25_7) */+'</div>':'')+imgBlock(q);
  root.innerHTML=
    '<div class="exam-sticky'+(_pinAll?' pin-all':'')+'">'+
    '<div class="exam-hd"><button class="exam-back" onclick="'+(mqInReview?'mqBackToResult()':'mqBackHome()')+'" aria-label="\uB4A4\uB85C">'+BACK_ARROW+'</button>'+
      '<div class="exam-ti"><div class="nm">'+(mqInReview?'\uACB0\uACFC \uAC80\uD1A0':examName)+'</div><div class="st">'+(mqInReview?'\uC804\uCCB4 \uBB38\uD56D':examSet)+(curSubj?' \u00B7 '+curSubj:'')+'</div></div>'+
      (mqInReview?'':('<button class="etim-pause'+(mqPaused?' on':'')+'" onclick="mqTogglePause()" title="'+(mqPaused?'\uACC4\uC18D\uD558\uAE30':'\uC77C\uC2DC\uC815\uC9C0')+'">'+(mqPaused?'\u25B6':'\u23F8')+'</button><span class="etim'+(mqTimeUp?' over':(mqTimeLeft<=300?' red':''))+(mqPaused?' paused':'')+'" id="mqTimer">'+(mqTimeUp?('+'+mqFmt(mqOverElapsed())):mqFmt(mqTimeLeft))+'</span>'))+'</div>'+
    '<div class="mq-prog"><div class="row"><span id="mqProgNum">'+(mqIdx+1)+' / '+qs.length+' \uBB38\uD56D</span><span></span></div><div class="track prog-drag" onpointerdown="mqProgStart(event)"><div class="bar" style="width:'+pct+'%"></div></div></div>'+
    '<div class="qstem"><div class="qhead"><div class="qnum">'+(mqIdx+1)+'</div>'+tags+mqReportBtn+guessToggle+'</div><div class="qtext">'+stemHTML(rm(stem,q))+(_pinAll?_srcHTML:'')+'</div></div>'+
    '</div>'+
    '<div class="qcard">'+(_pinAll?'':_srcHTML)+
    '<div class="sa-list">'+inputs+'</div>'+
    '<div class="mcq-foot"><button class="mbtn mbtn-prev" '+(mqIdx===0?'disabled':'')+' onclick="mqNav(-1)">\u25C0 \uC774\uC804</button>'+
    '<button class="mbtn mbtn-exp'+(showExp?' on':'')+'" onclick="mqToggleExp(\''+qid+'\')">해설</button>'+
    '<button class="mbtn mbtn-next" onclick="mqNav(1)">'+(mqIdx>=qs.length-1?(mqInReview?'결과로':'채점'):'다음')+'</button></div>'+
    expHTML+'</div>';
  resolveImages(root); if(typeof fmtJaryo==='function') fmtJaryo(root);
}
/* [2026-10-12] 해설 접기 — 그록 UI/UX 안 ③ 「핵심 먼저 · 자세히는 펼치기」 (크리스 고름)
 * 맨 위 해설 요약(정답·한 단락)은 그대로 둔다. 보기별 해설은 정답 보기와 내가 고른 보기만 펼치고 나머지는 제목 줄만 남긴다.
 * 개념설명도 접는다. 암기코드·표는 짧은 정리라 그대로. 「모두 펼치기」를 누르면 기억한다(localStorage expAll).
 * 해설을 만드는 갈래(일반 보기·ㄱㄴㄷ·빈칸·조합·계산)가 여럿이라 갈래마다 고치지 않고, 그린 뒤 화면에서 접는다.
 * 번호(「3.」)로 시작하는 보기 칸만 접는다 — ㄱㄴㄷ 진술 칸은 하나하나가 판정 근거라 그대로 펼친다. */
/* ★ [2026-10-15 크리스] 「개념설명이 왜 펼쳐서 보기로 되어있지?」 「1 2 3 4 … 옳지 않음 이라고만뜨네」 → 메뉴에서 「다 펼쳐 두기」.
 *   기본을 **펼침**으로 바꿨다. 「모두 접기」를 누른 사람만(expAll='0') 접힌다. */
function expFoldAll(){ try{ return localStorage.getItem('expAll') !== '0'; }catch(_){ return true; } }
function expFold(root, q){
  /* ★ [2026-10-15 크리스 「핵심만 보기가 있구나 이거 그냥 다 보여줘」] 접기를 없앤다 — 보기별 해설·개념설명을 늘 다 보이고 접는 단추도 두지 않는다.
   *   아래 접기 코드는 되돌릴 때를 위해 남겨 둔다(이 return 한 줄만 빼면 살아난다). */
  return;
  try{
    var exp = root.querySelector('.exp'); if(!exp || !q) return;
    var all = expFoldAll();
    var s = (typeof mqAns !== 'undefined') ? mqAns[q.id] : null;
    var picked = (Array.isArray(s) ? s : ((s != null && s !== '') ? [s] : [])).map(Number);
    var n = 0;
    exp.querySelectorAll('.exp-opts > .eo').forEach(function(eo){
      var hd = eo.querySelector(':scope > .eo-q'); if(!hd) return;
      if(!eo.querySelector(':scope > .eo-a, :scope > .eo-ex')) return;
      var m = /^\s*(\d+)\./.exec(hd.textContent || ''); if(!m) return;
      if(hd.querySelector('.eo-badge') || picked.indexOf(+m[1]) >= 0) return;
      n++;
      eo.classList.add('eo-fold'); if(!all) eo.classList.add('eo-shut');
      hd.addEventListener('click', function(){ eo.classList.toggle('eo-shut'); });
    });
    exp.querySelectorAll('.concept-box').forEach(function(cb){
      var ti = cb.querySelector('.concept-ti'); if(!ti) return;
      n++;
      cb.classList.add('cb-fold'); if(!all) cb.classList.add('cb-shut');
      ti.addEventListener('click', function(){ cb.classList.toggle('cb-shut'); });
    });
    if(!n) return;
    var bar = document.createElement('div'); bar.className = 'exp-foldbar';
    bar.innerHTML = '<button type="button">' + (all ? '▴ 핵심만 보기' : '▾ 모두 펼치기') + '</button>';
    bar.querySelector('button').onclick = function(){
      try{ localStorage.setItem('expAll', all ? '0' : '1'); }catch(_){}
      exp.querySelectorAll('.eo-fold').forEach(function(e){ e.classList.toggle('eo-shut', all); });
      exp.querySelectorAll('.cb-fold').forEach(function(e){ e.classList.toggle('cb-shut', all); });
      all = !all; this.textContent = all ? '▴ 핵심만 보기' : '▾ 모두 펼치기';
    };
    var first = exp.querySelector('.exp-opts');
    if(first) first.parentNode.insertBefore(bar, first); else exp.appendChild(bar);
  }catch(e){ console.warn('expFold', e); }
}
/* 암기코드 상자 — 해설과 개념 옆 칸이 같이 쓴다(그리는 모양은 예전 그대로) */
function _mnBoxesHTML(mnList){
  var out='', _cards=[];
  mnList.forEach(function(mn){ _cards=_cards.concat(mnBoxCards(mnResolve(mn))); });
  _cards.forEach(function(cd,i){
    var extra=i>0?' mn-box-extra':''; var ti=i===0?'<div class="mn-ti">암기코드</div>':'';
    if(cd.broken){ out+='<div class="mn-box'+extra+'">'+ti+'<div class="mn-code" style="color:#A32D2D;font-size:14px"><img class="mq-ico" src="icons/warning.png" loading="lazy" alt=""> 참조 오류: mn://'+cd.ref+' (마스터에 없음)</div></div>'; return; }
    var num=cd.num?'<span class="mn-num">'+cd.num+'</span> ':'';
    out+='<div class="mn-box'+extra+'">'+ti+num+mnChantHTML(cd.code,null,cd.kind)+'<div class="mn-code">'+cd.code+'</div>'+(cd.desc?'<div class="mn-desc'+((cd.desc&&(cd.desc.match(/↓/g)||[]).length>=2&&cd.desc.indexOf('↑')<0)?' mn-flow':'')+'">'+cd.desc+'</div>':'')+'</div>';
  });
  return out;
}
/* [2026-11-23] 넓은 화면(가로 900px 이상 · 태블릿 가로 · PC) — 크리스 태블릿 시안 승인(A안).
   왼쪽 끝 문항 번호판 · 가운데 문제 · 오른쪽 해설(따로 스크롤), 해설 속 개념 이름을 누르면 오른쪽 끝에 개념 옆 칸.
   폰·세로 태블릿은 _mqWide() 가 거짓이라 예전 줄을 한 글자도 안 바꾸고 그린다. 꼴은 style.css 맨 끝 @media(min-width:900px). */
var _mqRxBusy=false;   // 결과 화면이 해설만 뽑아 갈 때는 한 칸으로 그린다
function _mqWide(){ try{ return !_mqRxBusy && !!(window.matchMedia && window.matchMedia('(min-width:900px)').matches); }catch(_){ return false; } }
/* [2026-11-23] 번호판은 접고 펼 수 있다 — 처음엔 접힘, 왼쪽에 좁은 손잡이만(크리스 「접을 수도 있게, 기본값은 접혀 있게」). 펼친 상태는 이 브라우저에 기억한다 */
function _mqRailOpen(){ try{ return localStorage.getItem('certlab_rail_open')==='1'; }catch(_){ return false; } }
function mqRailToggle(){ try{ localStorage.setItem('certlab_rail_open', _mqRailOpen()?'0':'1'); }catch(_){} renderMCQ(); }
function _mqRailHTML(qs){
  if(!qs || qs.length<2) return '';
  if(!_mqRailOpen()) return '<nav class="mq-rail mq-rail-off" aria-label="문항 번호판"><button type="button" class="mq-rail-tog" onclick="mqRailToggle()" aria-expanded="false" aria-label="문항 번호판 펴기">▶ 문항 '+(mqIdx+1)+'/'+qs.length+'</button></nav>';
  var done=0;
  var btns=qs.map(function(x,i){
    var a=mqAns[x.id], cls, st;
    if(mqInReview){ cls=(a===undefined)?'gx-none':(isCorr(x.ans,a)?'gx-ok':'gx-bad'); st=(a===undefined)?'미응답':(cls==='gx-ok'?'정답':'오답'); }
    else { if(a!==undefined) done++; cls=(a===undefined)?'mq-r-none':(mqGuess[x.id]?'mq-r-guess':'mq-r-done'); st=(a===undefined)?'안 푼 문항':(mqGuess[x.id]?'찍은 문항':'푼 문항'); }
    if(i===mqIdx){ cls+=' mq-r-cur'; st+=' · 지금 문항'; }
    return '<button type="button" class="gx '+cls+'" onclick="mqRailGo('+i+')" aria-label="'+(i+1)+'번 · '+st+'"'+(i===mqIdx?' aria-current="true"':'')+'>'+(i+1)+'</button>';
  }).join('');
  var leg=mqInReview
    ? '<span><i class="gx-d gx-ok"></i>정답</span><span><i class="gx-d gx-bad"></i>오답</span><span><i class="gx-d gx-none"></i>미응답</span>'
    : '<span><i class="gx-d mq-r-done"></i>푼 문항</span><span><i class="gx-d mq-r-guess"></i>찍은 문항</span><span><i class="gx-d mq-r-none"></i>안 푼 문항</span>';
  return '<nav class="mq-rail" aria-label="문항 번호판"><button type="button" class="mq-rail-fold" onclick="mqRailToggle()" aria-expanded="true" aria-label="문항 번호판 접기">◀ 접기</button><div class="gx-ti">문항 <span>'+(mqInReview?qs.length+'문항':done+' / '+qs.length+' 풀었어요')+'</span></div>'+
    '<div class="mq-rail-grid">'+btns+'</div><div class="gx-leg">'+leg+'</div></nav>';
}
function mqRailGo(i){ if(i!==mqIdx) mqNav(i-mqIdx); }   // 번호판 — 이전·다음 단추와 같은 길(mqNav)로 옮긴다
/* 다시 그려도 왼쪽 목록(번호판·개념·복습)의 스크롤 자리를 그대로 둔다. 지금 항목이 목록 밖이면 목록 안에서만 당겨 보인다 */
function _mqKeepScroll(root, fn){
  var S=['.mq-rail','.mq-clist','.mq-rvlist'], keep={};
  S.forEach(function(s){ var e=root.querySelector(s); if(e) keep[s]=e.scrollTop; });
  fn();
  S.forEach(function(s){ var e=root.querySelector(s); if(!e) return; if(keep[s]!=null) e.scrollTop=keep[s];
    var c=e.querySelector('[aria-current]'); if(c && (c.offsetTop<e.scrollTop || c.offsetTop+c.offsetHeight>e.scrollTop+e.clientHeight)) e.scrollTop=Math.max(0, c.offsetTop-e.clientHeight/3); });
}
/* 선행학습 넓은 화면 — 그 문항에 걸린 암기코드 · 그래프 · 표(해설과 같은 그리기 함수) */
function _mqMastersHTML(q){
  var mn=q.mn||(q.exp&&q.exp.mn), L=Array.isArray(mn)?mn.slice():(mn?[mn]:[]);
  _conceptChain(q,'mn').forEach(function(r){ if(L.indexOf(r)<0) L.push(r); });
  var h=(L.length?_mnBoxesHTML(L):'')+grpBlockHTML(q)+tblBlockHTML(q);
  return h?'<div class="mq-lmasters">'+h+'</div>':'';
}
function _mqConceptListHTML(qs){
  return '<nav class="mq-clist" aria-label="개념 목록"><div class="gx-ti">개념 <span>'+qs.length+'개 · 누르면 그 개념으로</span></div>'+qs.map(function(x,i){
    var t=(x.exp&&x.exp.learn&&x.exp.learn.title)||((_conceptCards(x)[0]||{}).t)||String(x.q||'');
    t=String(t).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); if(t.length>40) t=t.slice(0,40)+'…';
    return '<button type="button" class="mq-cl-it'+(i===mqIdx?' on':'')+'" onclick="mqRailGo('+i+')"'+(i===mqIdx?' aria-current="true"':'')+'><span class="mq-cl-n">'+(i+1)+'</span><span class="mq-cl-t">'+mqEsc(t)+'</span></button>';
  }).join('')+'</nav>';
}
/* 오늘의 복습 넓은 화면 — 왼쪽 목록(맞힘·또 틀림) + 문항마다 다시 나온 이유 한 줄.
   이유는 복습 기록(srProgress)의 지난 결과로만 쓴다. 이번에 풀면 기록이 덮이므로 처음 그릴 때 적어 둔다 */
var _mqRvWhy={};
function _mqRvReason(q){
  if(_mqRvWhy[q.id]!==undefined) return _mqRvWhy[q.id];
  if(mqAns[q.id]!==undefined) return '';
  var p=(typeof srGetK==='function')&&srGetK(mqCert,q.id), s='';
  if(p && p.rc){
    var d=p.lr?Math.max(0,Math.floor((Date.now()-p.lr)/86400000)):null, ago=(d===null)?'':(d===0?' · 오늘':' · '+d+'일 전');
    s=p.res===0?'지난번에 틀렸어요'+ago : p.res===1?'지난번에 확실하지 않았어요(찍음 등)'+ago : '맞혔지만 잊기 전에 다시 봐요'+ago;
  }
  return (_mqRvWhy[q.id]=s);
}
function _mqReviewListHTML(qs){
  if(!Object.keys(mqAns).length) _mqRvWhy={};
  var ok=0, bad=0;
  var items=qs.map(function(x,i){
    var a=mqAns[x.id], why=_mqRvReason(x), st, cls;
    if(a===undefined){ st='아직'; cls='none'; } else if(isCorr(x.ans,a)){ st='맞힘'; cls='ok'; ok++; } else { st='또 틀림'; cls='bad'; bad++; }
    if(a!==undefined && mqGuess[x.id]) st+=' · 찍음';
    var t=String(x.q||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); if(t.length>44) t=t.slice(0,44)+'…';
    return '<button type="button" class="mq-rv-it'+(i===mqIdx?' on':'')+'" onclick="mqRailGo('+i+')"'+(i===mqIdx?' aria-current="true"':'')+'>'+
      '<span class="mq-rv-n '+cls+'">'+(i+1)+'</span><span class="mq-rv-b"><span class="mq-rv-q">'+mqEsc(t)+'</span>'+
      '<span class="mq-rv-s"><b class="'+cls+'">'+st+'</b>'+(why?' · '+why:'')+'</span></span></button>';
  }).join('');
  return '<nav class="mq-rvlist" aria-label="오늘 복습 목록"><div class="gx-ti">오늘 복습 <span>'+qs.length+'문항 · 맞힘 '+ok+' · 또 틀림 '+bad+'</span></div>'+items+'</nav>';
}
/* PC 키보드 — 문제 화면에서 1~5 보기 고르기 · ←/→ 이전·다음 · 스페이스 정답 보기.
   마우스·트랙패드가 있는 기기(hover · fine pointer)에서만, 글을 쓰는 중이거나 창이 떠 있으면 안 듣는다. 터치 기기는 그대로 */
document.addEventListener('keydown', function(e){
  try{
    if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if(!(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches)) return;
    if(typeof mqScreen==='undefined' || mqScreen!=='exam') return;
    var v=document.getElementById('mcqView'); if(!v || v.classList.contains('hidden')) return;
    var t=e.target; if(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if(document.querySelector('.inapp-popup:not(.hidden), .as-page:not(.hidden), .jr-sheet.on, #oxWarnPop[style*="flex"], #oxWarnPop[style*="block"]')) return;
    var qs=mqQuestions(), q=qs[mqIdx]; if(!q) return;
    var k=e.key;
    if(k==='ArrowLeft'){ if(mqIdx>0){ e.preventDefault(); mqNav(-1); } return; }
    if(k==='ArrowRight'){ if(mqIdx<qs.length-1){ e.preventDefault(); mqNav(1); } return; }   // 마지막 문항에서는 채점으로 넘기지 않는다(실수 막기)
    if(mqConcept && mqConceptPhase==='learn') return;
    if(k===' ' || k==='Spacebar'){ if(t && t.tagName==='BUTTON') return; e.preventDefault(); mqToggleExp(q.id); return; }
    if(/^[1-9]$/.test(k) && !mqInReview && !isSA(q) && Array.isArray(q.opts) && +k<=q.opts.length){ e.preventDefault(); mqPick(q.id, +k); }
  }catch(_){}
});
/* 정답을 숨긴 동안 오른쪽 해설 칸 — 자리는 두고 흐리게 가린 뒤 가운데 「정답 보기」(누르면 「정답·해설」 단추와 같다).
   가린 칸에는 진짜 해설 대신 빈 줄만 그린다 — 정답이 비쳐 보이지 않게. */
function _mqHoldHTML(q, sel){
  var picked=(sel!==undefined && sel!==null && sel!=='');
  var sk='<div class="mq-skel"></div>';
  return '<div class="mq-hold"><div class="mq-hold-blur" aria-hidden="true"><div class="exp"><div class="exp-note-hd">학습 노트</div>'+sk+sk+sk+'<div class="mq-skel mq-skel-s"></div>'+sk+sk+sk+'<div class="mq-skel mq-skel-s"></div></div></div>'+
    '<div class="mq-hold-cta"><button type="button" class="mbtn mbtn-next mq-hold-btn" onclick="mqToggleExp(\''+q.id+'\')">정답 보기</button>'+
    '<small>'+(picked?('고른 답 '+(Array.isArray(sel)?sel.join(', '):sel)+'번 · 눌러서 해설을 봐요'):'보기를 고르면 해설이 여기 나와요')+'</small></div></div>';
}
/* 결과 화면 — 문항 하나의 해설(.exp)만 뽑는다. 문제 화면 그리기(renderMcqExam)를 「결과 검토」 상태로 화면 밖에서 한 번 돌려
   그 해설 덩이를 그대로 옮긴다(그림이 늦게 붙어도 같은 덩이라 제자리에 들어간다). 상태는 돌려놓는다. */
function _mqExpNode(q){
  var host=document.getElementById('mcqView')||document.body, box=document.createElement('div'), node=null;
  box.style.cssText='position:absolute;left:-10000px;top:0;width:480px;visibility:hidden';
  host.appendChild(box);
  var S=[mqInReview,mqReviewList,mqReviewMode,mqIdx,mqAns,mqShow,mqCurId];
  try{ _mqRxBusy=true; mqInReview=true; mqReviewList=[q]; mqReviewMode='wrong'; mqIdx=0; mqAns=Object.assign({},mqResultAns); mqShow={}; mqShow[q.id]=true;
    renderMcqExam(box); node=box.querySelector('.exp'); }
  catch(err){ console.warn('mqExpNode', err); }
  finally{ _mqRxBusy=false; mqInReview=S[0]; mqReviewList=S[1]; mqReviewMode=S[2]; mqIdx=S[3]; mqAns=S[4]; mqShow=S[5]; mqCurId=S[6]; if(node) node.remove(); box.remove(); }
  return node;
}
/* 개념 옆 칸 — 해설 「개념」 상자의 이름을 누르면 그 개념의 카드 · 암기코드 · 그래프 · 표를 오른쪽 끝에 띄운다. 해설 칸은 그대로라 읽던 자리가 남는다. */
var _mqCpt=null;   // {qid, ci}
function _mqCptHit(q, ci){
  var e=q&&q.exp; if(!e) return null;
  if(Array.isArray(e.cpt) && e.cpt.length){ var n=0;
    for(var k=0;k<e.cpt.length;k++){ var c=cptResolve(e.cpt[k]), cs=(c&&Array.isArray(c.cards))?c.cards:[];
      if(ci<n+cs.length) return {cards:cs, at:ci-n, ref:e.cpt[k]}; n+=cs.length; } }
  var cc=_conceptCards(q); return cc[ci]?{cards:[cc[ci]], at:0, ref:null}:null;
}
/* [2026-12-23] 개념카드 순서: 개념(d) → 상세 개념(cx) → 표. d 안의 [tbl] 은 cx 아래로 옮긴다(크리스 「개념, 상세 개념, 그 밑에 표」). */
var _CC_TBL=/\[tbl\][\s\S]*?\[\/tbl\]/g;
function _ccD(d){ return String(d||'').replace(_CC_TBL,'').replace(/(<br\s*\/?>\s*)+$/i,'').trim(); }
function _ccT(d,q){ var m=String(d||'').match(_CC_TBL); return m?'<div class="cc-tbls">'+m.map(function(t){return rm(t,q);}).join('')+'</div>':''; }
function mqCptOpen(q, ci){
  var hit=_mqCptHit(q, ci); if(!hit) return;
  var fq={id:q.id, exp:{cpt:hit.ref?[hit.ref]:[]}};
  var rows=hit.cards.map(function(it,i){ if(!it||!it.t) return '';
    var r='<div class="concept-row'+(i===hit.at?' mq-cpt-hit':'')+'"><div class="mq-cpt-name">'+rm(it.t,q)+'</div>'+(_ccD(it.d)?'<div>'+rm(_ccD(it.d),q)+'</div>':'')+'</div>';
    if(it.cx && String(it.cx).trim()) r+='<div class="cc-ex">'+rm(String(it.cx).trim(),q)+'</div>';
    if(it.ex && String(it.ex).trim()) r+='<div class="cc-ex">'+rm(String(it.ex).trim(),q)+'</div>';
    r+=_ccImg(it);
    r+=_ccT(it.d,q);
    return r; }).join('');
  var body='<div class="concept-box"><div class="concept-ti">개념</div>'+rows+'</div>';
  if(hit.ref){ var mnL=_conceptChain(fq,'mn'); if(mnL.length) body+=_mnBoxesHTML(mnL); body+=grpBlockHTML(fq)+tblBlockHTML(fq); }
  var p=document.getElementById('mqCptSide');
  if(!p){ p=document.createElement('aside'); p.id='mqCptSide'; p.className='mq-cpt-side'; p.setAttribute('aria-label','개념 카드'); (document.getElementById('mcqView')||document.body).appendChild(p); }
  p.innerHTML='<div class="mq-cpt-hd"><span>개념 카드</span><button type="button" class="mq-cpt-x" onclick="mqCptClose()" aria-label="개념 카드 닫기">✕</button></div><div class="mq-cpt-bd">'+body+'</div>';
  p.hidden=false; _mqCpt={qid:q.id, ci:ci};
  var v=document.getElementById('mcqView'); if(v) v.classList.add('mq-cpt-on');
  try{ resolveImages(p); }catch(_){}
}
function mqCptClose(){ _mqCpt=null; var p=document.getElementById('mqCptSide'); if(p) p.hidden=true; var v=document.getElementById('mcqView'); if(v) v.classList.remove('mq-cpt-on'); }
document.addEventListener('click', function(e){
  var t=e.target && e.target.closest && e.target.closest('.mq-cpt-t'); if(!t || !_mqWide()) return;
  var rx=t.closest('.mq-rx'), q=null;
  if(rx) q=mqResultQs[+rx.getAttribute('data-i')];
  else if(t.closest('.mq-split')) q=mqQuestions()[mqIdx];
  if(!q) return;
  e.preventDefault(); mqCptOpen(q, +t.getAttribute('data-ci'));
});
/* 폭이 900px 을 넘나들면(태블릿을 돌리면) 지금 화면을 다시 그린다 */
(function(){ try{ var mm=window.matchMedia && window.matchMedia('(min-width:900px)'); if(!mm) return;
  var f=function(){ var v=document.getElementById('mcqView'); if(!mm.matches) mqCptClose(); if(!v || v.classList.contains('hidden')) return;
    if(mqScreen==='exam') renderMCQ(); else if(mqScreen==='result' && typeof renderMqResultScreen==='function') renderMqResultScreen(); };
  if(mm.addEventListener) mm.addEventListener('change', f); else if(mm.addListener) mm.addListener(f); }catch(_){} })();
function renderMcqExam(root){
  const subObj=(mqReview||mqDiag)?null:curQB()[mqSub];
  const sets=subObj?subObj.sets:[];
  const examName=mqGather?('약점: '+mqGatherLabel):mqDiag?'레벨 테스트':mqReview?'오늘의 복습':subObj.name;
  /* [2026-10-21] 회차가 뒤에서 붙으면 sets 차례가 밀려 sets[mqSet] 이 다른 회차를 가리켰다 — 머리에 「2023년 기출 · 2022년 기출」(t22_29). 지금 풀고 있는 목록(mqList)이 든 회차로 mqSet 을 바로잡는다(풀이 저장도 그 회차로 간다) */
  if(!mqGather&&!mqDiag&&!mqReview&&sets.length&&mqList&&mqList.length&&!(sets[mqSet]&&sets[mqSet].questions===mqList)){
    var _fi=sets.findIndex(function(st){ return st&&(st.questions===mqList||mqList.every(function(item){ return item&&st.questions.some(function(q){return q.id===item.id;}); })); });
    if(_fi>=0) mqSet=_fi;
  }
  const examSet=mqGather?(mqList?mqList.length+'문항 모아풀기':'모아풀기'):mqDiag?'실력 측정':mqReview?'자동복습':(sets[mqSet]?sets[mqSet].label:'');
  const qs=mqQuestions(); if(mqIdx>=qs.length)mqIdx=qs.length-1; if(mqIdx<0)mqIdx=0;
  const q=qs[mqIdx]; const pct=Math.round((mqIdx+1)/qs.length*100);
  mqCurId=(q&&q.id)||null;
  // [2026-07-20] 문제 상단 컨텍스트: 몇 회 기출(혼합 모드에서) + 단원명(과목 상세목차) → 헤더 .st 뒤에 덧붙임
  const qCtx=(function(){ if(!q) return ''; var parts=[]; try{
      var cs=(typeof MCQ_QID2CS!=='undefined')&&MCQ_QID2CS[q.id];
      if(cs&&cs.lab&&cs.lab!==examSet&&(mqGather||mqDiag||mqReview||mqLevelUp)) parts.push(cs.lab); // 혼합 모드에서만 원 회차 표시
      var _sc=(q&&q._subj)?q._subj:mqSub;
      var info=(typeof adLookup==='function')&&adLookup(mqCert,_sc,q.id);
      if(info&&info.topic&&typeof topicNameMap==='function'){
        var _k=mqCert+'|'+_sc, _tm=_qCtxTNM[_k];
        if(!_tm||!Object.keys(_tm).length){ _tm=topicNameMap(mqCert,_sc); _qCtxTNM[_k]=_tm; }   // AD_DATA 늦게 로드돼도 다음 렌더에서 갱신
        var _nm=(_tm[info.topic]||{}).name; if(_nm&&_nm!==info.topic) parts.push(_nm);
      }
    }catch(_){}
    return parts.length?(' · '+parts.join(' · ')):''; })();
  // 개념학습 모드 - 개념 카드 단계
  if(mqConcept && mqConceptPhase==='learn'){
    const _lw=_mqWide();   // [2026-11-23] 넓은 화면: 왼쪽 개념 목록 · 오른쪽 고른 개념 카드(표·암기코드 같이)
    const _learnHTML=
      '<div class="exam-sticky">'+
      '<div class="exam-hd">'+   // [spike-basics] 닫기는 오른쪽 위 X 하나(UIUX 모바일 5-1부)
        '<button class="exam-back" onclick="mqBackHome()" aria-label="뒤로">'+BACK_ARROW+'</button><div class="exam-ti"><div class="nm">선행학습</div><div class="st">'+(sets[mqSet]?sets[mqSet].label:'')+'</div></div></div>'+
      '<div class="mq-prog"><div class="row"><span>'+(mqIdx+1)+' / '+qs.length+' 개념</span><span></span></div><div class="track"><div class="bar" style="width:'+pct+'%"></div></div></div>'+
      '</div>'+
      '<div class="learn-hd"><span class="learn-step"><img class="mq-ico" src="icons/book.png" alt=""> 선행학습</span><span class="learn-num">'+(mqIdx+1)+' / '+qs.length+'</span></div>'+
      (typeof bsQPreHTML==='function'?bsQPreHTML(q):'')+   // [spike-basics] 이 문제 이야기 → 개념 → 풀이 순서 → 문제 풀기
      '<div class="lcard">'+(typeof bsCardFilter==='function'?bsCardFilter(q,conceptCardHTML(q)):conceptCardHTML(q))+(typeof bsQHTML==='function'?bsQHTML(q):'')+(_lw?_mqMastersHTML(q):'')+   // [spike-basics] 개념 → (이 문제만의 예시·풀이 순서) → 문제 풀기
        '<button class="solve-btn" onclick="mqConceptSolve()">문제 풀기 →</button></div>';
    _mqKeepScroll(root, function(){
      root.innerHTML=(_lw && qs.length>1) ? '<div class="mq-split">'+_mqConceptListHTML(qs)+'<div class="mq-main">'+_learnHTML+'</div></div>' : _learnHTML;
    });
    resolveImages(root);
    return;
  }
  if(isSA(q)){ renderSaExam(root,q,qs,pct,examName,examSet+qCtx); return; }
  if(q && q.type==='SA' && !isSA(q)){   // type=SA인데 blanks 유실 → 객관식 오인 방지, 데이터 오류 조기 경고
    root.innerHTML='<div class="exam-sticky"><div class="exam-hd"><button class="exam-back" onclick="mqBackHome()" aria-label="\uB4A4\uB85C">'+BACK_ARROW+'</button><div class="exam-ti"><div class="nm">'+examName+'</div><div class="st">'+examSet+'</div></div></div></div>'+
      '<div style="margin:16px;padding:14px 16px;background:#FEF2F2;border:1.5px solid #FCA5A5;border-radius:12px;color:#A32D2D;font-weight:700;font-size:14px;line-height:1.6">\u26A0\uFE0F \uC8FC\uAD00\uC2DD(SA) \uBB38\uD56D\uC778\uB370 blanks\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4 \u2014 \uB370\uC774\uD130 \uD655\uC778 \uD544\uC694 ('+(q.id||'')+')</div>';
    return;
  }
  const sel=mqAns[q.id]; const showExp=mqShow[q.id]; const isMulti=Array.isArray(q.ans);
  const optOX = !mqInReview && !isComboQuestion(q.opts, q) && !_isPairOpts(q) && !isCountType(q);   // 일반형 보기에 O/X(조합형=자료 ㄱㄴㄷ, 개수형=○ 진술에 부착)
  const optHTML=q.opts.map((o,i)=>{const n=i+1; let cls='opt';
    if(showExp){ if(ansArr(q.ans).includes(n))cls+=' cor'; else if(sel===n)cls+=' wr'; else cls+=' dim'; }
    else if(sel===n)cls+=' sel';
    const oimg=(q.optImg && q.optImg[i])?'<div class="oimg">'+imgInner(q.optImg[i])+'</div>':'';
    const oxBtns=(optOX && o && !showExp)?'<span class="opt-ox" data-oxk="o'+i+'" onclick="event.stopPropagation()"><button type="button" class="jox jox-o" onclick="event.stopPropagation();joxToggle(this)">O</button><button type="button" class="jox jox-x" onclick="event.stopPropagation();joxToggle(this)">X</button></span>':'';
    const otxt=o?('<div class="otxt">'+(_posOpt(q,o)||_opt3(_optTbl(_jaryoDots(rm(o,q))),q))+oxBtns+'</div>'):'';   // [2026-07-20] 보기 ○→· 일관 적용
    return '<div class="'+cls+(oimg?' opt-img':'')+'" onclick="mqPick(\''+q.id+'\','+n+')"><div class="onum">'+n+'</div>'+otxt+oimg+'</div>';
  }).join('');
  let expHTML='';
  /* [2026-08-25] 해설이 한 줄도 없는 문항 — 빈 학습 노트를 띄우지 않고 사정을 밝힌다.
     회차 목록의 「해설 준비 중」 배지와 짝이다. 채워지면 저절로 원래 흐름으로 돌아간다. */
  var _expEmpty = !(q.exp && Object.keys(q.exp).some(function(k){
    var v=q.exp[k];
    return Array.isArray(v) ? v.some(function(x){ return x && String(x).trim(); }) : (v && String(v).trim());
  }));
  if(showExp && _expEmpty){
    expHTML='<div class="exp"><div class="exp-note-hd">학습 노트</div>'
      +'<div class="exp-hd"><span class="exp-ti">해설</span><span class="exp-st" style="color:#7A4E00">해설 준비 중 · 정답 '+ansLabel(q.ans)+'번</span></div>'
      +'<div class="note">이 문항은 아직 해설이 준비되지 않았습니다. 정답만 확인하실 수 있습니다.</div></div>';
  }
  else if(showExp){ const okk=isCorr(q.ans,sel);
    const ansN=ansArr(q.ans);
    const statusTxt = okk?'정답':(sel?'오답':'미응답');
    const statusCol = okk?'#0F6E56':'#A32D2D';
    /* [2026-08-23] 전항정답 판정을 보기 수로 본다. 5지선다만 있다고 보고 5 로 박아 두었던 탓에
       국내여행안내사·호텔관리사 같은 4지선다는 전항정답인데도 '복수정답'으로 떴다. */
    const _optN = (q.opts||[]).length || 5;
    const multiTxt = isMulti?(ansN.length>=_optN?' (전항정답)':' (복수정답)'):'';
    let body='';
    const oArr=(q.exp && q.exp.o)||[];
    const oFilled=oArr.filter(Boolean).length;
    var _isCalc = (q.calc===true) ? (oFilled>=1) : (q.calc===false || (q.exp&&q.exp.oneExp===true)) ? false :   /* [2026-10-20] 해설 하나 꼴(exp.oneExp, 단순 기간 문항)은 계산형 화면으로 보내지 않는다 */ (q.type==='CALC' ? (oFilled>=1) : (oFilled===1));   // calc 축 우선 → 없으면 type=CALC → 없으면 oFilled 폴백(하위호환)
    if(q.exp && q.exp.s && !(q.exp.exSum&&q.exp.exSum.length)) body+=_noteWithTr(q);
    /* [2026-12-05] 지문 문장마다 직독직해·해석(exp.jr=[{en,jd,ko}]) — 해설에는 숨겨 두고, 정답을 본 뒤 「지문」 창이 이걸 꺼내 보여 준다(크리스 「지문 버튼 눌러서 전체 뜨게 한 거에 전체 지문 직독직해·해석」 customs2026_trade_004) */
    if(q.exp && Array.isArray(q.exp.jr) && q.exp.jr.length) { var _jst=function(r,lab){ r=r||{}; if(_qUlW(q)) r={en:_qUl(q,r.en,1),jd:r.jd,ko:r.ko}; return '<div class="jt-st'+(lab?' jt-given':'')+'">'+(lab?'<div class="jt-lab">'+lab+'</div>':'')+(r.en?'<div class="jt-en">'+_jrRm(r.en,q)+'</div>':'')+((r.jd&&!_jrShort(r.en))?'<div class="jt-jd">'+_jrRm(_jrUl(r.jd,r.en),q)+'</div>':'')+(r.ko?'<div class="jt-ko">'+_jrRm(r.ko,q)+'</div>':'')+'</div>'; };
      var _jrAll=q.exp.jr.map(function(r){ return _jst(r); }).join('');
      /* [2026-12-05 크리스 「직독직해에도 그 주어진 문장이 들어갔을 때를 가정해서 직독직해를 한 번 더 밑에다가」] 위치 문항은 밑에 주어진 문장을 정답 자리에 넣은 순서로 한 번 더 */
      if(_isPosQ(q) && q.exp.jr.length>=3){ var _an=(+q.ans), _mk=new RegExp('^\\s*\\(\\s*'+String.fromCharCode(0x245F+_an)+'\\s*\\)'), _k=-1;
        q.exp.jr.forEach(function(r,j){ if(_k<0 && j>0 && _mk.test((r&&r.en)||'')) _k=j; });
        var _rest=q.exp.jr.slice(1), _pos=(_k>0)?_k-1:_rest.length;
        /* [크리스 「직독직해에서 바로 주어진 문장을 집어넣어. 주어진 문장은 전체 주황색으로」] 따로 한 번 더 말고, 처음부터 정답 자리에 넣은 순서 하나로 */ _jrAll=_rest.slice(0,_pos).map(function(r){ return _jst(r); }).join('')+(function(){ /* [크리스 「( 4 ) 자리 앞에라고 표시 · 주어진 문장이랑 ( 4 ) 를 끊지 말고 두 문장을 쭉 이어서 직독직해」] 주어진 문장(주황)+정답 자리 문장을 한 덩어리로 */
          var g=q.exp.jr[0]||{}, n=_rest[_pos]||null, gv=function(t){ return t?'<span class="jt-gv">( 주어진 문장 ) '+t+'</span>':''; }   /* [크리스 「괄호 주어진 문장 괄호 닫고 이렇게 표시하면 명확」] */, sp=function(a,b,j){ return (a&&b)?a+j+b:(a||b); };
          var en=sp(gv(_jrRm(g.en||'',q)), n&&n.en?_jrRm(n.en,q):'', ' '), jd=sp(gv(_jrRm(_jrUl(g.jd||g.en||'',g.en),q)), n?_jrRm(_jrUl(n.jd||n.en||'',n.en),q):'', ' / '), ko=sp(gv(_jrRm(g.ko||'',q)), n&&n.ko?_jrRm(n.ko,q):'', ' ');
          return '<div class="jt-st"><div class="jt-lab jt-gv">( '+_an+' ) 자리 앞에 주어진 문장을 넣으면</div>'+(en?'<div class="jt-en">'+en+'</div>':'')+(jd?'<div class="jt-jd">'+jd+'</div>':'')+(ko?'<div class="jt-ko">'+ko+'</div>':'')+'</div>'; })()+_rest.slice(_pos+1).map(function(r){ return _jst(r); }).join(''); }
      body+='<div class="jr-tr" hidden>'+_jrAll+'</div>'; }
    var isCombo=isComboQuestion(q.opts, q);
    var stmts = isCombo ? parseJaryoStmts(q.q, q.jaryo) : [];
    /* [2026-10-22] 한국사처럼 〈보기〉 ㄱ~ㄹ 이 문제 그림 안에만 있어 글에서 진술을 못 찾으면, 진술마다 쓴 해설(comboByStmt)은 선지에 나온 자모 차례로 머리를 삼아 그린다(크리스 「ㄱㄴㄷㄹ 하나씩 해설해줘야지」 ksh76_34) */
    if(isCombo && !stmts.length && q.exp && q.exp.comboByStmt===true){ var _jm={}; (q.opts||[]).forEach(function(o){ (_isPairOpts(q) ? (String(o).match(/(?:^|[,\s])([ㄱ-ㅎ㉠-㉭A-E])(?=\s*[:：])/g)||[]).map(function(x){ return x.replace(/[,\s]/g,''); }) : (String(o).match(/^[A-E\s,·、ㆍ\/]+$/.test(String(o).trim()) ? /[A-E]/g : /[ㄱ-ㅎ㉠-㉭]/g)||[])).forEach(function(c){ _jm[c]=1; }); }); var _jt={}; if(!_isPairOpts(q)){ var _jre=/(?:^|\s)([A-E])\s*[:：]\s*([\s\S]*?)(?=\s+[A-E]\s*[:：]|$)/g, _jm2; var _jsrc=String(q.jaryo||'').replace(/<br\s*\/?>/gi,' '); while((_jm2=_jre.exec(_jsrc))) _jt[_jm2[1]]=_jm2[2].trim(); } stmts=Object.keys(_jm).sort().map(function(c){ return {k:c, t:_jt[c]||''}; }); }   /* [2026-12-06] A~E 진술 글은 자료 「A: …」에서(aqm2024_hort_036) */   // [2026-08-11] jaryo 인자 누락 수정 — 지문이 jaryo에만 있으면 comboOK가 안 서서 해설이 지문 아닌 보기에 붙었다
    var comboOK = isCombo && stmts.length>0 && stmts.length===oFilled;  // 파싱수=교정문수 일치할 때만
    if(comboOK){ var _ansTxt=ansN.map(function(n){ return n+'번'+((q.opts&&q.opts[n-1])?'('+q.opts[n-1]+')':''); }).join(' · ');
      /* [2026-11-13] 분류형은 「정답 2번(스키마 ㄱ·ㄹ / 인스턴스 ㄴ·ㄷ)」처럼 묶음 이름을 붙인다 — 「ㄱ, ㄹ ㄴ, ㄷ」만으론 어느 쪽이 무엇인지 안 보였다 */
      try{ var _cg=[[],[]], _cn=['','']; stmts.forEach(function(s){ var c=_comboCatOf(q, ansN, s.k); if(c){ _cg[c.i].push(s.k); _cn[c.i]=c.n; } }); if(_cg[0].length && _cg[1].length) _ansTxt=ansN[0]+'번('+_cn[0]+' '+_cg[0].join('·')+' / '+_cn[1]+' '+_cg[1].join('·')+')'; }catch(_){}
      var _bd=' <span class="eo-badge">✅ 정답 '+_ansTxt+'</span>';
      var _ni=body.lastIndexOf('<div class="note">'); if(_ni>=0){ var _ne=body.indexOf('</div>',_ni); if(_ne>0) body=body.slice(0,_ne)+_bd+body.slice(_ne); } }
    var exArr=(q.exp && Array.isArray(q.exp.ex))?q.exp.ex:[];
    var isCV=!comboOK && isComboVariant(q);   // 조합 변형형(정답 묶음 1개만)
    var blankStmts=(!comboOK && !isCV)?(function(){ var _b=parseBlankStmts(q.q); if(_b.length<2 && q.jaryo) _b=parseBlankStmts(q.jaryo); return _b; })():[];
    if(blankStmts.length && (q.opts||[]).length && q.opts.every(function(o){ return (String(o||'').match(/(?:^|[\s,，\/·])\(?[ㄱ-ㅎ]\)?\s*[:：]/g)||[]).length===1; })) blankStmts=[];   // [2026-12-05] 보기마다 빈칸 하나(「ㄱ: foreign currency」)면 짝맞추기가 아니다 — 번호 붙은 보기별 해설로 그린다(크리스 「선지 번호 1,2,3,4,5는 어디 갔냐」 customs2026_trade_018)   // 괄호빈칸 짝맞추기 — [2026-10-19] 빈칸이 자료 상자(jaryo)에 있으면 거기서 찾는다(호텔관리사 h21_16 · 빈칸 해설이 선지 1·2번 자리에 붙었다)
    /* [2026-12-07] 「몇 개」 문항에서 ○ 진술이 발문이 아니라 자료(jaryo)에 있으면 그 진술마다 판정·해설을 붙인다 — 진술 해설이 선지(2개·3개…) 밑에 붙었다(크리스 「각 지문 문장 하나하나가 범칙행위다 아니다 판단하고 최종 그래서 숫자가 몇개다 이렇게 결론이 나야지」 taxacc_2023_taxlaw_008) */
    var _cntJ=!isCountType(q) && /몇\s*개/.test(String(q.q||'')) && (String(q.jaryo||'').match(/○/g)||[]).length>=2 && (String(q.jaryo||'').match(/○/g)||[]).length===oFilled;
    var _apairs=(!comboOK && !isCountType(q) && !_cntJ && !(blankStmts.length>=2 && oFilled===blankStmts.length)) ? _assignPairs(q) : null;
    var _asegs=_apairs ? _splitExpByMarker(oArr[(ansArr(q.ans)[0]||1)-1]||'', _apairs.map(function(p){return p.k;})) : null;
    var cStmts=(isCountType(q) || _cntJ) ? splitCountStmts(_cntJ ? String(q.jaryo).replace(/<br\s*\/?>/gi,'\n') : q.q).stmts : [];
    var _cnt=cStmts.length ? cntByStmt(q, cStmts, oArr, ansN[0]) : null;
    if(_cnt){
      body+='<div class="exp-opts">'+cStmts.map(function(t,i){
        var raw=oArr[i]||'';
        var sv=splitVerdict(stripRepeatedOpt(raw, t));
        var verdictTag = sv.v ? ' <span class="eo-verdict '+sv.vc+'">'+verdictLabel(sv.v)+'</span>' : '';
        var q1='<div class="eo-q">○ '+rm(t,q)+verdictTag+'</div>';
        var a1= sv.rest ? ('<div class="eo-a">'+rm(sv.rest,q)+'</div>') : '';
        return '<div class="eo">'+q1+a1+'</div>';
      }).join('')+'</div>';
      var ansOpt=(q.opts&&q.opts[ansN[0]-1])||'';
      body+='<div class="exp-opts" style="margin-top:4px"><div class="eo" style="padding-top:10px;border-top:1px dashed #E2E8F0"><div class="eo-q">'+(_cnt.neg?'옳지 않은 것 ':((/해당하는\s*것|해당되는\s*것/.test(String(q.q||'')) || !/옳|틀리|틀린|적절|맞/.test(splitCountStmts(q.q).head))?'해당하는 것 ':'옳은 것 '))   /* [2026-12-07] 자료 ○ 몇 개 문항은 「옳은」이 없으면 「해당하는 것」(범칙행위 등) */+_cnt.n+'개 → 정답 '+(ansN[0])+'번'+(ansOpt?'('+rm(ansOpt,q)+')':'')+'</div></div></div>';
    } else if(comboOK){
      // 콤보: ㄱㄴㄷㄹ 지문별 펼침 (exp.o는 지문 순서). 정답 지문에 ✅, 맨 아래 정답 보기 조합 줄.
      var ansLabels=ansN.map(function(n){ return (q.opts&&q.opts[n-1])?q.opts[n-1]:''; }).join(' ');  // 정답 보기에 포함된 지문 마커
      body+='<div class="exp-opts">'+stmts.map(function(s,i){
        var raw=oArr[i]||'';
        var ex=stripRepeatedOpt(raw, s.t);
        /* [2026-10-18] 해설 첫머리의 진술 기호·판정 꼬리표(「ㄷ [옳음] …」 「ㄷ …」)는 지운다 — 기호와 배지가 바로 위에 이미 있다(크리스 「해설에 ㄷ 옳음 반복 필요없어」 re2 rct_move_02) */
        ex=String(ex||'').replace(/^\s*[\u3131-\u314e]?\s*[\[(\uff08\u3010]\s*(옳음|옳지\s*않음|맞음|틀림|정답|오답)\s*[\])\uff09\u3011]\s*/,'');
        if(ex.charAt(0)===s.k && /^.[.\s]/.test(ex) && !/^.\s*[은는이가을를의]/.test(ex)) ex=ex.replace(/^.[.\s]\s*/,'');
        var sv=splitVerdict(ex);
        var inAns = ansLabels.indexOf(s.k)>=0;
        /* [2026-10-18] 판정은 해설 글이 아니라 정답 조합에서 정한다 — 해설에서 「…옳다」 맺음을 뺐더니 배지가 사라지거나(ㄴ) 「역할이다」 같은 말이 배지로 떴다(ㄱ)(크리스 「선지 ㄱㄴㄷ 옳음 옳지않음 표시」 re2 publiclaw23_10).
           발문이 「옳은 것/업무를 고른」이면 정답에 든 진술이 옳음, 「옳지 않은/틀린」이면 정답에 든 진술이 옳지 않음. */
        var _stN=/(옳지\s*않|옳지않|적절하지\s*않|적절하지않|틀린|틀리는|아닌\s*것|해당하지\s*않)/.test(String(q.q||'').split(/ㄱ\s*[.．]/)[0]);
        if(!/옳|틀|맞다|적절/.test(sv.v||'')) sv={v:'',vc:'',rest:ex.trim()};
        var _isO = inAns!==_stN;
        var verdictTag = ' <span class="eo-verdict '+(_isO?'eo-grn':'eo-red')+'">'+(_isO?'옳음':'옳지 않음')+'</span>';
        var _qh=String(q.q||'').split(/ㄱ\s*[.．]/)[0]; if(!/옳|틀|적절/.test(_qh)){ if(/관련\s*(있|이\s*있)/.test(_qh)) verdictTag=' <span class="eo-verdict '+(_isO?'eo-grn':'eo-red')+'">'+(_isO?'관련 있음':'관련 없음')+'</span>'; else if(/해당하는|해당되는/.test(_qh)) verdictTag=' <span class="eo-verdict '+(_isO?'eo-grn':'eo-red')+'">'+(_isO?'해당':'해당하지 않음')+'</span>'; else if(/보지\s*않는\s*(경우|것)/.test(_qh)) verdictTag=' <span class="eo-verdict '+(_isO?'eo-red':'eo-grn')+'">'+(_isO?'안 봄':'봄')+'</span>'; else if(/(으로|로)\s*보는\s*(경우|것)/.test(_qh)) verdictTag=' <span class="eo-verdict '+(_isO?'eo-grn':'eo-red')+'">'+(_isO?'봄':'안 봄')+'</span>'; else if(/모두\s*고른|고른\s*것/.test(_qh)) verdictTag=' <span class="eo-verdict '+(_isO?'eo-grn':'eo-red')+'">'+(_isO?'해당':'해당하지 않음')+'</span>'; }   // [2026-10-20] 「관련 있는 것/해당하는 것을 고른」 조합형은 옳음 대신 관련 있음·해당(호텔관리사 h21_26 푸드 마일리지) // [2026-11-18] 「~로 보지 않는 경우를 모두 고른」은 봄·안 봄, 그 밖 고르기형은 해당 — 옳고 그름이 아니라(크리스 · 변리사 ip2026_005) · 색은 판정 말 기준(봄 초록·안 봄 빨강, 크리스 11-18)
        /* [2026-11-13] 「허용되지 않는 행위만을 고른」처럼 옳음 대신 발문의 말로 단다 — 정답에 든 진술이 「옳음」으로 떠 헷갈렸다(크리스 「이런건 옳음 옳지 않음이 아니라 허용 허용되지 않음 이렇게 표시가 되어야할듯」 gov9elect ele22_s4_3) */
        if(!/옳|틀|적절|해당|관련/.test(_qh)){ var _ng=_qh.match(/([가-힣]{1,6}?)(되|하)지\s*않는/), _ps=!_ng && _qh.match(/([가-힣]{1,6}?)(되|하)는\s*(?:것|행위|사항|경우|내용)/);
          if(_ng && _ng[1].length>2 && _ng[1][0]==='에') _ng[1]=_ng[1].slice(1); if(_ps && _ps[1].length>2 && _ps[1][0]==='에') _ps[1]=_ps[1].slice(1);   // 「leadership)에포함되는」 띄어쓰기 없는 원문(c20_106)
          if(_ng) verdictTag=' <span class="eo-verdict '+(inAns?'eo-red':'eo-grn')+'">'+_ng[1]+(inAns?_ng[2]+'지 않음':(_ng[2]==='되'?'됨':'함'))+'</span>';
          else if(_ps && /허용|인정|포함|면제|가능/.test(_ps[1])) verdictTag=' <span class="eo-verdict '+(inAns?'eo-grn':'eo-red')+'">'+_ps[1]+(inAns?(_ps[2]==='되'?'됨':'함'):_ps[2]+'지 않음')+'</span>'; }
        if(/순서|차례|순으로|나열/.test(_qh)){ var _yr=String(raw).match(/\d{3,4}\s*년/); verdictTag=_yr?' <span class="eo-verdict eo-grn">'+_yr[0]+'</span>':''; }   // [2026-10-20] 순서 맞추기형은 옳음 대신 그 진술의 연도(관광 법규 제정 순서 h22_29 · 크리스 「조합형으로 한번만 설명하면 되지」)
        if(_isPairOpts(q)){ var _pm={}; ansN.forEach(function(n){ String((q.opts||[])[n-1]||'').split(/[,，]\s*(?=[ㄱ-ㅎA-E]\s*[:：])/).forEach(function(p){ var m=p.match(/^\s*([ㄱ-ㅎA-E])\s*[:：]\s*(.+?)\s*$/); if(m) _pm[m[1]]=m[2]; }); }); verdictTag=_pm[s.k]?' <span class="eo-verdict eo-grn">'+_pm[s.k]+'</span>':''; }   // [2026-10-27] 짝짓기형(「ㄴ: 절차기억, ㄷ: 일화기억」)은 정답 조합에 안 쓰인 진술도 참일 수 있다 — 옳음/옳지 않음 대신 정답 선지의 짝 이름만(ycounselor3 yc325_2_14)
        var _cat=_comboCatOf(q, ansN, s.k); if(_cat) verdictTag=' <span class="eo-verdict '+(_cat.i?'eo-red':'eo-grn')+'">'+_cat.n+'</span>';   // [2026-10-19] 분류형은 옳음/옳지 않음 대신 갈래 이름 — 앞 갈래 녹색·뒤 갈래 빨강(크리스 「저량 유량 색상 다르게 써야지 녹색 빨간색 쓰던거 써」)
        var ansTag = '';   // [2026-10-17] 진술 옆엔 옳음/옳지 않음만 — 정답은 선지에 붙는 말(크리스 「진술 ㄱ ㄴ ㄷ 하나씩 우측에 정답은 안맞아」)
        var _stT=String(s.t||'').replace(/\s*\[[^\[\]\n]+\/[^\[\]\n]+\]\s*$/,'').replace(/\s*\/\s*$/,''); var _h3=_comboHdr3(q); if(_h3) _stT=_stT.replace(new RegExp('\\s+'+_h3[0]+'\\s+'+_h3[1]+'\\s*$'),'');   /* [2026-11-13] ③ 마지막 진술에 붙은 표 머리 「스키마 인스턴스」를 뗀다 */   /* [2026-10-19] 원문 진술 구분자 「/」가 진술 끝에 붙어 「… / 옳음」으로 보였다(호텔관리사 h21_12) */   // [2026-10-19] 마지막 진술(ㅂ)에 발문 끝 머리표 「[유량변수 / 저량변수]」가 붙어 나왔다
        var q1='<div class="eo-q">'+s.k+'. '+rm(_stT,q)+verdictTag+ansTag+'</div>';
        sv.rest=String(sv.rest||'').replace(/\n\s*(옳다|옳지\s*않다)\.?\s*$/,'');   // [2026-12-05] 줄바꿈을 살린 뒤 맨 끝 줄 「옳지 않다.」가 배지와 겹쳐 보였다(크리스 「옳지 않은 빨간색 표시되어 있는데 또 옳지 않다」)
        var a1= sv.rest ? ('<div class="eo-a">'+expNoteHTML(sv.rest,q)+'</div>') : '';   /* [2026-12-04] 조합형 진술 해설도 줄바꿈을 살린다 — 직독직해 뒤 「바뀐 곳」이 앞줄에 붙었다(크리스 「바뀐 곳은 개행해서 새로 시작해야지」 customs2026_trade_004) */
        var exTxt = (exArr[i]&&String(exArr[i]).trim()) ? '<div class="eo-ex"><span class="eo-ex-ti">예)</span>'+rm(_exTrim(exArr[i]),q)+'</div>' : '';
        return '<div class="eo">'+q1+a1+exTxt+'</div>';
      }).join('')+'</div>';
      // 정답 보기 조합 줄 — 문제 유형(옳지 않은/적절하지 않은/틀린 계열)에 맞춰 판정 라벨
      var cCirc=['①','②','③','④','⑤'];
      var stemText = String(q.q||'').split(/ㄱ\s*[.\uFF0E]/)[0];   // 첫 지문(ㄱ.) 앞 질문부만 — 지문 속 '않/아닌' 오탐 방지
      var stemNeg = /(옳지\s*않|옳지않|적절하지\s*않|적절하지않|틀린|틀리는|아닌\s*것|해당하지\s*않)/.test(stemText);
      var pickVerdict = stemNeg ? '<span class="eo-verdict eo-red">옳지 않음</span>' : '<span class="eo-verdict eo-grn">옳음</span>';
      var comboLine=ansN.map(function(n){
        var lab=cCirc[n-1]||('('+n+')');
        return '<div class="eo-q">정답 보기 '+lab+'. '+rm((q.opts&&q.opts[n-1])||'',q)+' '+pickVerdict+' <span class="eo-badge">✅ 정답</span></div>';
      }).join('');
      /* [2026-10-17] 맨 밑 정답 조합 줄은 뺀다 — 맨 위 간단 해설 끝에 정답을 붙인다(크리스 「맨위에 있으니 맨밑에 정답보기 … 이건 뺄까 · 정답 딱지는 맨 위에 하나 · 간단 해설 끝에」) */
      if(!comboOK) body+='<div class="exp-opts" style="margin-top:4px"><div class="eo" style="padding-top:10px;border-top:1px dashed #E2E8F0">'+comboLine+'<div class="eo-a">'+(stemNeg?'옳지 않은 지문들의 조합이다.':'정답 지문들의 조합이다.')+'</div></div></div>';
    } else if(isCV && !(_apairs && _asegs && _asegs.length>=2)){
      // 조합 변형형: 정답 보기 1칸만. 정답칸 예시를 보기에 나온 항목별로(중복제거) 한 줄씩 풀이.
      var cvIdx=ansN[0]-1;
      var cvSV=splitVerdict(stripRepeatedOpt(oArr[cvIdx]||'', q.opts&&q.opts[cvIdx]));
      var cvOpt='<div class="eo-q">'+(cvIdx+1)+'. '+rm((q.opts&&q.opts[cvIdx])||'',q)+' <span class="eo-badge">✅ 정답</span></div>';
      var cvA=cvSV.rest ? '<div class="eo-a">'+rm(cvSV.rest,q)+'</div>' : '';
      var cvExRaw=String(exArr[cvIdx]||'').trim();
      var cvRows='';
      if(cvExRaw){
        cvExRaw.split(/\n+/).forEach(function(line){
          line=line.trim(); if(!line) return;
          var ai=line.indexOf('\u2192');                              // 첫 화살표(→)
          var nm = ai>0 ? line.slice(0,ai).trim() : '';
          var de = ai>=0 ? line.slice(ai+1).trim() : line;
          if(!nm || /^[\u2460-\u2473]/.test(nm)) return;              // 맺음말(권리명 없음/보기번호 종합)줄은 출력 안 함
          cvRows+='<div class="cv-item"><span class="cv-k">'+rm(nm,q)+'</span><span class="cv-d">\u2192 '+rm(de,q)+'</span></div>';
        });
      }
      var cvList=cvRows ? '<div class="cv-list">'+cvRows+'</div>' : '';
      body+='<div class="exp-opts"><div class="eo">'+cvOpt+cvA+cvList+'</div></div>';
    } else if(blankStmts.length>=2 && oFilled===blankStmts.length){
      // 괄호빈칸 짝맞추기: 빈칸(ㄱ/ㄴ)별로 exp.o 매핑 + 정답 용어 표시
      var bTerms=blankPairTerms((q.opts && q.opts[ansN[0]-1])||'');
      body+='<div class="exp-opts">'+blankStmts.map(function(st,i){
        var term=bTerms[st.k]||'';
        var raw=String(oArr[i]||'').replace(/^\s*\(\s*[\u3131-\u314E]\s*\)\s*(?:\u2192|->)\s*[^:\uFF1A]{1,30}[:\uFF1A]\s*/,'');   // [2026-10-19] 머리 「( ㄱ ) → 1년」을 해설 첫머리에 되풀이한 것은 뗀다(h21_16)
        var sv=splitVerdict(stripRepeatedOpt(raw, st.t));
        var termTag = term ? ' <span class="eo-badge">\u2192 '+rm(term,q)+'</span>' : '';
        var head='<div class="eo-q">( '+st.k+' )'+termTag+'</div>';  /* [2026-10-18] 빈칸 뒤 문장은 안 붙인다 — 크리스 「(ㄱ) (ㄴ) 이렇게만하고 개별해설하면되지 ㄴ 뒤엔 왜 문장이 붙어」 */
        var a1=(sv.rest||raw) ? '<div class="eo-a">'+rm(sv.rest||raw,q)+'</div>' : '';
        var exTxt=(exArr[i]&&String(exArr[i]).trim()) ? '<div class="eo-ex"><span class="eo-ex-ti">예)</span>'+rm(_exTrim(exArr[i]),q)+'</div>' : '';
        return '<div class="eo">'+head+a1+exTxt+'</div>';
      }).join('')+'</div>';
      var bCirc=['\u2460','\u2461','\u2462','\u2463','\u2464'];
      body+='<div class="exp-opts" style="margin-top:4px"><div class="eo" style="padding-top:10px;border-top:1px dashed #E2E8F0"><div class="eo-q">\uC815\uB2F5 \uBCF4\uAE30 '+(bCirc[ansN[0]-1]||('('+ansN[0]+')'))+'. '+rm((q.opts&&q.opts[ansN[0]-1])||'',q)+' <span class="eo-badge">\u2705 \uC815\uB2F5</span></div></div></div>';
    } else if(_apairs && _asegs && _asegs.length>=2){
      // 배정형(참거짓/매칭): 정답칸을 마커별로 분리 + 정답 조합. 오답칸 숨김.
      body+='<div class="exp-opts">'+_asegs.map(function(seg){
        var sv=splitVerdict(seg.t);
        var vTag = sv.v ? ' <span class="eo-verdict '+sv.vc+'">'+verdictLabel(sv.v)+'</span>' : '';
        return '<div class="eo"><div class="eo-q">'+rm(sv.rest||seg.t,q)+vTag+'</div></div>';
      }).join('')+'</div>';
      var _aN=ansArr(q.ans)[0];
      var _aOpt=(q.opts&&q.opts[_aN-1])?rm(q.opts[_aN-1],q):'';
      var _aEx=String(exArr[_aN-1]||'').trim();
      body+='<div class="exp-opts" style="margin-top:4px"><div class="eo" style="padding-top:10px;border-top:1px dashed #E2E8F0"><div class="eo-q">'+(_aOpt?_aOpt+' ':'')+'<span class="eo-badge">\u2705 \uC815\uB2F5 '+_aN+'\uBC88</span></div>'+(_aEx?'<div class="eo-ex"><span class="eo-ex-ti">\uC608)</span>'+rm(_aEx,q)+'</div>':'')+'</div></div>';
    } else if(!_isCalc && oFilled>=1){
      // 보기별 해설: 설명이 있는 보기만. (콤보인데 파싱 실패 시 폴백 = 정답 보기만)
      var fbCombo = isCombo && !comboOK;
      body+='<div class="exp-opts">'+oArr.map(function(t,i){
        if(!t) return '';
        var isAns=ansN.includes(i+1);
        if(fbCombo && !isAns && oArr.length !== (q.opts||[]).length) return '';   // 폴백: 콤보 파싱 실패 → 정답 보기만. 단 o 칸 수 = 보기 수면 보기별로 쓴 해설이라 다 보인다 [2026-09-26]
        if((_isPosQ(q) || _isSeqQ(q)) && !isAns) return '';   // [12-05 크리스 「영어 문제도 이런 건 정답 하나만」] 순서 배열 문항도 정답 선지만   // [2026-12-05 크리스 「이런 문제는 정답 하나만 설명하자. 옳지 않으면 다 빼자」] 위치 문항은 정답 선지만
        var ex=stripRepeatedOpt(t, q.opts&&q.opts[i]);
        var sv=splitVerdict(ex);
        var verdictTag = sv.v ? ' <span class="eo-verdict '+sv.vc+'">'+verdictLabel(sv.v)+'</span>' : '';
        if(/^해당/.test(verdictLabel(sv.v)||'')){ var _qh1=String(q.q||''); if(!/옳|틀|적절|해당|관련/.test(_qh1)){ var _ng1=_qh1.match(/([가-힣]{1,6}?)(되|하)지\s*않는/); if(_ng1){ if(_ng1[1].length>2 && _ng1[1][0]==='에') _ng1[1]=_ng1[1].slice(1); verdictTag=' <span class="eo-verdict '+(isAns?'eo-grn':'eo-red')+'">'+_ng1[1]+(isAns?_ng1[2]+'지 않음':(_ng1[2]==='되'?'됨':'함'))+'</span>'; } } }   /* [2026-12-06] 「존재하지 않는 목은?」처럼 발문이 「~하지 않는」이면 해당/해당하지 않음 대신 발문 말로 — 정답은 「존재하지 않음」, 나머지는 「존재함」(크리스 「존재함 존재하지않음 이어야지」 heritage2026_soil_027) */
        var ansTag = isAns ? ' <span class="eo-badge">✅ 정답</span>' : '';
        var _hasT = q.opts && q.opts[i];
        var _hasI = q.optImg && q.optImg[i];
        var _ob = _hasT ? rm(q.opts[i],q) : (_hasI ? '<span class="eo-oimg">'+imgInner(q.optImg[i])+'</span>' : '');
        var optTxt = (_hasT || _hasI) ? '<div class="eo-q'+((_hasI && !_hasT)?' eo-q-img':'')+'">'+(i+1)+'. '+_ob+_optKo(q,i)+verdictTag+ansTag+'</div>' : '';
        var expTxt= sv.rest ? ('<div class="eo-a">'+rmML(sv.rest,q)+'</div>') : '';
        var exTxt = (exArr[i]&&String(exArr[i]).trim()) ? '<div class="eo-ex"><span class="eo-ex-ti">예)</span>'+rm(_exTrim(exArr[i]),q)+'</div>' : '';
        /* [2026-12-05 크리스 「직독직해 해석은 상세히 있으니까 문제 해설이랑 상세 해설에서는 해석 말고 문제 푸는 키포인트에 집중해」] 선지 밑 직독직해·번역 칸(_optJd)은 빼고, 상세해설은 풀이 요령(exTxt)만 — 해석은 직독직해 창에서 본다 */
        return '<div class="eo">'+optTxt+expTxt+_posLink(q,i)+exTxt+'</div>';
      }).join('')+'</div>';
    } else if(_isCalc){
      var concl=oArr.filter(Boolean)[0];
      var hasGraph = q.exp && q.exp.graph && String(q.exp.graph).trim();
      var hasSteps = exArr.filter(Boolean).length>0;
      if(hasGraph || hasSteps){
        // 계산형: 정답 보기만 표시(오답 숨김) + 그래프 + 단계풀이
        var ansIdx = oArr.findIndex(Boolean);
        var sv1=splitVerdict(stripRepeatedOpt(concl, q.opts&&q.opts[ansIdx]));
        var vTag = sv1.v ? ' <span class="eo-verdict '+sv1.vc+'">'+verdictLabel(sv1.v)+'</span>' : '';
        var optLine = (q.opts&&q.opts[ansIdx]!=null) ? '<div class="eo-q">'+(ansIdx+1)+'. '+rm(q.opts[ansIdx],q)+vTag+' <span class="eo-badge">✅ 정답</span></div>' : '';
        var aLine = sv1.rest ? '<div class="eo-a">'+rmML(sv1.rest,q)+'</div>' : '';
        body+='<div class="exp-opts"><div class="eo">'+optLine+aLine+'</div></div>';
        body += certlabCalcHTML(q, exArr, rm);
      } else {
        // 결론 한 줄(ㄱㄴㄷ형 등)
        body+='<div class="exp-opts"><div class="eo"><div class="eo-a">'+rmML(concl,q)+'</div></div></div>';   // 결론 한 줄: 해설 전체 정오색 제거(일반 해설처럼 검정) — 배지(splitVerdict vc)는 유지
      }
    }
    if(!q.exp || (!q.exp.s && oFilled===0)) body='<div class="note">상세 해설은 추후 업데이트됩니다.</div>';
    // exp.graph: 유형 무관 공통 렌더 → 해설 본문(해설예시) 밑으로 이동(2026-07-17). SVG 그대로(renderMath 미적용).
    if(q.exp && q.exp.graph && String(q.exp.graph).trim() && body.indexOf('calc-graph')===-1)
      body = body + '<div class="calc-graph">'+q.exp.graph+'</div>';
    body += oxCompareHTML(q, oArr);   // 1단계: 내 O/X vs 정답 (텍스트·이미지·일반 통합)
    body += tipBlockHTML(q);          // O/X 다음 → ⚡ 시험 포인트(함정 한 줄)
    body += certlabRecallHTML(q, rm);
    var _mnCh=_conceptChain(q,'mn');
    if(q.mn||(q.exp&&q.exp.mn)||_mnCh.length){ 
      var _mn=q.mn||q.exp.mn; 
      var mnList=Array.isArray(_mn)?_mn:(_mn&&(typeof _mn==='object'||typeof _mn==='string')?[_mn]:[]);
      _mnCh.forEach(function(r){ mnList.push(r); });
      // [2026-08-05] 문항 exp.mn 과 개념(cpt)의 mn 이 같은 "mn://id" 를 가리키면 암기코드가 두 번 그려졌다.
      // 문자열 참조만 걸러 낸다(인라인 객체는 id 가 없어 그대로 둔다).
      (function(){ var seen={}, out=[];
        mnList.forEach(function(m){
          if(typeof m==='string'){ if(seen[m]) return; seen[m]=1; }
          out.push(m); });
        mnList=out; })();
      body+=_mnBoxesHTML(mnList);
    }
    var _cc=_conceptCards(q); if(_cc.length){
      var _aiCards=[];
      body+='<div class="concept-box"><div class="concept-ti">개념</div>'+_cc.map(function(it,ci){
        if(!it||!it.t) return '';
        var _aiOff=(typeof AI_OFF!=='undefined' && AI_OFF);
        var row='<div class="concept-row"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px"><span class="mq-cpt-t" data-ci="'+ci+'" style="font-weight:500;color:#0C447C">'+rm(it.t,q)+'</span>'+(_aiOff?'':'<button class="ai-copy" onclick="aiAskInsert(\''+q.id+'\','+ci+')" style="flex:none;margin:0;font-size:12px;padding:2px 8px;border:1px solid #C7DBF2;background:#EAF2FB;color:#0C447C;border-radius:6px;cursor:pointer;white-space:nowrap">📋 복사</button>')+'</div>'+(_ccD(it.d)?'<div>'+rm(_ccD(it.d),q)+'</div>':'')+'</div>';
        // cx 있으면 파란 예시박스. 💡(exd)는 생체(보디빌딩)에서만 표시, 나머지 과목 폐지
        if(it.cx && String(it.cx).trim()) row+='<div class="cc-ex">'+rm(String(it.cx).trim(),q)+'</div>';
        else if(mqCert==='bodybuilding' && it.exd && String(it.exd).trim()) row+='<div class="cc-exd"><img class="mq-ico" src="icons/bulb.png" loading="lazy" alt=""> '+rm(String(it.exd).trim(),q)+'</div>';
        if(it.ex && String(it.ex).trim()) row+='<div class="cc-ex">'+rm(String(it.ex).trim(),q)+'</div>';
        row+=_ccImg(it);
        row+=_ccT(it.d,q);
        if(it._grp) row+=(Array.isArray(it._grp)?it._grp:[it._grp]).map(grpResolve).filter(Boolean).join('');   // [2026-12-06] 개념 사진은 그 개념 밑
        // 🤖 이 개념 AI 심화설명 (같은 크레딧 지갑) — 복사버튼은 타이틀 우측으로 이동(2026-07-17)
        _aiCards.push({ t:String(it.t||''), text:[it.t,it.d,it.cx,it.ex].filter(function(x){return x&&String(x).trim();}).join('\n') });
        return row;
      }).join('')
      +'</div>';
      aiExpRegister(q.id, { subject:(typeof certLabel==='function'?certLabel(mqCert):mqCert), question:(q.q||''), whole:((q.exp&&q.exp.s?String(q.exp.s)+'\n':'')+_aiCards.map(function(c){return c.text;}).join('\n\n')), cards:_aiCards });
    }
    body+=grpBlockHTML(q, _cc.length>0);   // 개념 뒤 → 그래프 (개념에 걸린 사진은 위 카드 안에 이미 그림)
    body+=itvBlockHTML(q);   // 개념 뒤 → 인터랙티브
    body+=tblBlockHTML(q);   // → 표 (해설 순서: 암기코드→개념→그래프→표)
    if(_cc.length) body+=_aiAskWidget(q.id);   /* [MOVE 2026-07-17] AI 해설을 개념·개념해설표 다음 맨 아래로 */
    expHTML='<div class="exp"><div class="exp-note-hd">학습 노트</div><div class="exp-hd"><span class="exp-ti">해설</span><span class="exp-st" style="color:'+statusCol+'">'+statusTxt+' · 정답 '+ansLabel(q.ans)+'번'+multiTxt+'</span></div>'+body+'</div>'; }
  const jr=splitJaryo(tpPrepQ(q), q.jaryo);   /* [ADD] 표줄글: region→센티넬 */
  // [FIX②] 표(explicit jaryo)+조합형: 진술이 발문(jr.q)에 남아 있으면 스템에서 떼어
  //        별도 .jaryo 블록으로 렌더 → markComboStmts가 O/X를 붙인다.
  var _stemQ=jr.q, _comboJaryoHTML='';
  if(isComboQuestion(q.opts, q) && jr.jaryo){
    var _cs=splitStmtMarkers(jr.q);
    if(_cs.stmts.length>=2){
      _stemQ=_cs.intro;
      _comboJaryoHTML='<div class="jaryo">'+_cs.stmts.map(function(s){return s.k+'. '+s.t;}).join('\n')+'</div>';
    }
  }
  const curSubj=(function(){ var _sc=(q&&q._subj)?q._subj:''; if(!_sc) return ''; try{ var _qb=qbOf(mqCert)[_sc]; return (_qb&&_qb.name)||_sc; }catch(_){ return _sc; } })();   // 혼합과목(복습·진단·SR) 현재 문항 과목명(코드→한글) → 헤더로
  const subjTag='';                         // 카드 안 과목 배지는 제거(헤더로 옮김)
  const countTypeTag='';   // [2026-10-19] 「개수 구하기」 머리 배지는 뺀다(크리스 「개수 구하기라고 타이틀 넣은것도 빼」 intro25_40)
  const relearnBadge=(mqLevelUp && !mqInReview && _luRelearn && _luRelearn[q.id])?'<span class="imp imp-relearn"><img class="mq-ico" src="icons/repeat.png" loading="lazy" alt=""> 복습</span>':'';
  const tags=subjTag+countTypeTag+(mqInReview?mcqMasteryBadge(q):'')+impBadge(q)+timeBadge(q)+relearnBadge;
  const guessOn=!!mqGuess[q.id];
  const guessToggle = mqInReview
    ? (guessOn?'<span class="guess-tag-r"><img class="mq-ico mq-ico-dice" src="icons/dice.png" alt=""> 찍음</span>':'')
    : '<button class="guess-toggle'+(guessOn?' on':'')+'" onclick="mqToggleGuess(\''+q.id+'\')"><img class="mq-ico mq-ico-dice" src="icons/dice.png" alt=""> 찍었어요</button>';
  const guessHint = (!mqInReview && guessOn) ? '<div class="guess-hint">확신이 없거나 <b>찍었을 때</b> 켜세요. 맞아도 <b>복습에 다시 나와요.</b></div>' : '';
  const mqReportBtn = mqInReview ? '' : '<button class="mq-report" onclick="openReportMcq(\''+q.id+'\')" aria-label="문제 오류 신고" title="문제 오류 신고"><img class="mq-ico" src="icons/warning.png" alt=""></button>';
  const conceptGoBtn = (!mqInReview && !mqDiag && !mqConcept && (mqLevelUp ? _qHasConcept(q) : setConceptReady(mqCert,mqSub,mqSet))) ? '<button class="go-concept" onclick="goConceptFromQuestion()"><img class="mq-ico mq-ico-lg" src="icons/book.png" alt=""> 선행학습</button>' : '';
  const _jrHTML=(!isCountType(q)&&jr.jaryo)?tpSwap((jaryoBlanksHTML(jr.jaryo,q)||'<div class="jaryo">'+_jaryoSections(_jaryoDots(_jrGaNaBreak(_jrRm(_jrHdr(_jrNumBreak(_jrGiven(q,_qUl(q,_jr3Strip(jr.jaryo,q))))),q)).replace(/ \/ /g,'<br>')))+'</div>'),q.id):'';
  /* [2026-11-23] 짧은 자료(조건·수치 몇 줄)는 문제와 같이 위에 붙여 둔다 — 보기·해설을 내려 봐도 조건이 보이게(크리스 「생산소요시간까지 고정값으로 해야겠다 문제와 같이」 감평 경제 2026_20). 길거나 표·그림·빈칸이 있으면 화면을 덮으니 지금처럼 아래에 둔다. */
  const _jrPin=!!_jrHTML && String(jr.jaryo).length<=160 && String(jr.jaryo).split(/\n/).length<=5 && !/<table|\[tbl\]|<img|_{2,}|\(\s*\)/.test(String(jr.jaryo)) && !jaryoBlanksHTML(jr.jaryo,q)
    /* [2026-12-22] ㄱㄴㄷ 진술(조합형)은 O·X 단추까지 붙어 위 고정칸이 화면 반을 덮는다 — 아래로 같이 스크롤(크리스 tourguide t24_16 「선지가 너무 넓어서 다 고정되니까 밑에 내용이 안 보이는데」) */
    && !/(^|[\n\s>])[ㄱㄴㄷㄹ][.)]\s/.test(String(jr.jaryo));
  const _mqWideNow=_mqWide();   // [2026-11-23] 넓은 화면이면 번호판 · 문제 · 해설 세 칸(폰은 아래 줄 그대로)
  /* [2026-12-30] 폰에서 정답을 펼치면 문제·자료·그림을 한 상자에 넣어 위에 붙인다(화면의 35%까지, 상자 안에서 스크롤). 과목·시계·진행 막대는 같이 올라간다 — 크리스 「문제 자료를 같이 묶어서 스크롤로 · 위에가 35% 밑에가 65%」(hm29_acct_39). 풀 때와 넓은 화면은 그대로. */
  const _pinAll=!!showExp && !_mqWideNow;
  const _srcHTML=_jrHTML+_comboJaryoHTML+imgBlock(q);
  const _mqMainHTML=
    '<div class="exam-sticky'+(_pinAll?' pin-all':'')+'">'+
    '<div class="exam-hd"><button class="exam-back" onclick="'+(mqInReview?'mqBackToResult()':'mqBackHome()')+'" aria-label="뒤로">'+BACK_ARROW+'</button>'+
      '<div class="exam-ti"><div class="nm">'+(mqInReview?(mqReviewMode==='wrong'?'오답 보기':mqReviewMode==='unans'?'미응답 보기':'결과 검토'):((!mqGather&&!mqDiag&&!mqReview&&typeof certLabel==='function')?'<a class="exam-home-link" style="color:inherit;text-decoration:underline;cursor:pointer" data-c="'+mqCert+'" onclick="if(window.enterCert)enterCert(this.dataset.c)">'+certLabel(mqCert)+'</a> &gt; '+examName:examName))+'</div><div class="st"'+(mqInReview?' style="display:flex;align-items:center;gap:6px"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">':'>')+(mqInReview?(mqReviewMode==='wrong'?'틀린 문항만':mqReviewMode==='unans'?'안 푼 문항만':'')+(function(){ /* 2026-10-21 결과 검토 머리에 「시험 > 과목」 — 공유 링크로 열면 무슨 시험인지 안 보였다(크리스 「무슨 시험인지 표시좀」 「시험 이랑 과목 둘다」 「시험 누르면 그시험 홈으로」 「감평사 > 회계학 이런식」) */ try{ var _cn=(typeof certLabel==='function')?certLabel(mqCert):''; var _sc=(q&&(q._subj||q.sub))||''; var _sn=curSubj||''; if(!_sn&&_sc){ try{ var _qb=qbOf(mqCert)[_sc]; _sn=(_qb&&_qb.name)||''; }catch(_){} } if(!_sn&&examName&&examName!=='오늘의 복습') _sn=examName; return _cn?((mqReviewMode==='wrong'||mqReviewMode==='unans')?' · ':'')+'<a class="exam-home-link" style="color:inherit;text-decoration:underline;cursor:pointer" data-c="'+mqCert+'" onclick="if(window.enterCert)enterCert(this.dataset.c)">'+_cn+'</a>'+(_sn?' &gt; '+_sn:''):''; /* 2026-12-05 레벨업 문항(id 에 _lv_)이면 경로 끝에 노란 표시 — 크리스 시안 승인 */ }catch(_){ return ''; } })():examSet+(curSubj?' · '+curSubj:''))+(mqInReview?qCtx.replace(/ · /g,' &gt; ')+'</span>'+((/_lv_/.test(String((q&&q.id)||''))||(q&&q.set==='variant'))?'<span class="lv-chip" role="img" aria-label="레벨업" title="레벨업" style="flex:none;display:inline-flex;align-items:center"><img class="cl-emoji-icon" src="icons/lightning.png?v=y2" alt="" aria-hidden="true" width="18" height="18"></span>':''):qCtx)+'</div></div>'+   /* [2026-12-23] 결과 검토 머리 「시험 > 과목 > 단원 ⚡ 레벨업」 — 레벨업 표시를 줄 맨 끝(단원 뒤)으로, 번개는 따로 감싸 점 말고 번개 그림으로(크리스) */
      (mqInReview?'':('<button class="etim-pause'+(mqPaused?' on':'')+'" onclick="mqTogglePause()" title="'+(mqPaused?'계속하기':'일시정지')+'">'+(mqPaused?'▶':'⏸')+'</button><span class="etim'+(mqTimeUp?' over':(mqTimeLeft<=300?' red':''))+(mqPaused?' paused':'')+'" id="mqTimer">'+(mqTimeUp?('+'+mqFmt(mqOverElapsed())):mqFmt(mqTimeLeft))+'</span>'))+'</div>'+
    '<div class="mq-prog"><div class="row"><span id="mqProgNum">'+(mqIdx+1)+' / '+qs.length+' 문항</span><span class="mq-prog-r">'+_luComboPin()+'</span></div><div class="track prog-drag" onpointerdown="mqProgStart(event)"><div class="bar" style="width:'+pct+'%"></div></div></div>'+
    '<div class="qstem"><div class="qhead"><div class="qnum">'+(mqIdx+1)+'</div>'+tags+mqReportBtn+guessToggle+'</div><div class="qtext">'+(isCountType(q)?countStemHTML(q.q,q,!showExp&&!mqInReview&&mqAns[q.id]===undefined):tpSwap(_jaryoDots(stemHTML(rm(_stemQ,q))),q.id))+(_pinAll?_srcHTML:'')+'</div>'+guessHint+'</div>'+
    (_jrPin&&!_pinAll?_jrHTML:'')+
    '</div>'+conceptGoBtn+
    '<div class="qcard">'+(_pinAll?'':(_jrPin?'':_jrHTML)+_comboJaryoHTML+imgBlock(q))+imgComboOXRow(q)+'<div class="opts">'+optHTML+'</div>'+
    '<div class="mcq-foot"><button class="mbtn mbtn-prev" '+(mqIdx===0?'disabled':'')+' onclick="mqNav(-1)">◀ 이전</button>'+
    '<button class="mbtn mbtn-exp" onclick="mqToggleExp(\''+q.id+'\')">'+(showExp?'정답 숨기기':'정답·해설')+'</button>'+
    '<button class="mbtn mbtn-next" onclick="mqNav(1)">'+(mqIdx>=qs.length-1?(mqInReview?'결과로 ✓':'채점 ✓'):'다음 ▶')+'</button></div>';
  _mqKeepScroll(root, function(){ root.innerHTML=_mqWideNow
    ? '<div class="mq-split">'+((mqReview&&!mqInReview)?_mqReviewListHTML(qs):_mqRailHTML(qs))+'<div class="mq-main">'+_mqMainHTML+'</div></div>'+
      '<aside class="mq-side" aria-label="해설">'+(showExp?expHTML:_mqHoldHTML(q,sel))+'</aside></div>'
    : _mqMainHTML+expHTML+'</div>'; });
  if(_mqCpt && (!_mqWideNow || _mqCpt.qid!==q.id)) mqCptClose();   // 다른 문항으로 가면 개념 옆 칸을 닫는다
  expFold(root, q);   // 해설 접기(위 함수 머리글)
  resolveImages(root); _imgPrefetch(qs, mqIdx); _mastersFor(q, true); _mastersFor(qs[mqIdx+1], false); fmtJaryo(root); _eqFit(root); markComboStmts(root, !mqInReview && !_isPairOpts(q) && !_isCatCombo(q) && (isComboQuestion(q.opts, q) || _tfAssign(q))); injectTableOX(root, q); restoreOX(root);
  // [2026-07-20] 문제별 단독 URL: 일반 기출 풀이 화면일 때 주소창을 #q/{시험}/{문항id}로 유지(공유·광고용). 복습·모아풀기·진단·검토는 제외.
  try{ if(mqScreen==='exam' && !mqInReview && !mqReview && !mqDiag && !mqGather && q && q.id && typeof mqCert!=='undefined') history.replaceState(null,'',location.pathname+location.search+'#q/'+mqCert+'/'+q.id); }catch(_){}
  /* [2026-09-26] 시험이 바뀔 때 GA4 에 page_view 를 한 번 보낸다.
     왜: 위 한 줄이 주소를 **history.replaceState 로** 바꾼다. 그것은 hashchange 를
     일으키지 않으므로 gtag('config') 한 번으로는 **첫 진입만** 잡혔다. 학생이 어느
     자격증을 보는지 GA4 가 몰랐다(2026-09-26 확인 — 검색 자료로도 시험별로 안 갈린다).
     문항마다 보내지 않고 **시험이 바뀔 때만** 보낸다 — 문항마다 보내면 이벤트가 헛되게 늘고
     「어느 시험을 보나」는 그것으로 안 달라진다. */
  try{
    if(typeof mqCert!=='undefined' && mqCert && window.__ga4Cert!==mqCert){
      window.__ga4Cert = mqCert;
      if(typeof gtag==='function') gtag('event','page_view',{
        page_location: location.href, page_title: document.title, exam: mqCert });
    }
  }catch(_){}
}
function mqPick(qid,n){
  if(mqInReview) return;
  var _bsPopup=document.getElementById('bsStreakPopup'), _conceptPopup=document.getElementById('conceptOfferPopup');
  if((_bsPopup&&!_bsPopup.classList.contains('hidden'))||(_conceptPopup&&!_conceptPopup.classList.contains('hidden'))) return;
  /*
   * 레벨테스트는 한도에서 뺀다.
   *
   * 이것이 우리가 가진 제일 좋은 미끼다 - '지금 몇 점인지' 가 궁금해 들어온
   * 사람에게 그 답을 주는 화면인데, 여기서 막으면 아무것도 못 보고 나간다.
   * 대신 결과를 볼 때 가입을 받는다(ltGate). 기출 풀이만 하루 한도를 건다.
   */
  if(!mqLevelTest && !canAccess(mqCert)) return;   // 기출·복습만 한도 적용(레벨테스트 제외)
  const firstTime = mqAns[qid]===undefined;
  const changed = !firstTime && mqAns[qid]!==n;   // 답을 다른 보기로 바꾼 경우
  mqAns[qid]=n; mqShow[qid]=false;
  if(firstTime || changed){
    const q=mqQuestions().find(x=>x.id===qid);
    if(q && mqHasAnswer(q)){
      var _sawExp = (typeof eloState!=='undefined'&&eloState&&eloState._expSeen&&eloState._expSeen[mqCert+'|'+q.id]===_todayKST());   // 답 고르기 전에 해설을 먼저 봤나 → 오답 처리(레벨업·복습·기출 공통)
      var _corr = isCorr(q.ans,n);
      if(_sawExp){ srRateK(mqCert, q.id, 0, mqTimeUp, changed); }   // 해설 먼저 봄 = 틀림(복습 재출제)
      else if(mqGuess[qid]){ srRateK(mqCert, q.id, _corr?1:0, mqTimeUp, changed); }   // 찍음: 맞아도 애매(1), 틀리면 틀림(0)
      else {
        // [2026-07-20] OX 자가체크 오답 반영: 정답을 맞혔어도 OX 진술 판단이 틀렸으면 '애매(1)' → 복습에 다시 나옴
        var _oxWrong=false; try{ var _ox=(typeof mqOX!=='undefined')&&mqOX[q.id]; _oxWrong=!!(_ox&&Object.keys(_ox).length&&typeof oxAllMatch==='function'&&!oxAllMatch(q)); }catch(_){}
        srRateK(mqCert, q.id, _corr ? (_oxWrong?1:2) : 0, mqTimeUp, changed);
      }   // 평소: 정답=정확(2)/오답=틀림(0) · OX 틀림 동반 정답=애매(1)
      var _preBlk = !mqLevelTest && !_eloCanApply(mqCert,q);   // 하루1회로 차단됐나(해설은 이제 차단 아님 → 오답 반영)
      if(!mqLevelTest && typeof adEloUpdate==='function' && _eloCanApply(mqCert,q)){ adEloUpdate(q, _sawExp ? false : _corr); _eloMarkApplied(mqCert,q); }   // 해설 먼저 봄 → Elo 강제 오답, 아니면 정답/오답 그대로
      if(_sawExp && _corr && !mqLevelTest && !localStorage.getItem('certlab_info_expElo')){   // 해설 보고 정답 누름 → 오답 처리 안내(최초1회)
        try{ localStorage.setItem('certlab_info_expElo','1'); }catch(_){}
        setTimeout(function(){ _infoModal('<div style="margin-bottom:8px"><img src="icons/book.png" loading="lazy" alt="" width="32" height="32"></div><div style="font-size:16px;font-weight:800;color:#0C447C;margin-bottom:8px">해설을 먼저 본 문제예요</div><div style="font-size:14px;color:#3A4A5E;line-height:1.75">정답을 보고 푼 문제는 <b>오답으로 처리</b>돼요.<br>레벨이 내려가고 복습에 다시 나옵니다.<br>먼저 풀고 나서 해설을 보면 정상 반영돼요!</div>'); }, 300);
      }
      if(mqLevelUp && firstTime && _corr && !_sawExp && _preBlk && !localStorage.getItem('certlab_info_reapplyElo')){   // 오늘 이미 채점된 문제(시간초과 포함) 재풀이 정답 → 안내(최초1회)
        try{ localStorage.setItem('certlab_info_reapplyElo','1'); }catch(_){}
        setTimeout(function(){ _infoModal('<div style="margin-bottom:8px"><img src="icons/repeat.png" loading="lazy" alt="" width="32" height="32"></div><div style="font-size:16px;font-weight:800;color:#0C447C;margin-bottom:8px">오늘 이미 채점된 문제예요</div><div style="font-size:14px;color:#3A4A5E;line-height:1.75">시간초과됐거나 오늘 이미 푼 문제는 <b>다시 풀어도 오늘은 반영되지 않아요.</b><br>내일 다시 풀면 반영됩니다!</div>'); }, 300);
      }
      if(mqLevelUp && firstTime){   // 게이미피케이션 콤보: 레벨업 풀이중·첫 응답만(기출/복습/찍음 제외)
        if(mqGuess[qid]){ /* 🎲 찍음: 콤보 끊지 않고 보류 */ }
        else if(isCorr(q.ans,n)){ luCombo++; if(luCombo>luRoundMaxCombo) luRoundMaxCombo=luCombo; luComboJustUp=true; if(luCombo===5||luCombo===10){ try{ navigator.vibrate&&navigator.vibrate(35); }catch(_){} } }
        else { luCombo=0; luComboJustUp=false; }
      }
      srSaveDebounced();
    }
  }
  if(firstTime){
    if(mqTimeUp) mqOvertimeCount++;
    countUp(mqCert, qid);
    const e=userEnt[mqCert];
    if(e.plan==='GUEST'){ _guestDayBump(mqCert); } if(typeof bumpGuestSolved==='function') bumpGuestSolved();
    if(e.plan==='FREE_TRIAL'){ _userDayBump(mqCert); } }
  mqSaveProgress(); if(mqDiag) saveDiagProgress();
  if(mqLevelUp) luResumeSave();
  renderMCQ();
  const qs=mqQuestions();
  if(maybeOfferConcept(qs.find(x=>x.id===qid), n, firstTime)) return;   // 권유 팝업 뜨면 자동넘김 보류(선택에 맡김)
  if(mqIdx<qs.length-1){ setTimeout(()=>{ if(mqScreen==='exam'){ mqIdx++; mqSaveProgress(); if(mqDiag) saveDiagProgress(); window.scrollTo(0,0); renderMCQ(); } }, 550); }
  else { setTimeout(()=>{ if(mqScreen==='exam'){ mqResult(); } }, 650); }  // 마지막 문제 → 자동 채점
}
function mqToggleExp(qid){ mqShow[qid]=!mqShow[qid];
  if(mqShow[qid] && !mqInReview && !mqLevelTest && !mqConcept){ var _qx=mqQuestions().find(function(x){return x.id===qid;}); if(_qx) _eloMarkExpSeen(mqCert,_qx); }   // 해설을 먼저 열람한 문제 → 그날 오답 처리(레벨업·복습·기출 공통, mqPick에서 반영)
  if(mqShow[qid] && !mqInReview){ var _q=mqQuestions().find(function(x){return x.id===qid;});
    if(_q && isSA(_q) && saAnswered(_q,mqAns[qid]) && !mqGuess[qid]){ srRateK(mqCert, qid, saGrade(_q,mqAns[qid]).allOK?2:0, mqTimeUp, true); if(typeof srSaveDebounced==='function') srSaveDebounced(); } }
  renderMCQ(); }
function mqToggleGuess(qid){
  if(mqInReview) return;
  mqGuess[qid]=!mqGuess[qid];
  // 이미 답을 골랐는데 찍음 상태가 바뀌면, 그 답 기준으로 복습 재반영
  if(mqAns[qid]!==undefined){
    const q=mqQuestions().find(x=>x.id===qid);
    if(q && mqHasAnswer(q)){
      const _ok = mqCorrect(q,mqAns[qid]); const res = mqGuess[qid] ? (_ok?1:0) : (_ok?2:0);
      srRateK(mqCert, q.id, res, mqTimeUp, true);   // replace=true (덮어쓰기)
      srSaveDebounced();
    }
  }
  renderMCQ();
}

/* [2026-10-17] 긴 지문 도우미 — 크리스 「문제가 보기가 힘든데 보기좋게 하는방법? … 지문이 긴경우 해결책」
   ① 해설·선지의 ㉠ 을 누르면 지문의 같은 ㉠ 으로 올라가 반짝인다(선지는 고르기 전에는 안 건드린다 — 해설 안에서만).
   ② 지문이 300자를 넘고 화면 밖으로 나가면 오른쪽 아래에 「지문」 단추 — 누르면 지문이 반쪽 창으로 올라온다.
   데이터는 손대지 않는다. 화면이 다시 그려질 때마다 단추 상태를 맞춘다(MutationObserver · 0.2초 모아서). */
(function(){
  function flash(el){ el.classList.remove('mk-flash'); void el.offsetWidth; el.classList.add('mk-flash'); }
  document.addEventListener('click', function(e){
    var m=e.target && e.target.closest && e.target.closest('.mk'); if(!m) return;
    if(m.closest('.jaryo') || !m.closest('.exp, .jr-sheet')) return;
    var box=document.querySelector('.jr-sheet.on .jaryo') || document.querySelector('.qcard .jaryo, .pin-all .jaryo'); if(!box) return;
    var t=[].slice.call(box.querySelectorAll('.mk')).find(function(x){ return x.getAttribute('data-mk')===m.getAttribute('data-mk'); });
    if(!t) return;
    e.preventDefault(); e.stopPropagation();
    try{ t.scrollIntoView({block:'center', behavior:'smooth'}); }catch(_){ t.scrollIntoView(); }
    flash(t);
  }, true);
  var btn=null, sheet=null, io=null, cur=null;
  var JR_BOOK='<svg class="jr-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>';
  function ensure(){
    if(btn) return;
    btn=document.createElement('button'); btn.type='button'; btn.className='jr-fab'; btn.innerHTML=JR_BOOK+'<span>지문</span>'; btn.style.display='none';
    sheet=document.createElement('div'); sheet.className='jr-sheet';
    sheet.innerHTML='<div class="jr-sheet-bg"></div><div class="jr-sheet-pn"><div class="jr-sheet-hd" style="padding-right:8px"><span class="jr-sheet-ti" style="flex:1 1 auto;min-width:0">지문</span><span class="jr-fs mq-fsb" role="group" style="margin-left:0"></span><button type="button" class="jr-sheet-x" aria-label="닫기" style="flex:none;width:44px;height:44px;margin-left:auto;margin-right:0;text-align:center;padding:0">✕</button></div><div class="jr-sheet-bd"></div></div>';   // [2026-12-05] 머리 오른쪽에 글자 크기 단추 — 문제 화면과 같은 설정(크리스 「직독직해 우측에다가」)
    document.body.appendChild(btn); document.body.appendChild(sheet);
    btn.addEventListener('click', function(){ if(!cur && !document.querySelector('.exp .jr-tr')) return;
      var tr=[].slice.call(document.querySelectorAll('.exp .jr-tr')).filter(function(x){ return !x.closest('.mq-hold'); })[0];   // [2026-12-05] 정답을 본 뒤 직독직해·해석이 있으면 그걸 보여 준다 · 창은 화면 절반(문제가 가리지 않게)
      sheet.querySelector('.jr-sheet-bd').innerHTML='<div class="jaryo'+(tr?' jr-trv':'')+'">'+(tr?tr.innerHTML:cur.innerHTML)+'</div>';
      sheet.classList.toggle('tr', !!tr); sheet.classList.add('on'); });
    function fsDraw(){ var g=sheet.querySelector('.jr-fs'); if(g && typeof mqFsHtml==='function') g.innerHTML=mqFsHtml(mqFsGet()); }
    sheet.addEventListener('click', function(e){ if(e.target.closest('.jr-fs')){ setTimeout(fsDraw,0); return; } if(e.target.closest('.jr-sheet-x') || e.target.classList.contains('jr-sheet-bg')) sheet.classList.remove('on'); });
    btn.addEventListener('click', fsDraw);
  }
  var curEx=false, curTr=false;
  function hasExp(){ return [].slice.call(document.querySelectorAll('.exp')).some(function(x){ return !x.closest('.mq-hold'); }); }
  function sync(){
    var j=document.querySelector('.qcard .jaryo, .pin-all .jaryo'), ex=hasExp(), qi=document.querySelector('.qcard .qimg, .pin-all .qimg');
    if(qi && (!j || (j.textContent||'').length<150)) j=qi;   // [12-05 크리스 「이미지로 지문 들어갔어도 보여줘야지」] 지문이 그림이면 그림을 지문 창에 띄운다
    var _tr=ex && [].slice.call(document.querySelectorAll('.exp .jr-tr')).some(function(x){ return !x.closest('.mq-hold'); });
    if(j===cur && ex===curEx && _tr===curTr) return; cur=j; curEx=ex; curTr=_tr;   // [2026-12-05] 직독직해 칸이 해설보다 늦게 그려져도 단추를 다시 맞춘다
    if(io){ io.disconnect(); io=null; }
    ensure(); sheet.classList.remove('on');
    if(!_tr && (!j || (j!==qi && (j.textContent||'').length<150) || typeof IntersectionObserver==='undefined')){ btn.style.display='none'; return; }   // [2026-12-05] 지문 150자부터 단추(크리스 승인 「ㅌ」 — 짧은 ㄱㄴㄷ 지문도 따라다니며 보게) · [2026-12-05] 직독직해가 있으면 지문이 짧거나 없어도 단추를 띄운다(9급 어휘 문제 등)
    btn.innerHTML=JR_BOOK+'<span>'+(_tr?'직독직해':'지문')+'</span>';   // [2026-12-05] 그림 글자(📖)가 폰에서 「●」로 보였다 — 직접 그린 책 아이콘 하나를 둘 다 쓴다(크리스)   // [2026-12-05] 직독직해가 있으면 단추 이름도 「직독직해」(크리스)
    sheet.querySelector('.jr-sheet-ti').textContent=(_tr?'직독직해':'지문');   // [2026-12-23] 닫기는 오른쪽 X 단추 하나(크리스 「눌러서 닫기가 아니라 X 버튼 하나 넣자」)
    if(ex){ btn.style.display=''; return; }   // [2026-12-05] 정답을 본 뒤에는 지문 단추를 늘 띄운다 — 해설을 읽으며 지문을 다시 열어 본다(크리스 「정답 보기 눌렀을 때 지문 버튼은 계속 둥둥 떠있게」 customs2026_trade_004)
    // 위쪽 고정 머리(문제 칸) 밑에 깔린 부분은 안 보이는 것으로 친다 — 그만큼 위를 깎고 잰다
    var hd=document.querySelector('.exam-sticky'), top=hd?Math.round(hd.getBoundingClientRect().height):0;
    io=new IntersectionObserver(function(en){ btn.style.display = en[0].isIntersecting ? 'none' : ''; }, {rootMargin:'-'+(top+40)+'px 0px 0px 0px'});
    io.observe(j);
  }
  var tm=null;
  function later(){ if(tm) return; tm=setTimeout(function(){ tm=null; try{ sync(); }catch(_){} }, 200); }
  function start(){ try{ new MutationObserver(later).observe(document.body,{childList:true,subtree:true}); }catch(_){} later(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
