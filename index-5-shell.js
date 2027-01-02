// ===== OX만 누르고 넘어가는 착각 방지 (매번 막고 7일 끄기) — [2026-07-20] 레벨테스트 한정 → 전체 풀이로 확장 =====
var _oxWarnBypass=false;
function _oxClickedOnly(qid){ try{ return !!(typeof mqOX!=='undefined' && mqOX && mqOX[qid] && Object.keys(mqOX[qid]).length); }catch(_){ return false; } }
function _oxWarnSnoozed(){ try{ var v=parseInt(localStorage.getItem('certlab_ox_warn_snooze')||'0',10); return v>Date.now(); }catch(_){ return false; } }
function _oxWarnShow(){
  var el=document.getElementById('oxWarnPop');
  if(!el){
    el=document.createElement('div'); el.id='oxWarnPop';
    el.innerHTML='<div class="oxw-back" onclick="_oxWarnPick()"></div>'
      +'<div class="oxw-card"><button class="popup-x" onclick="_oxWarnPick()" aria-label="닫기">✕</button><div class="oxw-ic">\uD83D\uDE42</div>'
      +'<div class="oxw-t">\uC815\uB2F5\uC744 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694</div>'
      +'<div class="oxw-s">\uBCF4\uAE30 \uC911 \uC815\uB2F5\uC744 \uACE8\uB77C\uC57C \uCC44\uC810\u00B7\uCE21\uC815\uB3FC\uC694.</div>'
      +'<div class="oxw-note"><b>OX \uCCB4\uD06C</b>\uB294 \uBCF4\uAE30 \uBB38\uC7A5\uC774 \uB9DE\uB294\uC9C0(O)\u00B7\uD2C0\uB9B0\uC9C0(X)\uB97C \uC9C1\uC811 \uD310\uB2E8\uD574, \uD2C0\uB9B0 \uC9C4\uC220\uC758 \uAC1C\uB150\uB9CC \uB530\uB85C \uBCF5\uC2B5\uD558\uB294 \uAE30\uB2A5\uC774\uC5D0\uC694. \uC815\uB2F5 \uC120\uD0DD\uACFC\uB294 \uBCC4\uAC1C\uC608\uC694.</div>'
      +'<button class="oxw-b2" onclick="_oxWarnSkip()">\uBAA8\uB974\uACA0\uC5B4\uC694 \u00B7 \uADF8\uB0E5 \uB118\uAE30\uAE30</button>'
      +'<button class="oxw-b1" onclick="_oxWarnPick()">\uC815\uB2F5 \uC120\uD0DD\uD558\uAE30</button>'
      +'<button class="oxw-b3" onclick="_oxWarnSnooze()">7\uC77C\uAC04 \uBCF4\uC9C0 \uC54A\uAE30</button></div>';
    document.body.appendChild(el);
    if(!document.getElementById('oxWarnCss')){
      var st=document.createElement('style'); st.id='oxWarnCss';
      st.textContent='#oxWarnPop{position:fixed;inset:0;z-index:100002;display:flex;align-items:center;justify-content:center;padding:24px}'
        +'#oxWarnPop .oxw-back{position:absolute;inset:0;background:rgba(20,24,31,.5)}'
        +'#oxWarnPop .oxw-card{position:relative;background:#fff;border-radius:16px;padding:24px 20px 16px;max-width:340px;width:100%;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.25)}'
        +'#oxWarnPop .oxw-ic{font-size:30px;margin-bottom:8px}'
        +'#oxWarnPop .oxw-t{font-size:18px;font-weight:900;color:#1F2937;margin-bottom:8px}'
        +'#oxWarnPop .oxw-s{font-size:14px;color:#6B7280;line-height:1.6;margin-bottom:10px}'
        +'#oxWarnPop .oxw-note{font-size:12px;color:#94A3B8;line-height:1.55;background:#F7F9FC;border-radius:12px;padding:10px 12px;margin-bottom:16px;text-align:left}'
        +'#oxWarnPop .oxw-note b{color:#475569}'
        +'#oxWarnPop .oxw-b1{width:100%;background:#0C447C;color:#fff;border:none;border-radius:12px;padding:12px;font-size:16px;font-weight:800;cursor:pointer;margin-bottom:8px}'
        +'#oxWarnPop .oxw-b2{width:100%;background:#F1F4F8;color:#475569;border:none;border-radius:12px;padding:12px;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:6px}'
        +'#oxWarnPop .oxw-b3{width:100%;background:none;color:#9AA1AD;border:none;padding:6px;font-size:12px;font-weight:600;cursor:pointer}';
      document.head.appendChild(st);
    }
  }
  el.style.display='flex';
}
function _oxWarnHide(){ var el=document.getElementById('oxWarnPop'); if(el) el.style.display='none'; }
function _oxWarnPick(){ _oxWarnHide(); }
function _oxWarnSkip(){ _oxWarnHide(); _oxWarnBypass=true; _oxAdvance(); }
function _oxWarnSnooze(){ try{ localStorage.setItem('certlab_ox_warn_snooze', String(Date.now()+7*86400000)); }catch(_){} _oxWarnHide(); _oxWarnBypass=true; _oxAdvance(); }
function _oxAdvance(){ try{ var qs=mqQuestions(); if(qs && qs.length && mqIdx<qs.length-1){ mqIdx++; if(typeof mqSaveProgress==='function') mqSaveProgress(); if(typeof mqDiag!=='undefined'&&mqDiag&&typeof saveDiagProgress==='function') saveDiagProgress(); window.scrollTo(0,0); if(typeof renderMCQ==='function') renderMCQ(); } else if(typeof mqNav==='function'){ mqNav(1); } }catch(_){ try{ if(typeof mqNav==='function') mqNav(1); }catch(__){} } _oxWarnBypass=false; }
function mqNav(d){ const qs=mqQuestions();
  if(d===1 && !mqInReview && !_oxWarnBypass){   // [2026-07-20] 모든 풀이 모드에서 OX만 누르고 정답 미선택 시 안내
    var _cq=qs[mqIdx];
    var _qid=_cq&&_cq.id;
    var _ansEmpty = !_qid || mqAns[_qid]===undefined;                      // 정답 미선택
    var _oxSel=false; try{ _oxSel=!!document.querySelector('.jox.on'); }catch(_){}   // 화면에 OX 선택돼 있나
    var _oxClk = _oxSel || _oxClickedOnly(_qid);                           // OX 눌렀나(DOM 우선, mqOX 폴백)
    try{ if(/[?&]dbg=1/.test(location.search) && typeof clToast==='function') clToast('OX:'+(_oxClk?'Y':'N')+' / \uC815\uB2F5:'+(_ansEmpty?'N':'Y')); }catch(_){}
    if(_ansEmpty && _oxClk && !_oxWarnSnoozed()){ _oxWarnShow(); return; }  // _cq.id 의존 제거 — OX눌렀고 정답없으면 팝업
  }
  _oxWarnBypass=false;
  if(d===1 && mqReview && !mqInReview){ const cq=qs[mqIdx]; if(cq && cq.id && mqAns[cq.id]===undefined && typeof srDueK==='function' && srDueK(mqCert,cq.id)){ srRateK(mqCert,cq.id,1,false,false); if(typeof srSaveDebounced==='function') srSaveDebounced(); } }   // 가: 복습에서 '다음'으로 넘기면 안 푼 문항도 '봤음=애매(3일)'로 1회 차감
  if(d===1&&mqIdx>=qs.length-1){ if(mqInReview){ mqBackToResult(); return; } mqResult(); return; } const ni=mqIdx+d; if(ni<0||ni>=qs.length)return; mqIdx=ni; if(mqConcept) mqConceptPhase='learn'; mqSaveProgress(); if(mqDiag) saveDiagProgress(); window.scrollTo(0,0); renderMCQ(); }
function mqProgStart(e){
  var track=e.currentTarget; var total=mqQuestions().length; if(total<=1) return;
  function idxAt(ev){ var r=track.getBoundingClientRect(); var cx=(ev.touches&&ev.touches[0])?ev.touches[0].clientX:ev.clientX; var f=(cx-r.left)/r.width; if(f<0)f=0; if(f>1)f=1; return Math.round(f*(total-1)); }
  var target=mqIdx;
  function move(ev){ if(ev.cancelable)ev.preventDefault(); target=idxAt(ev); var bar=track.querySelector('.bar'); if(bar) bar.style.width=((target+1)/total*100)+'%'; var lbl=document.getElementById('mqProgNum'); if(lbl) lbl.textContent=(target+1)+' / '+total+' 문항'; }
  function end(){ document.removeEventListener('pointermove',move); document.removeEventListener('pointerup',end); document.removeEventListener('pointercancel',end);
    if(target!==mqIdx){ mqIdx=target; if(mqConcept) mqConceptPhase='learn'; mqSaveProgress(); if(mqDiag) saveDiagProgress(); }
    window.scrollTo(0,0); renderMCQ(); }
  move(e);
  document.addEventListener('pointermove',move); document.addEventListener('pointerup',end); document.addEventListener('pointercancel',end);
}
function mqResult(){
  var _wasLU=mqLevelUp;
  _luReviewReturn=null;
  mqStopTimer(); mqStopOverTimer(); mqClearProgress(mqSub,mqSet);
  try{ localStorage.removeItem('certlab_mcq_active'); }catch(_){}
  if(mqReview) _reviewClear();   // 복습 완료 → 이어풀기 기록 삭제(다음엔 새 due로 시작)
  mqInReview=false; mqConcept=false; mqGather=false;
  const qs=mqQuestions(); let correct=0,answered=0;
  const reflectUnans=(!mqReview && !mqDiag && mqMode==='all');  // 일반 풀이에서만 미응답 복습 반영
  qs.forEach((q,i)=>{ if(mqAns[q.id]!==undefined){ answered++;
    if(mqCorrect(q,mqAns[q.id])){ correct++; delete appWrong[q.id]; }
    else { appWrong[q.id]=true; }
  } else if(reflectUnans && mqHasAnswer(q)){
    // 미응답: 시간종료 전 지나친 문항(보고넘김)=틀림, 종료 후 미도달(시간부족)=애매
    const unseen = mqTimeUp && mqTimeUpIdx>=0 && i>mqTimeUpIdx;
    srRateK(mqCert, q.id, unseen?1:0, false);
    if(!unseen) appWrong[q.id]=true;   // 보고넘김은 오답노트 포함
  }});
  if(currentUser) saveUserData();
  const total=qs.length; const pct=total?Math.round(correct/total*100):0;
  if(mqDiag){ srSaveDiagnostic(mqCert,correct,total); clearDiagProgress(mqCert);
    if(mqLevelTest){ ltFinalize(mqCert, qs, mqAns); } }
  const _wasLevelTest=mqLevelTest; mqLevelTest=false;
  var _luChanges=[]; if(_wasLU){ _luChanges=_luAfterRound(qs, correct); }   // 레벨업: 레벨변동·기록·이어풀기정리
  // 결과 스냅샷 (오답보기·번호그리드·결과 재표시에 사용)
  mqResultQs=qs.slice(); mqResultAns=Object.assign({},mqAns);
  mqResultMeta={correct,answered,total,pct,diag:mqDiag,review:mqReview,mode:mqMode,sub:mqSub,set:mqSet,
    otc:mqOvertimeCount,ots:mqOverElapsed(),levelTest:_wasLevelTest,cert:mqCert,
    lu:_wasLU, luSubName:(_wasLU?_luLastSubName:''), luChanges:_luChanges, luFromHist:false, luCombo:(_wasLU?luRoundMaxCombo:0)};
  mqLevelUp=false;   // 채점화면에선 레벨업 풀이 상태 해제(버튼 분기는 meta.lu)
  var _wasTimeUp=mqTimeUp;
  mqStopTimer(); mqStopOverTimer(); mqScreen='result';   // 결과화면 전용 상태 — 진행 재저장·플러시 방지
  renderMqResultScreen();
  if(_wasLU){ setTimeout(function(){ _eloInfoPopups(mqResultQs, _wasTimeUp); }, 450); }
}
function renderMqResultScreen(){
  const M=mqResultMeta; if(!M){ return; }
  if(M.levelTest && !currentUser){ _ltRenderResultGate(M); return; }   // 게스트: 레벨테스트 결과는 로그인해야 공개
  const {correct,answered,total,pct,diag}=M;
  const em=pct>=80?'🏆':pct>=60?'💪':'📚';
  const modeLbl=diag?' · 레벨':M.review?' · 복습':M.lu?'':M.mode==='wrong'?' · 오답 다시풀기':'';
  const titleTxt=diag?'레벨 테스트':M.review?'오늘의 복습':M.lu?(M.luSubName||'레벨업'):(curQB()[M.sub].name+' · '+curQB()[M.sub].sets[M.set].label);
  // 레벨업 머리말: ⚡태그 + 레벨변동(+기록열람 시 날짜)
  var luHead='';
  if(M.lu){
    luHead='<div style="margin:2px 0 4px"><span style="display:inline-block;background:#E0ECFA;color:#185FA5;font-size:12px;font-weight:800;border-radius:8px;padding:2px 8px"><img class="cl-emoji-icon" src="icons/lightning.png?v=y2" alt="" aria-hidden="true" width="16" height="16" style="vertical-align:-3px"> 레벨업</span>'
      +((!M.luFromHist && M.luCombo>=2)?'<span class="lu-combo-recap">🔥 최고 콤보 '+M.luCombo+'</span>':'')+'</div>';
    if(M.luFromHist && M.ts){ var _d=new Date(M.ts); luHead+='<div style="font-size:12px;color:#94A3B8;margin-bottom:2px">'+(_d.getMonth()+1)+'/'+_d.getDate()+' '+('0'+_d.getHours()).slice(-2)+':'+('0'+_d.getMinutes()).slice(-2)+'</div>'; }
    var _lc=M.luChanges||[]; if(_lc.length){ var _lm=_lc.filter(function(c){return c.up;})[0]||_lc[0];
      if(!M.luFromHist){
        // 게이미피케이션: 레벨 변동 연출 스테이지(XP 바 + Lv 배지 + 컨페티)
        var _scol=_lm.up?'#1E7A45':'#94A3B8', _stitle=_lm.up?'레벨 업! 🎉':'레벨 조정 💪', _sdesc=_lm.up?'약했던 단원이 한 단계 올라갔어요.':'다지면 다시 올라가요.';
        luHead+='<div class="lu-stage'+(_lm.up?'':' down')+'" id="luStage">'
          +'<div class="lu-stage-ti">'+_stitle+'</div>'
          +'<div class="lu-stage-sub">'+mqEsc(_lm.subName||M.luSubName||'')+' · '+mqEsc(_lm.topic)+'</div>'
          +'<div class="lu-lvline"><span class="lu-lvb lu-lvb-from"><small>Lv</small><b>'+_lm.from+'</b></span><span class="lu-arrow">→</span><span class="lu-lvb lu-lvb-to'+(_lm.up?'':' down')+'" id="luLvTo"><small>Lv</small><b>'+_lm.to+'</b></span></div>'
          +'<div class="lu-xpwrap"><div class="lu-xp"><i id="luXp"></i></div></div>'
          +'<div class="lu-stage-desc">'+_sdesc+'</div>'
        +'</div>';
      } else {
        luHead+='<div style="font-size:14px;font-weight:800;color:'+(_lm.up?'#2E9B5E':'#946200')+';margin-bottom:4px">'+(_lm.up?'🎉 ':'💪 ')+mqEsc(_lm.topic)+' Lv'+_lm.from+' → Lv'+_lm.to+'</div>';
      }
      if(!M.luFromHist && _lc.length>=2){   // 이번 라운드에 레벨이 바뀐 단원 전부 표시(오름 ▲ / 내림 ▼)
        luHead+='<div style="margin:8px 0 2px"><div style="font-size:12px;font-weight:800;color:#8A7D6E;margin:0 2px 4px">📊 이번 라운드 단원 변동</div>'
          +_lc.map(function(c){ var col=c.up?'#1E7A45':'#946200', bg=c.up?'#E6F4EC':'#FBF0D8', ar=c.up?'▲':'▼';
            return '<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:'+bg+';border-radius:8px;margin-bottom:4px"><span style="font-weight:900;font-size:12px;color:'+col+'">'+ar+'</span><span style="flex:1;font-size:14px;font-weight:700;color:#3C3C3A">'+mqEsc(c.topic)+'</span><span style="font-size:12px;font-weight:800;color:'+col+'">Lv'+c.from+' → Lv'+c.to+'</span></div>';
          }).join('')+'</div>';
      }
    }
  }
  // 문항별 번호 그리드 (정답 초록 / 오답 빨강 / 미응답 회색)
  const grid=mqResultQs.map((q,i)=>{
    const a=mqResultAns[q.id]; let cls='gx-none';
    if(a!==undefined) cls=isCorr(q.ans,a)?'gx-ok':'gx-bad';
    return '<button class="gx '+cls+'" onclick="mqOpenReview(\'all\','+i+')">'+(i+1)+'</button>';
  }).join('');
  const wrongN=mqResultQs.filter(q=>mqResultAns[q.id]!==undefined && !isCorr(q.ans,mqResultAns[q.id])).length;
  const unansN=mqResultQs.filter(q=>mqResultAns[q.id]===undefined).length;
  const gridHTML=
    '<div class="gx-wrap"><div class="gx-ti">문항별 결과 <span>번호를 누르면 해설</span></div>'+
    '<div class="gx-grid'+(M.lu?' gx-grid-lu':'')+'">'+grid+'</div>'+
    '<div class="gx-leg"><span><i class="gx-d gx-ok"></i>정답</span><span><i class="gx-d gx-bad"></i>오답</span><span><i class="gx-d gx-none"></i>미응답</span></div></div>';
  let btns;
  if(M.lu && M.luFromHist){
    btns=(wrongN>0?'<button onclick="mqOpenReview(\'wrong\',0)">❌ 오답 '+wrongN+'</button>':'')+
         (unansN>0?'<button onclick="mqOpenReview(\'unans\',0)">⬜ 미응답 '+unansN+'</button>':'')+
         '<button class="ghost" onclick="luHistGo()">‹ 전체 결과</button>';
  } else if(M.lu){
    btns=(answered<total?'<button onclick="luResumeRound()">▶ 이어풀기</button>':'')+
         (wrongN>0?'<button onclick="mqOpenReview(\'wrong\',0)">❌ 오답 '+wrongN+'</button>':'')+
         (unansN>0?'<button onclick="luResumeUnans()">⬜ 미응답 '+unansN+'</button>':'')+
         '<button onclick="luRetryRound()">🔄 다시풀기</button>'+
         '<button onclick="luContinue()">계속 풀기</button>'+
         '<button class="ghost" onclick="luHistGo()">📊 전체 레벨업 결과</button>';
  } else btns=diag
    ? ((wrongN>0?'<button onclick="mqOpenReview(\'wrong\',0)">❌ 오답 '+wrongN+'</button>':'')+(unansN>0?'<button onclick="mqOpenReview(\'unans\',0)">⬜ 미응답 '+unansN+'</button>':'')+'<button onclick="mqBackHome()">📊 실력 분석</button>')
    : ((answered<total?'<button onclick="mqContinue()">▶ 이어풀기</button>':'')+
       (wrongN>0?'<button onclick="mqOpenReview(\'wrong\',0)">❌ 오답 '+wrongN+'</button>':'')+
       (unansN>0?'<button onclick="mqContinueUnans()">⬜ 미응답 '+unansN+'</button>':'')+
       '<button onclick="mqRetry()">🔄 다시풀기</button><button class="ghost" onclick="mqBackHome()">과목 선택</button>');
  var _navLbl=M.lu?'레벨업 결과':diag?'레벨 테스트 결과':M.review?'복습 결과':((curQB()&&curQB()[M.sub]&&curQB()[M.sub].name)?(curQB()[M.sub].name+' 결과'):'결과');
  var _navHead='<div class="mcq-exam-title"><button class="exam-home-back" onclick="clHandleBack()" aria-label="뒤로">'+BACK_ARROW+'</button>'+mqEsc(_navLbl)+'</div>';
  if(typeof mqCptClose==='function') mqCptClose();
  var _wideR=(typeof _mqWide==='function') && _mqWide();   // [2026-11-23] 넓은 화면: 왼쪽 점수·막대 · 오른쪽 틀린 문항(폰은 아래 그대로)
  var _resHTML=
    '<div class="mcq-result"><div class="em">'+em+'</div>'+
    luHead+
    '<div class="rt">'+titleTxt+modeLbl+'</div>'+
    '<div class="rs">총 '+total+'문항 중 '+answered+'문항 응답'+(diag?' · 레벨 점수 '+pct+'점':'')+'</div>'+
    ((M.otc>0||M.ots>0)?'<div class="rs" style="color:#C2410C">⏱ 시간종료 후 '+M.otc+'문항 · 추가 +'+mqFmt(M.ots)+' <span style="font-size:12px;color:#A89C8E">(예상점수 미반영)</span></div>':'')+
    '<div class="sc"><div><div class="v ok">'+correct+'</div><div class="l">정답</div></div>'+
    '<div><div class="v bad">'+(answered-correct)+'</div><div class="l">오답</div></div>'+
    '<div><div class="v none">'+(total-answered)+'</div><div class="l">미응답</div></div>'+
    '<div><div class="v">'+pct+'%</div><div class="l">정답률</div></div></div>'+
    gridHTML+
    (M.levelTest?_ltResultHTML(M):'')+
    '<div class="rbtns">'+btns+'</div></div>';
  document.getElementById('mcqRoot').innerHTML=_navHead+(_wideR
    ? '<div class="mq-rsplit"><div class="mq-rmain">'+_resHTML+_mqResultBarsHTML(M)+'</div>'+_mqWrongListHTML()+'</div>'
    : _resHTML);
  if(M.lu && !M.luFromHist){ _luResultFx(M); }
  window.scrollTo(0,0);
}
/* [2026-11-23] 넓은 화면 결과 — 왼쪽 과목(한 과목이면 단원)별 정답률 막대, 오른쪽 틀린 문항 목록(누르면 그 자리에서 해설). 폰은 안 그린다. */
function _mqResultBarsHTML(M){
  try{
    var cert=M.cert||mqCert, subs={}, by={}, order=[], tnm={};
    mqResultQs.forEach(function(q){ subs[q._subj||M.sub||'']=1; });
    var multi=Object.keys(subs).length>1;
    mqResultQs.forEach(function(q){
      var sc=q._subj||M.sub, key, nm;
      if(multi){ key=sc; try{ nm=(qbOf(cert)[sc]||{}).name||sc; }catch(_){ nm=sc; } }
      else {
        var info=(typeof adLookup==='function') && adLookup(cert, sc, q.id); if(!info || !info.topic) return;
        if(!tnm[sc]) tnm[sc]=(typeof topicNameMap==='function' && topicNameMap(cert, sc)) || {};
        key=info.topic; nm=(tnm[sc][key]||{}).name||key;
      }
      if(!by[key]){ by[key]={nm:nm, n:0, ok:0}; order.push(key); }
      by[key].n++; var a=mqResultAns[q.id]; if(a!==undefined && isCorr(q.ans,a)) by[key].ok++;
    });
    if(order.length<2) return '';
    var low=null;
    var rows=order.map(function(k){ var g=by[k], p=Math.round(g.ok/g.n*100), col=p>=80?'#2E9B5E':p>=70?'#E0A52E':'#E24B4A';
      if(!low || p<low.p) low={nm:g.nm, p:p};
      return '<div class="mq-rb"><span class="mq-rb-n" title="'+mqEsc(g.nm)+'">'+mqEsc(g.nm)+'</span><span class="mq-rb-t"><i style="width:'+Math.max(p,2)+'%;background:'+col+'"></i></span><span class="mq-rb-v">'+g.ok+'/'+g.n+'</span></div>';
    }).join('');
    return '<div class="mq-rbars"><div class="gx-ti">'+(multi?'과목별':'단원별')+' 정답률 <span>이번 '+mqResultQs.length+'문항 기준</span></div>'+rows+
      (low && low.p<80 ? '<div class="mq-rb-tip">⚠️ '+mqEsc(low.nm)+' 집중 학습이 필요해요('+low.p+'%)</div>' : '')+'</div>';
  }catch(e){ return ''; }
}
function _mqWrongListHTML(){
  var items=[]; mqResultQs.forEach(function(q,i){ var a=mqResultAns[q.id]; if(a!==undefined && !isCorr(q.ans,a)) items.push(i); });
  var head='<div class="gx-ti">틀린 문항 <span>'+(items.length?items.length+'개 · 누르면 해설이 펼쳐져요':'')+'</span></div>';
  if(!items.length) return '<section class="mq-rside" aria-label="틀린 문항">'+head+'<div class="mq-rx-empty">틀린 문항이 없어요. 안 푼 문항은 왼쪽 번호를 눌러 볼 수 있어요.</div></section>';
  return '<section class="mq-rside" aria-label="틀린 문항">'+head+items.map(function(i){
    var q=mqResultQs[i], a=mqResultAns[q.id];
    var t=String(q.q||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); if(t.length>80) t=t.slice(0,80)+'…';
    return '<div class="mq-rx" data-i="'+i+'"><button type="button" class="mq-rx-hd" aria-expanded="false" onclick="mqRxToggle('+i+')">'+
      '<span class="mq-rx-n">'+(i+1)+'</span><span class="mq-rx-q">'+mqEsc(t)+'</span>'+
      '<span class="mq-rx-a">내 답 '+(Array.isArray(a)?a.join(', '):a)+'번 · 정답 '+ansLabel(q.ans)+'번</span></button><div class="mq-rx-bd" hidden></div></div>';
  }).join('')+'</section>';
}
function mqRxToggle(i){
  var box=document.querySelector('.mq-rx[data-i="'+i+'"]'); if(!box) return;
  var hd=box.querySelector('.mq-rx-hd'), bd=box.querySelector('.mq-rx-bd'), q=mqResultQs[i];
  if(!bd.hidden){ bd.hidden=true; hd.setAttribute('aria-expanded','false'); return; }
  if(!bd.firstChild && q){
    var ex=_mqExpNode(q); if(ex) bd.appendChild(ex); else bd.innerHTML='<div class="mq-rx-empty">해설을 불러오지 못했어요. 아래 단추로 문제와 같이 봐 주세요.</div>';
    var go=document.createElement('button'); go.type='button'; go.className='mq-rx-go'; go.textContent='문제와 같이 보기 ›';
    go.onclick=function(){ mqOpenReview('all', i); }; bd.appendChild(go);
    setTimeout(function(){ if(bd.hidden || !bd.isConnected) return; var old=bd.querySelector('.exp'), n=_mqExpNode(q); if(old && n && n.innerHTML.length!==old.innerHTML.length) old.replaceWith(n); }, 1500);   // 개념·표가 늦게 받아지면 한 번 다시
  }
  bd.hidden=false; hd.setAttribute('aria-expanded','true');
}
// 게이미피케이션: 결과화면 레벨업 연출(XP 바 채움 → Lv 배지 팝 → 컨페티). Safari/저사양 배려: reduced-motion 즉시표시
function _luReduceMotion(){ try{ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } }
function _luResultFx(M){
  try{
    var _lc=(M.luChanges||[]); if(!_lc.length) return;
    var up=(_lc.filter(function(c){return c.up;})[0]||_lc[0]).up;
    var xp=document.getElementById('luXp'), lvTo=document.getElementById('luLvTo'), stage=document.getElementById('luStage');
    if(_luReduceMotion()){   // 모션 최소화: 애니 없이 최종 상태만(컨페티·진동 생략)
      if(xp){ xp.style.transition='none'; xp.style.width=up?'100%':'14%'; }
      if(lvTo){ lvTo.style.transition='none'; lvTo.classList.add('show'); }
      return;
    }
    if(xp){ xp.style.width='28%'; setTimeout(function(){ xp.style.width=up?'100%':'14%'; },140); }
    setTimeout(function(){ if(lvTo) lvTo.classList.add('show'); if(up && stage){ _luConfetti(stage); try{ navigator.vibrate&&navigator.vibrate([20,40,20]); }catch(_){} } else { try{ navigator.vibrate&&navigator.vibrate(15); }catch(_){} } }, 1150);
  }catch(e){}
}
function _luConfetti(host){
  try{
    if(_luReduceMotion()) return;
    var n=(typeof window!=='undefined' && window.innerWidth && window.innerWidth<=480)?12:16;   // 모바일 축소(Safari/저사양 배려)
    var cols=['#FBBF24','#34D399','#60A5FA','#F472B6','#FB923C'];
    for(var i=0;i<n;i++){ (function(k){
      var c=document.createElement('span'); c.className='lu-cfti';
      c.style.left=(Math.random()*100)+'%'; c.style.background=cols[k%cols.length]; c.style.animationDelay=(Math.random()*0.3)+'s';
      host.appendChild(c);
      requestAnimationFrame(function(){ c.classList.add('go'); });
      setTimeout(function(){ if(c.parentNode) c.parentNode.removeChild(c); }, 1700);
    })(i); }
  }catch(e){}
}
// 결과 검토(전체/오답만) — 단일 문항 카드 재활용, 별도 리뷰 리스트 사용
function mqOpenReview(mode,idx){
  mqStopTimer(); mqStopOverTimer();
  let list;
  if(mode==='wrong') list = mqResultQs.filter(q=>mqResultAns[q.id]!==undefined && !isCorr(q.ans,mqResultAns[q.id]));
  else if(mode==='unans') list = mqResultQs.filter(q=>mqResultAns[q.id]===undefined);
  else list = mqResultQs.slice();
  if(!list.length){ alert(mode==='unans'?'모든 문제를 풀었어요!':'모두 맞혔어요!'); return; }
  mqReviewList=list; mqReviewMode=mode; mqInReview=true;
  mqAns=Object.assign({},mqResultAns);
  mqShow={}; list.forEach(q=>{ mqShow[q.id]=true; });   // 정답·해설 항상 펼침
  mqIdx=Math.min(idx||0, list.length-1);
  mqScreen='exam'; renderMCQ(); window.scrollTo(0,0);
}
function mqBackToResult(){ if(_luReviewReturn){ var t=_luReviewReturn; _luReviewReturn=null; mqInReview=false; mqScreen=t; renderMCQ(); window.scrollTo(0,0); return; } mqInReview=false; mqScreen='result'; renderMqResultScreen(); }
function mqContinue(){ mqInReview=false; mqTimeUp=true; mqScreen='exam'; renderMCQ(); window.scrollTo(0,0); mqStartOverTimer(); }
function mqContinueUnans(){   // 미응답 → 첫 미응답 문항부터 이어풀기(입력 가능)
  mqInReview=false;
  var qs=(mqList&&mqList.length)?mqList:mqResultQs;
  if(qs&&qs.length){ for(var i=0;i<qs.length;i++){ if(mqAns[qs[i].id]===undefined){ mqIdx=i; break; } } }
  mqTimeUp=true; mqScreen='exam'; renderMCQ(); window.scrollTo(0,0); mqStartOverTimer();
}
function mqRetry(){
  mqInReview=false;
  if(mqReview){ startMcqReview(); return; }
  mqClearProgress(mqSub,mqSet);
  const all=curQB()[mqSub].sets[mqSet].questions;
  mqOXClearList(all);   // 다시 풀기 → O/X 해제(동기화 부활 방지 포함)
  if(mqMode==='wrong') mqList=all.filter(q=>appWrong[q.id]);
  else mqList=all;
  if(!mqList.length){ alert('다시 풀 문제가 없어요.'); mqBackHome(); return; }
  mqAns={}; mqShow={}; mqIdx=0; mqTimeLeft=_sessionSecs(mqList, mqCert); mqScreen='exam'; renderMCQ(); mqStartTimer(); window.scrollTo(0,0);
}

/* ===== 통합 플랫폼 라우팅: 시험 선택 / 전환 / 마지막 시험 기억 ===== */
let activeCert = null;
function getLastCert(){ try{ return localStorage.getItem('certlab_lastCert'); }catch(e){ return null; } }
function setLastCert(id){ try{ localStorage.setItem('certlab_lastCert', id); }catch(e){} }
/* [2026-09-01] 서버에 남아 있는 「마지막으로 보던 시험」은 _srvLastCert 에 담긴다.
 * 위 둘(localStorage)은 이 브라우저 안에서만 산다 — 폰을 바꾸면 없다.
 * ⚠ 선언은 index-1-auth.js 에 있다. 이 파일이 auth 보다 **뒤에** 실려서,
 *   여기에 var 로 두면 auth 가 담아 둔 값을 null 로 덮어쓸 자리가 생긴다. */
function showHome(){ if(typeof ttsStop==='function')ttsStop();
  var _wasCertHome=(typeof activeCert!=='undefined')&&!!activeCert;   // [2026-07-20] 딥링크 부팅 시 해시 보존: 시험에 들어와 있다가 나갈 때만 해시 제거(부팅 showHome이 #appraiser 등 딥링크를 지우는 회귀 방지)
  // 객관식 시험 풀던 중 홈으로 나가도 오답노트·진행상황 반영 (검토·복습·진단 제외)
  if(typeof mqScreen!=='undefined' && mqScreen==='exam' && !mqInReview && !mqReview && !mqDiag){
    if(typeof mqFlushAnsweredToWrong==='function') mqFlushAnsweredToWrong();
    if(typeof mqSaveProgress==='function') mqSaveProgress();
  }
  mqInReview=false; mqConcept=false;
  activeCert = null;
  if(typeof updateEventBadge==='function') updateEventBadge();
  if(typeof mqStopTimer==='function') mqStopTimer();
  if(typeof mqStopOverTimer==='function') mqStopOverTimer();
  document.getElementById('homeView').classList.remove('hidden');
  var _hd=document.querySelector('.header'); if(_hd) _hd.classList.remove('hidden');
  var _ft=document.querySelector('.footer'); if(_ft) _ft.classList.remove('hidden');
  var _cmv=document.getElementById('communityView'); if(_cmv) _cmv.classList.add('hidden');
  var _mpv=document.getElementById('myPageView'); if(_mpv) _mpv.classList.add('hidden');
  document.getElementById('bodybuildingView').classList.add('hidden');
  document.getElementById('mcqView').classList.add('hidden');
  document.getElementById('certSwitch').classList.add('hidden');
  document.getElementById('modePill').style.display = 'none';
  mqScreen='home';
  // [2026-07-20] 홈으로 나가면 시험 해시 제거. 단, 커뮤니티/계정삭제 라우트는 유지.
  try{ var _h=location.hash||''; if(_wasCertHome && _h && _h.indexOf('#post/')!==0 && _h!=='#account-delete'){ history.replaceState(null, '', location.pathname+location.search); } }catch(_){}
  if(typeof cmLoadNoticeBar==='function') cmLoadNoticeBar();
  if(typeof reorderCertCards==='function') reorderCertCards();                              // 홈 볼 때마다 현재 시험일로 재정렬
  if(typeof _examDateMs!=='undefined' && _examDateMs==null && typeof loadExamSchedules==='function') loadExamSchedules();   // 아직 못 읽었으면 로드
  setTimeout(function(){ if(typeof reorderCertCards==='function') reorderCertCards(); }, 2500);   // 모바일 느린 렌더 대비 늦은 재정렬
  syncPlanMirror(); updateAuthBar();
}
/* [2026-11-16] 주소(?cert= ?lt= ?card=&cert= ?q=)로 온 시험 id 는 실제 시험 목록에 있을 때만 받는다.
 * 모르는 글자가 시험 이름 자리 HTML 에 그대로 들어가 링크 하나로 남의 스크립트가 돌 수 있었다(보안 점검 2차 1번).
 * 아는 id 는 기다리지 않고 바로 통과한다(동기로 부르는 곳의 흐름 그대로). 모르면 시험 목록을 한 번 받아 다시 보고, 그래도 없으면 홈으로. */
function _isKnownCert(id){
  if(typeof id!=='string' || !id) return false;
  if(typeof ALL_CERTS!=='undefined' && ALL_CERTS.indexOf(id)!==-1) return true;
  try{ return !!(MANIFEST && (MANIFEST.exams||[]).some(function(e){ return e && e.id===id; })); }catch(_){ return false; }
}
async function _certOk(id){
  if(_isKnownCert(id)) return true;
  try{ if(typeof loadManifest==='function') await loadManifest(); }catch(_){}
  return _isKnownCert(id);
}
function _badCertHome(){
  try{ history.replaceState(null, '', location.pathname); }catch(_){}
  try{ if(typeof showHome==='function') showHome(); }catch(_){}
}
async function enterCert(id, noGate, noWait){
  if(!_isKnownCert(id) && !(await _certOk(id))){ _badCertHome(); return; }
  // 객관식 시험 풀던 중 다른 시험으로 전환 시에도 오답노트·진행상황 반영
  if(typeof mqScreen!=='undefined' && mqScreen==='exam' && !mqInReview && !mqReview && !mqDiag){
    if(typeof mqFlushAnsweredToWrong==='function') mqFlushAnsweredToWrong();
    if(typeof mqSaveProgress==='function') mqSaveProgress();
  }
  mqInReview=false; mqConcept=false;
  activeCert = id;
  if(typeof updateEventBadge==='function') updateEventBadge();
  if(typeof mqStopTimer==='function') mqStopTimer();
  if(typeof mqStopOverTimer==='function') mqStopOverTimer();
  setLastCert(id);
  /* [2026-09-01] 서버에도 남긴다. 다음에 다른 기기로 와도 이 시험으로 바로 들어간다.
   * 바뀔 때만 쓴다 — 시험을 옮길 때만 한 번이라 읽기·쓰기 값이 늘지 않는다. */
  try{
    if(currentUser && db && id && _srvLastCert !== id){
      _srvLastCert = id;
      db.collection('users').doc(currentUser.uid).update({ lastCert: id }).catch(function(){});
    }
  }catch(_){}
  // [2026-07-20] 주소창에 현재 시험 해시 유지 (광고·공유용). 특수 라우트(#post/#account-delete)는 건드리지 않음.
  // [2026-08-05] 단, 문항 딥링크(#q/{cert}/{qid})로 들어온 경우는 덮어쓰지 않는다.
  //   딥링크는 goToCard → enterCert 순으로 도는데, 여기서 해시를 '#'+cert 로 갈아치우면
  //   문항이 뜨기도 전에 주소에서 문항 정보가 사라져 새로고침·재클릭 때 홈으로 떨어졌다.
  //   같은 시험의 #q/ 해시일 때만 남긴다(다른 시험으로 전환하는 경우는 종전대로 갈아끼움).
  try{
    if(id){
      var _ch=location.hash||'';
      var _keepQ=/^#q\//.test(_ch) && _ch.split('/')[1]===id;
      if(!_keepQ) history.replaceState(null, '', location.pathname+location.search+'#'+id);
    }
  }catch(_){}
  document.getElementById('homeView').classList.add('hidden');
  var _hd2=document.querySelector('.header'); if(_hd2) _hd2.classList.add('hidden');
  document.getElementById('certSwitch').classList.remove('hidden');
  try{ if(typeof clTourFor==='function' && !_linkOpen()) clTourFor(id); }catch(_){}   // 처음 쓰는 사람에게 버튼 말풍선 안내(tour.js · 기기당 한 번)
  // 뷰 전환 먼저(사용자가 로딩을 보게)
  if(id === 'bodybuilding'){
    document.getElementById('bodybuildingView').classList.remove('hidden');
    document.getElementById('mcqView').classList.add('hidden');
    document.getElementById('certSwitchName').textContent = '스포츠지도사 실기·구술';
    document.getElementById('modePill').style.display = '';
  } else if(_isSubjCert(id)){
    // [2026-07-15] 주관식도 객관식과 동일 화면(mcqView)에서 과목→회차 아코디언 공유. 상세만 subjective.js.
    document.getElementById('mcqView').classList.remove('hidden');
    document.getElementById('bodybuildingView').classList.add('hidden');
    document.getElementById('subjectiveView').classList.add('hidden');
    document.getElementById('certSwitchName').textContent = certLabel(id);
    document.getElementById('modePill').style.display = 'none';
    mqCert = id;
  } else if(isMcqCert(id)){
    document.getElementById('mcqView').classList.remove('hidden');
    document.getElementById('bodybuildingView').classList.add('hidden');
    document.getElementById('certSwitchName').textContent = certLabel(id);
    document.getElementById('modePill').style.display = 'none';
    mqCert = id;
  }
  // (2026-07-02) 게스트 후킹 전체화면 강제 제거 — 시험 탭하면 바로 기출/과목 화면(레벨테스트는 대시보드 내 "무료 레벨테스트" 버튼으로). 무료 10문제 한도는 canAccess로 유지.
  // lazy 로드: 이 시험 데이터가 아직 없으면 로딩 표시 후 받음(캐시 있으면 거의 즉시)
  /* [2026-10-29] 레벨업 링크는 문항 하나만 보면 되니 시험 전체 회차를 기다리지 않는다(noWait) — 느린 망 15.7초(크리스 폰 「안 열려」 두 번). 회차는 뒤에서 받는다 */
  if(!loadedExams[id] && noWait && id!=='bodybuilding'){ try{ await loadManifest(); }catch(_){} }   // 시험 목록(과목 코드)만 받고 간다 — 회차는 홈으로 갈 때 받는다(같이 받으면 느린 망을 나눠 써 더 늦었다)
  else if(!loadedExams[id]){
    var _tgt = (id==='bodybuilding') ? document.getElementById('cardArea') : document.getElementById('mcqRoot');
    if(_tgt) _tgt.innerHTML=(id==='bodybuilding'?'':'<div style="display:flex;align-items:center;gap:10px;max-width:440px;margin:0 auto 10px;padding:2px"><button class="ui-back" onclick="goHome()" aria-label="홈">'+BACK_ARROW+'</button><span style="font-size:16px;font-weight:800;color:#1F2937">'+cmEsc(certLabel(id))+'</span></div>')+'<div class="loading" style="padding:48px 16px;text-align:center;color:#0C447C;font-weight:600">문제 불러오는 중…</div>';
    try{ await loadExam(id); }
    catch(e){ if(_tgt) _tgt.innerHTML='<div style="padding:48px 16px;text-align:center;color:#E24B4A">불러오기 실패. 새로고침해 주세요.</div>'; console.error('loadExam 실패',e); return; }
    if(id==='bodybuilding'){ cards=[...D]; filtered=[...cards]; current=0; }
  }
  // 렌더
  if(id === 'bodybuilding'){
    if(typeof shuffleCards==='function' && cards.length){ shuffleCards(); current=0; isFlipped=false; learnOpen=false; }   // 진입 시 매번 새 순서
    refresh();
  } else if(isMcqCert(id) || _isSubjCert(id)){
    if(_isSubjCert(id)){ try{ _subjBuildQB(id); }catch(e){ console.error('subj qb',e); } subjRun=null; }
    mqScreen = 'home'; mqOpen = {}; mqList = null; renderMCQ();
    // (2026-07-02) 게스트 진입 시 _ltGuestGate 후킹/게이트로 콘텐츠 덮던 것 제거 — 시험 탭하면 기출/과목 대시보드 유지(레벨테스트는 대시보드 내 CTA로). 레벨테스트 결과 로그인 게이트는 LT 완료 시(renderMqResultScreen 5298)에만.
  }
  syncPlanMirror(); updateAuthBar();
  // 만료된 시험 진입 시 결제 안내
  if(currentUser && userEnt[id] && userEnt[id].plan === 'EXPIRED'){ setTimeout(()=>showPlanPopup(), 600); }
  window.scrollTo(0,0);
}
function goHome(){ if(typeof _cmReturn!=='undefined') _cmReturn=null; showHome(); }
// 딥링크: 특정 생체 카드로 바로 이동 (?card=EP_72)
/* [2026-12-23] 레벨업 문서를 REST 로 한 번만 받아 30초 나눠 쓴다 — 링크 열기(openQ)가 레벨업인지 먼저 알아보고, goToCard 가 같은 응답을 다시 쓴다 */
window._lvGet=function(id){ var c=window._lvJ||(window._lvJ={}); if(!c[id]){ c[id]=fetch('https://firestore.googleapis.com/v1/projects/'+firebase.app().options.projectId+'/databases/(default)/documents/adaptive/'+encodeURIComponent(id)+'?key='+firebase.app().options.apiKey).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }); setTimeout(function(){ delete c[id]; },30000); } return c[id]; };
/* [2026-12-30] 링크로 연 문항은 문제 → 해설 → 개념 차례로 받고, 나머지(다른 과목·다른 회차·출제분석)는 그 뒤에 받는다 — 폰 LTE 에서 한꺼번에 받느라 문항도 개념도 늦었다(크리스 「엄청 느리게 열린다」 「개념 뜨는 것도 좀 느리거든」). 12초가 지나면 기다리지 않는다 */
function _linkOpen(){ return /[?&]q=/.test(location.search||'') || (location.hash||'').indexOf('#q/')===0; }
function _afterConcepts(q, fn){
  var done=false, go=function(){ if(done) return; done=true; try{ fn(); }catch(_){} };
  setTimeout(go,12000);
  try{ Promise.resolve(typeof _mastersFor==='function'?_mastersFor(q,false):null).then(go,go); }catch(_){ go(); }
}
/* 문항 id 와 과목 코드가 맞는 정도 — ohs3_lv_… ↔ s3 · publiclaw23_3 ↔ re2_public. 받는 차례를 정하는 데만 쓴다(틀려도 다음 과목에서 찾는다) */
function _subRank(qid, sub){
  var id=String(qid), h=id.split('_')[0], t=String(sub).replace(/_/g,''), tail=String(sub).split('_').pop();
  return t===h?3:(h.slice(-t.length)===t||id.replace(/_/g,'').indexOf(t)===0)?2:(id.indexOf('_'+sub+'_')>=0||(tail.length>=3&&h.indexOf(tail)===0))?1:0;
}
async function goToCard(qid, certHint){
  if(!qid) return;
  if(certHint && !_isKnownCert(certHint) && !(await _certOk(certHint))){ _badCertHome(); return; }   // [2026-11-16] 모르는 시험 id 는 홈으로(위 _isKnownCert)
  // 객관식 문항이면 해당 시험·과목·세트·문항으로 이동(진행상황 보존)
  var cs=(typeof MCQ_QID2CS!=='undefined')?MCQ_QID2CS[qid]:null;
  // 맵에 없고 cert 힌트가 MCQ 시험이면, 그 시험을 로드(lazy)한 뒤 다시 찾기
  if(!cs && certHint && typeof isMcqCert==='function' && isMcqCert(certHint)){
    try{ await enterCert(certHint, true); }catch(_){}
    cs=(typeof MCQ_QID2CS!=='undefined')?MCQ_QID2CS[qid]:null;
  }
  if(cs){
    try{ await enterCert(cs.cert, true); }catch(_){}   // mqCert 세팅 + mcqView 표시 + 콘텐츠 로드
    try{
      var qb=qbOf(cs.cert), subObj=qb&&qb[cs.sub];
      if(subObj&&subObj.sets){
        for(var si=0;si<subObj.sets.length;si++){
          var qi=subObj.sets[si].questions.findIndex(function(q){return q&&q.id===qid;});
          if(qi!==-1){ resumeMcqExam(cs.sub,si); mqIdx=qi; mqShow={}; renderMCQ(); window.scrollTo(0,0); return; }
        }
      }
    }catch(_){}
    return;   // 시험엔 진입했으나 문항 못 찾음 — 생체로 떨어뜨리지 않음
  }
  // ★ 레벨업(변형) 문항 딥링크: 변형 풀(variantPool)을 로드해 찾고, 단독 리뷰로 띄움(검수용)
  // isMcqCert 게이트 제거 — sport2 등 manifest 등록 시험이 아직 MCQ로 인식 안 돼도 진입 후 조회하도록.
  if(certHint && certHint!=='bodybuilding'){
    try{ await enterCert(certHint, true, /_lv_/.test(String(qid))); }catch(_){}
    try{
      var _qb=null; try{ _qb=(typeof MCQ_EXAMS!=='undefined' && MCQ_EXAMS[certHint])?MCQ_EXAMS[certHint].qb:null; }catch(_){}
      var _subs=_qb?Object.keys(_qb):[];
      if(!_subs.length){ try{ var _mex=(typeof MANIFEST!=='undefined'&&MANIFEST&&(MANIFEST.exams||[]).find(function(e){return e&&e.id===certHint;})); _subs=((_mex&&_mex.subjects)||[]).map(function(s){return s&&s.code;}).filter(Boolean); }catch(_){} }
      try{ console.info('[레벨업 딥링크] 진입 cert='+certHint+' subs='+JSON.stringify(_subs)+' isMcq='+((typeof isMcqCert==='function')?isMcqCert(certHint):'?')); }catch(_){}
      /* [2026-10-17] 전 과목 레벨업 자료를 다 받은 뒤에 찾느라 5초가 들었다 — 문항은 아래서 Firestore 로 바로 읽으므로 자료는 뒤에서 받고,
         캐시 길(직독 실패)에서만 기다린다. 과목도 id 앞머리(hm2mgmt ↔ hm2_mgmt)가 맞는 것부터 읽는다. */
      /* 재어 보니 같은 문서를 SDK 로 두 번째 읽으면 4.3초(처음은 0.2초) — 자료 받기가 먼저 읽으면 문항 찾기가 늘 느린 쪽에 걸린다. 그래서 문항을 먼저 읽고 자료는 그 뒤에 받는다. */
      var _adAll=null;
      function _adStart(){ if(_adAll||typeof loadAdaptiveSubject!=='function') return _adAll; try{ _adAll=Promise.all(_subs.map(function(code){ return loadAdaptiveSubject(certHint, code).catch(function(){return null;}); })); }catch(_){} return _adAll; }
      try{ _subs=_subs.slice().sort(function(x,y){ return _subRank(qid,y)-_subRank(qid,x); }); }catch(_){}
      // variantPool 전 과목에서 문항 찾기
      var _found=null, _foundSub=null, _poolInfo=[];
      // [2026-08-05] 딥링크는 '검수·공유용'이라 항상 최신을 보여 준다.
      //   레벨업 문항은 localStorage 의 ad:{cert}:{sub}:variantq 에 6시간 캐시되는데,
      //   내용을 고친 직후 이 링크로 확인하면 옛 문항이 떠서 "안 고쳐졌다"는 오해가 반복됐다.
      //   딥링크는 드물게 열리므로 Firestore 를 먼저 읽고, 실패하면 아래 캐시 경로로 내려간다.
      if(typeof db!=='undefined' && db){
        for(var pf=0; pf<_subs.length && !_found; pf++){
          try{
            /* SDK 로 같은 문서를 두 번째 읽으면 4~5초 — 시험에 들어갈 때 이미 한 번 읽는다. 링크는 REST 로 바로 받는다(0.2초), 안 되면 SDK. */
            var _raw=null;
            try{ var _rj=await window._lvGet(certHint+'__'+_subs[pf]+'__variantq');
              if(_rj){ var _fv=function(v){ if(!v) return null; if('stringValue' in v) return v.stringValue; if('integerValue' in v) return Number(v.integerValue); if('doubleValue' in v) return v.doubleValue; if('booleanValue' in v) return v.booleanValue; if('nullValue' in v) return null; if('timestampValue' in v) return v.timestampValue;
                  if('arrayValue' in v) return ((v.arrayValue&&v.arrayValue.values)||[]).map(_fv); if('mapValue' in v){ var o={}, fs=(v.mapValue&&v.mapValue.fields)||{}; for(var k in fs) o[k]=_fv(fs[k]); return o; } return null; };
                _raw=_fv({mapValue:{fields:_rj.fields||{}}}); } }catch(_){ _raw=null; }
            var _ps=_raw?{exists:true,data:function(){ return _raw; }}:await db.collection('adaptive').doc(certHint+'__'+_subs[pf]+'__variantq').get();
            if(_ps && _ps.exists){
              var _pd=(typeof _adParse==='function')?_adParse(_ps.data()):(_ps.data());
               if(typeof adVariantqJoin==='function') _pd=await adVariantqJoin(certHint+'__'+_subs[pf]+'__variantq',_pd,async function(sid){
                 try{ var rr=await fetch('https://firestore.googleapis.com/v1/projects/'+firebase.app().options.projectId+'/databases/(default)/documents/adaptive/'+encodeURIComponent(sid)+'?key='+firebase.app().options.apiKey);
                   if(rr.ok){ var rj=await rr.json(); return _fv({mapValue:{fields:rj.fields||{}}}); } }catch(_){}
                 var sd=await db.collection('adaptive').doc(sid).get(); if(!sd.exists) throw new Error('레벨업 조각 없음: '+sid); return sd.data();
               });
              var _pq=((_pd&&_pd.questions)||[]).find(function(q){ return q && q.id===qid; });
              if(_pq){
                _found=_pq; _foundSub=_subs[pf];
                try{ if(typeof AD_DATA!=='undefined' && AD_DATA[certHint+'|'+_subs[pf]]) AD_DATA[certHint+'|'+_subs[pf]].variantPool=(_pd.questions||[]); }catch(_){}
                try{ console.info('[레벨업 딥링크] 최신본 직독 qid='+qid+' sub='+_subs[pf]); }catch(_){}
              }
            }
          }catch(_){}
        }
      }
      if(!_found){ try{ await _adStart(); }catch(_){} }
      if(!_found && typeof AD_DATA!=='undefined'){
        for(var vi=0; vi<_subs.length; vi++){
          var _b=AD_DATA[certHint+'|'+_subs[vi]];
          var _plen=(_b&&Array.isArray(_b.variantPool))?_b.variantPool.length:'(pool없음)';
          var _ids=(_b&&Array.isArray(_b.variantPool))?_b.variantPool.slice(0,3).map(function(q){return q&&q.id;}).join(','):'';
          _poolInfo.push(_subs[vi]+':'+_plen+(_ids?('['+_ids+'…]'):''));
          if(_b && Array.isArray(_b.variantPool)){
            var _hit=_b.variantPool.find(function(q){ return q && q.id===qid; });
            if(_hit){ _found=_hit; _foundSub=_subs[vi]; break; }
          }
        }
      } else { _poolInfo.push('AD_DATA 자체가 undefined'); }
      // ★ 폴백: 캐시된 variantPool에 없으면 Firestore에서 최신 variantq를 직접 읽어 재탐색(6h 캐시·부분로드 우회)
      if(!_found && typeof db!=='undefined' && db){
        for(var fi=0; fi<_subs.length; fi++){
          try{
            var _sc=_subs[fi];
            var _snap=await db.collection('adaptive').doc(certHint+'__'+_sc+'__variantq').get();
            if(_snap && _snap.exists){
              var _dd=(typeof _adParse==='function')?_adParse(_snap.data()):(_snap.data());
               if(typeof adVariantqJoin==='function') _dd=await adVariantqJoin(certHint+'__'+_sc+'__variantq',_dd);
              var _qs=(_dd&&_dd.questions)||[];
              var _h2=_qs.find(function(q){ return q && q.id===qid; });
              if(_h2){
                _found=_h2; _foundSub=_sc;
                try{ if(typeof AD_DATA!=='undefined' && AD_DATA[certHint+'|'+_sc]) AD_DATA[certHint+'|'+_sc].variantPool=_qs; }catch(_){}
                try{ console.info('[레벨업 딥링크] 최신본 폴백으로 문항 찾음 qid='+qid+' sub='+_sc); }catch(_){}
                break;
              }
            }
          }catch(_){}
        }
      }
      if(!_found){ try{ console.warn('[레벨업 딥링크] 문항 못찾음 qid='+qid+' cert='+certHint+' subs='+JSON.stringify(_subs)+' pools='+_poolInfo.join(' / ')); }catch(_){} }
      if(_found) _afterConcepts(_found, function(){ try{ var _adP=_adStart(); if(_adP&&_adP.then) _adP.then(function(){ try{ if(mqInReview && mqList && mqList[0]===_found && typeof renderMCQ==='function') renderMCQ(); }catch(_){} }); }catch(_){} });   // 자료는 뒤에서 받는다(기다리지 않음) — [2026-12-23] 다 받으면 한 번 더 그려 머리에 단원 이름을 넣는다
      if(_found){   // 단독 1문항 리뷰로 띄움 (채점·레벨변동 없이 문항+해설 확인)
        mqSub=_foundSub; mqSet=0; mqMode='all';
        try{ if(!_found._subj) _found._subj=_foundSub; }catch(_){}   // [2026-12-23] 링크로 연 레벨업 문항 머리에 과목 이름이 빠졌다(감평 real_v_aprs_def, 크리스 「무슨 과목인 거야?」) — 찾은 과목을 문항에 적어 둔다
        mqReview=true; mqDiag=false; mqLevelUp=false; mqGather=false; mqConcept=false; mqInReview=true;
        mqList=[_found]; mqReviewList=[_found]; mqReviewMode='all'; mqIdx=0; mqAns={}; mqGuess={}; mqShow={}; mqShow[_found.id]=true;
        /* [2026-10-20] 링크가 빠른 길(_lv_)로 오면 시험 목록을 읽기 전에 enterCert 가 돌아 isMcqCert 가 거짓 — 문항은 그렸는데 화면이 숨김으로 남았다(크리스 「링크안떠」 hotelmgr/ht1_lv_basic_01). 띄울 때 화면을 직접 연다 */
        try{ document.getElementById('mcqView').classList.remove('hidden'); document.getElementById('homeView').classList.add('hidden'); mqCert=certHint; }catch(_){}
        mqScreen='exam'; renderMCQ(); window.scrollTo(0,0);
        _afterConcepts(_found, function(){ if(!loadedExams[certHint] && typeof loadExam==='function') loadExam(certHint).catch(function(){}); });   // 문항을 띄운 뒤에 회차를 받는다 — 뒤로 가면 시험 화면이 비지 않게
        return;
      }
      // 혹시 sets(기출)에 있으면 기존 경로로
      var cs2=(typeof MCQ_QID2CS!=='undefined')?MCQ_QID2CS[qid]:null;
      if(cs2){ var qb2=qbOf(cs2.cert), so2=qb2&&qb2[cs2.sub]; if(so2&&so2.sets){ for(var s2=0;s2<so2.sets.length;s2++){ var i2=so2.sets[s2].questions.findIndex(function(q){return q&&q.id===qid;}); if(i2!==-1){ resumeMcqExam(cs2.sub,s2); mqIdx=i2; mqShow={}; renderMCQ(); window.scrollTo(0,0); return; } } } }
    }catch(_){}
    try{ if(!loadedExams[certHint] && typeof loadExam==='function'){ await loadExam(certHint); if(typeof mqScreen!=='undefined' && mqScreen==='home') renderMCQ(); } }catch(_){}   // 못 찾았으면 시험 화면이 비지 않게 회차를 받는다
    return;   // 시험엔 진입했으나 못 찾음 — 메인 유지
  }
  // cert 힌트가 생체 아닌 다른 시험이면, 생체 폴백 대신 그 시험 화면으로
  if(certHint && certHint!=='bodybuilding'){ try{ await enterCert(certHint, true); }catch(_){} return; }
  // 생체 플래시카드 (cert 힌트 없거나 생체)
  enterCert('bodybuilding');
  try{
    currentSubj='전체'; currentStar=0;
    filtered=[...cards];   // 전체에서 찾도록
    var idx=filtered.findIndex(function(c){return c&&c.id===qid;});
    if(idx!==-1){ current=idx; isFlipped=false; learnOpen=false; refresh(); window.scrollTo(0,0); }
  }catch(_){}
}
/* [2026-08-29] 주소에 갈 곳이 적혀 있으면 되돌아가지 않는다.
   되돌아가기가 두 시험(bodybuilding·appraiser)일 때는 딥링크가 대개 살아남았는데,
   62개로 넓히자 **공유 링크가 전부 가로채였다** —
   `#q/nscacpt/ncpt04_s3_2` 로 들어와도 마지막 본 시험으로 끌려갔다.
   `#q/`·`?q=`·`#post/`·`#<시험id>` 는 다 제 라우터가 따로 있다. 여기서 손대면 안 된다. */
function _urlHasRoute(){
  try{
    var h=location.hash||'';
    if(h && h!=='#') return true;
    return !!new URLSearchParams(location.search||'').get('q');
  }catch(_){ return false; }
}

/* ===== 첫 방문 시험 고르기 =====================================================
 * [2026-09-02] 가입만 하고 시험을 안 고른 사람은 거의 다 그냥 나간다. 재 봤다:
 *
 *     가입할 때 시험을 골랐다     22명 중 7명이 풀었다   32%
 *     안 골랐다                115명 중 2명이 풀었다    2%
 *
 * 16배다. 회원 137명 가운데 문제를 한 번이라도 푼 사람이 9명뿐인 까닭이 여기 있다.
 * 그래서 고른 적이 없는 사람에게는 62개 카드가 깔린 홈 대신 **고르는 창부터** 보인다.
 *
 * 닫는 단추를 두지 않는다. 다만 찾는 시험이 정말 없을 수 있어 맨 밑에 작은 글씨로
 * 빠져나갈 길을 하나 둔다 — 그 방문에만 접히고 다음에 오면 다시 뜬다.
 * (그게 없으면 목록에 없는 시험을 준비하는 사람이 영영 갇힌다.)
 *
 * 목록은 홈에 이미 있는 .cert-card 를 그대로 읽어서 만든다.
 * 이름과 설명을 두 군데서 관리하지 않으려는 것이다. */
var _pickerOpen = false;
function firstRunPickerNeeded(){
  try{
    if(!currentUser) return false;
    if(_urlHasRoute()) return false;
    if(getLastCert() || _srvLastCert) return false;
    if(sessionStorage.getItem('certlab_picker_skip') === '1') return false;
    return true;
  }catch(_){ return false; }
}
function openFirstRunPicker(){
  if(_pickerOpen || !firstRunPickerNeeded()) return;
  var cards = [].slice.call(document.querySelectorAll('.cert-cards .cert-card'))
                .filter(function(c){ return c.id && c.id.indexOf('certCard-')===0 && !c.classList.contains('cert-ghd'); });
  if(cards.length < 5) return;   // 홈이 아직 안 그려졌다. 다음 호출 때 다시 본다
  _pickerOpen = true;

  var now = Date.now(), dm = (typeof _examDateMs!=='undefined' && _examDateMs) || {};
  var rows = cards.map(function(c, i){
    var id = c.id.replace('certCard-','');
    var ms = dm[id];
    var ic = c.querySelector('.cert-ic'), nm = c.querySelector('.nm'), ds = c.querySelector('.ds');
    return { id:id, i:i,
             ic: ic ? ic.innerHTML : '📘',   // 그록 아이콘(img)도 그대로 옮긴다
             nm: nm ? nm.textContent : id,
             ds: ds ? ds.textContent : '',
             k: (ms!=null && ms>=now) ? ms : Infinity };
  }).sort(function(a,b){ return a.k!==b.k ? a.k-b.k : a.i-b.i; });   // 시험일이 가까운 것부터

  var css = [
    '#frPick{position:fixed;inset:0;z-index:9999;background:rgba(12,18,24,.62);display:flex;align-items:flex-end;justify-content:center}',
    '#frPickBox{background:#fff;width:100%;max-width:560px;max-height:88vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;box-shadow:0 -8px 40px rgba(0,0,0,.28)}',
    '#frPickHd{position:relative;padding:20px 20px 14px;border-bottom:1px solid #EAEEF2}',
    '#frPickX{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:transparent;color:#5F5E5A;font-size:24px;line-height:1;cursor:pointer;border-radius:0;padding:0;display:flex;align-items:center;justify-content:center}',
    '#frPickX:hover{background:transparent;color:#16202B}',
    '#frPickX:focus-visible{outline:2px solid #1D4E6B;outline-offset:-2px}',
    '#frPickHd h3{margin:0 0 6px;padding-right:44px;font-size:20px;font-weight:800;color:#16202B;word-break:keep-all}',
    '#frPickHd p{margin:0;font-size:14px;color:#61707E;word-break:keep-all}',
    '#frPickQ{width:100%;margin-top:14px;padding:10px 12px;font:inherit;font-size:16px;border:1px solid #D5DCE3;border-radius:8px;background:#F7F9FB;color:#16202B;box-sizing:border-box}',
    '#frPickQ:focus{outline:2px solid #1D4E6B;outline-offset:-2px;background:#fff}',
    '#frPickList{overflow-y:auto;padding:8px 10px 4px}',
    '.frPickIt{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:12px 12px;border:0;background:transparent;font:inherit;cursor:pointer;border-radius:12px}',
    '.frPickIt:hover,.frPickIt:focus-visible{background:#EFF4F8;outline:none}',
    '.frPickIt .ic{font-size:24px;flex:0 0 auto;line-height:1}.frPickIt .ic img{width:28px;height:28px;display:block}',
    '.frPickIt .tx{min-width:0}',
    '.frPickIt .n{font-size:16px;font-weight:700;color:#16202B}',
    '.frPickIt .d{font-size:14px;color:#6B7A88;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#frPickFt{padding:10px 20px 16px;border-top:1px solid #EAEEF2;text-align:center}',
    '#frPickSkip{background:none;border:0;font:inherit;font-size:14px;color:#93A1AF;text-decoration:underline;cursor:pointer;padding:6px}',
    '#frPickNone{padding:24px 12px;text-align:center;color:#8A98A6;font-size:14px}',
    '@media(min-width:600px){#frPick{align-items:center}#frPickBox{border-radius:16px}}'
  ].join('');
  var st = document.createElement('style');
  st.id = 'frPickCss';
  st.textContent = css;
  document.head.appendChild(st);

  var wrap = document.createElement('div');
  wrap.id = 'frPick';
  wrap.setAttribute('role','dialog');
  wrap.setAttribute('aria-modal','true');

  var box = document.createElement('div'); box.id = 'frPickBox';
  var hd  = document.createElement('div'); hd.id  = 'frPickHd';
  var x   = document.createElement('button');
  x.type = 'button'; x.id = 'frPickX'; x.textContent = '✕';
  x.setAttribute('aria-label', '닫기');
  x.addEventListener('click', function(){
    try{ sessionStorage.setItem('certlab_picker_skip','1'); }catch(_){}
    closeFirstRunPicker();
  });
  hd.appendChild(x);
  var h3  = document.createElement('h3'); h3.textContent = '어떤 시험을 준비하세요?';
  var p   = document.createElement('p');
  p.textContent = '고르시면 그 시험 기출로 바로 들어갑니다. 나중에 얼마든지 바꾸실 수 있어요.';
  var q   = document.createElement('input');
  q.id = 'frPickQ'; q.type = 'search'; q.setAttribute('data-no-mic','');   // 짧은 검색 칸 — 음성 입력 뺌(크리스 11-29 「의미가 없는 애들은 하지 말자」) q.autocomplete = 'off';
  q.placeholder = '시험 이름으로 찾기';
  hd.appendChild(h3); hd.appendChild(p); hd.appendChild(q);

  var list = document.createElement('div'); list.id = 'frPickList';
  var ft   = document.createElement('div'); ft.id   = 'frPickFt';
  var skip = document.createElement('button');
  skip.type = 'button'; skip.id = 'frPickSkip';
  skip.textContent = '찾는 시험이 없어요 · 나중에 고를게요';
  ft.appendChild(skip);

  box.appendChild(hd); box.appendChild(list); box.appendChild(ft);
  wrap.appendChild(box);
  document.body.appendChild(wrap);

  function draw(text){
    var s = (text||'').trim().toLowerCase();
    list.textContent = '';
    var hit = rows.filter(function(r){
      return !s || r.nm.toLowerCase().indexOf(s)>=0 || r.ds.toLowerCase().indexOf(s)>=0 || r.id.indexOf(s)>=0; });
    if(!hit.length){
      var none = document.createElement('div'); none.id = 'frPickNone';
      none.textContent = '그런 이름의 시험이 없습니다. 다르게 적어 보세요.';
      list.appendChild(none); return;
    }
    hit.forEach(function(r){
      var b  = document.createElement('button'); b.type='button'; b.className='frPickIt';
      var ic = document.createElement('span'); ic.className='ic'; ic.innerHTML = r.ic;
      var tx = document.createElement('span'); tx.className='tx';
      var n  = document.createElement('div'); n.className='n'; n.textContent = r.nm;
      var d  = document.createElement('div'); d.className='d'; d.textContent = r.ds;
      tx.appendChild(n); tx.appendChild(d);
      b.appendChild(ic); b.appendChild(tx);
      b.addEventListener('click', function(){
        closeFirstRunPicker();
        try{ enterCert(r.id); }catch(_){}
      });
      list.appendChild(b);
    });
  }
  draw('');
  q.addEventListener('input', function(){ draw(q.value); });
  skip.addEventListener('click', function(){
    try{ sessionStorage.setItem('certlab_picker_skip','1'); }catch(_){}
    closeFirstRunPicker();
  });
  // 폰에서는 커서를 주지 않는다 — 자판이 올라와 목록을 덮는다.
  try{
    if(window.matchMedia && window.matchMedia('(min-width:600px)').matches) q.focus();
  }catch(_){}
}
function closeFirstRunPicker(){
  _pickerOpen = false;
  var el = document.getElementById('frPick');
  if(el && el.parentNode) el.parentNode.removeChild(el);
}
function routeAfterAuth(){
  // [2026-10-12] #write/ 주소로 와서 로그인한 사람 — 「글 작성하기」를 다시 누르지 않아도 쓰기 창을 연다
  try{ if(currentUser && /^#write\//.test(location.hash||'') && typeof clRouteBoard==='function'){ clRouteBoard(); return; } }catch(_){}
  if(_urlHasRoute()) return;
  if(currentUser && !activeCert){
    /* [2026-09-01] 이 브라우저 기록이 없으면 서버에 남은 것을 쓴다.
     * 없으면 종전대로 아무 데도 안 보낸다(시험 목록이 뜬다). */
    const last = getLastCert() || _srvLastCert;
    /* [2026-09-02] 고른 적이 없으면 62개 카드가 깔린 홈 대신 고르는 창부터 보인다. */
    if(!last){ try{ openFirstRunPicker(); }catch(_){} return; }
    /* [2026-08-26] 여기에 두 시험(bodybuilding·appraiser)만 적혀 있었다 — 시험이 둘뿐이던 때 코드다.
     * 지금은 62개이고, 나머지 60개는 **다시 와도 시험 고르는 목록을 처음부터 다시 마주한다.**
     * 다시 온 사람에게 62개 목록을 처음부터 보여 줄 까닭이 없다. 고치는 근거는 그것이다.
     *
     * ⚠ **결제와 이어진다는 근거는 없다.** 재 보고 못 가렸다(2026-08-26).
     *   되돌아가는 두 시험 중 보디빌딩이 학습자의 75%(52/69)를 차지하는데,
     *   그 시험은 동시에 가장 오래됐고·이름표가 멀쩡했고·6~7월이 시즌이었다. 넷이 겹쳐 떼어낼 수 없다.
     *   표본 안에서도 어긋난다 — appraiser 는 되돌아가는데 1명·결제 0,
     *   realestate1 은 안 되돌아가는데 8명·결제 1이다.
     *   「하루만 온 사람 2% vs 이틀 이상 53%」는 사실이지만 **이 고침이 그 갈림을 만든다는 증거는 아니다.**
     *
     * MANIFEST 로드와 경합한다. 아래 _known 이 null 이면 옛 두 시험으로만 떨어지므로,
     * 매니페스트가 선 뒤 loadManifest 끝에서 이 함수를 한 번 더 부른다. */
    var _known = (typeof MANIFEST!=='undefined' && MANIFEST && (MANIFEST.exams||[]).some(function(e){return e && e.id===last;}));
    if(_known || last === 'bodybuilding' || last === 'appraiser') enterCert(last);
  }
}
// 새로고침 시 풀던 문항 화면으로 자동 복귀 (포인터 + 저장된 진행상황이 있을 때만)
function mqAutoResume(){
  try{
    var raw=localStorage.getItem('certlab_mcq_active'); if(!raw) return false;
    var a=JSON.parse(raw); if(!a||!a.cert||a.sub==null||a.set==null) return false;
    if(typeof isMcqCert==='function' && !isMcqCert(a.cert)) return false;
    if(!localStorage.getItem('certlab_mcq_p_'+a.cert+'_'+a.sub+'_'+a.set)) return false;   // 진행상황 없으면 복원 안 함
    enterCert(a.cert);   // mqCert 세팅 + mcqView
    var qb=(typeof qbOf==='function')?qbOf(a.cert):(typeof curQB==='function'?curQB():null);
    if(!(qb && qb[a.sub] && qb[a.sub].sets && qb[a.sub].sets[a.set])) return false;
    resumeMcqExam(a.sub, a.set);
    return true;
  }catch(_){ return false; }
}

/* ===== Firestore 문제은행 로더 (버전 캐시, 시험별 lazy 로드) ===== */
var MANIFEST=null;          // manifest/exams 1회 캐시
var QB_META_COUNT={};       // [2026-10-15] 시험→과목→전체 문항 수(banks 머리 문서 count)
var loadedExams={};         // 시험별 로드 완료 플래그
/* Firestore REST 문서를 SDK data() 꼴로 — 시각 값은 toDate()/toMillis() 를 붙여 SDK 와 같이 쓰게 */
function _fsRestVal(v){ if(!v) return null; if('stringValue' in v) return v.stringValue; if('integerValue' in v) return Number(v.integerValue); if('doubleValue' in v) return v.doubleValue; if('booleanValue' in v) return v.booleanValue; if('nullValue' in v) return null;
  if('timestampValue' in v){ var d=new Date(v.timestampValue); return {toDate:function(){return d;}, toMillis:function(){return d.getTime();}, seconds:Math.floor(d.getTime()/1000), nanoseconds:0}; }
  if('arrayValue' in v) return (v.arrayValue.values||[]).map(_fsRestVal); if('mapValue' in v){ var o={}, f=v.mapValue.fields||{}; for(var k in f) o[k]=_fsRestVal(f[k]); return o; } return null; }
function _fsRestDoc(path){ try{ var op=firebase.app().options||{}; if(!window.fetch||!op.apiKey||!op.projectId) return Promise.resolve(null);
  return fetch('https://firestore.googleapis.com/v1/projects/'+op.projectId+'/databases/(default)/documents/'+path+'?key='+op.apiKey).then(function(r){ return r.ok?r.json():null; }).then(function(j){ return (j&&j.fields)?_fsRestVal({mapValue:{fields:j.fields}}):null; }).catch(function(){ return null; }); }catch(_){ return Promise.resolve(null); } }
async function loadManifest(){
  if(MANIFEST) return MANIFEST;
  if(!firebaseReady||!db){ throw new Error('Firestore 미초기화'); }
  /* [2026-10-22] 링크로 들어오면 데이터 연결이 보안 확인(App Check) 토큰을 기다리느라 1.5초 넘게 쉬었다 — 시험 목록·가격은 공개 문서라 REST 로 바로 받는다(크리스 「문항 자료는 바로 받기」). 못 받으면 SDK 로 */
  var _rest=await Promise.all([_fsRestDoc('manifest/exams'), _fsRestDoc('config/pricing')]).catch(function(){ return [null,null]; });
  if(_rest[0]){ MANIFEST=_rest[0]; if(_rest[1]) _pricingCfg=_rest[1]; }
  else {
    const mSnap=await db.collection('manifest').doc('exams').get();
    if(!mSnap.exists){ throw new Error('manifest/exams 문서 없음'); }
    MANIFEST=mSnap.data();
    try{ var _pc=await db.collection('config').doc('pricing').get(); if(_pc.exists) _pricingCfg=_pc.data(); }catch(_){}
  }
  try{ buildCertRegistry(MANIFEST); }catch(e){ console.error('buildCertRegistry 실패', e); }   // 매니페스트 기반 새 시험 동적 등록(기존 7개는 무변경·확장만)
  try{ applyCertIcons(); }catch(_){}   // config/pricing.certIcon(관리자 지정) → 홈 카드 아이콘 반영
  try{ if(typeof reorderCertCards==='function') reorderCertCards(); }catch(_){}
  if(typeof loadExamSchedules==='function') loadExamSchedules();   // 시험일 읽어 D-day 정렬(가까운 순, 없음/지남=맨밑)
  return MANIFEST;
}
// ===== 매니페스트 주도 시험 등록 (1단계: 확장 전용) =====
// 기존 하드코딩 7개(MCQ_EXAMS 등)는 그대로 두고, 매니페스트에만 있는 새 시험을 런타임 생성.
// 호출 멱등 — 같은 cert는 한 번만 등록. additive(기존 이용권·설정 안 건드림).
var _certRegBuilt={};
var SUBJ_EXAMS={};   // [2026-07] 주관식(서술형) 시험 데이터: id → {name, questions:[문제]}
function _isSubjCert(id){ return typeof SUBJ_EXAMS!=='undefined' && !!SUBJ_EXAMS[id]; }
// ===== [2026-07-15] 주관식도 객관식과 동일한 과목→회차 아코디언을 쓰도록 qb 합성 =====
// SUBJ_EXAMS[id].questions(플랫)를 과목(_subj)→회차(set)로 묶어 MCQ_EXAMS와 동일한 {code:{name,sets:[{label,questions}]}} 구조로.
var SUBJ_QB={};
function _subjBuildQB(id){
  var se=SUBJ_EXAMS[id]; if(!se){ SUBJ_QB[id]={}; return SUBJ_QB[id]; }
  var qb={}, order=[], nameToCode={};
  function _ensureSub(name){ if(nameToCode[name]!=null) return nameToCode[name];
    var code='sj'+order.length; nameToCode[name]=code; qb[code]={name:name, sets:[], _byset:{}, _order:[]}; order.push(code); return code; }
  // 1) 매니페스트 과목 골격 먼저 — 데이터 없는 과목도 카드가 뜨고 '0회차·준비 중'으로 노출(객관식과 동일)
  (se.subjects||[]).forEach(function(s){ if(s){ _ensureSub(s.name||s.code); } });
  // 2) 실제 문항을 과목(_subj)→회차(set)로 채움
  (se.questions||[]).forEach(function(q){
    var subName=(q&&q._subj)||se.name||'과목';
    var code=_ensureSub(subName);
    var lab=(q&&(q.set||q.round))||'기출';
    var g=qb[code];
    if(!g._byset[lab]){ g._byset[lab]=[]; g._order.push(lab); }
    g._byset[lab].push(q);
  });
  var setKey=function(lab){ var m=String(lab).match(/\d+/g); return m?Math.max.apply(null,m.map(Number)):-1; };
  order.forEach(function(code){ var g=qb[code];
    g.sets=g._order.map(function(lab){ return {label:lab, questions:g._byset[lab]}; });
    g.sets.sort(function(a,b){ return setKey(b.label)-setKey(a.label); });
    delete g._byset; delete g._order;
  });
  SUBJ_QB[id]=qb; return qb;
}
// ===== 주관식 러너: '풀기' → 상세 문제(자료·물음·답안작성). subjective.js가 상세만 그림 =====
var subjRun=null;   // {cert, sub, si, list, idx}
var AI_OFF=true;   // AI 결제(LLM) 막혀있는 동안 AI 채점/물어보기 숨김. 결제 뚫리면 false로 바꾸면 복구.
function _subjExamOpts(cert){ return {
  canOpen:function(qid){ var ok=canAccessSubjective(cert, qid); if(ok) _subjMarkOpened(cert, qid); return ok; },
  aiSell:(!AI_OFF && SUBJ_EXAMS[cert] && SUBJ_EXAMS[cert].aiSell!==false),
  aiCost:1, explainCost:1,
  creditBalance:function(){ return gradeBal(); },
  explainBalance:function(){ return explainBal(); },
  hasEntitlement:function(){ return gradeBal() >= 1; },
  gradeAi:function(payload){ return callGradeSubjective(payload).then(function(out){ if(out&&typeof out.creditsLeft==='number') _setWallet('grade', out.creditsLeft); return out; }); },
  explainAi:(AI_OFF? null : function(payload){ return callExplainConcept(payload).then(function(out){ if(out&&typeof out.creditsLeft==='number') _setWallet('explain', out.creditsLeft); return out; }); }),
  buyAi:function(){ openAiBuy('grade'); },
  buyExplain:function(){ openAiBuy('explain'); },
  needLogin:function(){ if(typeof showLoginPopup==='function') showLoginPopup(); },
  onGraded:function(rec){ saveGradeLog(cert, rec); },
  onReport:function(q){ try{ openReport(q); }catch(e){} },
  onRate:function(qid,n,r){ try{ if(typeof srRateK==='function') srRateK(cert, qid, r, false, false); }catch(_){} }
}; }
function startSubjExam(sub, si){
  var qb=curQB(); var g=qb&&qb[sub]; if(!g || !g.sets || !g.sets[si]){ return; }
  subjRun={ cert:mqCert, sub:sub, si:si, list:(g.sets[si].questions||[]), idx:0 };
  if(!subjRun.list.length){ alert('문제 준비 중입니다.'); subjRun=null; return; }
  mqScreen='subjexam'; renderMCQ(); window.scrollTo(0,0);
}
function subjGo(delta){ if(!subjRun) return; var ni=subjRun.idx+delta; if(ni<0||ni>=subjRun.list.length) return; subjRun.idx=ni; renderMCQ(); window.scrollTo(0,0); }
function renderSubjExam(root){
  if(!subjRun || subjRun.cert!==mqCert){ subjRun=null; mqScreen='home'; return renderMCQ(); }
  var cert=subjRun.cert, g=(curQB()[subjRun.sub])||{};
  var examName=g.name||certLabel(cert);
  var examSet=(g.sets && g.sets[subjRun.si]) ? g.sets[subjRun.si].label : '';
  var list=subjRun.list, idx=subjRun.idx; if(idx>=list.length)idx=list.length-1; if(idx<0)idx=0; subjRun.idx=idx;
  var n=list.length, pct=Math.round((idx+1)/n*100);
  root.innerHTML='<div class="exam-sticky">'+
    '<div class="exam-hd"><button class="exam-back" onclick="mqBackHome()" aria-label="뒤로">'+BACK_ARROW+'</button>'+
      '<div class="exam-ti"><div class="nm">'+mqEsc(examName)+'</div><div class="st">'+mqEsc(examSet)+'</div></div></div>'+
    '<div class="mq-prog"><div class="row"><span>'+(idx+1)+' / '+n+' 문제</span><span class="subj-credit">🤖 첨삭 '+gradeBal().toLocaleString()+' · 해설 '+explainBal().toLocaleString()+'</span></div><div class="track"><div class="bar" style="width:'+pct+'%"></div></div></div>'+
    '</div>'+
    '<div id="subjRunMount"></div>'+
    '<div class="mcq-foot" style="max-width:760px;margin:16px auto 40px">'+
      '<button class="mbtn mbtn-prev" '+(idx===0?'disabled':'')+' onclick="subjGo(-1)">◀ 이전</button>'+
      '<button class="mbtn mbtn-next" '+(idx>=n-1?'disabled':'')+' onclick="subjGo(1)">'+(idx>=n-1?'마지막 문제':'다음 ▶')+'</button>'+
    '</div>';
  var host=document.getElementById('subjRunMount');
  var exam={ id:cert, name:examName, questions:list };
  var opts=_subjExamOpts(cert); opts.host=host; opts.mountId='subjRunMount'; opts.replace=false;
  if(!(window.CLSubj && CLSubj.openOne)){   // 구버전 subjective.js(=openOne 없음) → 조용히 튕기지 말고 원인 표시
    host.innerHTML='<div style="margin:16px;padding:14px 16px;background:#FEF2F2;border:1.5px solid #FCA5A5;border-radius:12px;color:#A32D2D;font-weight:700;font-size:14px;line-height:1.7">⚠️ subjective.js 최신본이 필요합니다 (openOne 없음).<br>압축 푼 <b>subjective.js</b>를 올리고 <b>Ctrl+Shift+R</b>로 새로고침해 주세요.</div>';
    return;
  }
  var okOpen;
  try{ okOpen=CLSubj.openOne(host, exam, idx, opts); }
  catch(e){ console.error('subj openOne',e); host.innerHTML='<div style="margin:16px;padding:14px 16px;background:#FEF2F2;border:1.5px solid #FCA5A5;border-radius:12px;color:#A32D2D;font-weight:700;font-size:14px;line-height:1.7">문제를 여는 중 오류: '+mqEsc(String(e&&e.message||e))+'</div>'; return; }
  if(okOpen===false){ mqBackHome(); return; }   // 무료 한도 게이트(로그인/결제 안내는 canAccessSubjective가 띄움) → 목록으로
  // [2026-08-11] 주관식도 문제별 단독 URL — 객관식은 index-4-learn.js 에서 하는데 그 코드는
  //   mqScreen==='exam' 조건이라 주관식('subjexam')은 여태 안 걸려 주소창이 안 바뀌었다.
  //   레벨업('lu2')·레벨테스트 화면은 mqScreen 이 달라 여기 안 들어온다.
  try{
    var _cq=list[idx];
    if(mqScreen==='subjexam' && _cq && _cq.id)
      history.replaceState(null,'',location.pathname+location.search+'#q/'+cert+'/'+_cq.id);
  }catch(_){}
  window.scrollTo(0,0);
}
function buildCertRegistry(man){
  var exams=(man&&man.exams)||[];
  ((man&&man.groups)||[]).forEach(function(g){ if(g&&g.id) _certGroupMeta[g.id]=g; });   // 갈래 이름·아이콘
  exams.forEach(function(ex){
    var id=ex&&ex.id; if(!id || _certRegBuilt[id]) return;
    /* [2026-08-23] hidden:true 인 시험은 데이터를 그대로 둔 채 화면에서만 숨긴다.
       카드를 안 만드니 딥링크(/#{certId})도 막힌다 — 그 라우팅이 certCard-{id} 존재를 본다.
       ⚠ 하드코딩 7개(ALL_CERTS)는 아래 isNew 로 빠지므로 이 플래그가 안 먹는다. */
    if(ex.hidden){ _certRegBuilt[id]=1; return; }
    var isNew = !MCQ_EXAMS[id] && ALL_CERTS.indexOf(id)<0;   // 기존 7개면 isNew=false → 손 안 댐
    /* [2026-08-26] 하드코딩 7개는 설명이 index.html 에 박혀 있어 매니페스트 desc 가 안 뜬다.
       시험 62개에 두 줄 설명을 넣었는데 이 일곱(감평사·중개사1·2차·한국사·주택1·2차·보디빌딩)만
       옛 문구(「객관식 · 부동산학개론 · 민법및민사특별법」)로 남았다. 그중에 응시자가 가장 많은
       공인중개사와 여러 시험이 함께 쓰는 한국사가 들어 있다.
       카드는 그대로 두고 **설명 줄만** 매니페스트 것으로 갈아 끼운다. */
    if(!isNew && ex.desc){
      try{ var _ds=document.querySelector('#certCard-'+id+' .ds'); if(_ds) _ds.textContent=ex.desc; }catch(_){}
    }
    if(!isNew){ _certRegBuilt[id]=1; return; }
    var type=ex.type||'mcq';
    if(typeof CERT_LABELS!=='undefined' && !CERT_LABELS[id]) CERT_LABELS[id]=ex.label||ex.name||id;
    if(typeof PASS_RULE!=='undefined' && ex.pass && !PASS_RULE[id]) PASS_RULE[id]=ex.pass;       // 없으면 _default
    if(type==='subjective'){
      if(!SUBJ_EXAMS[id]) SUBJ_EXAMS[id]={name:ex.name||id, subjects:(ex.subjects||[]).slice(), questions:[]};   // 주관식 컨테이너(applyBank가 채움) + 과목 골격(빈 과목도 '준비 중' 노출)
      else if(!SUBJ_EXAMS[id].subjects) SUBJ_EXAMS[id].subjects=(ex.subjects||[]).slice();
    } else if(type!=='flashcard'){
      if(!MCQ_EXAMS[id]){
        var qb={}; (ex.subjects||[]).forEach(function(s){ if(s&&s.code) qb[s.code]={name:s.name||s.code, sets:[]}; });
        MCQ_EXAMS[id]={name:ex.name||id, qb:qb};
        if(typeof MCQ_CERTS!=='undefined' && MCQ_CERTS.indexOf(id)<0) MCQ_CERTS.push(id);   // isMcqCert 갱신
      }
    }
    if(ALL_CERTS.indexOf(id)<0) ALL_CERTS.push(id);
    // 로그인 상태면 FREE_TRIAL(loadUserPlan의 기본값과 동일). GUEST로 박으면 로그인했는데도 게스트 한도 팝업이 뜬다
    try{ if(typeof userEnt!=='undefined' && userEnt && !userEnt[id]) userEnt[id]={plan:(typeof currentUser!=='undefined'&&currentUser)?'FREE_TRIAL':'GUEST',trialCount:0,expireAt:null,planDays:null}; }catch(_){}
    try{ if(typeof guestCounts!=='undefined' && guestCounts && guestCounts[id]==null) guestCounts[id]=0; }catch(_){}
    _addCertCard(ex, type);
    _certRegBuilt[id]=1;
  });
}
/* ===== 묶음 시험 =====
   시험이 60개까지 늘면서 9급 공무원 28직렬이 목록 절반을 차지했다.
   manifest 의 시험에 group 을 달면 그 갈래 카드 하나로 접어 두고, 눌러야 펼쳐진다.
   갈래 이름·아이콘은 manifest/exams 의 groups 에서 읽고, 없으면 여기 기본값을 쓴다.
   ⚠ 접어도 자식 카드는 DOM 에 그대로 둔다 — 딥링크(/#{certId})가 certCard-{id} 존재를 본다. */
/* top:true 면 시험일과 무관하게 목록 맨 위에 둔다(9급은 examSchedules 에 날짜가 없어 끝으로 밀렸다) */
var CERT_GROUPS_FALLBACK={ gov9:{name:'9급 국가공무원', icon:'🏛', desc:'객관식 기출', top:true} };
var _certGroupMeta={};
function _certGroupInfo(gid){
  return _certGroupMeta[gid] || CERT_GROUPS_FALLBACK[gid] || {name:gid, icon:'📘', desc:''};
}
function toggleCertGroup(gid){
  var el=document.getElementById('certGroup-'+gid); if(!el) return;
  el.classList.toggle('open');
  try{ localStorage.setItem('certlab_grp_'+gid, el.classList.contains('open')?'1':'0'); }catch(_){}
}
function _certGroupEl(gid){
  var wrap=document.querySelector('.cert-cards'); if(!wrap) return null;
  var el=document.getElementById('certGroup-'+gid);
  if(el) return el;
  var g=_certGroupInfo(gid);
  el=document.createElement('div');
  el.className='cert-group'; el.id='certGroup-'+gid;
  el.innerHTML='<div class="cert-card cert-ghd" onclick="toggleCertGroup(\''+gid+'\')">'
    +'<div class="cert-ic">'+certIcHTML(gid,g.icon)+'</div>'
    +'<div class="cert-meta"><div class="nm">'+mqEsc(g.name)+'</div>'
    +'<div class="ds" id="certGroupDs-'+gid+'">'+mqEsc(g.desc||'')+'</div>'
    +'<span class="tag">모의고사</span></div>'
    +'<div class="cert-go">›</div></div>'
    +'<div class="cert-gbody" id="certGroupBody-'+gid+'"></div>';
  wrap.appendChild(el);
  try{ if(localStorage.getItem('certlab_grp_'+gid)==='1') el.classList.add('open'); }catch(_){}
  return el;
}
function _addCertCard(ex, type){
  try{
    var wrap=document.querySelector('.cert-cards'); if(!wrap) return;
    var id=ex.id; if(document.getElementById('certCard-'+id)) return;
    if(ex.group){ var _ge=_certGroupEl(ex.group); if(_ge) wrap=document.getElementById('certGroupBody-'+ex.group)||wrap; }
    var subN=(ex.subjects||[]).length;
    var hasData=subN>0;
    var icon=_certIcon(id)||ex.icon||(type==='flashcard'?'🃏':(type==='subjective'?'📝':'📘'));
    var desc=ex.desc||((type==='flashcard'?'플래시카드':(type==='subjective'?'주관식 서술형':'객관식 모의고사'))+(subN?(' · '+subN+'과목'):''));
    var tagTxt=hasData?(type==='flashcard'?'플래시카드':(type==='subjective'?'주관식':'모의고사')):'준비 중';
    var tagCls=hasData?'tag':'tag soon';
    var card=document.createElement('div');
    card.className='cert-card'; card.id='certCard-'+id;
    card.setAttribute('onclick', "enterCert('"+id+"')");
    card.innerHTML='<div class="cert-ic">'+certIcHTML(id,icon)+'</div>'
      +'<div class="cert-meta"><div class="nm">'+mqEsc(ex.name||id)+'</div><div class="ds">'+mqEsc(desc)+'</div>'
      +'<span class="'+tagCls+'" id="certTag-'+id+'">'+tagTxt+'</span></div>'
      +'<div class="cert-go">›</div>';
    wrap.appendChild(card);
  }catch(e){}
}
// ===== 시험 D-day 자동정렬 (examSchedules = 이메일 D-day 데이터 재사용) =====
var _examDateMs = null;   // {cert: ms} 다음 시험일(미래 회차 우선)
async function loadExamSchedules(_retry){
  if(!firebaseReady || !db){ if((_retry||0)<5){ setTimeout(function(){ loadExamSchedules((_retry||0)+1); }, 500); } return; }
  try{ if(firebase && firebase.appCheck) await Promise.race([firebase.appCheck().getToken(), new Promise(function(r){ setTimeout(r,300); })]);   /* 2026-10-22 App Check 를 늦게 켜서 — 켜지기 전엔 기다리지 않는다 */ }catch(_){}   // 모바일: App Check 토큰 발급 기다린 뒤 읽기(토큰 늦으면 permission denied)
  try{
    var snap = await db.collection('examSchedules').get();
    var map = {}, now = Date.now();
    var toMs = function(v){ if(!v) return null; if(v.toDate) return v.toDate().getTime(); if(v.seconds) return v.seconds*1000; var t=new Date(v).getTime(); return isNaN(t)?null:t; };
    snap.forEach(function(d){
      var sx = d.data() || {}, best = null;
      if(Array.isArray(sx.upcoming)) sx.upcoming.forEach(function(u){ var m=toMs(u&&u.date); if(m!=null && m>=now && (best==null||m<best)) best=m; });
      if(best==null){ var nm=toMs(sx.nextExamDate); if(nm!=null) best=nm; }
      if(best!=null) map[d.id]=best;
    });
    _examDateMs = map; window._exErr=null;
    if(typeof lpChips==='function') lpChips();   // [2026-10-14] 랜딩 「바로 시작」을 시험일 순으로
    // 즉시 + 지연 재정렬(모바일: 카드 동적추가/늦은 렌더와의 경합 방지)
    if(typeof reorderCertCards==='function'){ reorderCertCards(); setTimeout(reorderCertCards,400); setTimeout(reorderCertCards,1200); setTimeout(reorderCertCards,2500); }
    try{ if(/[?&]dbg=1/.test(location.search) && typeof clToast==='function') clToast('\uC2DC\uD5D8\uC77C '+Object.keys(map).length+'\uAC1C \uB85C\uB4DC\u00B7\uC815\uB82C'); }catch(_){}
  }catch(e){ window._exErr=(e&&e.message)||String(e); try{ if(/[?&]dbg=1/.test(location.search) && typeof clToast==='function') clToast('\uC2DC\uD5D8\uC77C \uC77D\uAE30 \uC2E4\uD328: '+window._exErr); }catch(_){} if((_retry||0)<5){ setTimeout(function(){ loadExamSchedules((_retry||0)+1); }, 1200); } }
}
function reorderCertCards(){
  try{
    var wrap=document.querySelector('.cert-cards'); if(!wrap) return;
    // 묶음(.cert-group)은 통째로 한 칸이다. 자식은 묶음 안에서 따로 정렬한다.
    var cards=[].slice.call(wrap.children).filter(function(el){
      return el.classList && (el.classList.contains('cert-card') || el.classList.contains('cert-group')); });
    if(!cards.length) return;
    var now=Date.now(), dm=_examDateMs||{};
    function certOf(card){ var id=(card.id||'').replace('certCard-',''); if(id) return id; var m=(card.getAttribute('onclick')||'').match(/enterCert\('([^']+)'\)/); return m?m[1]:''; }
    function key(card){ var ms=dm[certOf(card)]; return (ms!=null && ms>=now) ? ms : Infinity; }   // 미래=가까운순, 없음/지남=맨밑
    function slot(el){
      if(!el.classList.contains('cert-group')) return key(el);
      var kids=[].slice.call(el.querySelectorAll('.cert-card')).filter(function(c){ return !c.classList.contains('cert-ghd'); });
      // 묶음 안은 이름 가나다순(같은 시험이 여럿이라 시험일로는 갈리지 않는다).
      // 묶음 자리는 가장 가까운 자식 시험일로 잡는다.
      var body=el.querySelector('.cert-gbody'); var best=Infinity;
      function nameOf(c){ var n=c.querySelector('.nm'); return n?n.textContent.trim():''; }
      kids.map(function(c,i){ var k=key(c); if(k<best) best=k; return {card:c,nm:nameOf(c),i:i}; })
          .sort(function(a,b){ return a.nm.localeCompare(b.nm,'ko') || a.i-b.i; })
          .forEach(function(o){ if(body) body.appendChild(o.card); });
      var g=_certGroupInfo(el.id.replace('certGroup-',''));
      var ds=el.querySelector('.ds'); if(ds && kids.length) ds.textContent=kids.length+'개 직렬 · '+(g.desc||'객관식 기출');
      return g.top ? -Infinity : best;
    }
    cards.map(function(card,i){ return {card:card, k:slot(card), i:i}; })
         .sort(function(a,b){ return a.k!==b.k ? a.k-b.k : a.i-b.i; })   // 안정 정렬(동순위 기존순서)
         .forEach(function(o){ wrap.appendChild(o.card); });
    var _sp=document.getElementById('certCard-sport2'), _bb=document.getElementById('certCard-bodybuilding');
    if(_sp&&_bb&&_sp.parentNode){ _sp.parentNode.insertBefore(_bb, _sp.nextSibling); }   // 구술을 필기(sport2) 바로 밑으로
  }catch(e){}
}
// QB 캐시 신선도: 같은 버전 재업로드도 이 시간 안에 자동 반영(버전 미범프 안전망). 0이면 TTL 무시(영구 캐시).
const QB_TTL_MS=6*60*60*1000;   // 6시간
// ===== 큰 문제은행 전용 로더: SDK(WebChannel) 대신 일반 fetch로 Firestore REST 호출 =====
// 이유: Safari 26.4에서 Firestore SDK의 큰 문서 읽기가 비정상적으로 느림(복불복). 일반 fetch는 영향 없음.
function _decodeFsValue(v){
  if(v==null) return null;
  if('stringValue' in v) return v.stringValue;
  if('integerValue' in v) return parseInt(v.integerValue,10);
  if('doubleValue' in v) return (typeof v.doubleValue==='number')?v.doubleValue:parseFloat(v.doubleValue);
  if('booleanValue' in v) return v.booleanValue;
  if('nullValue' in v) return null;
  if('timestampValue' in v) return v.timestampValue;
  if('mapValue' in v) return _decodeFsFields((v.mapValue&&v.mapValue.fields)||{});
  if('arrayValue' in v){ var arr=(v.arrayValue&&v.arrayValue.values)||[]; return arr.map(_decodeFsValue); }
  return null;
}
function _decodeFsFields(fields){ var o={}; for(var k in fields){ o[k]=_decodeFsValue(fields[k]); } return o; }
async function _bankGet(docId){               // REST 우선, 실패 시 SDK 폴백(안전망)
  var _dbg=/[?&]dbg=1/.test(location.search), _t0=Date.now();
  var d=await _bankRestGet(docId);
  if(d){ if(_dbg && typeof clToast==='function') clToast('REST OK '+((Date.now()-_t0)/1000).toFixed(1)+'s'); return d; }
  if(_dbg && typeof clToast==='function') clToast('REST 실패\u2192SDK 폴백');
  try{ var sn=await db.collection('banks').doc(docId).get(); return sn.exists? sn.data() : null; }catch(_){ return null; }
}
async function _bankRestGet(docId){
  try{
    var url='https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents/banks/'+encodeURIComponent(docId)+'?key='+firebaseConfig.apiKey;
    var headers={};
    /* [2026-10-22] 토큰을 받을 때까지(reCAPTCHA) 1.5초를 기다렸다 — 공개 문서라 50ms 안에 있으면 붙이고 없으면 그냥 받는다(크리스 「문항 자료는 바로 받기」) */
    try{ if(firebase && firebase.appCheck){ var t=await Promise.race([firebase.appCheck().getToken(), new Promise(function(r){ setTimeout(function(){ r(null); },50); })]); if(t && t.token) headers['X-Firebase-AppCheck']=t.token; } }catch(_){}
    var res=await fetch(url,{headers:headers});
    if(!res.ok) return null;                 // 404=문서없음 등
    var j=await res.json();
    if(!j || !j.fields) return null;
    return _decodeFsFields(j.fields);
  }catch(e){ return null; }
}
// 과목 1개 로드(캐시→Firestore REST→샤드합치기) 후 applyBank
async function loadOneSubject(ex, sub){
  const ver=(ex.versions&&ex.versions[sub.code])||1;
  const ck='qb:'+ex.id+':'+sub.code+':v'+ver;
  let doc=null;
  try{
    const c=localStorage.getItem(ck);
    if(c){
      const w=JSON.parse(c);
      if(w && w.__qbts){                                       // 신형 캐시 {__qbts, d}
        if(!QB_TTL_MS || (Date.now()-w.__qbts)<=QB_TTL_MS) doc=w.d;   // TTL 이내만 사용
      }
      // 구형(타임스탬프 없는 raw)·TTL초과 → doc=null 유지 → 아래서 1회 갱신·신형 재기록
    }
  }catch(e){}
  if(!doc){
    const meta=await _bankGet(ex.id+'__'+sub.code);   // 일반 fetch 우선, 실패 시 SDK 폴백
    if(meta){
      /* [2026-10-15] 회차를 나눠 받으니 받은 만큼만 세면 「한국사 50문제」처럼 적게 나왔다(실제 300) — 머리 문서의 count 를 적어 둔다 */
      if(typeof meta.count==='number'){ (QB_META_COUNT[ex.id]=QB_META_COUNT[ex.id]||{})[sub.code]=meta.count; }
      if(Array.isArray(meta.shards) && meta.shards.length){
        /* [2026-09-02] 회차 샤딩: 예전엔 전 회차를 다 기다렸다.
         * 한국사 하나가 3,575KB · 12.8초였다. 학생은 한 회차만 푸는데 다섯을 기다린 셈이다.
         * 이제 **첫 회차만 기다리고 나머지는 뒤에서** 받는다.
         * 아예 안 받으면 안 된다 — 레벨테스트·복습·오답노트가 전 회차를 훑기 때문이다. */
        const 뿌리=ex.id+'__'+sub.code+'__';
        const 누적=[];
        const 얹기=function(){
          applyBank(ex, sub, { version:meta.version, cert:meta.cert, subject:meta.subject,
                               name:meta.name, questions:누적.slice() });
          try{ if(typeof rebuildQid==='function') rebuildQid(); }catch(_){}
        };
        /* [2026-10-22] 링크로 들어왔으면 그 문항이 든 회차를 맨 먼저 받는다 — 한국사는 첫 회차(26/8)부터 받아 링크한 25/10 이 늦게 왔다. 회차 이름의 숫자가 문항 id 앞 숫자와 맞는 것을 고른다(ksh76 ↔ 제76회 · t22 ↔ 2022년) */
        try{ var _dl=window._dlWant; if(_dl && _dl.cert===ex.id && _dl.qid){ var _qn=(String(_dl.qid).match(/^[A-Za-z]+(\d{2,4})/)||[])[1]; if(_qn){ var _hit=meta.shards.findIndex(function(sh){ var ns=String(sh).match(/\d{2,4}/g)||[]; return ns.some(function(n){ return n===_qn || n.slice(-2)===_qn.slice(-2) && n.length===4 && _qn.length===2; }); }); if(_hit>0){ meta.shards=[meta.shards[_hit]].concat(meta.shards.filter(function(_x,_i){ return _i!==_hit; })); } } } }catch(_){}
        const 첫=await _bankGet(뿌리+meta.shards[0]);
        if(첫 && Array.isArray(첫.questions)) 누적.push.apply(누적, 첫.questions);
        if(!누적.length){
          // 첫 샤드가 비었으면 종전대로 통째로 받는다(안전 폴백)
          const parts=await Promise.all(meta.shards.slice(1).map(function(sid){ return _bankGet(뿌리+sid); }));
          parts.forEach(function(pd){ if(pd && Array.isArray(pd.questions)) 누적.push.apply(누적,pd.questions); });
          if(!누적.length && Array.isArray(meta.questions)) doc=meta;
          else doc={ version:meta.version, cert:meta.cert, subject:meta.subject, name:meta.name, questions:누적 };
        } else {
          얹기();                                  // 첫 회차로 화면부터 세운다
          if(meta.shards.length>1){
            (async function(){                     // 나머지는 뒤에서
              /* [2026-10-22] 나머지 회차를 하나씩 차례로 받아, 링크 문항이 뒤 회차에 있으면 앞 회차를 다 기다렸다 — 한꺼번에 받고 오는 대로 얹는다 */
              await Promise.all(meta.shards.slice(1).map(function(sid){ return _bankGet(뿌리+sid).then(function(pd){ if(pd && Array.isArray(pd.questions)){ 누적.push.apply(누적,pd.questions); 얹기(); } }).catch(function(){}); }));
              // 다 온 뒤에만 캐시에 넣는다. 반쪽을 넣으면 다음에도 반쪽이 된다.
              try{
                const 온것={ version:meta.version, cert:meta.cert, subject:meta.subject,
                             name:meta.name, questions:누적 };
                const pfx='qb:'+ex.id+':'+sub.code+':v';
                for(let i=localStorage.length-1;i>=0;i--){ const k=localStorage.key(i);
                  if(k && k!==ck && k.indexOf(pfx)===0) localStorage.removeItem(k); }
                localStorage.setItem(ck,JSON.stringify({__qbts:Date.now(), d:온것}));
              }catch(_){}
            })();
          } else {
            doc={ version:meta.version, cert:meta.cert, subject:meta.subject, name:meta.name, questions:누적 };
          }
          if(!doc) return;   // 얹기로 이미 세웠다. 아래 캐시·applyBank 를 건너뛴다.
        }
      } else {
        doc=meta;   // 기존 단일 문서(하위호환 폴백)
      }
      try{
        // 같은 과목의 옛 버전 캐시 키 청소(잔재 누적·용량초과 방지)
        const pfx='qb:'+ex.id+':'+sub.code+':v';
        for(let i=localStorage.length-1;i>=0;i--){ const k=localStorage.key(i); if(k && k!==ck && k.indexOf(pfx)===0) localStorage.removeItem(k); }
        localStorage.setItem(ck,JSON.stringify({__qbts:Date.now(), d:doc}));
      }catch(e){}
    }
  }
  if(doc) applyBank(ex,sub,doc);
}
// 시험 1개의 과목들을 병렬 로드 (idempotent)
var loadingExams={};   // 진행 중인 로드 Promise(동시호출 중복 방지)
var _mastersPromise=null;
// 공유 마스터 4종(개념/표/그래프/암기) 단일 로드 promise. 받았으면 즉시 통과(각 로더가 promise 가드).
/* [2026-10-22] 마스터 모음 전체(.get())를 받지 않는다 — concepts 26,857장을 접속마다 읽어 10월 Firestore 비용이 9월의 6.5배였다.
   화면에 걸린 id 만 cptResolve·tblResolve·mnResolve·grpResolve·itvResolve 가 그때 하나씩 받는다(_mGet · index-2-engine.js) */
function ensureMasters(){
  if(!_mastersPromise) _mastersPromise=Promise.resolve();
  return _mastersPromise;
}
/* ===== [임시] 로딩 성능 측정: ?perf=1 접속 시에만 동작 (측정 후 제거) ===== */
var PERF=false; try{ if(/[?&]perf=1/.test(location.search)){ PERF=true; localStorage.setItem('certlab_perf','1'); } else if(localStorage.getItem('certlab_perf')==='1'){ PERF=true; } }catch(e){}
function _perfShow(msg){ try{ var b=document.getElementById('_perfBox'); if(!b){ b=document.createElement('div'); b.id='_perfBox'; b.style.cssText='position:fixed;left:8px;right:8px;bottom:70px;z-index:100001;background:#0C447C;color:#fff;padding:10px 12px;border-radius:12px;font-size:12px;font-weight:700;line-height:1.6;box-shadow:0 4px 16px rgba(0,0,0,.3);white-space:pre-wrap'; b.onclick=function(){ b.remove(); }; document.body.appendChild(b); b._lines=[]; } b._lines.unshift('⏱ '+msg); if(b._lines.length>8) b._lines.length=8; b.textContent=b._lines.join('\n')+'\n(탭하면 닫힘)'; }catch(e){} }
async function loadExam(examId){
  if(loadedExams[examId]) return;
  if(loadingExams[examId]) return loadingExams[examId];   // 이미 로딩 중이면 같은 작업 공유
  loadingExams[examId]=(async()=>{
    await loadManifest();
    // 마스터 4종(개념/표/그래프/암기)은 문제 목록 표시엔 불필요 → 백그라운드 로드(해설·개념 렌더 때만 필요)
    var _mp=ensureMasters();
    const ex=(MANIFEST.exams||[]).find(e=>e.id===examId);
    if(!ex){ loadedExams[examId]=true; return; }
    var _t0=PERF?((window.performance&&performance.now)?performance.now():Date.now()):0;
    await Promise.all((ex.subjects||[]).map(sub=>loadOneSubject(ex,sub)));   // 문제 뱅크 먼저 → 목록 즉시 표시
    loadedExams[examId]=true;
    rebuildQid();
    if(PERF){ try{ var _t1=(window.performance&&performance.now)?performance.now():Date.now(); var _ms=_t1-_t0; var _subs=(ex.subjects||[]).length; var _bytes=0,_qn=0; var _qb=qbOf(examId)||{}; try{ _bytes=JSON.stringify(_qb).length; }catch(e){} Object.keys(_qb).forEach(function(k){ (_qb[k].sets||[]).forEach(function(st){ _qn+=(st.questions||[]).length; }); }); var _ac=(typeof window.__acFail!=='undefined')?('AppCheck실패:'+window.__acFail):(typeof window.__acMs!=='undefined')?('AppCheck '+(window.__acMs/1000).toFixed(1)+'초'):'AppCheck ?'; var _line=certLabel(examId)+': '+(_bytes/1048576).toFixed(2)+'MB / '+(_ms/1000).toFixed(1)+'초 ('+_subs+'과목 '+_qn+'문항) · '+_ac; console.log('[PERF] '+_line); _perfShow(_line); }catch(e){} }
    // 마스터 로드 완료 시 1회 재렌더(선행학습 버튼·cpt/tbl/grp/mn 링크 채움)
    _mp.then(function(){ try{
      if(typeof renderMCQ!=='function' || typeof mqCert==='undefined' || mqCert!==examId || typeof mqScreen==='undefined') return;
      if(mqScreen==='home'){ renderMCQ(); return; }
      // 풀이화면: 해설을 이미 펼쳤거나 선행학습 모드일 때만 재렌더(마스터 링크 필요) — 문제만 읽는 중엔 깜빡임 방지. 위치·응답은 상태에서 복원됨
      if(mqScreen==='exam' && ((typeof mqShow!=='undefined' && Object.keys(mqShow).length>0) || (typeof mqConcept!=='undefined' && mqConcept))){ renderMCQ(); }
    }catch(e){} }).catch(function(){});
    // 적응형 데이터(map/diag/variants/변형풀) — 비차단·실패무시. 미준비 과목은 빈 룩업(Elo훅이 스킵).
    if(typeof loadAdaptiveSubject==='function'){
      Promise.all((ex.subjects||[]).map(function(sub){ try{ return loadAdaptiveSubject(examId, sub.code).catch(function(){return null;}); }catch(e){ return null; } }))
        .then(function(){ try{ if(typeof renderMCQ==='function' && typeof mqCert!=='undefined' && mqCert===examId && typeof mqScreen!=='undefined' && mqScreen==='home') renderMCQ(); }catch(e){} });
    }
  })();
  try{ await loadingExams[examId]; } finally { delete loadingExams[examId]; }
}
// 전체 로드(폴백·관리용; 진입 시엔 안 씀)
async function loadAllBanks(){
  await loadManifest();
  for(const ex of (MANIFEST.exams||[])) await loadExam(ex.id);
  rebuildQid();
}
function applyBank(ex,sub,doc){
  const qs=doc.questions||[];
  if(ex.type==='subjective'){
    const se=SUBJ_EXAMS[ex.id]; if(!se) return;
    const seen=new Set(se.questions.map(x=>x.id));
    qs.forEach(q=>{ if(!seen.has(q.id)){ seen.add(q.id); se.questions.push(Object.assign({_subj:sub.name||sub.code}, q)); } });
    return;
  }
  if(ex.type==='flashcard'){
    const _seen=new Set(D.map(c=>c.id));   // 이미 적재된 id — 중복 push 방지
    qs.forEach(c=>{ if(_seen.has(c.id)) return; _seen.add(c.id); const dispS=(c.cat&&BB_CAT[c.cat])?BB_CAT[c.cat]:sub.name; D.push({id:c.id, s:dispS, q:c.q,a:c.a,img:c.img||null,learn:c.learn||null,mn:c.mn||null,star:c.star||1,since:c.since||null,newType:c.newType||false,w:false,fav:false}); });
  } else {
    const qb=MCQ_EXAMS[ex.id]&&MCQ_EXAMS[ex.id].qb;
    if(!qb||!qb[sub.code]) return;
    const byset={},order=[];
    /* [2026-10-22] 한국사는 회차 번호 대신 「연/월」로 보인다 — 크리스 「25/3 <- 이런식으로 표현하자 · 25년3월이란 뜻이야」(기출1번방). 문항의 set 칸은 불변이라 그대로 두고 화면 목록 이름만 바꾼다. 76회 날짜는 공식 공고 재확인 필요 */
    const _KSH_YM={'74':'25/5','75':'25/8','76':'25/10','77':'26/2','78':'26/5','79':'26/8','80':'26/10'};
    const _labOf=function(st){ if(ex.id!=='koreanhistory') return st; var m=String(st).match(/제(\d+)회/); return (m&&_KSH_YM[m[1]])||st; };
    qs.forEach(q=>{ const lab=_labOf(q.set||'기출'); if(!byset[lab]){byset[lab]=[];order.push(lab);} const it={id:q.id,q:q.q,opts:q.opts,ans:q.ans,star:q.star,time:q.time,exp:q.exp}; if(q.img)it.img=q.img; if(q.imgnote)it.imgnote=q.imgnote; if(q.optImg)it.optImg=q.optImg; if(q.mn)it.mn=q.mn; if(q.jaryo)it.jaryo=q.jaryo; if(Array.isArray(q.blanks)&&q.blanks.length){ it.blanks=q.blanks; it.type='SA'; } else if(q.type && q.type!=='SA')it.type=q.type; if(q.calc!=null)it.calc=q.calc; if(q.set)it.set=q.set; /* [2026-07-20] 자료(표)·type(개수형 렌더)·calc(계산형)·set(오답노트 회차) 필드 보존. pol·fig는 앱 엔진 미사용이라 제외.
      [2026-08-25] blanks 를 실어 준다 — 한국어교육 113번(교수안 작성)처럼 객관식 은행에 섞인 주관식(SA) 문항이 있다.
      전에는 blanks 를 안 싣고 type='SA' 만 떼어 냈다(안 떼면 renderMcqExam 이 '데이터 오류' 배너를 띄웠다).
      이제 blanks 가 실제로 있을 때만 SA 로 넘기므로 그 오인은 그대로 막힌다. */ byset[lab].push(it); });
    qb[sub.code].sets=order.map(lab=>({label:lab,questions:byset[lab]}));
    // 최신 회차/연도가 위로 — 라벨 내 가장 큰 숫자 기준 내림차순
    const setKey=lab=>{ const ym=String(lab).match(/^(\d{2})\/(\d{1,2})$/); if(ym) return Number(ym[1])*100+Number(ym[2]); const m=String(lab).match(/\d+/g); return m?Math.max.apply(null,m.map(Number)):-1; };   // 「25/5」 꼴은 연·월로 견준다
    qb[sub.code].sets.sort((a,b)=>setKey(b.label)-setKey(a.label));
    /* [2026-08-25] 해설이 한 문항도 없는 회차는 목록에서 「해설 준비 중」으로 흐리게 보인다.
       숨기지 않는 이유 — 기출 문제 자체가 값이고, 회차 단위로 깔린 SEO 페이지가 빈 곳을 가리키게 된다.
       채워지는 순간 배지가 저절로 떨어지므로 따로 손댈 것이 없다. */
    qb[sub.code].sets.forEach(function(st){
      st._noexp = !(st.questions||[]).some(function(q){ return q && q.exp && Object.keys(q.exp).length; });
    });
  }
}
/* [2026-09-09] 다시 시도 단추를 붙인다.
 *
 * 왜 — 카톡 안 브라우저로 들어간 폰에서 이 줄이 떴는데, 잠시 뒤 같은 링크가 그냥 열렸다.
 * 잠깐 끊긴 것이었다. 그런데 손님에게는 되살릴 길이 없어 그대로 나가게 된다.
 * 친구가 보낸 링크를 눌러 처음 들어온 사람이 이 줄을 보면 그 사람은 다시 오지 않는다.
 * 오류 코드도 같이 적는다 — 여태 콘솔에만 찍혀서 손님도 우리도 무엇이 깨졌는지 못 봤다.
 * (같은 자리를 2026-09-08 에 검사기에서 다섯 번 만났다 — 화면엔 안 보이는 실패.)
 */
function showDataError(err){
  console.error('문제 데이터 로드 실패',err);
  if(window._dlLoad&&_dlLoad.on) return;   // 링크로 여는 중이면 불러오는 중 화면이 다시 해 보고, 안 되면 그 자리에 오류를 보인다(두 번 겹치지 않게)
  if(document.getElementById('dataErrBar')) return;      // 두 번 겹쳐 뜨지 않게
  var b=document.createElement('div');
  b.id='dataErrBar';
  b.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#b00020;color:#fff;padding:12px 10px;text-align:center;z-index:99999;font-size:14px;line-height:1.6';
  b.innerHTML='<div style="font-weight:700">문제를 불러오지 못했어요</div>'
    + '<div style="font-size:12px;opacity:.85;margin-top:2px">잠시 끊긴 것일 수 있어요. 한 번 더 눌러 보세요.</div>'
    + '<button id="dataErrRetry" style="margin-top:8px;padding:8px 20px;background:#fff;color:#b00020;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer">다시 시도</button>';
  var 코드='';
  try{ 코드=String((err && (err.code || err.name || err.message)) || '').slice(0,60); }catch(_){}
  if(코드){
    var c=document.createElement('div');
    c.style.cssText='font-size:12px;opacity:.65;margin-top:6px';
    c.textContent=코드;                                   // 오류 글은 textContent 로 — 그대로 넣으면 화면이 깨진다
    b.appendChild(c);
  }
  document.body.appendChild(b);
  var r=document.getElementById('dataErrRetry');
  if(r) r.onclick=function(){ location.reload(); };
}
showHome();

/* ===== 폰 백버튼: 앱 안에서 단계적으로 뒤로 (실수 종료 방지) ===== */
var clLastBack=0;
function clOpenOverlay(){
  var dl=document.querySelectorAll('.cl-dlg-ov'); if(dl.length){ var k=dl[dl.length-1].querySelector('.cl-dlg-no')||dl[dl.length-1].querySelector('.cl-dlg-ok'); return { classList:{ add:function(){ if(k) k.click(); } } }; }   // [2026-10-15] 자체 확인 창 — 뒤로 = 취소(알림은 확인)
  var ids=['conceptOfferPopup','reportSheet','csSheet','planPopup','refundPopup','loginPopup','inappPopup','milestoneBox','completeOv','userDropdown','delPopup','gradeLogOv','printSheet'];   // [2026-10-15] 페이지 꼴로 바꾼 셋도 뒤로 가기로 닫힌다
  for(var i=0;i<ids.length;i++){ var el=document.getElementById(ids[i]); if(el && !el.classList.contains('hidden')) return el; }
  return null;
}
function clToast(msg){
  var t=document.getElementById('clToast');
  /* [2026-10-15] UIUX_모바일 5부 나-1 — 길면 잘리던 한 줄(nowrap)을 풀고, 누르면 닫히고, 3초 띄운다 */
  if(!t){ t=document.createElement('div'); t.id='clToast'; t.className='cl-toast'; t.setAttribute('role','status'); t.onclick=function(){ t.style.opacity='0'; t.style.pointerEvents='none'; }; document.body.appendChild(t); }
  t.textContent=msg; t.classList.toggle('cl-toast-error',/오류|실패|못했|안 됐|안됐/.test(msg)); t.style.opacity='1'; t.style.pointerEvents='auto';
  clearTimeout(t._h); t._h=setTimeout(function(){ t.style.opacity='0'; t.style.pointerEvents='none'; },3000);
}
// 글/댓글 작성 후 서버(Cloud Function) 적립분을 폴링해 +NP 토스트 + 잔액 캐시 갱신
function clHandleBack(){
  var ov=clOpenOverlay();
  if(ov){ ov.classList.add('hidden'); return true; }
  if(typeof activeCert!=='undefined' && activeCert){
    if(typeof isMcqCert==='function' && isMcqCert(activeCert) && typeof mqScreen!=='undefined'){
      if(mqScreen==='mnlist'){ if(typeof auMnListBack==='function') auMnListBack(); return true; }
      if(mqInReview){ if(typeof mqBackToResult==='function') mqBackToResult(); return true; }
      if(mqScreen==='result'){ if(typeof mqBackHome==='function') mqBackHome(); return true; }
      if(mqScreen==='luhist'){ if(typeof luHistBack==='function'){ luHistBack(); } else if(typeof mqBackHome==='function'){ mqBackHome(); } return true; }
      if(mqScreen==='lusummary'){ if(typeof mqBackHome==='function') mqBackHome(); return true; }
      if(mqScreen==='exam'){ if(typeof mqBackHome==='function') mqBackHome(); return true; }
      if(mqScreen==='subjexam'){ if(typeof mqBackHome==='function') mqBackHome(); return true; }
      if(mqScreen==='bsquiz'){ if(typeof bsQuizBack==='function') bsQuizBack(); return true; }
      if(mqScreen==='basics'){ if(typeof bsClose==='function') bsClose(); return true; }   // 기초학습에서 뒤로 가기 = X(시험 홈으로)
      if(mqScreen==='home'){ showHome(); return true; }
    }
    showHome(); return true;   // 플래시카드 등 기타 과목 → 메인 홈
  }
  return false;   // 메인 홈 → 종료 단계
}
(function(){ try{
  history.replaceState({cl:'root'},'');
  history.pushState({cl:'app'},'');
  window.addEventListener('popstate', function(){
    /* [2026-11-13 크리스 「밑에 링크 안열려」] 문제가 열린 채로 다른 문항 링크(#q/…)를 누르면 해시만 바뀌는데
       popstate 가 같이 와서 뒤로가기로 처리돼 시험 홈으로 나갔다 — 문항 링크면 뒤로가기로 보지 않고 hashchange(tryQ)에 맡긴다. */
    if((location.hash||'').indexOf('#q/')===0) return;
    if(clHandleBack()){
      history.pushState({cl:'app'},'');                 // 재무장: 앱 안에 머무름
    } else {
      var now=Date.now();
      if(now-clLastBack<2000){ history.back(); }         // 2초 내 두 번째 → 종료
      else { clLastBack=now; clToast('한 번 더 누르면 종료됩니다'); history.pushState({cl:'app'},''); }
    }
  });
}catch(_){ } })();

function refreshCertCards(){
  ['realestate1','realestate2','koreanhistory','housing','housing2'].forEach(cert=>{
    const tag=document.getElementById('certTag-'+cert); if(!tag) return;
    // manifest에 이 시험이 과목과 함께 있으면 데이터 있음(lazy 로드 전이라도). 폴백: 로드된 문항수.
    let has=false;
    try{ const ex=MANIFEST&&(MANIFEST.exams||[]).find(e=>e.id===cert); has=!!(ex&&ex.subjects&&ex.subjects.length); }catch(e){}
    if(!has && typeof certQuestionCount==='function') has=certQuestionCount(cert)>0;
    if(has){ tag.textContent='모의고사'; tag.classList.remove('soon'); }
    else { tag.textContent='준비 중'; tag.classList.add('soon'); }
  });
}
loadManifest().then(async ()=>{
  if(typeof refreshCertCards==='function') refreshCertCards();   // manifest 기반 — 로드 전이라도 정상 표시
  // lazy: 진입 시 전 과목 안 받고 '첫 시험 하나'만 — 이어풀기 대상 → 마지막 본 시험 → 없으면 안 받음
  let firstExam=null;
  try{ const a=JSON.parse(localStorage.getItem('certlab_mcq_active')||'null'); if(a&&a.cert) firstExam=a.cert; }catch(_){}
  if(!firstExam && typeof getLastCert==='function') firstExam=getLastCert();
  /* [2026-10-29] 링크로 들어왔으면 미리 받기를 건너뛴다 — 링크가 먼저 그 시험을 「마지막 본 시험」으로 적어, 레벨업 문항 하나 보려는데 회차 40여 개를 같이 받아 느린 망을 막았다 */
  if(firstExam && !(typeof _urlHasRoute==='function' && _urlHasRoute()) && MANIFEST && (MANIFEST.exams||[]).some(e=>e.id===firstExam)){
    try{ await loadExam(firstExam); }catch(e){ console.error('첫 시험 로드 실패',e); }
  }
  rebuildQid();
  // 비동기 로딩 전에 빈 D로 굳은 카드 스냅샷을 실데이터로 재동기화
  if(typeof cards!=='undefined'){ cards=[...D]; filtered=[...cards]; current=0; }
  if(typeof activeCert!=='undefined' && activeCert==='bodybuilding' && typeof shuffleCards==='function' && cards.length){ shuffleCards(); current=0; }   // 로드 완료 시 생체면 새 순서
  if(typeof currentUser!=='undefined' && !currentUser && typeof srLoadLocal==='function') srLoadLocal();
  if(typeof refresh==='function') refresh();
  if(typeof mqOXLoad==='function') mqOXLoad();   // 저장된 O/X 복원(새로고침·오답노트용)
  /* [2026-08-26] 매니페스트가 선 뒤에 routeAfterAuth 를 **한 번 더** 부른다.
   * routeAfterAuth 는 onAuthStateChanged 안에서 불리는데, 로그인 복원은 localStorage 에서 와서
   * 대개 매니페스트(네트워크)보다 **먼저** 끝난다. 그때는 MANIFEST 가 아직 null 이라
   * 새로 넓힌 「마지막 본 시험으로 되돌아가기」가 옛 두 시험으로만 떨어져 안 먹는다.
   * `currentUser && !activeCert` 일 때만 도는 함수라 두 번 불러도 탈이 없고,
   * 여기서는 첫 시험 은행까지 실린 뒤라 enterCert 가 안전하다. */
  try{ if(typeof routeAfterAuth==='function') routeAfterAuth(); }catch(_){}
  var _resumed=false; try{ if(typeof mqAutoResume==='function') _resumed=mqAutoResume(); }catch(_){}
  if(!_resumed && typeof renderMCQ==='function' && typeof activeCert!=='undefined' && activeCert && isMcqCert(activeCert)) renderMCQ();
  // ?card= 딥링크 실행 (데이터 로드 완료 후 1회)
  if(typeof pendingLt!=='undefined' && pendingLt && typeof _ltEnterHooking==='function'){ var _lt2=pendingLt; pendingLt=null; pendingCard=null; pendingCardCert=null; setTimeout(function(){ try{ _ltEnterHooking(_lt2); }catch(_){} }, 200); }
  else if(typeof pendingCard!=='undefined' && pendingCard && typeof goToCard==='function'){ var _pc=pendingCard, _cc=(typeof pendingCardCert!=='undefined')?pendingCardCert:null; pendingCard=null; setTimeout(function(){ goToCard(_pc,_cc); }, 200); }
  // ?cert=appraiser 단독 딥링크 → 해당 과목으로 직행 (card 없을 때, D-day 메일 버튼 등)
  else if(typeof pendingCardCert!=='undefined' && pendingCardCert && typeof enterCert==='function'){ var _cc2=pendingCardCert; pendingCardCert=null; setTimeout(function(){ try{ enterCert(_cc2); window.scrollTo(0,0); }catch(_){} }, 200); }
  if(typeof cmLoadNoticeBar==='function') cmLoadNoticeBar();   // 공지 롤링바 — db·community.js 준비된 시점에 로드(첫 goHome이 db 전이라 비는 것 보강)
  if(typeof loadExamSchedules==='function') loadExamSchedules();   // 모든 렌더 후 시험일 정렬 재확인(모바일 경합 보강)
}).catch(showDataError);

/* ===== PWA: 홈 화면에 추가 (service worker 미사용 — 캐시 사고 방지) ===== */
(function(){
  // 캐시 안 하는 최소 SW 등록 → PWA 설치(beforeinstallprompt) 활성화. fetch를 네트워크로 직행시켜 옛 파일 캐시 사고 없음.
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('/sw.js').then(function(reg){ window._swReg=reg; }).catch(()=>{});
  }
})();
// 설치 신호 캡처 (있으면 원터치 설치에 사용)
let pwaPrompt=null;
window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); pwaPrompt=e; });
window.addEventListener('appinstalled', ()=>{ pwaPrompt=null; });
// ===== 복습 푸시: 권한 배너 + FCM 토큰 (크롬·안드로이드 / iOS 제외) =====
var _PUSH_VAPID='BK9KllMfvIRa1XUAtvPfl9hYIz7wmcYphIp4_zlvZfbvbPMltpN8jciCwHbho5uxHQUEmX77jDFZDs6LUB_d4zk';
var _pushBannerShown=false, _pushSynced=false;
function _pushIsIOS(){ var ua=navigator.userAgent; var isAnd=/android/i.test(ua); return !isAnd && (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)); }
function _pushSnoozed(){ try{ return Date.now() < (+localStorage.getItem('certlab_push_snooze')||0); }catch(_){ return false; } }
function _pushSnooze(){ try{ localStorage.setItem('certlab_push_snooze', String(Date.now()+7*86400000)); }catch(_){} }
function _pushTick(){
  try{
    if(!_pushSynced && typeof currentUser!=='undefined' && currentUser){ _pushSynced=true; _pushSyncIfGranted(); }
    _pushMaybePrompt();
  }catch(_){}
}
function _pushMaybePrompt(){
  try{
    if(_pushBannerShown) return;
    if(typeof currentUser==='undefined' || !currentUser) return;          // 토큰 대상 uid 필요
    if(typeof totalSolve==='function' && totalSolve()<10) return;          // 누적 10문제(전 시험 통합). 30이면 로그인 하루한도(20)를 못 넘어 이틀차에나 뜨는데, 그 전에 이탈해 토큰이 0이었다
    if(!('Notification' in window) || Notification.permission!=='default') return;
    if(_pushIsIOS() || _pushSnoozed()) return;
    if(typeof popOffer==='function') popOffer('push', 20, _pushShowBanner); else _pushShowBanner();   // [2026-10-15] 팝업 줄로
  }catch(_){}
}
function _pushShowBanner(){
  if(document.getElementById('pushBannerWrap')) return;
  _pushBannerShown=true;
  if(!document.getElementById('pushBannerCss')){
    var st=document.createElement('style'); st.id='pushBannerCss';
    st.textContent='#pushBannerWrap{position:fixed;left:0;right:0;bottom:0;z-index:9998;display:flex;justify-content:center;padding:0 12px calc(14px + env(safe-area-inset-bottom,0px));pointer-events:none}'
      +'#pushBanner{pointer-events:auto;width:100%;max-width:440px;background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(31,41,55,.18);padding:16px 16px 14px;animation:pbUp .42s cubic-bezier(.22,1,.36,1)}'
      +'@keyframes pbUp{from{transform:translateY(130%);opacity:.3}to{transform:translateY(0);opacity:1}}'
      +'#pushBanner .pb-top{display:flex;gap:12px;align-items:flex-start}'
      +'#pushBanner .pb-ic{flex:0 0 44px;height:44px;border-radius:12px;background:#EEF4FC;display:flex;align-items:center;justify-content:center}'
      +'#pushBanner .pb-title{font-size:16px;font-weight:800;color:#1F2937;margin:1px 0 2px}'
      +'#pushBanner .pb-desc{font-size:14px;color:#6B7280;line-height:1.5}'
      +'#pushBanner .pb-x{flex:0 0 auto;border:none;background:none;color:#C3C9D4;font-size:20px;cursor:pointer;line-height:1;padding:0 2px}'
      +'#pushBanner .pb-btns{display:flex;gap:8px;margin-top:12px}'
      +'#pushBanner .pb-btns button{flex:1;border:none;border-radius:12px;padding:10px;font-size:14px;font-weight:800;cursor:pointer}'
      +'#pushBanner .pb-later{background:#F1F3F7;color:#8A93A3}'
      +'#pushBanner .pb-allow{background:#185FA5;color:#fff}';
    document.head.appendChild(st);
  }
  var wrap=document.createElement('div'); wrap.id='pushBannerWrap';
  wrap.innerHTML='<div id="pushBanner"><div class="pb-top"><div class="pb-ic"><img src="icons/repeat.png" alt="" class="ic-img"></div>'
    +'<div style="flex:1;min-width:0"><div class="pb-title">복습 알림 받을까요?</div>'
    +'<div class="pb-desc">복습할 문제가 쌓이면 알려드려요. 까먹기 전에 콕 짚어 챙겨드릴게요.</div></div>'
     +'</div>'
    +'<div class="pb-btns"><button class="pb-later" onclick="_pushDismiss()">나중에</button>'
    +'<button class="pb-allow" onclick="_pushEnable()">알림 받기</button></div></div>';
  document.body.appendChild(wrap);
}
function _pushHideBanner(){
  var w=document.getElementById('pushBannerWrap'); if(!w) return;
  var b=document.getElementById('pushBanner');
  if(b){ b.style.transition='transform .3s ease,opacity .3s ease'; b.style.transform='translateY(140%)'; b.style.opacity='0'; }
  setTimeout(function(){ if(w&&w.parentNode) w.parentNode.removeChild(w); },320);
}
function _pushDismiss(){ _pushSnooze(); _pushHideBanner(); }
async function _pushEnable(){
  _pushHideBanner();
  try{
    var perm=await Notification.requestPermission();
    if(perm==='granted') await _pushRegisterToken();
  }catch(e){ console.error('push enable', e); }
}
async function _pushRegisterToken(){
  try{
    if(!firebase || !firebase.messaging) return;
    if(firebase.messaging.isSupported && !firebase.messaging.isSupported()) return;
    var reg = window._swReg || await navigator.serviceWorker.ready;
    var token = await firebase.messaging().getToken({ vapidKey:_PUSH_VAPID, serviceWorkerRegistration:reg });
    if(token && typeof currentUser!=='undefined' && currentUser && db){
      await db.collection('userData').doc(currentUser.uid).set({
        fcmTokens: firebase.firestore.FieldValue.arrayUnion(token),
        pushUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, {merge:true});
    }
  }catch(e){ console.error('fcm token', e); }
}
function _pushSyncIfGranted(){ try{ if(!_pushIsIOS() && ('Notification' in window) && Notification.permission==='granted') _pushRegisterToken(); }catch(_){} }

function pwaStandalone(){ return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true; }
/* [2026-10-14] 앱(TWA·설치앱)에서는 웹 결제로 이끄는 자리(.web-pay-only)를 숨긴다 — 플레이 정책.
 *   구글 플레이 결제를 붙이면 그 자리에 플레이 결제를 넣는다(크리스 「일구미처럼」). */
(function(){ try{ if(pwaStandalone() || /CertlabiOS\//.test(navigator.userAgent)) document.documentElement.classList.add('in-app'); }catch(_){} })();

/* ===== 랜딩(로그인 안 한 처음 손님) — 2026-10-14 =====
 * 잣대 네 단계를 Meta 픽셀·gtag 로 남긴다(일구미 권고 — 처음부터 걸어야 견줄 숫자가 생긴다):
 *   LandingView(랜딩 보임) → LandingCTA(시작 단추·바로 시작 칩) → LevelTestStart → LevelTestDone(index-3-mcq.js) */
function lpTrack(name, params){
  try{ if(typeof clTrackCustom==='function') clTrackCustom(name, params||{}); }catch(_){}
  try{ if(typeof gtag==='function') gtag('event', name, params||{}); }catch(_){}
}
var _lpSeen=false;
/* [2026-10-14] 끄는 스위치 — false 면 랜딩이 안 보이고 주소 끝 ?lp=1 로만 미리 본다.
 *   크리스 「한번 볼께」로 켠 채 둔다. 의견을 받아 고치는 동안 내려야 하면 false. */
var LP_ON=true;
function lpSync(){
  if(LP_ON===undefined) return;   // 이 파일이 다 돌기 전에 불리면 랜딩을 잘못 숨겨 깜빡였다(12-27)
  var w=document.getElementById('lpWrap'), h=document.getElementById('homeHero'); if(!w) return;
  var guest=!(typeof currentUser!=='undefined' && currentUser) && (LP_ON || /[?&]lp=1/.test(location.search));
  if(typeof currentUser!=='undefined' && currentUser){ try{ localStorage.setItem('cl_in','1'); }catch(_){} }   // 다음에 열 때 랜딩을 건너뛴다(index.html)
  w.classList.toggle('hidden', !guest);
  if(h) h.classList.toggle('hidden', guest);   // 랜딩 히어로가 같은 말을 하니 옛 히어로는 숨긴다
  if(guest) lpChips();
  if(guest && !_lpSeen){ _lpSeen=true; lpTrack('LandingView', { src:(location.search||'').slice(0,80) }); }
}
function lpGoList(which){
  lpTrack('LandingCTA', { which:which });
  var t=document.getElementById('homeExamList'); if(t) t.scrollIntoView({ behavior:'smooth', block:'start' });
  if(typeof _luToast==='function') _luToast('시험을 고르면 바로 무료 레벨테스트가 시작돼요');
}
/* [2026-10-14 크리스] 「바로 시작」은 시험이 임박한 것부터 · 3개씩 2줄(6칸).
 *   examSchedules 에 날짜가 앞으로 남은 시험만 D-day 를 붙여 앞에 둔다. 「다음 시험일」에 지난 날짜가 든 시험이 많아
 *   (2026-10-14 실측: 10개 중 8개 — 내년 일정이 아직 안 들어옴) 날짜를 모르는 칸은 많이 찾는 시험으로 채우고 D-day 를 안 붙인다. */
var LP_POP=['realestate1','realestate2','appraiser','housing','koreanhistory','sport2'];
var LP_SHORT={realestate1:'중개사 1차',realestate2:'중개사 2차',appraiser:'감평사',housing:'주택관리사',koreanhistory:'한국사',sport2:'생체2급 필기'};
var _lpOrder=null;
function lpChips(){
  if(_lpOrder===null && window.fetch){ _lpOrder={}; fetch('lp-order.json',{cache:'no-cache'}).then(function(r){ return r.ok?r.json():null; }).then(function(d){ if(d&&Array.isArray(d.order)){ _lpOrder=d; lpChips(); } }).catch(function(){}); }
  var box=document.querySelector('#lpWrap .lp-chips'); if(!box) return;
  var ex=(MANIFEST&&MANIFEST.exams)||[], has=function(c){ return !ex.length || ex.some(function(e){ return e&&e.id===c; }); };
  var lab=function(c){ if(LP_SHORT[c]) return LP_SHORT[c]; var e=ex.filter(function(x){ return x&&x.id===c; })[0]; return (e&&(e.label||e.name))||c; };
  var now=Date.now(), dm=(typeof _examDateMs!=='undefined'&&_examDateMs)||{};
  /* [2026-10-29 크리스 「밑에 시험 3개는 뭐야」] 날짜 모르는 칸은 고정 목록 말고 진척판 시험일 순서(lp-order.json · _도구/랜딩순서.py)로 채운다 */
  var od=(_lpOrder&&_lpOrder.d)||{}; dm=Object.assign({},dm);
  Object.keys(od).forEach(function(c){ var m=Date.parse(od[c]+'T00:00:00+09:00'); if(!(dm[c]>=now) && m>=now) dm[c]=m; });
  /* [2026-12-23 크리스 「나머지도 D-가 떠야지」] 공식 날짜가 아직 없는 시험은 올해 시험일로 짐작한 날(lp-order.json e)로 「D-24 예상」 */
  var oe=(_lpOrder&&_lpOrder.e)||{}, est={};
  Object.keys(oe).forEach(function(c){ var m=Date.parse(oe[c]+'T00:00:00+09:00'); if(!(dm[c]>=now) && m>=now){ dm[c]=m; est[c]=1; } });
  var list=Object.keys(dm).filter(function(c){ return dm[c]>=now && has(c); }).sort(function(a,b){ return dm[a]-dm[b]; });
  ((_lpOrder&&_lpOrder.order)||[]).concat(LP_POP).forEach(function(c){ if(list.indexOf(c)<0 && has(c) && !(od[c] && !(dm[c]>=now))) list.push(c); });   // 시험이 지난 칸은 뺀다
  list=list.slice(0,6);
  box.innerHTML='<span>시험이 가까운 것부터 · 누르면 바로 시작</span>'+list.map(function(c){
    var d=dm[c]>=now ? Math.ceil((dm[c]-now)/864e5) : null;
    return '<button type="button" onclick="lpGo(\''+c+'\')">'+cmEsc(lab(c))+(d!=null?'<small>D-'+d+(est[c]?' 예상':'')+'</small>':'')+'</button>';
  }).join('');
}
function lpGo(cert){ lpTrack('LandingCTA', { which:'chip', cert:cert }); if(typeof enterCert==='function') enterCert(cert); }
/* 랜딩 샘플: 실제 문제 화면처럼 고른 보기와 정답을 표시하고 전체 보기 해설을 연다. */
function lpSampleInit(){
  var sample=document.querySelector('#lpWrap #sample'); if(!sample) return;
  var opts=sample.querySelectorAll('.opt');
  function pick(n){
    opts.forEach(function(opt){
      var i=Number(opt.getAttribute('data-i'));
      opt.classList.toggle('cor',i===1);
      opt.classList.toggle('wr',i===n && i!==1);
      opt.classList.toggle('dim',i!==n && i!==1);
      opt.setAttribute('aria-pressed',String(i===n));
    });
    sample.querySelector('.exp').hidden=false;
    lpTrack('LandingSample',{pick:n});
  }
  opts.forEach(function(opt){
    opt.addEventListener('click',function(){pick(Number(opt.getAttribute('data-i')));});
    opt.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();opt.click();}});
  });
  var diag=document.querySelector('#lpWrap .mk-diag');
  if(diag){
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(entries){if(entries.some(function(e){return e.isIntersecting;})){diag.classList.add('on');io.disconnect();}},{threshold:.6});
      io.observe(diag);
    }else diag.classList.add('on');
  }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',lpSampleInit); else lpSampleInit();
/* 로그인했던 사람은 로그인 확인이 끝난 뒤 updateAuthBar 가 부른다 — 랜딩이 잠깐 보였다 사라지지 않게(12-27) */
document.addEventListener('DOMContentLoaded', function(){ setTimeout(function(){ if(document.documentElement.classList.contains('cl-guest')) lpSync(); }, 0); });
// 프로필 메뉴: 홈 화면에 추가
async function addToHome(e){
  if(e){ e.stopPropagation(); }
  const dd=document.getElementById('userDropdown'); if(dd) dd.classList.add('hidden');
  const ua=navigator.userAgent;
  const isAndroid=/android/i.test(ua);
  const isIOS=!isAndroid && (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints>1));
  if(pwaStandalone()){ alert('이미 앱으로 설치되어 실행 중이에요.'); return; }
  /* [2026-10-13] 안드로이드는 플레이스토어 앱(kr.certlab.app · 공개 확인)으로 보낸다 — 홈 화면 바로가기보다
   *   알림·전체 화면이 안정적이다. 크롬 설치 신호(pwaPrompt)가 있어도 앱이 먼저다. */
  if(isAndroid){
    try{ clTrackCustom('PlayStoreClick', { source:'addToHome' }); }catch(_){}
    location.href='https://play.google.com/store/apps/details?id=kr.certlab.app';
    return;
  }
  if(pwaPrompt){                      // 안드로이드·크롬·엣지: 원터치 설치
    pwaPrompt.prompt();
    try{ await pwaPrompt.userChoice; }catch(_){}
    pwaPrompt=null; return;
  }
  if(isIOS){                           // 아이폰: 사파리 공유 안내 (alert — 무조건 닫힘)
    alert('아이폰에서 홈 화면에 추가하기\n\n1) 사파리 하단 공유 버튼(↑)을 누르세요\n2) "홈 화면에 추가"를 선택하세요\n3) 오른쪽 위 "추가"를 누르면 끝!');
    return;
  }
  // 그 외(설치 신호 없음) — 기기별 안내
  if(isAndroid){
    alert('안드로이드에서 홈 화면에 추가하기\n\n1) 크롬 오른쪽 위 ⋮(점 3개) 메뉴를 누르세요\n2) "앱 설치" 또는 "홈 화면에 추가"를 선택하세요\n\n메뉴에 안 보이면 잠시 후 다시 시도해 주세요.');
    return;
  }
  alert('PC에서 홈 화면(바탕화면)에 추가하기\n\n크롬·엣지 주소창 오른쪽의 설치 아이콘(⊕ 또는 모니터 모양)을 누르세요. 안 보이면 잠시 후 다시 시도해 주세요.');
}

/* ===== 시험장용 인쇄 ===== */
let prScope='all',prSubsSel=null,prMnemonic=true,prFold=false;
function prCardsFor(s){let b=(cards||[]).slice();if(s==='wrong')b=b.filter(c=>srMastery(c)==='weak'||srMastery(c)==='learning');return b;}
function prSubjectsPresent(){let has={},out=[];(cards||[]).forEach(c=>{if(c&&c.s)has[c.s]=true;});(SUBJS||[]).forEach(s=>{if(has[s]){out.push(s);has[s]=false;}});(cards||[]).forEach(c=>{if(c&&c.s&&has[c.s]&&c.s!=='전체'){out.push(c.s);has[c.s]=false;}});return out;}
function prSelectedSubs(){let p=prSubjectsPresent();if(prSubsSel===null)return p.slice();return p.filter(s=>prSubsSel[s]);}
function prJsStr(s){return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\'");}
function prMnHTML(c){let m=c.mn;if(!m)return '';let code=(typeof m==='string')?m:(m.code||'');let desc=(m&&typeof m==='object'&&m.desc)?m.desc:'';if(!code)return '';return '<div class="pa-mn"><span class="lab">암기</span>'+code+(desc?' — '+desc:'')+'</div>';}
function openPrintSheet(){prScope='all';prMnemonic=true;prFold=false;prSubsSel=null;renderPrintSheet();document.getElementById('printSheet').classList.remove('hidden');}
function closePrintSheet(){document.getElementById('printSheet').classList.add('hidden');}
function prSetScope(s){prScope=s;renderPrintSheet();}
function prToggleSub(s){let p=prSubjectsPresent();if(prSubsSel===null){prSubsSel={};p.forEach(x=>{prSubsSel[x]=true;});}prSubsSel[s]=!prSubsSel[s];renderPrintSheet();}
function prToggleOpt(w){if(w==='mn')prMnemonic=!prMnemonic;else if(w==='fold')prFold=!prFold;renderPrintSheet();}
function renderPrintSheet(){let present=prSubjectsPresent();let allCnt=prCardsFor('all').length,wrongCnt=prCardsFor('wrong').length;let subs=prSelectedSubs();let sel=prCardsFor(prScope).filter(c=>subs.indexOf(c.s)>=0);let chips=present.map(s=>{let on=(prSubsSel===null)||prSubsSel[s];return '<label class="pr-sub-row"><input type="checkbox" '+(on?'checked':'')+' onchange="prToggleSub(\''+prJsStr(s)+'\')">' +s+'</label>';}).join('');let html='<button class="page-back" onclick="closePrintSheet()" aria-label="뒤로">←</button><h3>🖨️ 시험장용 인쇄</h3><p class="pr-desc">폰 반납 대비, 종이로 들고 갈 자료를 만듭니다.</p>'+'<div class="pr-lbl">범위</div><div class="pr-seg">'+'<button class="'+(prScope==='all'?'on':'')+'" onclick="prSetScope(\'all\')">전체 과목<span class="pr-cnt">'+allCnt+'문항</span></button>'+'<button class="'+(prScope==='wrong'?'on':'')+'" onclick="prSetScope(\'wrong\')">오답 복습<span class="pr-cnt">'+wrongCnt+'문항</span></button></div>'+'<div class="pr-lbl">과목 (탭하여 켜고 끄기)</div><div class="pr-chips">'+chips+'</div>'+'<div class="pr-lbl">옵션</div><div class="pr-opts">'+'<label class="pr-opt"><input type="checkbox" '+(prMnemonic?'checked':'')+' onchange="prToggleOpt(\'mn\')"> 암기코드 포함</label>'+'<label class="pr-opt"><input type="checkbox" '+(prFold?'checked':'')+' onchange="prToggleOpt(\'fold\')"> 접지형(질문↔답, 접어서 셀프테스트)</label></div>';if(sel.length===0){html+='<div class="pr-empty">'+(prScope==='wrong'?'오답(미숙·학습중) 카드가 아직 없습니다. 카드를 풀어 복습 이력이 쌓이면 채워집니다.':'선택한 과목에 카드가 없습니다.')+'</div>'+'<button class="pr-go" disabled>인쇄 / PDF로 저장</button>';}else{html+='<button class="pr-go" onclick="doPrint()">인쇄 / PDF로 저장 </button>';}document.getElementById('printSheetBody').innerHTML=html;}
function doPrint(){let subs=prSelectedSubs();let list=prCardsFor(prScope).filter(c=>subs.indexOf(c.s)>=0);if(!list.length)return;let groups={};subs.forEach(s=>{groups[s]=[];});list.forEach(c=>{if(!groups[c.s])groups[c.s]=[];groups[c.s].push(c);});let scopeLbl=prScope==='wrong'?'오답 복습':'전체 과목';let n=new Date();let ds=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');let body='<div class="pa-h"><span class="t">스포츠지도사 실기·구술 · '+scopeLbl+'</span><span class="m">CertLab · '+ds+'</span></div>';if(prFold)body+='<div class="pa-foldnote">✂ 가운데 점선을 따라 접으면 오른쪽 답이 가려집니다 — 질문을 보고 답해 본 뒤 펴서 확인하세요.</div>';subs.forEach(s=>{let g=groups[s];if(!g||!g.length)return;body+='<div class="pa-sub">'+s+' ('+g.length+')</div><div class="pa-cols">';g.forEach((c,i)=>{let mn=prMnemonic?prMnHTML(c):'';if(prFold){body+='<div class="pa-qa"><div class="pa-qcell"><span class="no">'+(i+1)+'.</span> '+(c.q||'')+'</div>'+'<div class="pa-acell"><div class="pa-a">'+(c.a||'')+'</div>'+mn+'</div></div>';}else{body+='<div class="pa-qa"><p class="pa-q"><span class="no">'+(i+1)+'.</span>'+(c.q||'')+'</p><p class="pa-a">'+(c.a||'')+'</p>'+mn+'</div>';}});body+='</div>';});let pa=document.getElementById('printArea');if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa);}pa.className=prFold?'pa-fold':'';pa.innerHTML=body;closePrintSheet();setTimeout(()=>{window.print();},60);}


/* ===== 커뮤니티 게시판 (2단계: 목록) ===== */
window._cmUserDoc = window._cmUserDoc || null;
function cmIsAdmin(){ return !!((window._cmUserDoc && window._cmUserDoc.isAdmin) || (currentUser && currentUser.email==='certlab.team@gmail.com')); }
function cmEsc(t){ return (t==null?'':String(t)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function cmTimeAgo(ts){
  if(!ts) return '';
  var d = ts && ts.toDate ? ts.toDate() : new Date(ts);
  var diff = (Date.now()-d.getTime())/1000;
  if(diff<60) return '방금';
  if(diff<3600) return Math.floor(diff/60)+'분 전';
  if(diff<86400) return Math.floor(diff/3600)+'시간 전';
  if(diff<2592000) return Math.floor(diff/86400)+'일 전';
  return (d.getMonth()+1)+'월 '+d.getDate()+'일';
}
async function cmLoadUserDoc(){
  if(!currentUser||!firebaseReady||!db){ window._cmUserDoc=null; return; }
  try{ var d=await db.collection('users').doc(currentUser.uid).get(); window._cmUserDoc=d.exists?d.data():{}; }catch(_){ window._cmUserDoc={}; }
}
/* [2026-11-16] 운영자 사칭 막기 — 새로 정하는 닉네임에 운영자·관리자·서트랩·CertLab·admin 같은 말을 못 넣는다.
 * 띄어쓰기·점·밑줄·하이픈을 빼고 소문자로 본다. 규칙(certlab-pay/firestore.rules nickOk)도 같은 검사. 이미 정한 닉네임은 그대로 둔다. */
function cmNickBanned(n){
  var s=String(n==null?'':n).toLowerCase().replace(/[\s._\-·]/g,'');
  return /(운영자|운영진|관리자|서트랩|certlab|admin|어드민)/.test(s);
}
function cmGetNick(){
  if(window._cmUserDoc && window._cmUserDoc.boardNick) return window._cmUserDoc.boardNick;
  if(currentUser && currentUser.displayName && !cmNickBanned(currentUser.displayName)) return currentUser.displayName;
  return '익명';
}
/* [2026-10-12] 게시판 주소 — 지인에게 후기를 부탁할 때 보낼 주소(크리스).
 *   #board/review · #board/sugg · #board/notice  그 게시판 목록
 *   #write/review[/시험id]                          후기 쓰기 화면(로그인 안 됐으면 로그인부터 · 시험을 미리 고름) */
function clRouteBoard(){
  var h=location.hash||'', m=h.match(/^#(board|write)\/(review|sugg|notice)(?:\/([a-z0-9_]+))?$/);
  if(!m || typeof openCommunity!=='function' || cmHidden()) return false;
  cmBoard=m[2]; openCommunity();
  if(m[1]==='write'){
    setTimeout(function(){
      if(typeof cmOpenWrite==='function') cmOpenWrite();
      var cs=document.getElementById('cmwCert');
      if(m[3] && cs && [].some.call(cs.options, function(o){ return o.value===m[3]; })) cs.value=m[3];
    }, 260);
  }
  return true;
}
function clRouteFromHash(){
  var h=location.hash||''; var m=h.match(/^#post\/(.+)$/);
  if(!m||!m[1]) return clRouteBoard();
  var id=decodeURIComponent(m[1]);
  if(typeof openCommunity==='function') openCommunity();
  setTimeout(function(){ if(typeof cmOpenDetail==='function') cmOpenDetail(id); }, 220);
  return true;
}
(function(){
  function tryRoute(n){
    if(typeof firebaseReady!=='undefined' && firebaseReady && typeof openCommunity==='function'){ clRouteFromHash(); return; }
    if(n>0) setTimeout(function(){ tryRoute(n-1); }, 300);
  }
  function isCm(){ return /^#(post|board|write)\//.test(location.hash||''); }
  window.addEventListener('load', function(){ if(isCm()) tryRoute(20); });
  window.addEventListener('hashchange', function(){ if(isCm()) clRouteFromHash(); });
})();

// ===== [2026-07-20] 시험 딥링크: /#{certId} → 해당 시험 바로 진입 (광고·안내용 고정 URL) =====
// 예: /#appraiser(감평 1차), /#appraiser2(감평 2차), /#realestate1 … 카드가 있는 시험만(certCard-{id}) 유효.
// #post/·#account-delete 등 기존 해시 라우팅은 건드리지 않는다. 진입 후 해시는 지워 백버튼 트랩과 충돌 방지.
(function(){
  function certWanted(){
    var h=location.hash||'';
    if(!h || h==='#' || h.indexOf('#post/')===0 || h.indexOf('#q/')===0 || h==='#account-delete') return null;
    if(h.indexOf('#board/')===0 || h.indexOf('#write/')===0) return null;   // 게시판 주소(clRouteBoard)
    try{ return decodeURIComponent(h.slice(1)); }catch(_){ return null; }
  }
  function go(id){ enterCert(id); }
  function tryCert(n){
    var id=certWanted(); if(!id) return;
    var ready = typeof firebaseReady!=='undefined' && firebaseReady && typeof enterCert==='function';
    if(ready && document.getElementById('certCard-'+id)){ go(id); return; }
    if(n>0) setTimeout(function(){ tryCert(n-1); }, 300);   // 매니페스트 카드·firebase 준비 대기 (최대 6초)
  }
  window.addEventListener('load', function(){ tryCert(20); });
  window.addEventListener('hashchange', function(){ tryCert(6); });
})();

// ===== [2026-07-20] 문제 딥링크: /#q/{cert}/{qid} → 해당 회차 진입 + 그 문제로 점프 (공유·광고·빠른 찾기용) =====
(function(){
  function _split(rest){
    var sl=rest.indexOf('/'); if(sl<1) return null;
    try{ return {cert:decodeURIComponent(rest.slice(0,sl)), qid:decodeURIComponent(rest.slice(sl+1))}; }catch(_){ return null; }
  }
  /* [2026-08-23] 쿼리 형태(?q=시험/문항id)도 받는다.
     안드로이드 앱(TWA)이 이미 떠 있는 상태에서 해시만 다른 주소를 누르면 **이동이 일어나지 않아**
     앱이 앞으로 나오기만 하고 화면은 홈 그대로였다(해시 변경은 재로드를 부르지 않는다).
     쿼리는 주소의 앞부분이라 진짜 이동이 일어나 딥링크가 산다.
     공유·광고에는 ?q= 를 쓰고, #q/ 는 종전대로 계속 받는다. */
  function qWanted(){
    var h=location.hash||'';
    if(h.indexOf('#q/')===0) return _split(h.slice(3));
    try{
      var qs=new URLSearchParams(location.search||''), v=qs.get('q');
      if(v) return _split(v);
    }catch(_){}
    return null;
  }
  async function openQ(cert, qid){
    if(!_isKnownCert(cert) && !(await _certOk(cert))){ if(!MANIFEST) return false; /* [2026-12-30] 시험 목록을 못 받은 것 — 모르는 시험이 아니다 */ _badCertHome(); return 'bad'; }   // [2026-11-16] 모르는 시험 id 는 홈으로 — 다시 열기(_retry)도 안 한다
    /* [2026-10-17] 링크가 7~9초 걸렸다 — 시험 다섯 과목을 다 받은 뒤에 문제로 갔다(크리스 「링크 누르면 넘어가는데 왜 이리 오래걸리냐」 → 「고친다 — 그 회차만 먼저」).
       문항 id 에 과목 코드가 있으면(adm26_s1_1 → s1) 그 과목만 먼저 받아 띄우고, 나머지는 뒤에서 받는다. 과목을 모르면 종전대로 다 받는다. */
    var _fast=false;
    /* [2026-10-17] 레벨업 문항(id 에 _lv_)은 기출 색인에 영영 안 선다 — 시험 전체를 받고 5초를 더 기다린 뒤에야 레벨업 길로 가 11초 걸렸다
       (크리스 텔레그램 링크 → 첫 화면만 보임). 레벨업이면 곧장 goToCard 로 간다. */
    if(/_lv_/.test(String(qid)) && typeof goToCard==='function'){
      try{ await goToCard(qid, cert); }catch(_){ return false; }
      var _lq=(typeof mqQuestions==='function')?mqQuestions():[];
      return !!(_lq && _lq.length===1 && _lq[0] && _lq[0].id===qid);
    }
    try{ if(typeof loadedExams!=='undefined' && !loadedExams[cert] && typeof loadOneSubject==='function' && typeof loadManifest==='function'){
      await loadManifest(); var _ex=(MANIFEST.exams||[]).find(function(e){return e.id===cert;});
      var _sb=_ex && (_ex.type||'mcq')==='mcq' && (_ex.subjects||[]).find(function(s){ return String(qid).indexOf('_'+s.code+'_')>=0; })
        /* [2026-10-19] id 가 과목 코드를 안 품는 시험(공인중개사 intro25_5 · 과목 re1_intro)은 빠른 길을 못 타 시험 전체를 받았다 — 판을 올릴 때마다 처음부터 다시 받아 링크가 안 넘어가는 듯 느렸다(크리스 「링크 눌러도 이동안해」 「느린걸지도」). 과목 코드 끝 마디(intro)로 id 머리를 맞춘다 */
        || (_ex.subjects||[]).find(function(s){ var t=String(s.code||'').split('_').pop(); return t.length>=3 && new RegExp('^'+t+'[a-z]*\\d').test(String(qid)); });
      if(_sb){ await loadOneSubject(_ex,_sb); if(typeof rebuildQid==='function') rebuildQid(); _fast=!!(typeof MCQ_QID2CS!=='undefined' && MCQ_QID2CS[qid]); }
    } }catch(_){ _fast=false; }
    /* [2026-12-30] 과목을 알면 시험 전체는 문제·개념을 띄운 뒤에 받는다. 과목을 모르면 다 받기 시작하되, 이 문항이 든 회차가 오면 나머지를 안 기다린다 */
    var _full=null;
    if(!_fast){ try{ if(typeof loadExam==='function') _full=loadExam(cert); }catch(_){}
      if(_full){ var _end=false; _full.then(function(){ _end=true; },function(){ _end=true; });
        while(!_end && !(typeof MCQ_QID2CS!=='undefined' && MCQ_QID2CS[qid])) await new Promise(function(r){ setTimeout(r,100); });
        _fast=!_end; } }
    var cs=(typeof MCQ_QID2CS!=='undefined')?MCQ_QID2CS[qid]:null;
    /* [2026-10-17] 회차가 뒤에서 조금씩 붙어 링크를 받는 순간엔 색인에 없을 때가 있다 — 그러면 레벨업 길(goToCard)로 빠져
       마스터 자료를 다 기다리느라 6~9초 걸렸다(크리스 「왜 못고쳐」 → 함수 시각을 재서 찾음). 기출 문항이면 곧 색인에 선다 — 0.15초마다 다시 보고, 5초 안에 안 서면 그때 레벨업 길로. */
    /* [2026-12-23] 번호에 _lv_ 가 없는 레벨업 문항(real_v_aprs_def 등)은 색인에 영영 안 서서 5초를 다 기다렸다(크리스 「열리는데 한 5초」) — 기다리는 동안 레벨업 문서를 같이 보고, 거기 있으면 바로 레벨업 길로 */
    var _lvHit=false;
    if(!cs && typeof window._lvGet==='function'){ try{ var _lmx=(typeof MANIFEST!=='undefined'&&MANIFEST&&(MANIFEST.exams||[]).find(function(e){return e&&e.id===cert;})); ((_lmx&&_lmx.subjects)||[]).forEach(function(s){ if(s&&s.code) window._lvGet(cert+'__'+s.code+'__variantq').then(function(j){ if(j && JSON.stringify(j).indexOf('"'+qid+'"')>=0) _lvHit=true; }); }); }catch(_){} }
    for(var _w=0; !cs && !_lvHit && _w<33; _w++){ await new Promise(function(r){ setTimeout(r,150); }); if(typeof rebuildQid==='function') rebuildQid(); cs=(typeof MCQ_QID2CS!=='undefined')?MCQ_QID2CS[qid]:null; }
    // [2026-08-04] 레벨업(variantq)도 #q/ 로 열리게 — 기출 색인에 없으면 goToCard 로 넘긴다.
    //  레벨업은 회차(set)가 없어 기존 '회차 진입 + 번호 점프' 경로를 못 탄다. goToCard 는 그 자격증의
    //  과목을 전수로 훑어(캐시 없으면 Firestore 직독 폴백) 찾으면 단독 1문항 리뷰로 띄운다 —
    //  mqInReview 라 채점·레벨 변동·해설열람 기록이 남지 않는다. URL 에 과목을 안 넣어도 되는 이유다.
    if(!cs){
      if(typeof goToCard!=='function') return false;
      try{ await goToCard(qid, cert); }catch(_){ return false; }
      var _q=(typeof mqQuestions==='function')?mqQuestions():[];
      return !!(_q && _q.length===1 && _q[0] && _q[0].id===qid);
    }
    if(typeof _isSubjCert==='function' && _isSubjCert(cs.cert)) _fast=false;
    try{ await enterCert(cs.cert, false, _fast); }catch(_){}
    if(!_fast){ try{ if(typeof loadExam==='function') await loadExam(cs.cert); }catch(_){} }
    var qb=(typeof qbOf==='function')?qbOf(cs.cert):null, sub=qb&&qb[cs.sub]; if(!sub||!sub.sets) return false;
    var si=sub.sets.findIndex(function(s){return s.label===cs.lab;});
    /* [2026-10-19] 둘째 회차부터는 뒤에서 붙는다 — 색인엔 섰는데 회차 목록엔 아직 없어 링크가 첫 화면에 멈췄다(호텔경영사 hb24a_law_001). 5초까지 기다린다 */
    for(var _w2=0; si<0 && _w2<33; _w2++){ await new Promise(function(r){ setTimeout(r,150); }); qb=(typeof qbOf==='function')?qbOf(cs.cert):null; sub=qb&&qb[cs.sub]; if(sub&&sub.sets) si=sub.sets.findIndex(function(s){return s.label===cs.lab;}); }
    if(si<0) return false;
    var qi=sub.sets[si].questions.findIndex(function(x){return x&&x.id===qid;}); if(qi<0) return false;
    // [2026-08-11] 주관식(2차)은 객관식 렌더러로 열면 안 된다 — resumeMcqExam 은 보기·정답 기준이라
    //   asks/outline 문항에서 화면이 깨진다. 주관식 시험이면 startSubjExam 으로 회차에 들어가 그 문제로 옮긴다.
    if(typeof _isSubjCert==='function' && _isSubjCert(cs.cert)){
      if(typeof startSubjExam!=='function' || typeof renderMCQ!=='function') return false;
      startSubjExam(cs.sub, si);
      if(!subjRun) return false;
      subjRun.idx=qi; renderMCQ(); try{ window.scrollTo(0,0); }catch(_){}
      return true;
    }
    if(typeof resumeMcqExam!=='function' || typeof renderMCQ!=='function') return false;
    resumeMcqExam(cs.sub, si);
    /* [2026-10-21] 회차가 뒤에서 붙으면 sets 차례가 밀려 si 가 다른 회차를 가리킬 수 있다 — 번호(qi)만 믿으면 다른 회차의 같은 번호 문항이 떴다
       (기출1번방 curator/c25_29 → 다른 회차 29번). 문제 목록에서 id 로 다시 찾고, 없으면 회차를 id 로 다시 찾아 들어간다. */
    var _k=(typeof mqList!=='undefined'&&mqList)?mqList.findIndex(function(x){return x&&x.id===qid;}):-1;
    if(_k<0){ var _q2=qbOf(cs.cert), _s2=_q2&&_q2[cs.sub]; var _si2=_s2&&_s2.sets?_s2.sets.findIndex(function(st){ return (st.questions||[]).some(function(x){return x&&x.id===qid;}); }):-1;
      if(_si2>=0){ resumeMcqExam(cs.sub, _si2); _k=(mqList||[]).findIndex(function(x){return x&&x.id===qid;}); } }
    /* [2026-12-25] 검토 링크는 해설이 펼쳐진 채로 — 주소에 &exp=1 이 있으면 그 문제 해설을 펼친다(크리스 「링크 줄 때는 항상 그 해설 눌린 상태의 링크로」). 공유·광고 링크(exp 없음)는 그대로 */
    try{ if(/[?&]exp=1/.test(location.search||'') && typeof mqShow!=='undefined' && mqShow) mqShow[qid]=true; }catch(_){}
    mqIdx=_k>=0?_k:qi; renderMCQ(); try{ window.scrollTo(0,0); }catch(_){}
    /* [2026-11-25] 링크로 바로 열면 출제분석 지도를 안 받아 ★중요도·단원 이름이 빠졌다(크리스 「중요도는 어디갔나」) — 문제를 띄운 뒤 그 과목 지도를 받아 같은 문제면 다시 그린다 */
    _afterConcepts(mqList&&mqList[mqIdx], function(){
      if(typeof loadAdaptiveSubject==='function'){ var _sv=cs.sub; loadAdaptiveSubject(cs.cert,_sv).then(function(b){ if(b && mqSub===_sv && mqList && mqList[mqIdx] && mqList[mqIdx].id===qid) renderMCQ(); }).catch(function(){}); }
      if(!loadedExams[cs.cert] && typeof loadExam==='function') loadExam(cs.cert).catch(function(){});
    });
    return true;
  }
  var _done=false;
  function tryQ(n){
    var w=qWanted(); if(!w){ _done=false; return; }
    if(_done) return;
    var ready = typeof firebaseReady!=='undefined' && firebaseReady && typeof enterCert==='function' && typeof MCQ_QID2CS!=='undefined';
    if(ready){
      _done=true;
      var _viaQuery = (location.hash||'').indexOf('#q/')!==0;
      try{ window._dlWant={cert:w.cert, qid:w.qid}; }catch(_){}
      /* [2026-11-02] 로그인한 폰에서 링크가 문제 대신 시험 홈에 멈췄다(크리스 텔레그램 호텔관리사 h21_2).
         못 열면 끝이었고, 열린 뒤 로그인·자료 로드 쪽이 화면을 덮어써도 되돌리지 않았다.
         못 열었거나 10초 안에 문제 화면이 사라지면 다시 연다. 사람이 화면을 건드렸으면 그대로 둔다. */
      var _again=0, _touched=false;
      try{ document.addEventListener('pointerdown', function(){ if(!(window._dlLoad&&_dlLoad.on)) _touched=true; }, true);   /* 불러오는 중 화면을 건드린 것은 세지 않는다 */ }catch(_){}
      function _retry(){ if(_again>=3 && window._dlLoad) _dlLoad.fail(); if(_again>=3 || _touched) return; _again++; setTimeout(_go, 1500); }
      function _gone(){ var c=qWanted(); return !_touched && c && c.cert===w.cert && c.qid===w.qid && typeof mqScreen!=='undefined' && (typeof activeCert==='undefined' || activeCert!==w.cert || (mqScreen!=='exam' && mqScreen!=='subjexam')); }
      function _go(){
        Promise.resolve(openQ(w.cert, w.qid)).catch(function(){ return false; }).then(function(ok){
          if(ok && window._dlLoad) _dlLoad.done();
          if(ok==='bad') return;
          /* 쿼리로 들어왔으면 열린 뒤 주소를 해시 형태로 정리한다 —
             ?q= 가 남아 있으면 앱이 앞으로 나올 때마다 이 문항으로 되돌아간다. */
          // [2026-12-26] 쿼리 딥링크의 exp=1을 해시 주소에도 남겨 새로고침·재시도 때 해설을 펼친다.
          if(ok && _viaQuery){ try{ history.replaceState(null,'',location.pathname+(new URLSearchParams(location.search||'').get('exp')==='1'?'?exp=1':'')+'#q/'+encodeURIComponent(w.cert)+'/'+encodeURIComponent(w.qid)); }catch(_){} }
          if(!ok){ _retry(); return; }
          var _t0=_again;
          [1000,3000,6000,10000].forEach(function(ms){ setTimeout(function(){ if(_again===_t0 && _gone()) _retry(); }, ms); });
        });
      }
      _go();
      return;
    }
    if(n>0) setTimeout(function(){ tryQ(n-1); }, 300);   // firebase·뱅크 로드 대기
  }
  window.addEventListener('load', function(){ tryQ(60); });   /* [2026-08-23] 9초 → 18초. 모바일 콜드 스타트가 9초를 넘겨 그냥 홈에 머무는 일이 있었다 */
  window.addEventListener('hashchange', function(){ _done=false; tryQ(10); });
  /* 앱이 뒤에 떠 있다가 앞으로 나오는 경우에도 한 번 더 본다(안드로이드 TWA) */
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && qWanted()) tryQ(10); });
  try{ if(document.readyState==='complete') tryQ(60); }catch(_){}   /* 이미 로드가 끝난 뒤 스크립트가 붙는 경우 */
  /* [2026-10-17] load(그림·글꼴까지 다 받음)를 기다리지 않고 바로 시작한다 — 문항 색인은 2초에 서는데 load 가 9초여서 링크가 9초 걸렸다.
     tryQ 는 준비될 때까지 0.3초마다 다시 보므로 일찍 불러도 안전하다(_done 으로 한 번만 연다). */
  try{ setTimeout(function(){ tryQ(60); }, 0); }catch(_){}
})();


/* 커뮤니티 이미지 업로드 (5단계) */


/* 마이페이지 (6단계) */
function cmHistDate(at){ if(!at) return ''; var d=new Date(at); return (d.getMonth()+1)+'/'+d.getDate(); }
function mpHistLabel(t){
  var m={signup:'가입 축하', ref_signup:'친구 초대 보상', ref_paid:'추천 결제 보상', ref_join:'초대받아 가입 보상', app_bonus:'앱 첫 로그인 혜택',
    board_post:'글 작성', board_comment:'댓글 작성', board_post_cancel:'글 삭제 회수',
    board_comment_cancel:'댓글 삭제 회수', purchase:'이용권 결제 사용', use:'이용권 결제 사용', event:'이벤트 보너스', event_refund:'합격 후기 환급'};
  return m[t]||t||'포인트 변동';
}
async function openMyPage(){
  if(!currentUser){ alert('로그인이 필요해요.'); if(typeof showLoginPopup==='function') showLoginPopup(); return; }
  var dd=document.getElementById('userDropdown'); if(dd) dd.classList.add('hidden');
  if(typeof mqStopTimer==='function') mqStopTimer();
  if(typeof mqStopOverTimer==='function') mqStopOverTimer();
  ['homeView','bodybuildingView','mcqView','communityView'].forEach(function(id){var el=document.getElementById(id); if(el) el.classList.add('hidden');});
  document.getElementById('myPageView').classList.remove('hidden');
  var _ft=document.querySelector('.footer'); if(_ft) _ft.classList.add('hidden');
  var cs=document.getElementById('certSwitch'); if(cs) cs.classList.remove('hidden');
  await cmLoadUserDoc();
  mpRenderHome();
}
/* ★ [2026-10-15 크리스] 「마이페이지 기능 켜고 끄기 → 토글 형태 · 마이페이지 형식 일구미랑 같게」
 *   일구미 본보기(_공용/일구미_마이페이지_본보기.html · ilgumi web/src/view.js myPageHtml)를 따랐다:
 *   프로필 머리(사진 52px) → 카드 하나(.my-list) 안에 줄을 죽 — 칸 제목으로 나누지 않는다(일구미 크리스 10-12 「계정 따로 나누지 않는다」).
 *   줄 = 이름 16px · 오른쪽에 지금 값 14px 회색 + › · 켜고 끄기는 스위치(.dg-switch 38×22) · 로그아웃·탈퇴는 맨 아래 › 없이, 탈퇴만 빨강. */
function _mpRow(label, small, onclick, cls){
  return '<button type="button" class="'+(cls||'')+'"'+(onclick?' onclick="'+onclick+'"':'')+'><span>'+label+'</span><small>'+(small||'')+'</small></button>';
}
function mpRenderHome(){
  var box=document.getElementById('mpBody'); if(!box) return;
  var nick=cmGetNick(); var email=(currentUser&&currentUser.email)||'';
  var _lots=(window._cmUserDoc && Array.isArray(window._cmUserDoc.mileageLots))?window._cmUserDoc.mileageLots:myMileageLots;
  var bal=(typeof mileageBalance==='function')?mileageBalance(_lots):0;
  var av=(currentUser&&currentUser.photoURL)
    ? '<span class="avatar big"><img src="'+cmEsc(_avatarUrl(currentUser.photoURL))+'" alt="" onerror="this.onerror=null;this.remove()"></span>'
    : '<span class="avatar big">'+cmEsc((nick||'U').charAt(0))+'</span>';
  var cert=activeCertId(), e=(typeof userEnt!=='undefined' && userEnt && userEnt[cert])||{};
  var st={ACTIVE:'이용중', EXPIRED:'만료'}[e.plan]||'무료 체험';
  var bn=window._cmUserDoc && window._cmUserDoc.boardNick;
  var _ents=(window._cmUserDoc && window._cmUserDoc.entitlements)||{}, _hasEnt=Object.keys(_ents).some(function(k){ var p=(_ents[k]||{}).plan; return p && p!=='FREE_TRIAL'; });
  var _noCm=cmHidden();
  var _isApp=(typeof pwaStandalone==='function' && pwaStandalone());
  var _isAnd=/android/i.test(navigator.userAgent);
  box.innerHTML=
    '<section class="my-head">'+av+'<div><b>'+cmEsc(nick)+'</b><p>'+cmEsc(email)+'</p></div></section>'
    +'<nav class="my-list">'
    + (chosenCertId() || _hasEnt ? _mpRow('이용권', cmEsc(certLabel(cert)||'')+' · '+st, 'mpShowEnts()', 'go') : _mpRow('이용권', '시험 고르기', 'mpPickCert()', 'go'))
    + _mpRow('포인트', bal.toLocaleString()+'P', 'mpShowHistory()', 'go')
    + (/CertlabiOS\//.test(navigator.userAgent) ? '' : _mpRow('친구 초대', '친구도 나도 9,900P', 'mpShowInvite()', 'go'))   /* 2026-12-22 아이폰 앱 — 친구 초대 포인트 숨김(크리스) */
    + _mpRow('결제 내역', '', 'mpShowPayments()', 'go')
    + (_noCm ? '' : _mpRow('내가 쓴 글', '', 'mpShowMyPosts()', 'go')
    + _mpRow('내가 쓴 댓글', '', 'mpShowMyComments()', 'go')
     + (bn ? _mpRow('닉네임', cmEsc(bn)+' · 변경 불가', '', 'still') : _mpRow('닉네임', '설정', 'mpChangeNick()', 'go')))
    /* [2026-10-13 크리스] 복습 알림 — 끄면 userData.pushOff=true(서버 runReviewPush 가 건너뜀) · 브라우저 권한은 안 건드린다 */
     + ((typeof CL_IOS_APP!=='undefined' && CL_IOS_APP) ? '' : '<div class="mp-alert-group">기본 알림</div><div class="my-row-static my-push"><span>복습 알림<small>복습할 때가 된 문제를 알려 드려요</small></span>'
     +   '<button type="button" class="dg-switch" id="mpPushSw" onclick="mpTogglePush()"><i class="dg-switch-knob"></i><span id="mpPushState">확인 중…</span></button></div>')
    + '<div class="mp-alert-group">마케팅 알림</div>'
    + '<div class="my-row-static my-push"><span>이벤트·할인 소식(메일·푸시)<small id="mpAdDate"></small></span>'
    +   '<button type="button" class="dg-switch" id="mpAdSw" onclick="mpToggleAd()"><i class="dg-switch-knob"></i><span id="mpAdState">꺼짐</span></button></div>'
    + '<div class="mp-alert-note">밤 9시~아침 8시엔 마케팅 알림을 보내지 않아요.</div>'
    + ((_isApp || (typeof CL_IOS_APP!=='undefined' && CL_IOS_APP)) ? _mpRow('앱', '앱으로 쓰는 중 ✓', '', 'still')
              : _mpRow(_isAnd ? '앱 설치하기' : '홈 화면에 추가', _isAnd ? '앱 첫 로그인 혜택 9,900P' : '', 'addToHome(event)', 'go'))
    + _mpRow('개인/보안', '', 'mpShowSecurity()', 'go')   // 2026-11-07 크리스 — 회원 탈퇴는 개인/보안 안으로
    + _mpRow('로그아웃', '', 'signOut()', '')
    +'</nav>';
  mpPushStateLoad(); mpAdShow();
}
/* 시험을 아직 안 고른 계정 — 홈의 시험 목록으로 */
function mpPickCert(){ goHome(); setTimeout(function(){ var el=document.getElementById('homeExamList'); if(el) el.scrollIntoView({block:'center'}); },60); }
function mpAdShow(){
  var d=window._cmUserDoc||{}, c=d.mailConsent||{}, on=c.ad===true && !(d.mailOptOut||{}).ad;
  var sw=document.getElementById('mpAdSw'), st=document.getElementById('mpAdState'), dt=document.getElementById('mpAdDate');
  if(sw) sw.classList.toggle('on', on);
  if(st) st.textContent=on?'켜짐':'꺼짐';
  if(dt){ var at=c.adAt && (typeof c.adAt.toDate==='function'?c.adAt.toDate():new Date(c.adAt));
    dt.textContent=at && !isNaN(at.getTime()) ? new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(at).replace(/-/g,'.')+' '+(on?'동의':'철회') : ''; }
}
async function mpToggleAd(){
  if(!currentUser) return;
  var sw=document.getElementById('mpAdSw'); if(sw && sw.disabled) return;
  var d=window._cmUserDoc||{}, on=(d.mailConsent||{}).ad===true && !(d.mailOptOut||{}).ad;
  if(sw) sw.disabled=true;
  try{
    var ref=db.collection('users').doc(currentUser.uid);
    await ref.update({'mailConsent.ad':!on,'mailConsent.adAt':firebase.firestore.FieldValue.serverTimestamp(),'mailOptOut.ad':on});
    var snap=await ref.get(); window._cmUserDoc=snap.data()||{}; mpAdShow();
  }catch(e){ alert('저장하지 못했어요. 잠시 후 다시 눌러 주세요.'); }
  finally{ if(sw) sw.disabled=false; }
}
function mpShowInvite(){
  var box=document.getElementById('mpBody'); if(!box) return;
  box.innerHTML='<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">←</button><span>친구 초대</span></div>'
    + ((typeof _refShareBlockHTML==='function') ? _refShareBlockHTML('mypage') : '');
}
function _mpPushSupported(){
  return !_pushIsIOS() && ('Notification' in window) && ('serviceWorker' in navigator)
    && !!(window.firebase && firebase.messaging && (!firebase.messaging.isSupported || firebase.messaging.isSupported()));
}
var _mpPushOn = false;
function _mpPushShow(t, on){ var s=document.getElementById('mpPushState'); if(s) s.textContent=t; var w=document.getElementById('mpPushSw'); if(w){ w.classList.toggle('on', !!on); w.classList.toggle('dis', t==='이 기기는 안 돼요'); } }
async function mpPushStateLoad(){
  if(!_mpPushSupported()){ _mpPushOn=false; _mpPushShow('이 기기는 안 돼요', false); return; }
  var d={};
  try{ var s=await db.collection('userData').doc(currentUser.uid).get(); d=s.exists?s.data():{}; }catch(_){}
  _mpPushOn = Notification.permission==='granted' && d.pushOff!==true;
  _mpPushShow(_mpPushOn?'켜짐':'꺼짐', _mpPushOn);
}
async function mpTogglePush(){
  if(!currentUser) return;
  if(!_mpPushSupported()){ alert('이 기기에서는 복습 알림을 받을 수 없어요.\n(아이폰은 아직 지원하지 않아요)'); return; }
  var ref=db.collection('userData').doc(currentUser.uid);
  if(_mpPushOn){
    try{ await ref.set({ pushOff:true }, {merge:true}); _mpPushOn=false; _mpPushShow('꺼짐', false); }catch(e){ alert('저장하지 못했어요. 잠시 후 다시 눌러 주세요.'); }
    return;
  }
  if(Notification.permission==='denied'){ alert('브라우저에서 이 사이트 알림이 막혀 있어요.\n주소창 왼쪽 자물쇠 → 알림 → 허용으로 바꾼 뒤 다시 눌러 주세요.'); return; }
  if(Notification.permission!=='granted'){
    var p; try{ p=await Notification.requestPermission(); }catch(_){}
    if(p!=='granted'){ _mpPushShow('꺼짐', false); return; }
  }
  await _pushRegisterToken();
  try{ await ref.set({ pushOff:false }, {merge:true}); _mpPushOn=true; _mpPushShow('켜짐', true); }catch(e){ alert('저장하지 못했어요. 잠시 후 다시 눌러 주세요.'); }
}
function mpShowHistory(){
  var box=document.getElementById('mpBody'); if(!box) return;
  var top='<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">\u2190</button><span>포인트 내역</span></div>';
  var hist=(window._cmUserDoc&&Array.isArray(window._cmUserDoc.mileageHistory))?window._cmUserDoc.mileageHistory.slice():[];
  hist.sort(function(a,b){return (b.at||0)-(a.at||0);});
  var h=top;
  if(!hist.length) h+='<div class="cm-empty">아직 내역이 없어요.</div>';
  hist.forEach(function(x){
    var amt=(x.a==null?0:x.a); var sign=amt>=0?'+':''; var cls=amt>=0?'plus':'minus';
    h+='<div class="hist"><div class="ht">'+cmEsc(mpHistLabel(x.t))+'<div class="hd">'+cmHistDate(x.at)+'</div></div><div class="ha '+cls+'">'+sign+amt.toLocaleString()+'</div></div>';
  });
  box.innerHTML=h;
}
/* ★ [2026-10-12 크리스] 내 이용권 — 무슨 시험 · 언제까지 · 몇 개월권 · 상태.
 *   「이용권 구매·연장」이 바로 결제창을 열면 어느 시험인지 모르고 결제할 수 있어, 먼저 이 화면을 둔다.
 *   자료는 users/<uid>.entitlements 하나만 쓴다(plan · expireAt · planDays). 결제 기록은 「결제 내역」 몫. */
function mpPlanLabel(days){
  var m = { 30:'1개월권', 90:'3개월권', 180:'6개월권', 365:'1년권',
            7:'1주권', 14:'2주권', 28:'4주권', 56:'8주권' };
  return m[days] || ((days || 0) + '일권');
}
function mpEntState(e){
  var now = Date.now();
  var exp = (e && e.expireAt && e.expireAt.toDate) ? e.expireAt.toDate().getTime()
          : (e && typeof e.expireAt === 'number' ? e.expireAt : 0);
  if (e && e.plan === 'CANCELED') return { 글:'취소', 색:'#8A7D6E', 바탕:'#F0EDE9', exp:exp };
  if (e && e.plan === 'ACTIVE' && exp > now) return { 글:'이용중', 색:'#0F6E56', 바탕:'#E6F4EF', exp:exp };
  return { 글:'만료', 색:'#8A7D6E', 바탕:'#F0EDE9', exp:exp };
}
function mpShowEnts(){
  var box = document.getElementById('mpBody'); if(!box) return;
  var top = '<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">←</button><span>내 이용권</span></div>';
  var doc = window._cmUserDoc || {};
  var ent = doc.entitlements || {};
  var 줄 = [];
  for (var k in ent) {
    var e = ent[k] || {};
    if (!e.plan || e.plan === 'FREE_TRIAL') continue;   // 무료 체험은 이용권이 아니다
    var s = mpEntState(e);
    줄.push({ cert:k, 상태:s, days:e.planDays });
  }
  /* 이용중을 위로, 그 안에서 만료일이 먼 것부터 */
  줄.sort(function(a,b){
    var pa = (a.상태.글==='이용중') ? 0 : 1, pb = (b.상태.글==='이용중') ? 0 : 1;
    return pa !== pb ? pa - pb : (b.상태.exp - a.상태.exp);
  });

  var h = top;
  if (!줄.length) {
    h += '<div class="cm-empty">아직 이용권이 없어요.</div>';
  } else {
    줄.forEach(function(x){
      var s = x.상태;
      var 날 = s.exp ? new Date(s.exp) : null;
      var 까지 = 날 ? (날.getFullYear()+'.'+(날.getMonth()+1)+'.'+날.getDate()) : '-';
      var 남음 = (s.글==='이용중' && s.exp) ? Math.ceil((s.exp - Date.now())/86400000) : 0;
       h += '<div class="mp-ent-row">'
        +   '<div style="display:flex;align-items:center;gap:8px">'
        +     '<span style="font-size:16px;font-weight:700;color:#2B3A4B">'+cmEsc(certFull(x.cert)||x.cert)+'</span>'
         +     '<span style="font-size:14px;font-weight:700;color:'+s.색+'">'+s.글+'</span>'
        +   '</div>'
        +   '<div style="margin-top:6px;font-size:14px;color:#5A6B7C">'
        +     cmEsc(mpPlanLabel(x.days)) + ' · ' + 까지 + ' 까지'
        +     (남음 > 0 ? ' <span style="color:#0F6E56">(' + 남음 + '일 남음)</span>' : '')
        +   '</div>'
        + '</div>';
    });
  }
  /* [2026-10-15] 플레이 결제가 붙은 앱(TWA)에선 이 단추를 보인다 — 숨기면 앱 안에서 이용권 창을 열 길이 무료 한도뿐이다(크리스 「결제창이 안뜬다」) */
   var _payCls = ((typeof CL_IOS_APP!=='undefined' && CL_IOS_APP) || (typeof _playReady === 'function' && _playReady())) ? '' : ' class="web-pay-only"';
   if (chosenCertId()) h += '<div'+_payCls+' style="margin:14px 16px 0"><div class="mp-buy-note">지금 보고 있는 시험의 이용권이에요.</div><button onclick="showPlanPopup()" '
    +  'style="width:100%;padding:12px;background:#185FA5;color:#fff;'
    +  'border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer">'
    +  '<img src="icons/card.png" alt="" class="ic-img ic-in"> ' + cmEsc(certFull(activeCertId())||'') + ' 이용권 구매·연장</button>'
     +  '</div>';
  box.innerHTML = h;
}
/* 2026-11-07 크리스 「마이페이지에 개인/보안 메뉴 만들고 이안에 탈퇴 만들고 이 안에 탈퇴 버튼 넣자」
 *   로그인 계정(무엇으로 들어왔는지) · 개인정보 처리방침 · 이용약관 · 회원 탈퇴(빨강 → 지금 쓰는 탈퇴 화면) */
function _mpLoginKind(){
  try{ if(!currentUser) return ''; if(String(currentUser.uid||'').indexOf('kakao:')===0) return '카카오';
    var p=(currentUser.providerData||[]).map(function(x){ return x&&x.providerId; });
    if(p.indexOf('google.com')>=0) return '구글'; if(p.indexOf('apple.com')>=0) return '애플'; if(p.indexOf('password')>=0) return '이메일';
  }catch(_){}
  return '';
}
function mpShowSecurity(){
  var box=document.getElementById('mpBody'); if(!box) return;
  var kind=_mpLoginKind(), email=(currentUser&&currentUser.email)||'';
  box.innerHTML='<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">\u2190</button><span>개인/보안</span></div>'
    +'<nav class="my-list">'
    + _mpRow('로그인 계정', cmEsc([kind, email].filter(Boolean).join(' · ')), '', 'still')
    + _mpRow('개인정보 처리방침', '', "location.href='privacy.html'", 'go')
    + _mpRow('이용약관', '', "location.href='terms.html'", 'go')
    + _mpRow('회원 탈퇴', '', 'showDeletePopup()', 'go danger-text')
    +'</nav>';
  window.scrollTo(0,0);
}
async function mpShowPayments(){
  var box=document.getElementById('mpBody'); if(!box) return;
  var top='<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">\u2190</button><span>결제 내역</span></div>';
  // ★★ [2026-10-12] **계좌 안내를 뺐다.** 크리스가 「취소했는데 남아 있다」로 보신 화면에
  //   카드로 낸 이용권 위에 입금 계좌가 떠 있었다 — 카드로 냈는데 또 입금하라는 꼴이다.
  //   index.html 에서는 10-12 에 계좌이체를 없앴는데(카드만 받는다) 이 화면만 남아 있었다.
  //   결제 내역은 **낸 것을 보여 주는 자리**이지 새로 내라는 자리가 아니다.
  var accBox='';
  box.innerHTML=top+'<div class="cm-loading">불러오는 중\u2026</div>';
  try{
    var snap=await db.collection('payments').where('uid','==',currentUser.uid).get();
    var rows=[]; snap.forEach(function(d){ rows.push(d.data()); });
    rows.sort(function(a,b){ var da=(a.createdAt&&a.createdAt.toDate?a.createdAt.toDate().getTime():0), db2=(b.createdAt&&b.createdAt.toDate?b.createdAt.toDate().getTime():0); return db2-da; });
    var h=top+accBox;
    if(!rows.length){ h+='<div class="cm-empty">결제 내역이 없어요.</div>'; box.innerHTML=h; return; }
    rows.forEach(function(p){
      var isCoupon=(p.paidByCoupon||p.discountCode);
      var cName=p.certName||certFull(p.certType||'')||'-';
      var plan=mpPlanName(p);
      var amt=isCoupon ? '0원 <span style="font-size:12px;color:#0F6E56">🎟 '+cmEsc(p.discountCode||'할인코드')+'</span>'
                       : (p.depositAmount!=null?p.depositAmount:(p.price||0)).toLocaleString()+'원';
      var mil=(!isCoupon&&p.mileageUsed>0)?(' <span style="font-size:12px;color:#C2611B">(+P '+p.mileageUsed.toLocaleString()+')</span>'):'';
      var st=mpPayStatus(p);
      var exp=mpExpiryText(p);
      var dt=(p.createdAt&&p.createdAt.toDate)?mpFmtDate(p.createdAt.toDate()):'';
      h+='<div class="hist" style="align-items:flex-start">'
        +'<div class="ht">'+cmEsc(cName)+' · '+plan
        +'<div class="hd">신청일 '+dt+(exp?(' · 만료 '+exp):'')+'</div></div>'
        +'<div style="text-align:right"><div style="font-weight:700;color:#2C2C2A">'+amt+mil+'</div>'
        +'<div style="margin-top:2px">'+st+'</div></div></div>';
    });
    box.innerHTML=h;
  }catch(e){ console.warn('mpShowPayments',e); box.innerHTML=top+accBox+'<div class="cm-empty">불러오지 못했어요.</div>'; }
}
function mpPlanName(p){
  // 지금 상품표에서 일수→이름, 없으면 옛 이름표(_LEGACY_PLAN_NAMES), 그래도 없으면 N일
  try{ var set=plansFor(p.certType); if(set){ var f=set.find(function(x){return x.d===p.planDays;}); if(f) return f.name; } }catch(_){}
  if(_LEGACY_PLAN_NAMES[p.planDays]) return _LEGACY_PLAN_NAMES[p.planDays];
  return (p.planDays!=null)?(p.planDays+'일'):'-';
}
function mpExpiryText(p){
  if(p.status==='revoked'||p.status==='rejected'||p.status==='pending') return '';
  // 해당 시험 이용권의 현재 만료일
  var ent=(window._cmUserDoc&&window._cmUserDoc.entitlements&&window._cmUserDoc.entitlements[p.certType])||null;
  if(!ent||!ent.expireAt) return '';
  var d=ent.expireAt.toDate?ent.expireAt.toDate():new Date(ent.expireAt);
  return mpFmtDate(d);
}
function mpPayStatus(p){
  var s=p.status;
   if(s==='revoked') return '<span class="mp-pay-status">철회</span>';
   if(s==='rejected') return '<span class="mp-pay-status">거절</span>';
   if(s==='pending') return '<span class="mp-pay-status">승인대기</span>';
  var ent=(window._cmUserDoc&&window._cmUserDoc.entitlements&&window._cmUserDoc.entitlements[p.certType])||null;
  var now=Date.now();
  var exp=ent&&ent.expireAt?(ent.expireAt.toDate?ent.expireAt.toDate().getTime():new Date(ent.expireAt).getTime()):0;
   if(ent&&ent.plan==='ACTIVE'&&exp>now) return '<span class="mp-pay-status on">이용중</span>';
   return '<span class="mp-pay-status">만료</span>';
}
function mpFmtDate(d){ return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate(); }
async function mpShowMyPosts(){
  var box=document.getElementById('mpBody'); if(!box) return;
  var top='<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">\u2190</button><span>내가 쓴 글</span></div>';
  box.innerHTML=top+'<div class="cm-loading">불러오는 중\u2026</div>';
  try{
    var snap=await db.collection('posts').where('authorUid','==',currentUser.uid).orderBy('createdAt','desc').limit(50).get();
    var h=top;
    if(snap.empty) h+='<div class="cm-empty">아직 쓴 글이 없어요.</div>';
    snap.forEach(function(doc){ var p=doc.data(); p._id=doc.id; h+=cmCardHTML(p); });
    box.innerHTML=h;
  }catch(e){ console.warn('mpShowMyPosts',e); box.innerHTML=top+'<div class="cm-empty">'+((/index/i.test(e.message||''))?'목록 인덱스가 필요해요. (콘솔에서 생성)':'불러오지 못했어요.')+'</div>'; }
}
async function mpShowMyComments(){
  var box=document.getElementById('mpBody'); if(!box) return;
  var top='<div class="mp-sub-top"><button class="cm-back" onclick="mpRenderHome()">\u2190</button><span>내가 쓴 댓글</span></div>';
  box.innerHTML=top+'<div class="cm-loading">불러오는 중\u2026</div>';
  try{
    var snap=await db.collectionGroup('comments').where('authorUid','==',currentUser.uid).orderBy('createdAt','desc').limit(50).get();
    var h=top;
    if(snap.empty) h+='<div class="cm-empty">아직 쓴 댓글이 없어요.</div>';
    snap.forEach(function(dc){
      var c=dc.data(); var pid=(dc.ref.parent&&dc.ref.parent.parent)?dc.ref.parent.parent.id:'';
      h+='<div class="cm-post" onclick="cmOpenDetail(\''+pid+'\')"><div class="cm-pe" style="-webkit-line-clamp:3">'+cmEsc(c.body||'').replace(/\n/g,'<br>')+'</div><div class="cm-pm"><span>'+cmTimeAgo(c.createdAt)+'</span></div></div>';
    });
    box.innerHTML=h;
  }catch(e){ console.warn('mpShowMyComments',e); box.innerHTML=top+'<div class="cm-empty">'+((/index/i.test(e.message||''))?'목록 인덱스가 필요해요. (콘솔에서 생성)':'불러오지 못했어요.')+'</div>'; }
}
async function mpChangeNick(){
  if(!currentUser) return;
  if(window._cmUserDoc && window._cmUserDoc.boardNick){ alert('닉네임은 한 번 정하면 바꿀 수 없어요.'); return; }
  var cur=cmGetNick(); if(cur==='익명') cur='';
  var nv=await clInput('새 닉네임을 입력해 주세요 (20자 이내)', cur, '저장');
  if(nv==null) return; nv=nv.trim();
  if(!nv){ alert('닉네임을 입력해 주세요.'); return; }
  if(nv.length>20){ alert('닉네임은 20자 이내로 해주세요.'); return; }
  if(cmNickBanned(nv)){ alert('운영자·관리자·서트랩 같은 말은 닉네임에 쓸 수 없어요.'); return; }
  try{
    await db.collection('users').doc(currentUser.uid).set({boardNick:nv},{merge:true});
    window._cmUserDoc=window._cmUserDoc||{}; window._cmUserDoc.boardNick=nv;
    mpRenderHome(); alert('닉네임이 변경됐어요.');
  }catch(e){ console.warn('mpChangeNick',e); alert('변경 중 오류가 났어요.'); }
}


/* 메인 공지바 + 오늘의 글 (7단계) */
var _cmNbItems=[], _cmNbIdx=0, _cmNbTimer=null;


/* 게시글 신고 (8a) */

