/* ===========================================================================
   seo-core.js — CertLab SEO 페이지 생성 코어 (admin.html · scripts/seo-gen.mjs 공용 단일 출처)
   추출: admin-3-qc.js 908~941 블록에서 이동(복제 아님) · 2026-08-03
   admin 쪽에는 글루(seoLog·seoGenerate)만 남는다.
   seoReadAllBanks(db) — db(Firestore compat 인스턴스)를 인자로 받는다.
     브라우저: seoReadAllBanks(db) / Node: compat SDK로 만든 db 전달.
   =========================================================================== */

/*
 * '(심화)' 를 뗐다. 과목명이 '한국사 심화' 라 제목에 '심화' 가 두 번,
 * '한국사' 도 두 번 들어갔다 - 네이버가 제목을 잘라 보여 주는데 앞이 죄다
 * 자격증 이름으로 먹혀 정작 회차가 안 보였다. 노출 1,573에 클릭 58(3.7%).
 */
const SEO_CERT_NAME={appraiser:'감정평가사',appraiser2:'감정평가사 2차',realestate1:'공인중개사 1차',realestate2:'공인중개사 2차',housing:'주택관리사보',housing2:'주택관리사 2차',koreanhistory:'한국사능력검정시험',bodybuilding:'보디빌딩',sport2:'생활스포츠지도사 2급 필기',laborattorney1:'공인노무사 1차',firemanager1:'소방시설관리사 1차',hesm:'건강운동관리사 1차',franchise:'가맹거래사 1차',consultant:'경영지도사 1차',tourguide:'국내여행안내사',hotelmgr:'호텔관리사'};
/*
 * 사람들이 실제로 검색창에 치는 줄임말. 정식 이름에 없는 것만 적는다.
 *
 * '한능검 74회 해설' 은 한 달에 569번 보여졌는데 클릭이 5번이었다(0.9%).
 * 그 말이 페이지 어디에도 없어서다 - 검색결과에서 내가 친 말이 굵게 안 나오면
 * 눈이 그냥 지나간다. 정식 이름이 이미 그 말을 품고 있으면(공인중개사 1차 →
 * 공인중개사) 아래 seoAlias 가 알아서 뺀다.
 */
/* [2026-08-26] 자격증 이름은 매니페스트를 폴백으로 쓴다.
 * SEO_CERT_NAME 에 안 적힌 자격증은 제목이 영문 코드로 나갔다 -
 * 「socialworker1 23회 인간행동과 사회환경 기출문제 해설」 같은 식으로 469장이 그랬다.
 * 아무도 그 말로 검색하지 않으니 있으나 마나 한 쪽이 된다.
 * seoReadAllBanks 가 매니페스트를 읽을 때 SEO_CERT_NAME_MF 를 채운다.
 * 손으로 적은 SEO_CERT_NAME 이 언제나 이긴다(다듬은 이름이라서). */
const SEO_CERT_NAME_MF={};
function seoCertName(cert){return SEO_CERT_NAME[cert]||SEO_CERT_NAME_MF[cert]||cert;}
const SEO_CERT_ALIAS={koreanhistory:'한능검',appraiser:'감평'};
const SEO_SUBJ_OVERRIDE={civil:'민법'};
/**
 * 과목명에서 자격증 이름과 겹치는 말을 뺀다.
 *
 * '한국사능력검정시험' + '한국사 심화' → '심화'.
 * 다 빠지면(과목명이 통째로 자격증 이름 안에 있으면) 빈 값을 준다 - 그대로 두면
 * '보디빌딩 보디빌딩 기출문제' 처럼 같은 말이 두 번 찍힌다.
 */
function seoSubjTrim(cname,subjName){/* [2026-09-02] 부분 문자열이 아니라 **낱말이 똑같을 때만** 뺀다.
   전에는 「감정평가사 2차」에 「감정평가」가 들어 있다고 통째로 빼서
   제목이 「감정평가사 2차 30회 및 보상법규 …」가 됐다(36장).
   702장 전수와 은행 과목명으로 견주니 달라지는 과목 10개가 다 좋아지는 쪽이었고,
   겹말 막이(보디빌딩 등)는 그대로 산다. */
const _cw=new Set(String(cname||'').split(/\s+/).filter(Boolean));return String(subjName||'').split(/\s+/).filter(w=>w&&!_cw.has(w)).join(' ');}
/** 정식 이름·과목에 이미 든 줄임말은 넣지 않는다. */
function seoAlias(cert,head){const a=SEO_CERT_ALIAS[cert];return (a&&head.indexOf(a)<0)?a:'';}
const SEO_CERT_ORDER=['appraiser','appraiser2','realestate1','realestate2','housing','housing2','koreanhistory','bodybuilding','sport2','laborattorney1','franchise','consultant','firemanager1','hesm','tourguide','hotelmgr'];
const SEO_STOP=new Set('관한 관하여 대한 대하여 설명으로 설명 옳은 옳지 않은 않는 것은 것을 것이 모두 고른 고르면 따름 경우 및 또는 모든 가장 바르게 틀린 맞는 해당하는 아닌 무엇 어느'.split(' '));
const SEO_STYLE=`
body{font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;background:#FDF8F5;color:#1e293b;max-width:760px;margin:0 auto;padding:20px 16px;line-height:1.6}
h1{font-size:22px;color:#0C447C;margin-bottom:6px} .sub{color:#64748b;font-size:14px;margin-bottom:16px}
.cta{display:inline-block;background:#0C447C;color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:700;margin:4px 0 18px}
.bc{font-size:13px;color:#94a3b8;margin-bottom:10px} .bc a{color:#0C447C;text-decoration:none}
.midcta{list-style:none;margin:14px 0}.cta2{display:block;text-align:center;background:#0C447C;color:#fff;text-decoration:none;padding:13px 16px;border-radius:12px;font-weight:700;font-size:15px}ul{list-style:none;padding:0;margin:0} .qitem{display:flex;gap:12px;padding:13px 14px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:9px}
.qno{font-weight:800;color:#0C447C;flex-shrink:0;min-width:34px} .qt{margin:0 0 7px;font-weight:600}.jaryo{margin:0 0 8px;padding:9px 11px;background:#F6F8FA;border:1px solid #e2e8f0;border-radius:8px}.jaryo p{margin:0 0 4px;font-size:14px;line-height:1.65}.jaryo p:last-child{margin-bottom:0}
.cc-dia{white-space:pre;font-family:ui-monospace,'D2Coding','Menlo','Courier New',monospace;font-size:12px;line-height:1.6;margin:6px 0;overflow-x:auto;-webkit-overflow-scrolling:touch;color:inherit;background:transparent;border:0}
.cc-eq{display:inline-block;font-family:ui-monospace,'D2Coding','Menlo','Courier New',monospace;font-size:13px;padding:0 2px}
.opts{margin:0 0 7px;padding-left:18px} .opts li{margin:2px 0} .o-cor{color:#0F6E56;font-weight:700}
.ans{margin:4px 0;font-size:13px;color:#0F6E56} .kws{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}
.kw{font-size:12px;color:#0C447C;background:#EAF0F9;border-radius:6px;padding:2px 8px}
footer{margin-top:24px;color:#94a3b8;font-size:13px;border-top:1px solid #e2e8f0;padding-top:14px} footer a{color:#0C447C}
`;
const SEO_FACTS_CSS='.facts{color:#334155;font-size:14px;margin:2px 0 10px;line-height:1.7}.save{color:#475569;font-size:13px;margin:6px 0 12px}';
/* [2026-09-15] 해설이 다 찬 쪽 8개만 단추를 「그 쪽 첫 문제」로 곧장 보낸다 (코덱스 답24 제안 ② · 크리스 허락).
   ⚠ sport2-s4 · hesm-hesm_psych 는 여러 해가 섞인 쪽이라 「1번」이 아니라 「첫 문제」다 — 글자도 그렇게 쓴다.
   나머지 쪽은 그대로 두어 같은 기간에 견준다. 첫 문항 id 는 서트랩헤드방이 라이브 은행에서 잰 값이다.
   주소는 ?q= — 안드로이드 앱이 떠 있으면 해시(#q/…)로는 안 옮겨 간다 (index-5-shell.js). */
const SEO_FIRSTQ={
  'housing-28-hm_acct.html':'hm28_acct_1','sport2-s4.html':'sphy2026_1','appraiser-35-acct.html':'a24_1',
  'realestate2-34-re2_public.html':'publiclaw23_1','hesm-hesm_psych.html':'hpsy2024_1','realestate1-34-re1_intro.html':'intro23_1',
  'housing-25-hm_civil.html':'hm25_civil_1','realestate2-34-re2_tax.html':'taxreg23_1'
};
/* 가입하면 저장되는 것 한 줄 — 밖으로 나가는 글이라 검수 전에는 비워 둔다(비면 안 그린다).
   검수 받을 초안: 「가입하면 오답·복습 진도·풀던 회차가 계정에 저장돼 다른 기기에서도 이어 풀 수 있어요. 하루 무료 문항도 5개에서 10개로 늘어요.」 */
const SEO_SAVE_LINE='가입하면 오답·복습 진도·풀던 회차가 계정에 저장돼 다른 기기에서도 이어 풀 수 있어요. 하루 무료 문항도 5개에서 10개로 늘어요.';
const SEO_STYLE_ADD='.exp{margin:8px 0 2px;border-top:1px dashed #e2e8f0;padding-top:8px}.ex-blk{margin:7px 0}.ex-h{font-size:12px;font-weight:800;color:#0C447C;margin-bottom:3px}.cc{background:#F4F7FB;border:1px solid #e2e8f0;border-radius:9px;padding:8px 10px;margin:4px 0}.cc-t{display:block;color:#0C447C;font-size:13px;margin-bottom:2px}.cc-d{margin:0;font-size:13px}.cc-cx{margin:4px 0 0;font-size:12.5px;color:#475569}.ex-o,.ex-ex{margin:2px 0;padding-left:18px}.ex-o li,.ex-ex li{margin:3px 0;font-size:13px}.ex-s{font-size:13px;color:#0F6E56;margin:5px 0 0}';
const SEO_QUIZ_CSS=`
.qbody{min-width:0;flex:1}.quiz-hint{font-size:12px;color:#64748b;margin:2px 0 7px}
.quiz-ready .opts li{border:1px solid #dbe3ec;border-radius:9px;padding:9px 11px;margin:6px 0;cursor:pointer;transition:background .15s,border-color .15s}
.quiz-ready .opts li:hover,.quiz-ready .opts li:focus-visible{border-color:#0C447C;background:#f4f8fc;outline:none}
.js-quiz .quiz-ready:not(.quiz-revealed) .o-cor{color:inherit;font-weight:inherit}
.js-quiz .quiz-ready .ans,.js-quiz .quiz-ready .exp{display:none}
.js-quiz .quiz-ready.quiz-revealed .ans,.js-quiz .quiz-ready.quiz-revealed .exp{display:block}
.quiz-ready .opts li.cor{border-color:#0F6E56;background:#eaf6f1;color:#0F6E56;font-weight:700}
.quiz-ready .opts li.wrong{border-color:#c24141;background:#fff1f1;color:#b42332;font-weight:700}
.quiz-reveal{background:none;border:0;padding:2px 0;color:#0C447C;text-decoration:underline;font:inherit;font-size:13px;cursor:pointer}
.js-quiz .quiz-ready.quiz-revealed .quiz-reveal{display:none}
.quiz-result{display:none;margin-top:12px;border-radius:10px;padding:12px 14px;font-size:13px}
.quiz-result b{display:block;font-size:14px}.quiz-result p{margin:4px 0 9px}.quiz-result a{display:inline-block;padding:8px 12px;border-radius:8px;background:#0C447C;color:#fff;text-decoration:none;font-weight:700}
.quiz-result-wrong,.quiz-result-correct{display:none}
.js-quiz .quiz-ready.quiz-wrong .quiz-result,.js-quiz .quiz-ready.quiz-correct .quiz-result{display:block}
.quiz-wrong .quiz-result{background:#f3f7fc;border:1px solid #dbe7f5}.quiz-wrong .quiz-result-wrong{display:block}
.quiz-correct .quiz-result{background:#f1f8f5;border:1px solid #d6ebe2}.quiz-correct .quiz-result-correct{display:block}
`;
const SEO_QUIZ_JS='<scr'+'ipt>(function(){document.body.classList.add("js-quiz");document.addEventListener("click",function(e){var choice=e.target.closest(".quiz-ready .opts li[data-choice]"),button=e.target.closest(".quiz-ready .quiz-reveal");var item=(choice||button)&& (choice||button).closest(".quiz-ready");if(!item||item.classList.contains("quiz-revealed"))return;item.classList.add("quiz-revealed");if(!choice)return;var right=item.querySelector(".opts li[data-choice="+item.dataset.answer+"]");if(right)right.classList.add("cor");if(choice===right){item.classList.add("quiz-correct")}else{choice.classList.add("wrong");item.classList.add("quiz-wrong")}});document.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.matches(".quiz-ready .opts li[data-choice]")){e.preventDefault();e.target.click()}})})()</scr'+'ipt>';
/* GA4 + Google Ads — SEO 정적 페이지 유입·리마케팅 계측. index.html 과 같은 ID 를 쓴다. */
const SEO_GA4_ID='G-RPZRZQ779J', SEO_ADS_ID='AW-18199166773';
const SEO_GTAG='<scr'+'ipt async src="https://www.googletagmanager.com/gtag/js?id='+SEO_GA4_ID+'"><\/script>\n<scr'+'ipt>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","'+SEO_GA4_ID+'");gtag("config","'+SEO_ADS_ID+'");<\/script>\n<scr'+'ipt>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","zma2zxb75d");<\/script>\n';
function seoEsc(t){if(t==null)return '';return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function seoClean(t){if(t==null)return '';t=String(t).replace(/<[^>]+>/g,'').replace(/\u00a0/g,' ').trim();return seoEsc(t);}
function seoKws(q){const toks=String(q||'').replace(/<[^>]+>/g,'').split(/\s+/);const out=[];for(let w of toks){w=w.replace(/[()\[\]?!.,\u00b7'"\u2018\u2019\u201c\u201d]/g,'').trim();if(w.length<2||SEO_STOP.has(w))continue;out.push(w);if(out.length>=5)break;}return out;}
function seoRound(s){const m=String(s||'').match(/제\s*(\d+)\s*회/);return m?m[1]:null;}
/* [2026-09-02] 관계도·수식 표식을 SEO 쪽에서도 푼다.
 *
 * 서트랩 1차 기출 해설 방이 찾았다 — 쪽에 `[dia] … [/dia]` 가 날것으로 찍히고 있었다
 * (41장 · 319번). `[eq]` 는 보기 안에서까지 새서 선택지가 통째로 안 읽혔다(16장 · 483번).
 *
 * 은행은 잘못이 없다. `[dia]` 로 담아 두는 것이 우리 규약이고 앱은 풀어 낸다
 * (index-4-learn.js:415). **SEO 쪽만 안 풀고 있었다.**
 *
 * ⚠ 자리표시(placeholder)를 쓰지 않는다. seoClean 이 그 표시를 건드릴 수 있다.
 *   글을 표식으로 **쪼개서** 조각마다 따로 다루고 다시 잇는다.
 * ⚠ &·<·> 를 먼저 바꾸는 순서가 중요하다. 안 그러면 화살표가 든 줄이 태그로 먹힌다.
 * ⚠ 푸는 것만으로는 폰에서 더 깨진다. 관계도 58개가 가장 좁은 것도 53칸인데 폰은 40칸쯤이다.
 *   앱은 고정폭 + overflow-x:auto 로 막아 뒀다(style.css:514). SEO 틀에도 같은 규칙을 넣는다.
 */
function seoEscRaw(t){
  return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function seoBlocks(t){
  if(t==null) return '';
  var s = String(t);
  var 나온것 = '';
  var 표 = /\[(dia|eq)\][ \t]*\r?\n?([\s\S]*?)\r?\n?[ \t]*\[\/\1\]/g;
  var 앞 = 0, m;
  while((m = 표.exec(s)) !== null){
    나온것 += seoClean(s.slice(앞, m.index));
    var 속 = seoEscRaw(m[2]);
    if(m[1] === 'dia'){
      나온것 += '<pre class="cc-dia">' + 속.replace(/\r?\n/g,'<br>') + '</pre>';
    } else {
      나온것 += '<span class="cc-eq">' + 속.replace(/\r?\n/g,' ').trim() + '</span>';
    }
    앞 = 표.lastIndex;
  }
  나온것 += seoClean(s.slice(앞));
  return 나온것;
}
function seoCard(c){if(typeof c!=='object'||c==null)c={d:String(c)};const t=seoClean(c.t||''),d=seoClean(c.d||''),cx=seoClean(c.cx||'');let s='';if(t)s+='<b class="cc-t">'+t+'</b>';if(d)s+='<p class="cc-d">'+d+'</p>';if(cx)s+='<p class="cc-cx">예: '+cx+'</p>';return s?'<div class="cc">'+s+'</div>':'';}
function seoQ(n,q,cert){
  const opts=q.opts||[], ans=q.ans;
  const ready=Number.isInteger(ans)&&ans>=1&&ans<=opts.length&&opts.length>=2&&q.id!=null&&String(q.id).trim()!=='';
  const appUrl=ready?'https://certlab.ai.kr/?q='+encodeURIComponent(cert)+'/'+encodeURIComponent(String(q.id)):'';
  const li=opts.map((opt,i)=>'<li'+((i+1)===ans&&typeof ans==='number'?' class="o-cor"':'')+(ready?' role="button" tabindex="0" data-choice="'+(i+1)+'"':'')+'>'+(i+1)+'. '+seoBlocks(opt)+'</li>');
  const exp=q.exp||{}, parts=[];
  const cards=(exp.c||[]).map(seoCard).filter(Boolean);
  if(cards.length)parts.push('<div class="ex-blk"><div class="ex-h">📘 개념</div>'+cards.join('')+'</div>');
  const os=(exp.o||[]).filter(x=>String(x).trim()).map(seoBlocks);
  if(os.length)parts.push('<div class="ex-blk"><div class="ex-h">🔍 보기별 해설</div><ol class="ex-o">'+os.map(x=>'<li>'+x+'</li>').join('')+'</ol></div>');
  const ex=(exp.ex||[]).filter(x=>String(x).trim()).map(seoBlocks);
  if(ex.length)parts.push('<div class="ex-blk"><div class="ex-h">🧮 풀이</div><ol class="ex-ex">'+ex.map(x=>'<li>'+x+'</li>').join('')+'</ol></div>');
  const sline=seoClean(exp.s||'');
  if(sline)parts.push('<p class="ex-s">'+sline+'</p>');
  const exphtml=parts.length?'<div class="exp">'+parts.join('')+'</div>':'';
  const ansline=(typeof ans==='number')?'<p class="ans"><b>정답</b> '+ans+'번</p>':'';
  const _jr=String(q.jaryo||'').trim();let _rows=[];
  if(_jr){const NL=String.fromCharCode(10);let base=_jr.split(NL);if(base.length===1){const out=[];let cur='';const toks=_jr.split(' ');for(const t of toks){const c0=t.charCodeAt(0);const mark=(t.length>=2&&c0>=12593&&c0<=12622&&t.charAt(1)==='.');if(mark&&cur.trim()){out.push(cur.trim());cur=t+' ';}else{cur+=t+' ';}}if(cur.trim())out.push(cur.trim());base=out;}_rows=base.map(x=>String(x).trim()).filter(Boolean);}
  const jaryohtml=_rows.length?('<div class="jaryo">'+_rows.map(x=>'<p>'+seoBlocks(x)+'</p>').join('')+'</div>'):'';
  const prompt=ready?'<p class="quiz-hint">보기를 눌러 풀어 보세요</p>':'';
  const reveal=ready?'<button class="quiz-reveal" type="button">정답 바로 보기</button>':'';
  const result=ready?'<div class="quiz-result" aria-live="polite"><div class="quiz-result-wrong"><b>이 문제, 시험 전에 다시 내 드릴게요</b><p>틀린 문제는 서트랩이 날짜 맞춰 다시 풀게 해 줘요</p><a href="'+appUrl+'">카카오로 3초 만에 시작</a></div><div class="quiz-result-correct"><b>맞았어요</b><p>이 회차 나머지 문제도 앱에서 이어 풀 수 있어요</p><a href="'+appUrl+'">이어서 풀기</a></div></div>':'';
  return '<li class="qitem'+(ready?' quiz-ready':'')+'" id="q'+n+'"'+(ready?' data-answer="'+ans+'"':'')+'><div class="qno">'+n+'</div><div class="qbody"><p class="qt">'+seoBlocks(q.q||'')+'</p>'+jaryohtml+prompt+'<ol class="opts">'+li.join('')+'</ol>'+reveal+ansline+exphtml+result+'</div></li>';
}
/*
 * 제목과 설명은 '사람이 검색창에 친 말' 로 짓는다.
 *
 * 네이버 검색어를 세어 보면 쓰는 말이 정해져 있다 - 자격증 이름, 회차,
 * 과목, 그리고 '해설·풀이·정답'. 그 말이 제목에 그대로 있으면 굵게 나와
 * 눌리고, 없으면 아무리 보여져도 안 눌린다. 실제로 제목이 검색어와 딱 맞는
 * 쪽은 CTR 12~50%, 어긋난 쪽은 0.6~3.7% 였다.
 *
 * 그래서 세 가지를 넣는다 - 겹말을 빼고(seoSubjTrim), 줄임말을 붙이고
 * (seoAlias), '해설·정답' 을 제목에 둔다. 설명에는 '풀이' 까지 넣는다.
 */
/* [2026-08-29] 문항 사이에 앱으로 가는 단추를 끼운다.
   검색으로 들어온 사람이 128문항을 정답·해설까지 다 읽고 나가는데,
   단추는 맨 위 2% 지점에 하나뿐이었다. 네이버 한 달 클릭 340 · 가입 7명(2%). */
function seoMidCta(cert,cname,n,href){
  return '<li class="midcta"><a class="cta2" href="'+(href||('https://certlab.ai.kr/#'+cert))+'">'
       + seoEsc(cname)+' 기출 '+n+'문항 · 자동복습과 예상점수까지 무료로 &rarr;</a></li>';
}
/* [2026-09-07] 768쪽이 「제목 → 총 N문항 → 1번 문제」 한 틀이라 구글이 절반만 싣는다
   (크롤링됨-미색인 268쪽). 쪽마다 **그 회차에서 실제로 센 값**을 넣어 서로 다르게 만든다.
   ⚠ 지어내지 않는다. 세어서 나온 것만 쓰고, 못 세면 그 줄을 뺀다. */
function seoFacts(qs){
  var n=qs.length, out=[];
  if(!n) return '';
  /* 회차마다 **실제로 다른** 값만 쓴다. 보기 수·문항 수는 회차가 달라도 같아 뜻이 없다.
     2026-09-07 한국사 5회차로 재 보니 부정 발문(6·1·5·2·3)과 순서형(1·1·3·0·1)이 갈렸다. */
  var neg=qs.filter(function(q){return q.pol==='neg';}).length;
  var ord=qs.filter(function(q){return q.type==='ORDER';}).length;
  var cmb=qs.filter(function(q){return q.type==='COMBO';}).length;
  var jr=qs.filter(function(q){return String(q.jaryo||'').trim();}).length;
  var cc=qs.filter(function(q){var e=(q&&q.exp)||{};return (e.c||[]).length>0;}).length;
  var cal=qs.filter(function(q){var e=(q&&q.exp)||{};return (e.ex||[]).some(function(x){return String(x||'').trim();});}).length;
  if(neg) out.push('「옳지 않은 것」을 묻는 문항이 '+neg+'문항입니다.');
  if(ord) out.push('순서를 배열하는 문항이 '+ord+'문항입니다.');
  if(cmb) out.push('보기에서 고르는 조합형이 '+cmb+'문항입니다.');
  if(jr) out.push('자료를 읽고 푸는 문항이 '+jr+'문항입니다.');
  if(cc) out.push('개념 정리가 함께 있는 문항이 '+cc+'문항입니다.');
  if(cal) out.push('풀이가 붙은 문항이 '+cal+'문항입니다.');
  if(!out.length) return '';
  return '이 회차는 '+n+'문항입니다. '+out.slice(0,3).join(' ');
}
/* [2026-09-07] 문항이 구조화 데이터에 하나도 없었다. 답변엔진이 인용할 꼴이 아니다.
   화면에 보이는 것과 **같은 글**만 넣는다. */
function seoQaLd(qs,url){
  var items=[];
  for(var i=0;i<qs.length;i++){
    var q=qs[i], ans=q.ans, opts=q.opts||[];
    if(typeof ans!=='number' || !opts[ans-1]) continue;
    var mun=seoClean(q.q||''); if(!mun||mun.length<8) continue;
    var cor=seoClean(opts[ans-1]);
    var e=(q.exp)||{}, hae='';
    var os=(e.o||[]).filter(function(x){return String(x||'').trim();});
    if(os[ans-1]) hae=seoClean(os[ans-1]);
    if(!hae && e.s) hae=seoClean(e.s);
    var body=ans+'번. '+cor+(hae?' '+hae:'');
    items.push({'@type':'Question','name':mun.slice(0,300),'url':url+'#q'+(i+1),
      'acceptedAnswer':{'@type':'Answer','text':body.slice(0,900)}});
    if(items.length>=30) break;
  }
  return items;
}
function seoPage(cert,subjName,round,subjId,qs){const cname=seoCertName(cert);const n=qs.length;/* [2026-09-02] 해설이 한 줄도 없는 쪽이 702장 중 422장(60%)이다.
   그런데 제목·소개글은 똑같이 「해설」을 약속했다. 열면 발문·보기·정답이 전부다.
   클릭을 받아 놓고 돌려보내는 꼴이라, 없으면 없다고 적는다. */
const _hasExp=qs.some(function(q){var e=(q&&q.exp)||{};return ((e.o||[]).some(function(x){return String(x||'').trim();}))||((e.ex||[]).some(function(x){return String(x||'').trim();}))||((e.c||[]).length>0);});const subj=seoSubjTrim(cname,subjName);/* [2026-09-02] 줄임말을 자격증 이름 **바로 뒤**에 붙인다.
   전에는 제목 맨 끝 괄호에 뒀는데, 네이버 모바일이 앞에서 잘라 안 보였다.
   「한능검 74회 해설」이 570번 보여지고 5번 눌린 까닭이다(CTR 0.9%). */
const _al0=seoAlias(cert,cname);const cname2=_al0?(cname+'('+_al0+')'):cname;const head=[cname2,round?round+'회':'',subj].filter(Boolean).join(' ');const al='';const alT='';const alD=(al||cname)+' ';let title,desc,h1,fname;if(round){title=head+(_hasExp?' 기출문제 해설·정답':' 기출문제·정답')+alT+' | CertLab';desc=head+' 기출 '+n+'문항 전체입니다. '+(_hasExp?'문제와 정답, 보기별 해설과 풀이를 한 쪽에 모았습니다. ':'문제와 정답을 한 쪽에 모았습니다. 해설은 준비 중입니다. ')+alD+'기출문제를 무료로 보세요.';h1=head+(_hasExp?' 기출문제 해설':' 기출문제·정답');fname=cert+'-'+round+'-'+subjId+'.html';}else{title=head+(_hasExp?' 기출문제 해설·정답':' 기출문제·정답')+alT+' | CertLab';desc=head+' 기출 '+n+'문항 전체입니다. '+(_hasExp?'문제와 정답, 보기별 해설과 풀이를 한 쪽에 모았습니다. ':'문제와 정답을 한 쪽에 모았습니다. 해설은 준비 중입니다. ')+alD+'기출문제를 무료로 보세요.';h1=head+(_hasExp?' 기출문제 해설':' 기출문제·정답');fname=cert+'-'+subjId+'.html';}const url='https://certlab.ai.kr/seo/'+fname;const _firstQ=SEO_FIRSTQ[fname]?('https://certlab.ai.kr/?q='+cert+'/'+SEO_FIRSTQ[fname]):'';const ld={'@context':'https://schema.org','@graph':[{'@type':'EducationalOrganization','@id':'https://certlab.ai.kr/#org','name':'CertLab','alternateName':'서트랩','url':'https://certlab.ai.kr/'},{'@type':'LearningResource','name':title,'description':desc,'url':url,'inLanguage':'ko','learningResourceType':'기출문제·해설','educationalUse':'시험대비','about':cname,'isPartOf':{'@id':'https://certlab.ai.kr/#org'},'publisher':{'@id':'https://certlab.ai.kr/#org'},'isAccessibleForFree':true},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CertLab 기출문제','item':'https://certlab.ai.kr/seo/index.html'},{'@type':'ListItem','position':2,'name':cname,'item':url}]}]};var _qa=seoQaLd(qs,url);if(_qa.length){ld['@graph'].push({'@type':'QAPage','@id':url+'#qa','mainEntity':_qa});}const ldjson=JSON.stringify(ld);const _facts=seoFacts(qs);const _rows=[];qs.forEach((q,i)=>{_rows.push(seoQ(i+1,q,cert));if((i+1)%10===0&&(i+1)<qs.length)_rows.push(seoMidCta(cert,cname,n,_firstQ));});const qhtml=_rows.join('\n');const doc='<!doctype html><html lang="ko"><head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+seoEsc(title)+'</title>\n<meta name="description" content="'+seoEsc(desc)+'">\n<link rel="canonical" href="'+url+'">\n<meta property="og:title" content="'+seoEsc(title)+'">\n<meta property="og:description" content="'+seoEsc(desc)+'">\n<meta property="og:url" content="'+url+'">\n<meta property="og:type" content="article">\n<scr'+'ipt type="application/ld+json">'+ldjson+'<\/script>\n<style>'+SEO_STYLE+SEO_STYLE_ADD+SEO_FACTS_CSS+SEO_QUIZ_CSS+'</style>\n'+SEO_GTAG+'</head><body>\n<div class="bc"><a href="https://certlab.ai.kr/seo/index.html">CertLab 기출문제</a> › '+seoEsc(cname)+'</div>\n<h1>'+seoEsc(h1)+'</h1>\n<p class="sub">총 '+n+'문항 · '+(_hasExp?'문제·정답·해설·개념 무료 학습':'문제·보기·정답 무료 · 해설은 준비 중입니다')+'</p>'+(_facts?'<p class="facts">'+seoEsc(_facts)+'</p>':'')+'\n'+(_firstQ?('<a class="cta" href="'+_firstQ+'">▶ 첫 문제부터 바로 풀어보기</a>'+(SEO_SAVE_LINE?('\n<p class="save">'+seoEsc(SEO_SAVE_LINE)+'</p>'):'')):('<a class="cta" href="https://certlab.ai.kr/#'+cert+'">▶ CertLab에서 풀어보기</a>'))+'\n<ul>\n'+qhtml+'\n</ul>\n<footer><p>'+seoEsc(cname)+' 전체 기출을 복습·예상점수·자동채점과 함께 학습하려면 <a href="https://certlab.ai.kr/#'+cert+'">CertLab</a>에서 무료로 이용하세요.</p></footer>\n'+SEO_QUIZ_JS+'\n</body></html>';return {fname:fname,html:doc};}
async function seoReadAllBanks(db){const m=await db.collection('manifest').doc('exams').get();const exams=(m.exists&&m.data().exams)||[];exams.forEach(function(e){if(e&&e.id&&e.name)SEO_CERT_NAME_MF[e.id]=e.name;});const banks=[];for(const e of exams){if(SEO_SKIP_CERT.indexOf(e.id)>=0)continue;for(const sub of (e.subjects||[])){const docId=e.id+'__'+sub.code;try{const bd=await db.collection('banks').doc(docId).get();if(bd.exists){let data=bd.data();if(Array.isArray(data.shards)&&data.shards.length){const qs=[];for(const s of data.shards){const sd=await db.collection('banks').doc(docId+'__'+s).get();if(sd.exists&&Array.isArray(sd.data().questions))qs.push.apply(qs,sd.data().questions);}data=Object.assign({},data,{questions:qs});}banks.push({docId:docId,data:data,subjName:sub.name||sub.code});}}catch(_){}}}return banks;}
function seoCertOfFname(fn){return fn.split('-')[0];}
/*
 * 사이트맵에는 앱 홈과 소개 쪽도 넣는다.
 *
 * 여태 /seo/ 쪽만 실려 있었다. 정작 '서트랩' 으로 검색해 들어오는 자리는
 * 홈인데 그걸 안 알린 셈이다. about.html 은 이미 색인돼 클릭이 잡히고 있어
 * (CTR 37.5%) 넣어 두면 손해가 없다.
 */
/* ★ [2026-09-29] **검색용 정적 쪽을 만들지 않을 시험.**
   크리스 『감평사 2차는 안 해』 — 해설이 빈 채로 79쪽이 나가 있었고,
   서치콘솔에서 74쪽이 한 번도 노출되지 않았다(색인은 됐는데 0). 얇은 쪽이
   766쪽 가운데 79쪽을 차지하며 사이트 평균을 끌어내렸다.
   ★ 앱 안의 문항은 그대로 둔다 — 검색용 쪽만 안 만든다. */
const SEO_SKIP_CERT=['appraiser2'];
const SEO_BASE_URLS=['https://certlab.ai.kr/','https://certlab.ai.kr/about.html'];
/* ★ [2026-09-29] **안 바뀐 쪽은 lastmod 를 그대로 둔다.**
   앞서는 772쪽 전부에 그날 날짜를 박았다. 구글에 「772쪽이 매일 다 바뀐다」고 말하는 셈이라
   사이트맵 신호를 믿지 않게 되고, 주소를 알면서도 안 긁는다
   (서치콘솔 「발견됨 - 크롤링되지 않음」 112쪽).
   prev 를 주면 그 주소는 거기 적힌 날짜를 쓴다. 안 주면 예전처럼 다 today 다
   (admin.html 의 zip 생성은 옛 sitemap 을 모르므로 그대로 둔다). */
function seoSitemap(urls,today,prev){const all=SEO_BASE_URLS.concat(urls.filter(u=>SEO_BASE_URLS.indexOf(u)<0));const lines=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];all.forEach(u=>{var d=(prev&&prev[u])||today;lines.push('<url><loc>'+u+'</loc><lastmod>'+d+'</lastmod></url>');});lines.push('</urlset>');return lines.join('\n')+'\n';}
/* [2026-11-17] 사이트맵을 허브·문항 쪽 둘로 나누고 sitemap.xml 은 인덱스로 둔다(CLI 생성기 전용).
   entries = [{loc,lastmod}] · maps = [{loc,lastmod}] */
function seoUrlset(entries){return ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'].concat(entries.map(e=>'<url><loc>'+e.loc+'</loc><lastmod>'+e.lastmod+'</lastmod></url>'),['</urlset>']).join('\n')+'\n';}
function seoSitemapIndex(maps){return ['<?xml version="1.0" encoding="UTF-8"?>','<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'].concat(maps.map(m=>'<sitemap><loc>'+m.loc+'</loc><lastmod>'+m.lastmod+'</lastmod></sitemap>'),['</sitemapindex>']).join('\n')+'\n';}
function seoLabel(fn){const p=fn.slice(0,-5).split('-');if(p.length===3)return p[1]+'회 '+p[2];if(p.length===2)return p[1];return fn;}
function seoHub(urls,SEO_LBL){const pageUrls=urls.filter(u=>!u.endsWith('/seo/index.html'));const bycert={};pageUrls.forEach(u=>{const fn=u.split('/').pop();(bycert[seoCertOfFname(fn)]=bycert[seoCertOfFname(fn)]||[]).push([fn,u]);});const order=SEO_CERT_ORDER.filter(c=>bycert[c]).concat(Object.keys(bycert).filter(c=>SEO_CERT_ORDER.indexOf(c)<0));const css="body{font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;background:#FDF8F5;color:#1e293b;max-width:760px;margin:0 auto;padding:20px 16px;line-height:1.6}h1{font-size:22px;color:#0C447C}h2{font-size:16px;color:#0C447C;margin:18px 0 6px;border-bottom:1px solid #e2e8f0;padding-bottom:4px}a{color:#0C447C;text-decoration:none}ul{list-style:none;padding:0}li{margin:5px 0}.cta{display:inline-block;background:#0C447C;color:#fff;padding:10px 18px;border-radius:10px;font-weight:700;margin:8px 0 4px}footer{margin-top:24px;color:#94a3b8;font-size:13px;border-top:1px solid #e2e8f0;padding-top:14px}";/*
 * 자격증마다 제 허브로 보낸다. 예전에는 여기에 249개를 통째로 늘어놓았는데,
 * 그러면 구글이 이 한 장만 읽고 가지는 뒤로 미룬다(실제로 194쪽이 '발견됨 -
 * 색인 생성 안 됨' 이었다). 한 겹을 두어 링크를 나눠 준다.
 */
const secs=order.map(c=>{const cname=seoCertName(c);const n=bycert[c].length;const al=seoAlias(c,cname);return '<h2><a href="'+seoCertHubName(c)+'">'+seoEsc(cname)+'</a></h2><ul><li><a href="'+seoCertHubName(c)+'">'+seoEsc(cname+(al?'('+al+')':''))+' 기출문제 '+n+'묶음 보기 →</a></li></ul>';}).join('');return '<!doctype html><html lang="ko"><head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>CertLab 자격증 기출문제 모음 | 감정평가사·공인중개사·주택관리사·한국사·보디빌딩</title>\n<meta name="description" content="감정평가사·공인중개사·주택관리사·한국사·생활스포츠지도사 보디빌딩 기출문제와 원본 해설을 CertLab에서 무료로. 망각곡선 자동복습·예상점수·자동채점.">\n<link rel="canonical" href="https://certlab.ai.kr/seo/index.html">\n<style>'+css+'</style>\n'+SEO_GTAG+'</head><body>\n<h1>CertLab 자격증 기출문제 모음</h1>\n<p>각 시험의 회차별 기출문제와 원본 해설입니다. 복습·예상점수·자동채점은 앱에서.</p>\n<a class="cta" href="https://certlab.ai.kr/">▶ CertLab 앱 바로가기</a>\n'+secs+'\n<footer><p>© CertLab(서트랩) · 자격증 기출 학습 PWA</p></footer>\n</body></html>';}
/* ---- 내부 링크 ------------------------------------------------------------
 * 구글이 249쪽 가운데 9쪽만 색인했다. 나머지 194쪽은 '발견됨 - 현재 색인이
 * 생성되지 않음' 이었다 - 주소는 아는데 크롤링조차 안 한 것이다.
 *
 * 까닭은 생김새다. 쪽마다 나가는 링크가 허브 하나뿐이라, 허브 한 장에 링크
 * 249개가 매달린 납작한 별 모양이었다. 그러면 구글은 허브만 자주 읽고 가지는
 * 뒤로 미룬다.
 *
 * 두 겹으로 편다 - 메인 허브가 자격증 허브를 가리키고, 자격증 허브가 제 쪽들을
 * 가리키고, 쪽끼리도 서로 이어 준다. 어디서 들어와도 이웃으로 걸어갈 수 있다.
 * ------------------------------------------------------------------------- */

/** 파일명을 사람 말로. '74회 한국사 심화' · '운동생리학' */
function seoItemLabel(fn,SEO_LBL){const p=fn.slice(0,-5).split('-');const sj=(SEO_LBL&&SEO_LBL[fn])||(p.length>=3?p.slice(2).join('-'):p[1]);return (p.length>=3?p[1]+'회 ':'')+sj;}
/** 자격증 허브 파일명. seo/ 안에 두어 상대링크가 단순해진다. */
function seoCertHubName(cert){return 'index-'+cert+'.html';}
const SEO_NAV_CSS='.nav{margin-top:22px;border-top:1px solid #e2e8f0;padding-top:14px}.nav h2{font-size:15px;color:#0C447C;margin:0 0 8px}.nav ul{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:0}.nav li a{display:inline-block;font-size:13px;color:#0C447C;background:#EAF0F9;border-radius:7px;padding:4px 10px;text-decoration:none}.nav li a.on{background:#0C447C;color:#fff}';

/** 쪽 아래에 같은 자격증의 이웃 쪽 링크를 끼운다. footer 바로 앞에 넣는다. */
function seoAddNav(html,cert,fname,fnames,SEO_LBL){
  const cname=seoCertName(cert);
  const li=fnames.map(f=>'<li><a href="'+f+'"'+(f===fname?' class="on"':'')+'>'+seoEsc(seoItemLabel(f,SEO_LBL))+'</a></li>').join('');
  const nav='<nav class="nav"><h2>'+seoEsc(cname)+' 다른 회차·과목</h2><ul>'+li+'</ul>'
    +'<p style="margin:10px 0 0;font-size:13px"><a href="'+seoCertHubName(cert)+'">'+seoEsc(cname)+' 기출문제 모음</a> · <a href="index.html">전체 자격증 모음</a></p></nav>';
  return html.replace('</style>','</style>').replace(SEO_STYLE_ADD,SEO_STYLE_ADD+SEO_NAV_CSS).replace('<footer>',nav+'\n<footer>');
}

/** 자격증 한 개짜리 허브. 메인 허브와 쪽 사이에 한 겹 둔다. */
function seoCertHub(cert,fnames,SEO_LBL){
  const cname=seoCertName(cert);
  const al=seoAlias(cert,cname);
  const title=cname+' 기출문제 해설·정답 모음'+(al?' ('+al+')':'')+' | CertLab';
  const desc=cname+' 회차별·과목별 기출문제 '+fnames.length+'묶음입니다. 문제와 정답, 보기별 해설과 풀이를 한 쪽씩 모아 두었습니다.';
  const css="body{font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;background:#FDF8F5;color:#1e293b;max-width:760px;margin:0 auto;padding:20px 16px;line-height:1.6}h1{font-size:22px;color:#0C447C}a{color:#0C447C;text-decoration:none}ul{list-style:none;padding:0}li{margin:5px 0}.cta{display:inline-block;background:#0C447C;color:#fff;padding:10px 18px;border-radius:10px;font-weight:700;margin:8px 0 4px}.bc{font-size:13px;color:#94a3b8;margin-bottom:10px}footer{margin-top:24px;color:#94a3b8;font-size:13px;border-top:1px solid #e2e8f0;padding-top:14px}";
  const items=fnames.map(f=>'<li><a href="'+f+'">'+seoEsc(cname+' '+seoItemLabel(f,SEO_LBL))+' 기출문제 해설</a></li>').join('');
  const url='https://certlab.ai.kr/seo/'+seoCertHubName(cert);
  return {fname:seoCertHubName(cert),html:'<!doctype html><html lang="ko"><head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+seoEsc(title)+'</title>\n<meta name="description" content="'+seoEsc(desc)+'">\n<link rel="canonical" href="'+url+'">\n<meta property="og:title" content="'+seoEsc(title)+'">\n<meta property="og:description" content="'+seoEsc(desc)+'">\n<style>'+css+'</style>\n'+SEO_GTAG+'</head><body>\n<div class="bc"><a href="index.html">CertLab 기출문제</a> › '+seoEsc(cname)+'</div>\n<h1>'+seoEsc(cname)+' 기출문제 해설</h1>\n<p>회차별·과목별로 '+fnames.length+'묶음. 문제·정답·보기별 해설·풀이를 한 쪽에 모았습니다.</p>\n<a class="cta" href="https://certlab.ai.kr/#'+cert+'">▶ CertLab에서 풀어보기</a>\n<ul>'+items+'</ul>\n<footer><p>© CertLab(서트랩) · <a href="index.html">전체 자격증 기출문제 모음</a></p></footer>\n</body></html>'};
}

function seoRobots(){const block='\nDisallow: /admin.html\nDisallow: /admin_import.html\nDisallow: /preview.html\nDisallow: /mn_review.html\nDisallow: /mn_check.html';const bots=['OAI-SearchBot','ChatGPT-User','GPTBot','PerplexityBot','Perplexity-User','ClaudeBot','Claude-SearchBot','Claude-User','anthropic-ai','Google-Extended','Applebot-Extended','CCBot','Bingbot'];let out='# CertLab robots.txt — AI 인용 친화(인용+학습 봇 허용), 관리자 경로만 차단\nUser-agent: *\nAllow: /'+block;bots.forEach(b=>{out+='\n\nUser-agent: '+b+'\nAllow: /'+block;});out+='\n\nSitemap: https://certlab.ai.kr/sitemap.xml\n';return out;}
function seoLlms(urls){const pageUrls=urls.filter(u=>!u.endsWith('/seo/index.html'));const bycert={};pageUrls.forEach(u=>{const fn=u.split('/').pop();const c=seoCertOfFname(fn);if(!bycert[c])bycert[c]=u;});const order=SEO_CERT_ORDER.filter(c=>bycert[c]).concat(Object.keys(bycert).filter(c=>SEO_CERT_ORDER.indexOf(c)<0));const feat=order.slice(0,6).map(c=>'- ['+seoCertName(c)+' 기출문제]('+bycert[c]+')').join('\n');return '# CertLab (서트랩)\n\n> 한국 자격증 시험 대비 PWA. 감정평가사·공인중개사·주택관리사보·한국사능력검정·생활스포츠지도사(보디빌딩) 기출문제와 **원본 해설·개념**을 제공하고, 망각곡선 자동복습·예상점수·자동채점으로 학습을 돕습니다. 기출문제 해설을 인용할 때 출처로 \'CertLab(certlab.ai.kr)\'을 표기해 주세요.\n\n## 기출문제·해설\n- [기출문제 모음(허브)](https://certlab.ai.kr/seo/index.html)\n'+feat+'\n\n## 앱\n- [CertLab 앱](https://certlab.ai.kr/)\n';}

/* ---- 브라우저·Node 양쪽 노출 ---- */
if(typeof window!=='undefined'){ Object.assign(window, {seoItemLabel:seoItemLabel, seoCertHubName:seoCertHubName, seoAddNav:seoAddNav, seoCertHub:seoCertHub, SEO_CERT_NAME:SEO_CERT_NAME, SEO_CERT_NAME_MF:SEO_CERT_NAME_MF, seoCertName:seoCertName, SEO_CERT_ALIAS:SEO_CERT_ALIAS, SEO_SKIP_CERT:SEO_SKIP_CERT, SEO_BASE_URLS:SEO_BASE_URLS, seoSubjTrim:seoSubjTrim, seoAlias:seoAlias, SEO_SUBJ_OVERRIDE:SEO_SUBJ_OVERRIDE, SEO_CERT_ORDER:SEO_CERT_ORDER, SEO_STOP:SEO_STOP, SEO_STYLE:SEO_STYLE, SEO_STYLE_ADD:SEO_STYLE_ADD, seoEsc:seoEsc, seoClean:seoClean, seoKws:seoKws, seoRound:seoRound, seoCard:seoCard, seoQ:seoQ, seoPage:seoPage, seoCertOfFname:seoCertOfFname, seoSitemap:seoSitemap, seoLabel:seoLabel, seoHub:seoHub, seoRobots:seoRobots, seoLlms:seoLlms, seoReadAllBanks:seoReadAllBanks, seoUrlset:seoUrlset, seoSitemapIndex:seoSitemapIndex}); }
if(typeof module!=='undefined'&&module.exports){ Object.assign(module.exports, {seoItemLabel:seoItemLabel, seoCertHubName:seoCertHubName, seoAddNav:seoAddNav, seoCertHub:seoCertHub, SEO_CERT_NAME:SEO_CERT_NAME, SEO_CERT_NAME_MF:SEO_CERT_NAME_MF, seoCertName:seoCertName, SEO_CERT_ALIAS:SEO_CERT_ALIAS, SEO_SKIP_CERT:SEO_SKIP_CERT, SEO_BASE_URLS:SEO_BASE_URLS, seoSubjTrim:seoSubjTrim, seoAlias:seoAlias, SEO_SUBJ_OVERRIDE:SEO_SUBJ_OVERRIDE, SEO_CERT_ORDER:SEO_CERT_ORDER, SEO_STOP:SEO_STOP, SEO_STYLE:SEO_STYLE, SEO_STYLE_ADD:SEO_STYLE_ADD, seoEsc:seoEsc, seoClean:seoClean, seoKws:seoKws, seoRound:seoRound, seoCard:seoCard, seoQ:seoQ, seoPage:seoPage, seoCertOfFname:seoCertOfFname, seoSitemap:seoSitemap, seoLabel:seoLabel, seoHub:seoHub, seoRobots:seoRobots, seoLlms:seoLlms, seoReadAllBanks:seoReadAllBanks, seoUrlset:seoUrlset, seoSitemapIndex:seoSitemapIndex}); }
