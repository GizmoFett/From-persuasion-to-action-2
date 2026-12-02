/* Main controller for the standard student journey and shared UI.
 * Lesson content lives in content-persuasion.js and content-modelun.js;
 * Sophia's separate curriculum lives in content-sophia.js.
 * Keep the script order in index.html: the controller uses those globals,
 * storage, exports, speech review and teacher/tour helpers at startup.
 * Saved-work migrations in storage.js are intentional compatibility code.
 */
(() => {
'use strict';
const P=window.LAB_CONTENT,M=window.ModelUNContent,CLAIRE=window.ClaireSupport,S=window.FPTAStore,X=window.FPTAExport;
const YEAR3=window.SophiaPath,REVIEW=window.FPTASpeechReview,L3=window.FPTALesson3Content;
const isSophiaPath=()=>!!(profile&&S.learningPathForName(profile.name)==='year3');
const ACTIVITY4_SPEECH_DICTIONARY=window.Activity4SpeechDictionary||{};
const DIXIE_EXPANDED_WORDS=window.DixieExpandedWords||{};
const DIXIE_COMPLETE_WORDS=window.DixieCompleteWords||{};
const DIXIE_AUDITED_WORDS=window.DixieAuditedWords||{};
const DIXIE_INTERFACE_WORDS=window.DixieInterfaceWords||{};
const DIXIE_MORE_SIMPLE_WORDS=window.DixieMoreSimpleWords||{};
const DIXIE_SIMPLER_WORDS=window.DixieSimplerWords||{};
const dixieRemoteCache=new Map();
let dixieRemoteQueryToken=0;
const app=document.getElementById('app'),toastEl=document.getElementById('toast'),readingRuler=document.getElementById('readingRuler');
const helpDialog=document.getElementById('helpDialog'),settingsDialog=document.getElementById('settingsDialog'),filesDialog=document.getElementById('filesDialog'),briefingDialog=document.getElementById('briefingDialog'),briefingContent=document.getElementById('briefingContent'),backupInput=document.getElementById('backupInput'),printRoot=document.getElementById('printRoot');
let profile=S.session(),state=profile?S.load(profile):null,prefs=S.prefs(),saveTimer=null,pendingRestore=null,timerTicker=null;
const ui={videoSection:'Ethos',reading:'Stella',speechHelp:null,argumentForm:false,activeGuide:null,guidePositions:{},gavelIndex:0,termQuery:'',simpleQuestionIndex:0,selectedSupportText:'',assignmentUnlocked:false};
const TIMER_PIN='1968';
const LESSONS_OPEN_FROM_START=true;
const CHARACTER_PNG={
 compass:'assets/support-characters/paige-pointer.png',
 notebook:'assets/support-characters/nate-taker.png',
 'word-lens':'assets/support-characters/dixie-nary.png',
 'plain-talk':'assets/support-characters/clarence-fies.png'
};
function characterPng(id='compass'){return CHARACTER_PNG[id]||CHARACTER_PNG.compass}
const TIMED_ACTIVITY_CONFIG={
 'l1-compare':{id:'l1-compare',lesson:'Lesson 1',step:'3 of 5',minutes:10,title:'Individual read & reflect',character:'plain-talk'},
 'l1-perspective':{id:'l1-perspective',lesson:'Lesson 1',step:'4 of 5',minutes:13,title:'Understand your assigned perspective',character:'compass'},
 'l1-defence':{id:'l1-defence',lesson:'Lesson 1',step:'5 of 5',minutes:13,title:'Draft your perspective speech',character:'notebook'},
 'l2-issue-video':{id:'l2-issue-video',lesson:'Lesson 2',step:'1 of 5',minutes:7,title:'Video multiple-choice check',character:'word-lens'},
 'l2-issue-council':{id:'l2-issue-council',lesson:'Lesson 2',step:'2 of 5',minutes:10,title:'Read how the Security Council may respond',character:'plain-talk'},
 'l2-country':{id:'l2-country',lesson:'Lesson 2',step:'3 of 5',minutes:5,title:'Get your assigned country',character:'compass'},
 'l2-analysis':{id:'l2-analysis',lesson:'Lesson 2',step:'4 of 5',minutes:25,title:'Learn your country position',character:'notebook'},
 'l2-speech1':{id:'l2-speech1',lesson:'Lesson 2',step:'5 of 5',minutes:15,title:'Draft your country speech',character:'notebook'},
 'l3-triad':{id:'l3-triad',lesson:'Lesson 3',step:'1 of 6',minutes:5,title:'Aristotle’s Triad practice',character:'plain-talk'},
 'l3-un':{id:'l3-un',lesson:'Lesson 3',step:'2 of 6',minutes:3,title:'UN video follow-along',character:'word-lens'},
 'l3-country':{id:'l3-country',lesson:'Lesson 3',step:'3 of 6',minutes:10,title:'Learn your country position',character:'notebook'},
 'l3-speech':{id:'l3-speech',lesson:'Lesson 3',step:'4 of 6',minutes:12,title:'Draft your country speech',character:'notebook'},
 'l3-present':{id:'l3-present',lesson:'Lesson 3',step:'6 of 6',minutes:15,title:'Present and listen',character:'compass'}
};
const DISPLAY_DEFAULTS={effects:true,textSize:'normal',projector:false,theme:'default',readingSpacing:'standard',textSpacing:'standard',contentWidth:'focused',guideSize:'standard',focusHighlights:true,fontStyle:'system',focusMode:false,readingRuler:false,supportPreset:'default',supportLevel:'standard'};
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const a=e;
const clean=v=>String(v??'').trim();
function safeHistory(route,{replace=false,clear=false}={}){
 const hash=route?`#${route}`:'';
 try{
  if(clear){history.replaceState({},'',location.pathname);return true}
  if(replace)history.replaceState({route},'',hash);else history.pushState({route},'',hash);
  return true;
 }catch(err){
  console.warn('History API unavailable in this local/static context; continuing without it.',err);
  try{if(clear)location.hash='';else if(route&&location.hash!==hash)location.hash=hash}catch(_){/* navigation still renders in-memory */}
  return false;
 }
}
function flash(msg){toastEl.textContent=msg;toastEl.hidden=false;clearTimeout(flash.t);flash.t=setTimeout(()=>toastEl.hidden=true,3200)}
function setSaveStatus(status,text){const el=document.getElementById('saveStatus');if(el){el.dataset.status=status;el.textContent=text}}
function saveNow(){if(!profile||!state)return;try{S.save(profile,state);setSaveStatus('saved','Saved');return true}catch(err){console.error(err);setSaveStatus('error','Save problem - your work is still on screen');return false}}
function queueSave(){if(!profile||!state)return;setSaveStatus('saving','Saving…');clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveNow(),220)}
function applyPrefs(){
 document.body.classList.toggle('effects-off',!prefs.effects);document.body.classList.toggle('projector',!!prefs.projector);document.body.classList.toggle('focus-highlights',prefs.focusHighlights!==false);document.body.classList.toggle('focus-mode',!!prefs.focusMode);
 document.body.dataset.textSize=prefs.textSize||'normal';document.body.dataset.theme=prefs.theme||'default';document.body.dataset.readingSpacing=prefs.readingSpacing||'standard';document.body.dataset.textSpacing=prefs.textSpacing||'standard';document.body.dataset.contentWidth=prefs.contentWidth||'focused';document.body.dataset.guideSize=prefs.guideSize||'standard';document.body.dataset.fontStyle=prefs.fontStyle||'system';document.body.dataset.supportLevel=prefs.supportLevel||'standard';
 const toggles={effects:'effectsToggle',projector:'projectorToggle',focusHighlights:'focusHighlightsToggle',focusMode:'focusModeToggle',readingRuler:'readingRulerToggle'};Object.entries(toggles).forEach(([key,id])=>{const el=document.getElementById(id);if(el)el.checked=!!prefs[key]});
 document.querySelectorAll('[data-text-size]').forEach(b=>{const on=b.dataset.textSize===prefs.textSize;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 document.querySelectorAll('[data-pref-choice]').forEach(b=>{const on=String(prefs[b.dataset.prefChoice]||'')===b.dataset.prefValue;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 document.querySelectorAll('[data-support-preset]').forEach(b=>{const on=(prefs.supportPreset||'custom')===b.dataset.supportPreset;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 if(readingRuler&&!prefs.readingRuler)readingRuler.hidden=true;
}
function setDisplayPref(name,value){prefs[name]=value;prefs.supportPreset='custom';S.savePrefs(prefs);applyPrefs()}
function resetDisplayPrefs(){prefs={...DISPLAY_DEFAULTS};S.savePrefs(prefs);applyPrefs();flash('Display settings reset.')}
function applySupportPreset(id){
 const currentProjector=!!prefs.projector,currentSupportLevel=prefs.supportLevel||'standard';
 const preset={
  default:{...DISPLAY_DEFAULTS,projector:currentProjector,supportLevel:currentSupportLevel},
  dyslexia:{...DISPLAY_DEFAULTS,projector:currentProjector,supportLevel:currentSupportLevel,textSize:'large',theme:'warm',readingSpacing:'extra',textSpacing:'open',fontStyle:'verdana',contentWidth:'focused',focusHighlights:true,focusMode:true,effects:false,supportPreset:'dyslexia'},
  focus:{...DISPLAY_DEFAULTS,projector:currentProjector,supportLevel:currentSupportLevel,readingSpacing:'relaxed',contentWidth:'focused',focusHighlights:true,focusMode:true,effects:false,supportPreset:'focus'},
  'low-sensory':{...DISPLAY_DEFAULTS,projector:currentProjector,supportLevel:currentSupportLevel,theme:'calm',readingSpacing:'relaxed',contentWidth:'focused',focusHighlights:false,focusMode:true,effects:false,supportPreset:'low-sensory'}
 }[id];
 if(!preset)return;prefs=preset;S.savePrefs(prefs);applyPrefs();flash(id==='default'?'Standard display restored.':'Support preset applied. You can still adjust any setting.')
}
window.FPTASettings={set:(name,value)=>setDisplayPref(name,value),toggle:(name,value)=>setDisplayPref(name,!!value),reset:resetDisplayPrefs,preset:applySupportPreset};
const CORE_TASKS=[
 {route:'l1-intro',section:'l1',key:'intro'},{route:'l1-video',section:'l1',key:'video'},{route:'l1-reading',section:'l1',key:'reading'},{route:'l1-compare',section:'l1',key:'compare'},{route:'l1-perspective',section:'l1',key:'perspective'},{route:'l1-defence',section:'l1',key:'defence'},
 {route:'l2-intro',section:'l2',key:'intro'},{route:'l2-issue',section:'l2',key:'issue'},{route:'l2-country',section:'l2',key:'country'},{route:'l2-analysis',section:'l2',key:'analysis'},{route:'l2-speech1',section:'l2',key:'speech1'},
 {route:'l3-intro',section:'l3',key:'intro'}, ...['triad','un','country','speech','download','present'].map(key=>({route:'l3-'+key,section:'l3',key}))
];
const FLOW_ROUTES=['home','l1-intro','l1-video','l1-reading','l1-compare','l1-perspective','l1-defence','l1-flow','l1-review','l1-complete','l2-intro','l2-issue','l2-country','l2-analysis','l2-speech1','l2-flow','l2-review','l2-complete','l3-intro','l3-triad','l3-un','l3-country','l3-speech','l3-download','l3-present','l3-complete','home'];
// Fixed activity order used for the "Activity N of Total" position shown in the header.
// Lesson overview/complete screens are not numbered activities, so they are left out here.
const ACTIVITY_SEQUENCE={l1:['l1-video','l1-reading','l1-compare','l1-perspective','l1-defence'],l2:['l2-issue','l2-country','l2-analysis','l2-speech1'],l3:['l3-triad','l3-un','l3-country','l3-speech','l3-download','l3-present']};
function activityPosition(route=state?.route||''){
 // The video and Security Council reading share one route, but are separate student activities.
 if(route==='l2-issue')return {index:currentTimedActivity()?.id==='l2-issue-council'?2:1,total:5};
 if(route==='l1-flow'||route==='l1-review')return {index:5,total:5};
 const l2Steps={'l2-country':3,'l2-analysis':4,'l2-speech1':5,'l2-flow':5,'l2-review':5};
 if(l2Steps[route])return {index:l2Steps[route],total:5};
 const section=lessonRouteKey(route),seq=ACTIVITY_SEQUENCE[section];if(!seq)return null;
 const idx=seq.indexOf(route);return idx<0?null:{index:idx+1,total:seq.length};
}
// Single source of truth for each lesson's learning intention(s) and end-of-lesson outcome(s),
// exactly as already authored for the lesson-overview screens. Re-used, not duplicated, so the
// per-activity "Why am I doing this?" panel can never drift from the lesson overview text.
const LESSON_GOALS={
 l1:{goals:['We are learning to recognise persuasive appeals and explain how a speaker’s perspective shapes an argument.'],outcomes:['You will complete a source-based analysis and finish one persuasive speech that accurately represents your assigned perspective.']},
 l2:{goals:['We are learning to use evidence, national interests and Security Council powers to build a country perspective.'],outcomes:['You will finish a country speech that states a clear position, uses supplied evidence and proposes a realistic Security Council response.']},
 l3:{goals:['We are learning to identify ethos, pathos and logos, understand realistic UN actions and explain our country’s position.'],outcomes:['You will write and deliver a persuasive country speech and identify appeals and evidence in three other speeches.']}
};
function whyThisMarkup(route=state?.route||''){if(isSophiaPath())return '';const section=lessonRouteKey(route),g=LESSON_GOALS[section];if(!g||!section||route.endsWith('-intro')||route.endsWith('-complete')||route==='home'||route==='portfolio')return '';return `<details class="why-this-panel"><summary>Why am I doing this?</summary><div class="why-this-body"><p class="eyebrow">Learning intention</p><ul>${g.goals.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p class="eyebrow">By the end of the lesson</p><ul>${g.outcomes.map(x=>`<li>${e(x)}</li>`).join('')}</ul></div></details>`}
function teacherSettings(){const fallback={teacherName:'',className:'',welcomeMessage:'',l2VideoNote:'',l3SpeechNote:''};try{return (S.teacherSettings?S.teacherSettings():null)||fallback}catch{return fallback}}
function teacherNoteMarkup(text,label='Teacher note'){const v=clean(text);if(!v)return '';return `<div class="teacher-note-callout"><strong>${e(label)}</strong><p>${e(v)}</p></div>`}
function classroomBannerMarkup(){const t=teacherSettings(),bits=[];if(t.className)bits.push(e(t.className));if(t.teacherName)bits.push(`with ${e(t.teacherName)}`);const classLine=bits.length?`<p class="classroom-line">${bits.join(' ')}</p>`:'';const msg=clean(t.welcomeMessage);const welcome=msg?`<p class="classroom-message">“${e(msg)}”</p>`:'';if(!classLine&&!welcome)return '';return `<div class="classroom-banner">${classLine}${welcome}</div>`}
function wordCount(text){const m=clean(text).match(/\S+/g);return m?m.length:0}
function updateWordCountEl(id,text){const el=document.getElementById(id);if(el)el.textContent=`${wordCount(text)} words`}
function skippedRoutes(){return new Set(state?.teacher?.skippedRoutes||[])}
function isSkipped(route){return skippedRoutes().has(route)}
function lessonSectionForRoute(route=state?.route||'home'){if(/^l1-/.test(route))return'l1';if(/^l2-/.test(route))return'l2';if(/^l3-/.test(route))return'l3';const resume=state?.ui?.resumeRoute||'';if(/^l1-/.test(resume))return'l1';if(/^l2-/.test(resume))return'l2';if(/^l3-/.test(resume))return'l3';return'l1'}
function lessonProgressStats(route=state?.route||'home'){const section=lessonSectionForRoute(route),tasks=CORE_TASKS.filter(t=>t.section===section),skips=skippedRoutes();let done=0,skipped=0;for(const t of tasks){const skip=skips.has(t.route);if(skip)skipped++;if(skip||(t.route==='l3-download'?state?.l3?.prePresentationDownload&&l3DownloadCurrent():state?.completed?.[section]?.[t.key]))done++;}return {section,done,skipped,total:tasks.length,pct:tasks.length?Math.round(done/tasks.length*100):0,label:section==='l1'?'Lesson 1':section==='l2'?'Lesson 2':'Lesson 3'}}
function resolveSkippedRoute(route,direction=1){if(!state||!isSkipped(route))return route;let i=FLOW_ROUTES.indexOf(route);if(i<0)return route;const step=direction<0?-1:1;for(let guard=0;guard<FLOW_ROUTES.length;guard++){i+=step;if(i<0||i>=FLOW_ROUTES.length)break;const candidate=FLOW_ROUTES[i];if(!isSkipped(candidate))return candidate;}return 'home'}
function lessonMeta(route=state?.route||'home'){
 if(route.startsWith('l1'))return {lesson:'LESSON 1 · NOTICE',activity:routeLabel(route),world:'lab'};
 if(route.startsWith('l2'))return {lesson:'LESSON 2 · APPLY',activity:routeLabel(route),world:'strategy'};
 if(route.startsWith('l3'))return {lesson:'LESSON 3 · PRESENT',activity:routeLabel(route),world:'chamber'};
 if(route==='portfolio')return {lesson:'UNIT PORTFOLIO',activity:'Review and export',world:'home'};
 return {lesson:'FROM PERSUASION TO ACTION',activity:'Unit map',world:'home'};
}
function routeLabel(r){const map={
 'l1-intro':'The Persuasion Lab','l1-video':'Ethos · Pathos · Logos','l1-reading':"Let's read it together",'l1-compare':'Individual read & reflect','l1-perspective':'Build your assigned perspective','l1-defence':'Draft perspective speech','l1-flow':'Improve speech flow','l1-review':'Review my speech draft','l1-complete':'Lesson 1 hand-forward',
 'l2-intro':'Lesson 2 overview','l2-issue':'Video check → Security Council learning','l2-country':'Get your country','l2-analysis':'Learn your country','l2-speech1':'Draft country speech','l2-flow':'Improve speech flow','l2-review':'Review my speech draft','l2-complete':'Speech draft ready',
 'l3-intro':'Lesson 3 overview','l3-triad':'Aristotle’s Triad practice','l3-un':'UN video follow-along','l3-country':'Learn your country position','l3-speech':'Draft your country speech','l3-download':'Download completed work','l3-present':'Present and listen','l3-complete':'Presentation and listening complete'};return map[r]||'Learning workspace'}

function currentCountry(){return M.countries[state?.l2.country]||null}
function oneLineFramework(){return `<div class="framework-strip" aria-label="Perspective framework"><span>Who is speaking?</span><b>→</b><span>What do they want?</span><b>→</b><span>Why?</span><b>→</b><span>What evidence?</span><b>→</b><span>How are they persuading?</span><b>→</b><span>What is the weak point?</span></div>`}
function lessonGoals(goals=[],outcomes=[]){return `<div class="lesson-goals refined-goals"><div class="goal-panel intention"><span class="goal-mark" aria-hidden="true">◎</span><div><p class="eyebrow">Learning intention</p><ul>${goals.map(g=>`<li>${e(g)}</li>`).join('')}</ul></div></div><div class="goal-panel outcome"><span class="goal-mark" aria-hidden="true">✓</span><div><p class="eyebrow">By the end of the lesson</p><ul>${outcomes.map(o=>`<li>${e(o)}</li>`).join('')}</ul></div></div></div>`}
function currentTimedActivity(){if(!state)return null;const r=state.route||'';if(r==='l1-flow'||r==='l1-review'){return {...TIMED_ACTIVITY_CONFIG['l1-defence'],title:r==='l1-flow'?'Connect your perspective speech':'Review your perspective speech'};}if(r==='l2-flow'||r==='l2-review'){return {...TIMED_ACTIVITY_CONFIG['l2-speech1'],title:r==='l2-flow'?'Connect your country speech':'Review your country speech'};}if(r==='l2-issue'){const qz=state.l2?.issueQuiz||{};if(['results','mission','video-results'].includes(qz.phase||'answer'))return null;let videoPart=true;if(qz.phase==='video-redo')videoPart=true;else if(qz.phase==='redo'){const ids=qz.wrongIds||[],idx=Math.max(0,Math.min(Number(qz.redoIndex)||0,Math.max(0,ids.length-1))),id=ids[idx];videoPart=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT).some(q=>q.id===id)}else videoPart=(Number(qz.index)||0)<L2_VIDEO_COUNT;return TIMED_ACTIVITY_CONFIG[videoPart?'l2-issue-video':'l2-issue-council']}return TIMED_ACTIVITY_CONFIG[r]||null}
function timerRecord(id){return state?.timers?.[id]||null}
function timerRemainingSeconds(id){const rec=timerRecord(id);if(!rec?.startedAt)return null;return Math.max(0,Math.ceil((Number(rec.endsAt||0)-Date.now())/1000))}
function formatTimer(seconds){seconds=Math.max(0,Number(seconds)||0);const m=Math.floor(seconds/60),s=Math.floor(seconds%60);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
// Expiry notices are attached to the precise timer end time, so extending a timer
// allows a second notice later, but visiting an already-finished activity does not trap students.
function nextActivityWhenTimeEnds(id){
 if(id.startsWith('l3-')){if(!l3Ready(id)){flash('Keep working. Your answers are saved.');render();return}if(id==='l3-present'){l3Finish();return}const next={'l3-triad':'l3-un','l3-un':'l3-country','l3-country':'l3-speech','l3-speech':'l3-download'}[id];if(next){markTransition(id,next);navigate(next);return}}
 if(id==='l1-defence'&&state.route==='l1-defence'&&!l1SpeechDraftReady()){flash('Continue drafting your four speech parts before moving to the connections.');render();return}
 if(id==='l1-defence'&&state.route==='l1-review'&&!speechReviewComplete('l1')){flash('Continue finding and improving sentences before finishing Lesson 1.');render();return}
 if(id==='l2-speech1'&&state.route==='l2-speech1'&&!speechComplete(state.l2.speeches[0])){flash('You can continue writing. Finish the required paragraphs before moving to flow editing.');render();return}
 if(id==='l2-speech1'&&state.route==='l2-review'&&!l2ReviewComplete()){flash('You can continue checking your speech. Finish the quality checks before completing Lesson 2.');render();return}
 const map={'l1-compare':'l1-perspective','l1-perspective':'l1-defence','l1-defence':state.route==='l1-review'?'l1-complete':state.route==='l1-flow'?'l1-review':'l1-flow','l2-issue-council':'l2-country','l2-country':'l2-analysis','l2-analysis':'l2-speech1','l2-speech1':state.route==='l2-review'?'l2-complete':state.route==='l2-flow'?'l2-review':'l2-flow'};
 if(id==='l2-issue-video'){
  const qz=state.l2.issueQuiz,video=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT);
  const corrected=video.every(q=>qz.checks?.[q.id]?.ok||qz.correctionChecks?.[q.id]?.ok);
  if(!qz.videoSubmitted||!corrected){flash('Keep working on the video questions or their corrections. Your answers are saved.');render();return;}
  qz.phase='mission';qz.index=L2_VIDEO_COUNT-1;
  saveNow();render();return;
 }
 navigate(map[id]||'home');
}
function closeTimeUpDialog(){const dialog=document.getElementById('timeUpDialog');if(dialog){try{dialog.close()}catch(_){}dialog.remove();}}
function openTimeUpDialog(id){
 const rec=timerRecord(id),cfg=currentTimedActivity()?.id===id?currentTimedActivity():TIMED_ACTIVITY_CONFIG[id];
 if(!cfg||!rec?.startedAt||timerRemainingSeconds(id)>0||rec.expiryDecisionEndsAt===rec.endsAt||document.getElementById('timeUpDialog'))return;
 const canMoveOn=id.startsWith('l3-')?l3Ready(id):id==='l1-defence'?(state.route==='l1-defence'?l1SpeechDraftReady():state.route==='l1-review'?speechReviewComplete('l1'):true):id==='l2-speech1'?(state.route==='l2-speech1'?speechComplete(state.l2.speeches[0]):state.route==='l2-review'?l2ReviewComplete():true):id==='l2-issue-video'?(!!state.l2.issueQuiz.videoSubmitted&&L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT).every(q=>state.l2.issueQuiz.checks?.[q.id]?.ok||state.l2.issueQuiz.correctionChecks?.[q.id]?.ok)):true;
 const nextLabel=canMoveOn?"I'm ready to go to the next activity →":"Continue working without extra time →";
 const dialog=document.createElement('dialog');dialog.id='timeUpDialog';dialog.className='timer-expired-dialog';dialog.setAttribute('aria-labelledby','timeUpTitle');
 dialog.innerHTML=`<div class="timer-expired-body"><div class="timer-expired-symbol" aria-hidden="true">◷</div><p class="eyebrow">${e(cfg.lesson)} · ${e(cfg.step)} · TIME IS UP</p><h2 id="timeUpTitle">Do you need more time?</h2><p>You have reached the end of the time for <strong>${e(cfg.title)}</strong>. Your answers are saved on this device.</p><div class="timer-expired-choice" data-timeup-stage="choice"><button type="button" class="button primary large" data-timeup-more>Yes, I need more time · ask my teacher</button><button type="button" class="button secondary large" data-timeup-next>${e(nextLabel)}</button></div><div class="timer-expired-teacher" data-timeup-stage="teacher" hidden><p class="timer-teacher-instruction">Ask your teacher to come to your computer. Only your teacher should enter the code and choose how much time to add.</p><form data-timeup-teacher-form><label>Teacher time code<input data-timeup-code type="password" inputmode="numeric" autocomplete="off" maxlength="12" required></label><label>Extra time<select data-timeup-minutes><option value="5">5 minutes</option><option value="10">10 minutes</option><option value="15">15 minutes</option></select></label><p class="timer-pin-error" data-timeup-error hidden role="alert">That code was not correct. Please ask your teacher.</p><div class="timer-pin-actions"><button type="button" class="button quiet" data-timeup-back>← Back</button><button type="submit" class="button primary">Teacher: add time</button></div></form></div></div>`;
 dialog.addEventListener('cancel',ev=>ev.preventDefault());
 const choice=dialog.querySelector('[data-timeup-stage="choice"]'),teacher=dialog.querySelector('[data-timeup-stage="teacher"]'),pin=dialog.querySelector('[data-timeup-code]'),error=dialog.querySelector('[data-timeup-error]');
 dialog.querySelector('[data-timeup-more]').addEventListener('click',()=>{choice.hidden=true;teacher.hidden=false;requestAnimationFrame(()=>pin.focus())});
 dialog.querySelector('[data-timeup-back]').addEventListener('click',()=>{pin.value='';error.hidden=true;teacher.hidden=true;choice.hidden=false;dialog.querySelector('[data-timeup-more]').focus()});
 dialog.querySelector('[data-timeup-next]').addEventListener('click',()=>{rec.expiryDecisionEndsAt=rec.endsAt;saveNow();closeTimeUpDialog();nextActivityWhenTimeEnds(id)});
 dialog.querySelector('[data-timeup-teacher-form]').addEventListener('submit',ev=>{ev.preventDefault();if(pin.value!==TIMER_PIN){pin.value='';error.hidden=false;pin.focus();return;}const minutes=Number(dialog.querySelector('[data-timeup-minutes]').value)||5;rec.expiryDecisionEndsAt=rec.endsAt;adjustActivityTimer(id,minutes);closeTimeUpDialog();flash(`Your teacher added ${minutes} more minutes.`)});
 document.body.appendChild(dialog);dialog.showModal();requestAnimationFrame(()=>dialog.querySelector('[data-timeup-more]').focus());
}
function checkActivityTimerExpiry(){const cfg=currentTimedActivity();if(!cfg){closeTimeUpDialog();return}const rec=timerRecord(cfg.id);if(!rec?.startedAt)return;if(timerRemainingSeconds(cfg.id)===0)openTimeUpDialog(cfg.id);else if(document.getElementById('timeUpDialog'))closeTimeUpDialog();}
function startActivityTimer(id){const cfg=TIMED_ACTIVITY_CONFIG[id];if(!cfg||!state)return;if(id==='l3-speech'&&!timerRecord(id)?.startedAt&&!l3QuestionCopyReady()){flash('Type the full speech question before starting.');return;}state.timers=state.timers||{};if(!state.timers[id]?.startedAt){const now=Date.now();state.timers[id]=cfg.untimed?{startedAt:now,untimed:true,baseMinutes:0,adjustmentMinutes:0}:{startedAt:now,endsAt:now+cfg.minutes*60000,baseMinutes:cfg.minutes,adjustmentMinutes:0};if(id==='l1-defence'||id==='l2-speech1')state.timers[id].speechPacing={draftSeconds:0,finalSeconds:0,lastAt:0,lastPhase:''};saveNow()}render()}
function adjustActivityTimer(id,deltaMinutes){const cfg=TIMED_ACTIVITY_CONFIG[id],rec=timerRecord(id);if(!cfg||cfg.untimed||!rec?.startedAt)return;const now=Date.now(),delta=Number(deltaMinutes)||0,currentEnd=Number(rec.endsAt)||now;if(delta>0)rec.endsAt=Math.max(now,currentEnd)+delta*60000;else rec.endsAt=Math.max(now,currentEnd+delta*60000);rec.adjustmentMinutes=Number(rec.adjustmentMinutes||0)+delta;saveNow();updateActivityTimerUI()}
function timerWidgetMarkup(cfg){const remaining=timerRemainingSeconds(cfg.id)??cfg.minutes*60,progress=Math.max(0,Math.min(1,remaining/(cfg.minutes*60))),expired=remaining<=0;return `<section class="activity-timer compact-timer ${expired?'expired':''}" data-activity-timer data-timer-id="${a(cfg.id)}" data-base-seconds="${cfg.minutes*60}" style="--timer-angle:${(progress*360).toFixed(1)}deg" aria-label="${e(cfg.title)} countdown timer"><div class="visual-timer-ring" aria-hidden="true"><div class="visual-timer-face"><strong data-timer-clock>${formatTimer(remaining)}</strong></div></div><div class="compact-timer-copy"><span>${e(cfg.lesson)} · ${e(cfg.step)}</span><strong title="${e(cfg.title)}">${e(cfg.title)}</strong><small data-timer-status role="status" aria-live="polite">${expired?'Time up':'Pacing timer'}</small></div><details class="timer-adjust-menu"><summary aria-label="Open teacher time controls" title="Teacher time controls">±</summary><div class="timer-adjust-popover"><strong>Teacher time</strong><span>PIN required</span><div class="timer-adjust-row"><button type="button" class="timer-adjust minus" data-action="adjust-activity-timer" data-timer-id="${a(cfg.id)}" data-timer-delta="-10">−10</button><button type="button" class="timer-adjust minus" data-action="adjust-activity-timer" data-timer-id="${a(cfg.id)}" data-timer-delta="-5">−5</button><button type="button" class="timer-adjust minus" data-action="adjust-activity-timer" data-timer-id="${a(cfg.id)}" data-timer-delta="-1">−1</button><button type="button" class="timer-adjust plus" data-action="adjust-activity-timer" data-timer-id="${a(cfg.id)}" data-timer-delta="1">+1</button><button type="button" class="timer-adjust plus" data-action="adjust-activity-timer" data-timer-id="${a(cfg.id)}" data-timer-delta="5">+5</button><button type="button" class="timer-adjust plus" data-action="adjust-activity-timer" data-timer-id="${a(cfg.id)}" data-timer-delta="10">+10</button></div><small>Add time at any point, including after 00:00.</small></div></details></section>`}
function activityStartGateMarkup(cfg){const timeLabel=cfg.untimed?'Teacher-led · no timer':`${cfg.minutes} minutes`;return `<section class="activity-start-slide" aria-labelledby="activity-start-title"><div class="activity-start-window start-only-window"><div class="start-slide-art" aria-hidden="true"><span class="start-slide-ring"></span><img src="${a(characterPng(cfg.character))}" alt=""></div><div class="start-slide-copy"><p class="eyebrow">${e(cfg.lesson)} · ACTIVITY ${e(cfg.step)}</p><h1 id="activity-start-title">${e(cfg.title)}</h1>${cfg.id==='l3-speech'?`<section class="l3-start-question"><p class="eyebrow">YOUR SPEECH QUESTION</p><h2>${e(L3_SPEECH_QUESTION)}</h2><label for="l3QuestionCopy"><strong>Type the question above in the box.</strong></label><textarea id="l3QuestionCopy" data-l3-question-copy data-l3-no-paste rows="3" spellcheck="false" autocomplete="off" aria-describedby="l3QuestionCopyStatus" placeholder="Type the full question…">${e(l3Data().questionCopy||'')}</textarea><small id="l3QuestionCopyStatus" aria-live="polite">${l3QuestionCopyReady()?'Question matched ✓':'Type it yourself, then start the 12-minute timer.'}</small></section>`:''}<div class="start-slide-time ${cfg.untimed?'untimed':''}"><span aria-hidden="true">${cfg.untimed?'●':'◷'}</span><strong>${e(timeLabel)}</strong></div><button type="button" class="button primary large start-slide-button" data-action="start-activity-timer" data-timer-id="${a(cfg.id)}" ${cfg.id==='l3-speech'&&!l3QuestionCopyReady()?'disabled':''}>Start activity</button></div></div></section>`}
// Two additional clocks share the existing teacher-controlled speech time budget.
// They report actual active-page drafting/finalising time separately. Timers pause when
// this tab is hidden; the main classroom countdown still follows wall-clock time.
const SPEECH_TIME_SPLIT={l1:{id:'l1-defence',draftMinutes:8},l2:{id:'l2-speech1',draftMinutes:9}};
function speechPhaseOnRoute(route=state?.route||''){
 if(route==='l1-defence')return {scope:'l1',phase:'draft'};
 if(route==='l2-speech1')return {scope:'l2',phase:'draft'};
 if(route==='l1-flow'||route==='l1-review')return {scope:'l1',phase:'final'};
 if(route==='l2-flow'||route==='l2-review')return {scope:'l2',phase:'final'};
 return null;
}
function tickSpeechPacing({pause=false}={}){
 if(!state||isSophiaPath())return;
 const phase=speechPhaseOnRoute(),now=Date.now();
 for(const [scope,config] of Object.entries(SPEECH_TIME_SPLIT)){
  const timer=state.timers?.[config.id],record=timer?.speechPacing;
  if(!timer?.startedAt||!record)continue;
  const active=!!phase&&phase.scope===scope&&!document.hidden&&!pause;
  if(active){
   if(record.lastAt&&record.lastPhase===phase.phase){const seconds=Math.max(0,Math.min(5,(now-record.lastAt)/1000));record[phase.phase+'Seconds']=(Number(record[phase.phase+'Seconds'])||0)+seconds;}
   record.lastPhase=phase.phase;record.lastAt=now;
  }else{record.lastAt=0;record.lastPhase='';}
 }
}
function pacingClockMarkup(scope){
 const config=SPEECH_TIME_SPLIT[scope],rec=timerRecord(config.id);if(!rec?.startedAt)return '';
 const split=config.draftMinutes,finalMinutes=Math.max(0,(Number(rec.baseMinutes)||TIMED_ACTIVITY_CONFIG[config.id].minutes)-split),active=speechPhaseOnRoute()?.phase;
 return `<section class="speech-pacing" data-speech-pacing="${scope}" aria-label="Two-part speech-writing pacing timer"><div class="speech-pacing-intro"><div><strong>Speech time guide - draft and final writing</strong><p>Your lesson timer stays active above. The two clocks show how to divide that time.</p></div><strong>Target: ${split}+${finalMinutes} minutes</strong></div><div class="speech-pacing-cell ${active==='draft'?'current':''}"><span class="speech-pacing-label">1. Draft your speech (${split} min)</span><strong class="speech-pacing-clock" data-pace-draft>--:--</strong><small data-pace-draft-spent>Time spent drafting: 00:00</small><div class="speech-pacing-track"><span data-pace-draft-progress style="width:0%"></span></div></div><div class="speech-pacing-cell ${active==='final'?'current':''}"><span class="speech-pacing-label">2. Final writing and improvements (${finalMinutes} min)</span><strong class="speech-pacing-clock" data-pace-final>--:--</strong><small data-pace-final-spent>Time spent revising: 00:00</small><div class="speech-pacing-track"><span data-pace-final-progress style="width:0%"></span></div></div><p class="speech-pacing-note" data-pace-message>Draft first, then allow time to reread and improve your writing. These are pacing reminders, not extra restrictions.</p></section>`;
}
let paceSaveCounter=0;
function updateSpeechPacingUI(){
 tickSpeechPacing();
 document.querySelectorAll('[data-speech-pacing]').forEach(panel=>{
  const scope=panel.dataset.speechPacing,config=SPEECH_TIME_SPLIT[scope],rec=timerRecord(config.id);if(!rec)return;
  const now=Date.now(),cutoff=Number(rec.startedAt)+config.draftMinutes*60000,end=Number(rec.endsAt)||cutoff;
  const first=Math.max(0,Math.ceil((cutoff-now)/1000)),second=Math.max(0,Math.ceil((end-Math.max(now,cutoff))/1000));
  const totalFirst=config.draftMinutes*60,totalSecond=Math.max(1,(end-cutoff)/1000);
  const pace=rec.speechPacing||{};
  const set=(key,value)=>{const el=panel.querySelector(`[data-pace-${key}]`);if(el)el.textContent=value};
  set('draft',formatTimer(first));set('final',formatTimer(second));
  set('draft-spent',`Time spent drafting: ${formatTimer(Number(pace.draftSeconds)||0)}`);
  set('final-spent',`Time spent improving: ${formatTimer(Number(pace.finalSeconds)||0)}`);
  const firstBar=panel.querySelector('[data-pace-draft-progress]'),secondBar=panel.querySelector('[data-pace-final-progress]');
  if(firstBar)firstBar.style.width=`${Math.max(0,Math.min(100,(1-first/totalFirst)*100))}%`;
  if(secondBar)secondBar.style.width=`${Math.max(0,Math.min(100,(1-second/totalSecond)*100))}%`;
  const message=panel.querySelector('[data-pace-message]');
  if(message)message.textContent=first>0?`Drafting target: ${formatTimer(first)} left before reserved review time. You can move into review earlier.`:second>0?`Review and final writing: ${formatTimer(second)} left. Check your own sentences and make improvements.`:'Speech writing time is up. Follow the main teacher-controlled timer instructions above.';
 });
 if(++paceSaveCounter%15===0&&speechPhaseOnRoute())saveNow();
}
function updateActivityTimerUI(){const sc=document.getElementById('l3SpeakClock');if(sc)sc.textContent=formatTimer(l3SpeakRemaining());document.querySelectorAll('[data-activity-timer]').forEach(panel=>{const id=panel.dataset.timerId,cfg=TIMED_ACTIVITY_CONFIG[id];if(!cfg)return;const remaining=timerRemainingSeconds(id)??cfg.minutes*60,progress=Math.max(0,Math.min(1,remaining/(cfg.minutes*60))),expired=remaining<=0;panel.style.setProperty('--timer-angle',`${(progress*360).toFixed(1)}deg`);panel.classList.toggle('expired',expired);const clock=panel.querySelector('[data-timer-clock]'),status=panel.querySelector('[data-timer-status]');if(clock)clock.textContent=formatTimer(remaining);if(status)status.textContent=expired?'Time up':id==='l3-speech'&&remaining<=60?'Final minute':id==='l3-speech'&&remaining<=120?'Check your draft':id==='l3-speech'&&remaining<=300?'5 min or less':id==='l3-speech'?'Total time left':'Pacing timer';if(id==='l3-speech'){panel.parentElement?.style.setProperty('--l3-mobile-timer-height',Math.ceil(panel.getBoundingClientRect().height)+'px');panel.classList.toggle('l3-timer-warning',remaining<=120&&!expired);const warning=document.getElementById('l3WritingWarning');if(warning){const message=expired?'Time is up. Your speech is saved.':remaining<=60?'Less than one minute left — finish and check your speech.':remaining<=120?'Two minutes or less — read through and polish your speech.':remaining<=300?'Five minutes or less — complete your main argument.':'';if(warning.textContent!==message)warning.textContent=message;warning.hidden=!message;warning.classList.toggle('urgent',remaining<=120)}}});updateSpeechPacingUI();l3UpdateMicroTimer();checkActivityTimerExpiry()}
function applyActivityTimerUI(){clearInterval(timerTicker);timerTicker=null;const cfg=currentTimedActivity(),root=document.getElementById('mainContent');if(!root)return;root.classList.remove('activity-start-slide-mode','timed-activity-running');if(!cfg){closeTimeUpDialog();return}const rec=timerRecord(cfg.id);if(!rec?.startedAt){closeTimeUpDialog();root.classList.add('activity-start-slide-mode');return}if(cfg.untimed)return;root.classList.add('timed-activity-running');if(cfg.id==='l3-speech')root.style.setProperty('--l3-header-height',Math.ceil(app.querySelector('.topbar')?.getBoundingClientRect().bottom||82)+'px');root.insertAdjacentHTML('afterbegin',timerWidgetMarkup(cfg)+(speechPhaseOnRoute()?pacingClockMarkup(speechPhaseOnRoute().scope):''));updateActivityTimerUI();timerTicker=setInterval(updateActivityTimerUI,1000)}

const GUIDE_META={
 compass:{name:'Paige Pointer',role:'Page guide',purpose:'Show me around this page'},
 notebook:{name:'Nate Taker',role:'Notebook',purpose:'Quick notes'},
 'word-lens':{name:'Dixie Nary',role:'Word finder',purpose:'Word definitions'},
 'plain-talk':{name:'Clarence Fies',role:'Question helper',purpose:'Simplify the current question'}
};
function guideMeta(id='compass'){return GUIDE_META[id]||GUIDE_META.compass}
const SPEAKER_VISUALS={
 'Stella':{file:'stella.svg',role:'Year 13 student',placeholder:true,photo:'https://images.pexels.com/photos/6267061/pexels-photo-6267061.jpeg?auto=compress&cs=tinysrgb&w=800',credit:'Antoni Shkraba / Pexels',source:'https://www.pexels.com/photo/teenager-studying-by-desk-with-laptop-6267061/'},
 'Erica Stanford':{file:'erica-stanford.svg',role:'Education Minister',placeholder:false,photo:'https://upload.wikimedia.org/wikipedia/commons/5/5a/Erica_Stanford_2025_%28cropped%29.jpg',credit:'Wikimedia Commons',source:'https://commons.wikimedia.org/wiki/Category:Erica_Stanford'},
 'Emily':{file:'emily.svg',role:'Year 12 student',placeholder:true,photo:'https://images.pexels.com/photos/21006226/pexels-photo-21006226.jpeg?auto=compress&cs=tinysrgb&w=800',credit:'Phi Long / Pexels',source:'https://www.pexels.com/photo/portrait-of-teenager-wearing-uniform-21006226/'},
 'Kirsty':{file:'kirsty.svg',role:'Parent',placeholder:true,photo:'https://images.pexels.com/photos/19329521/pexels-photo-19329521/free-photo-of-a-portrait-of-a-woman-sitting-at-home.jpeg?auto=compress&cs=tinysrgb&w=800',credit:'Sherman Trotz / Pexels',source:'https://www.pexels.com/photo/a-portrait-of-a-woman-sitting-at-home-19329521/'}
};
function speakerVisualNote(name){const v=SPEAKER_VISUALS[name];if(!v)return '';return v.placeholder?`Royalty-free stand-in photo from Pexels. This is not ${name} and is not intended to show the real person.`:'Actual photograph of Erica Stanford from Wikimedia Commons. A local illustration is used if the photo cannot load offline.'}
function speakerPortrait(name,{compact=false}={}){const v=SPEAKER_VISUALS[name];if(!v)return '';const alt=v.placeholder?`Royalty-free stand-in photo representing ${name}; this is not the real person`:`Photograph of Erica Stanford`;const visual=`<span class="speaker-photo-stack"><img class="speaker-photo-fallback" src="assets/people/${a(v.file)}" alt="Local fallback illustration for ${e(name)}"><img class="speaker-photo-actual" src="${a(v.photo)}" alt="${a(alt)}" referrerpolicy="no-referrer" onerror="this.hidden=true"></span>`;return `<figure class="speaker-portrait ${compact?'compact':''}">${visual}<figcaption><strong>${e(name)}</strong><span>${e(v.role)} · ${e(v.placeholder?'royalty-free stand-in — not the real person':'actual photograph')}</span><a class="photo-credit" href="${a(v.source)}" target="_blank" rel="noopener">${e(v.credit)}</a></figcaption></figure>`}
const GLOSSARY=[
 {term:'Audience',definition:'The people a speaker or writer is trying to reach or persuade.'},
 {term:'Bias',definition:'A preference, viewpoint or influence that can shape how information is selected or presented. Bias does not automatically mean something is false.'},
 {term:'Bottom line',definition:'The most important result, limit or condition a country needs to protect in a negotiation.'},
 {term:'Claim',definition:'The main idea a speaker wants the audience to accept or believe.'},
 {term:'Compromise',definition:'A workable middle position where different sides adjust something so they can move forward.'},
 {term:'Constraint',definition:'A limit or pressure that makes an action harder or narrows what is realistic.'},
 {term:'Counterargument',definition:'A serious reason or point that challenges the argument you are making.'},
 {term:'Credibility',definition:'How trustworthy, knowledgeable or believable a speaker appears to an audience.'},
 {term:'Delegation',definition:'The person or group representing a country in the Model UN discussion.'},
 {term:'Diplomacy',definition:'Managing disagreement between countries through discussion, negotiation and careful communication.'},
 {term:'Evidence',definition:'A fact, quotation, example, statistic or other detail used to support a claim.'},
 {term:'Ethos',definition:'Persuasion through credibility, trust, authority or expertise.'},
 {term:'Feasible',definition:'Realistic enough to be carried out in practice, not just a good-sounding idea.'},
 {term:'Joint Action Agenda',definition:'A planning format from an earlier version of this unit. It is not used in the current lesson sequence.'},
 {term:'Loaded language',definition:'Words chosen to create a strong emotional reaction or push the audience toward a judgement.'},
 {term:'Logos',definition:'Persuasion through reasoning, evidence, facts or logical connections.'},
 {term:'National interest',definition:'Something a country wants to protect, gain or avoid because it matters to its people, security, economy or international position.'},
 {term:'Objection',definition:'A reason someone may disagree with, reject or question a proposal.'},
 {term:'Pathos',definition:'Persuasion through emotion, feeling or values.'},
 {term:'Perspective',definition:'A point of view shaped by a person or country’s experiences, priorities, interests and assumptions.'},
 {term:'Proposal',definition:'A specific suggestion for what should happen, who would act and why it may help.'},
 {term:'Reason',definition:'The explanation that connects a claim to the evidence supporting it.'},
 {term:'Rebuttal',definition:'A response that answers or challenges an opposing argument using reasons or evidence.'},
 {term:'Resolution',definition:'A formal decision or statement considered by a UN body such as the Security Council.'},
 {term:'Rhetorical appeal',definition:'A way of persuading an audience, such as ethos, pathos or logos.'},
 {term:'Sanctions',definition:'Restrictions or penalties used to pressure a government, organisation or individual to change behaviour.'},
 {term:'Security Council',definition:'The United Nations body responsible for international peace and security. In this unit, students represent countries in a simplified Security Council discussion.'},
 {term:'Trade-off',definition:'A downside, cost or sacrifice that may come with a possible benefit.'},
 {term:'Veto',definition:'The power of a permanent Security Council member to block a substantive resolution even when other members support it.'}
];
const EXTRA_GLOSSARY=[
 {term:'Action',aliases:['possible action','practical action'],definition:'A specific step that someone could actually take.'},
 {term:'Actor',aliases:['responsible actor','responsible actors'],definition:'The person, country, organisation or group that would be responsible for carrying out an action.'},
 {term:'Agenda',aliases:['action agenda'],definition:'A short list of items, actions or priorities a group is working through.'},
 {term:'Appeal',aliases:['persuasive appeal'],definition:'A route used to persuade an audience, such as credibility, emotion or reasoning.'},
 {term:'Argument',aliases:['main argument'],definition:'A claim or position supported by reasons and evidence.'},
 {term:'Assumption',aliases:['assumptions'],definition:'An idea being treated as true even though it may not yet have been proven or explained.'},
 {term:'Assigned perspective',aliases:['assigned voice','assigned position'],definition:'The person or position you have been asked to represent accurately, even if it is not your own opinion.'},
 {term:'Benefit',aliases:['anticipated benefit'],definition:'A useful or positive result that could come from an action.'},
 {term:'Broad support',aliases:['broadly supported'],definition:'Support from many participants, even if some disagreement still remains.'},
 {term:'Challenge',aliases:['challenge prompt','challenge question'],definition:'A respectful question that tests the evidence, reasoning, impact or practicality of an idea.'},
 {term:'Claim–Evidence–Reason',aliases:['claim evidence reason','CER'],definition:'A simple argument structure: state the claim, provide supporting evidence, then explain how the evidence supports the claim.'},
 {term:'Compare',aliases:['comparison'],definition:'Look at two or more things to explain important similarities, differences or both.'},
 {term:'Concern',aliases:['concerns'],definition:'A problem, risk or issue that someone thinks needs attention.'},
 {term:'Country briefing',aliases:['briefing','delegate briefing'],definition:'The supplied country reference built from quoted extracts of that delegation’s Security Council statement and the student’s own saved notes.'},
 {term:'Country interests',aliases:['country interest'],definition:'The needs, priorities or goals a country wants to protect or advance.'},
 {term:'Country position',aliases:['national position'],definition:'The stance a country is likely to take because of its interests, evidence and constraints.'},
 {term:'C.R.E.D.',aliases:['CRED','CONNECT RAISE YOUR CLAIM ESTABLISH CREDIBILITY DIRECT ACTION'],definition:'The supplied Ethos planning structure: Connect, Raise Your Claim, Establish Credibility, and Direct Action. Each part asks you to write your own sentences.'},
 {term:'F.E.E.L.',aliases:['FEEL','FEELINGS FIRST EXAMPLE STORY EXPLAIN WHY IT MATTERS LEAD TO ACTION'],definition:'The supplied Pathos planning structure: Feelings First, Example Story, Explain Why It Matters, and Lead to Action. Each part asks you to write your own sentences.'},
 {term:'F.A.C.T.',aliases:['FACT','FOUNDATION ADD EVIDENCE CONNECT THE DOTS TAKEAWAY'],definition:'The supplied Logos planning structure: Foundation, Add Evidence, Connect the Dots, and Takeaway. Each part asks you to write your own sentences.'},
 {term:'Critical analysis',aliases:['analyse','analysis','analyze'],definition:'Looking closely at a claim, source or proposal to judge how it works, what supports it and what may be missing.'},
 {term:'Diplomatic',aliases:['diplomatic language','diplomatic sentence starter'],definition:'Careful, respectful language used to disagree, negotiate or question without attacking people or cultures.'},
 {term:'Evidence from reading',aliases:['source evidence'],definition:'Useful facts, details or quotations you identify in the country statement and can refer back to.'},
 {term:'Fact',aliases:['facts'],definition:'Information that can be checked against a reliable source.'},
 {term:'Feasibility',aliases:['practicality'],definition:'How realistic and possible an action is to carry out.'},
 {term:'Impact',aliases:['effect','effects'],definition:'The result or consequence an action, argument or decision may have.'},
 {term:'Judgement',aliases:['judgment'],definition:'Your considered view about how strong, useful or convincing something is after looking at the evidence.'},
 {term:'Limitation',aliases:['limitations'],definition:'A weakness, restriction or condition that reduces what an argument or proposal can achieve.'},
 {term:'Likely disagreement',aliases:['disagreement'],definition:'A point where another person or country is reasonably expected to object or take a different position.'},
 {term:'Moderated discussion',aliases:['moderated debate'],definition:'A structured discussion where speakers take turns and a chair helps keep the conversation focused.'},
 {term:'National priority',aliases:['national priorities','priority','priorities'],definition:'Something a country considers especially important to protect, achieve or avoid.'},
 {term:'Negotiation',aliases:['negotiate'],definition:'A discussion where different sides test ideas, adjust proposals and look for workable areas of agreement.'},
 {term:'Opening statement',aliases:['opening speech'],definition:'A short first statement that explains a delegation’s position, reasons and key priorities.'},
 {term:'Opinion',aliases:['personal opinion'],definition:'A belief or judgement someone holds. An opinion can be reasoned, but it is not automatically evidence.'},
 {term:'Oppose',aliases:['opposes','opposition'],definition:'To disagree with or argue against a position or action.'},
 {term:'Persuasive effect',aliases:['audience effect'],definition:'The way a word, reason or technique may influence what an audience thinks, feels or trusts.'},
 {term:'Plenary',aliases:['agenda plenary'],definition:'A whole-group meeting where ideas are reported, compared or agreed on.'},
 {term:'Pressure',aliases:['pressures'],definition:'A force, risk or demand that makes a choice harder for a person or country.'},
 {term:'Question tracker',aliases:['question record'],definition:'The place where you save a challenge question and record whether you actually asked it.'},
 {term:'Quotation',aliases:['quote','quoted evidence'],definition:'The exact words taken from a supplied source. A quotation should stay accurate to the original wording.'},
 {term:'Reflection',aliases:['reflect'],definition:'Thinking back on what influenced you, what changed and what you contributed.'},
 {term:'Reliability',aliases:['reliable','trustworthy'],definition:'How dependable a source, claim or piece of evidence is for the purpose you are using it for.'},
 {term:'Represent',aliases:['representation','representing'],definition:'To explain a person or country’s position accurately rather than replacing it with your own view.'},
 {term:'Reasoning',aliases:['logical reasoning','logic'],definition:'The thinking that explains how evidence connects to a claim or conclusion.'},
 {term:'Source',aliases:['source text','original source','supplied source'],definition:'The material you are expected to read or use as the basis for your answer.'},
 {term:'Stance',aliases:['position','side'],definition:'The viewpoint or position someone takes on an issue.'},
 {term:'Support',aliases:['supports'],definition:'To agree with, back or provide evidence for a position or proposal.'},
 {term:'Unanimous',aliases:['unanimity'],definition:'Agreed to by everyone.'},
 {term:'Unresolved disagreement',aliases:['unresolved concern','remaining disagreement'],definition:'A point of disagreement that remains visible even after other parts of an action have gained support.'},
 {term:'Viewpoint',aliases:['point of view'],definition:'The position from which a person or country understands an issue.'},
 {term:'Weak point',aliases:['weak spot','weakness'],definition:'A part of an argument that may be unsupported, questionable or vulnerable to challenge.'},
 {term:'Sentence starter',aliases:['sentence frame','starter'],definition:'An optional beginning that helps you start your own sentence without writing the answer for you.'},
 {term:'Model',aliases:['worked example','example answer','exemplar'],definition:'An example used to show how a structure or technique works. You should still create your own response.'},
 {term:'Specific',aliases:['specific detail'],definition:'Precise and clearly identified rather than vague or general.'},
 {term:'Relevant',aliases:['relevance'],definition:'Directly connected to the question, claim or decision you are working on.'},
 {term:'Accurate',aliases:['accuracy'],definition:'Correctly matching the supplied source or information without changing its meaning.'},
 {term:'Contribution',aliases:['contribute'],definition:'Something you add to the discussion, such as an idea, question, reason, compromise or piece of evidence.'},
 {term:'Influence',aliases:['influenced'],definition:'To affect what someone thinks, feels, notices or decides.'},
 {term:'Ceasefire',aliases:['cease-fire'],definition:'An agreement or arrangement to stop fighting, usually temporarily or under stated conditions.'},
 {term:'Humanitarian',aliases:['humanitarian aid','humanitarian access'],definition:'Connected with protecting people’s safety, health and basic needs during a crisis or conflict.'},
 {term:'Economic pressure',aliases:['economic measures'],definition:'Using financial or trade-related measures to encourage a government or organisation to change behaviour.'},
 {term:'Defensive military action',aliases:['defensive action'],definition:'Military activity described as protecting people, territory or forces rather than seeking a wider conflict.'},
 {term:'Security Council powers',aliases:['Council powers'],definition:'The actions the supplied briefing says the Security Council can realistically consider in this classroom scenario.'},
 {term:'Abstain',aliases:['abstained','abstention'],definition:'To choose not to vote either for or against a proposal.'},
 {term:'Accountability',definition:'Being required to answer for actions and accept responsibility for their consequences.'},
 {term:'Ballistic missile',aliases:['ballistic missiles'],definition:'A missile that follows a high, curved flight path for much of its journey before reaching its target.'},
 {term:'Cessation',aliases:['cessation of hostilities'],definition:'A stopping or ending of an activity; in this context, a stop to fighting or military action.'},
 {term:'Co-sponsored',aliases:['cosponsored','co-sponsor','co-sponsors'],definition:'Formally supported a proposal together with the country or countries that introduced it.'},
 {term:'Condemn',aliases:['condemns','condemned','condemnation'],definition:'To state very strongly that an action is wrong or unacceptable.'},
 {term:'Conflagration',definition:'A very large and destructive conflict or war; literally, a large destructive fire.'},
 {term:'De-escalation',aliases:['de-escalate'],definition:'Steps that reduce tension, violence or the risk that a conflict will grow.'},
 {term:'Escalation',aliases:['escalate','escalating'],definition:'An increase in the seriousness, intensity or spread of a conflict or crisis.'},
 {term:'Hostilities',definition:'Acts of fighting or armed conflict between opposing sides.'},
 {term:'Impartial',definition:'Not favouring one side over another; aiming to judge or act fairly between sides.'},
 {term:'Indiscriminate',definition:'Done without carefully distinguishing between different people, places or targets.'},
 {term:'Infrastructure',aliases:['civilian infrastructure','critical infrastructure'],definition:'The essential systems and facilities a society depends on, such as transport, energy, water and communications.'},
 {term:'International humanitarian law',aliases:['humanitarian law'],definition:'Rules of international law that limit how war is fought and protect people who are not, or are no longer, taking part in fighting.'},
 {term:'Legitimacy',aliases:['legitimate'],definition:'The quality of being accepted as lawful, justified or proper.'},
 {term:'Maritime',definition:'Connected with the sea, ships or navigation by sea.'},
 {term:'Navigation',aliases:['navigational'],definition:'The movement and safe passage of ships or other vessels from one place to another.'},
 {term:'Non-belligerent',aliases:['non-belligerent states'],definition:'A country or party that is not taking part in the fighting.'},
 {term:'Principled',definition:'Based on stated rules, values or principles rather than convenience alone.'},
 {term:'Proliferation',aliases:['proliferation risks'],definition:'The spread or increase of weapons, especially weapons or technologies that create major security risks.'},
 {term:'Proxy',aliases:['proxies'],definition:'A group or force that acts with the support of another country or power, often on its behalf or in its interests.'},
 {term:'Reprisals',aliases:['reprisal'],definition:'Actions taken in response to an earlier harmful action, usually intended as retaliation.'},
 {term:'Restraint',definition:'Self-control that limits the use of force or prevents a situation from becoming more extreme.'},
 {term:'Sovereignty',aliases:['sovereign'],definition:'A country’s authority to govern itself and control its own territory without outside control.'},
 {term:'Spillover',definition:'When the effects of a conflict spread beyond the place or parties where it began.'},
 {term:'Territorial integrity',definition:'The principle that a country’s territory and borders should not be violated or taken by force.'},
 {term:'Unwarranted',definition:'Not justified or not supported by a good reason.'},
 {term:'Viable',definition:'Capable of working successfully in practice.'}
];
const LEXICON=[...GLOSSARY,...EXTRA_GLOSSARY,...[{term:'Arms embargo',definition:'A restriction on supplying weapons to a country or group.'},{term:'Binding',definition:'A decision that creates an obligation to follow it.'},{term:'Negotiation',definition:'Talks aimed at reaching an agreement.'}]];
const COMMON_WORD_MEANINGS={
 'what':'asks you to name or explain the thing being discussed','who':'asks you to identify a person, group, country or organisation','why':'asks you to give a reason','how':'asks you to explain the way something works or happens','which':'asks you to choose or identify from possible options','where':'asks you to identify a place or location','when':'asks you to identify a time or stage','explain':'give enough reasoning to show how or why something is true or important','identify':'find and name the requested thing','describe':'say what something is like using clear details','compare':'look for important similarities, differences or both','choose':'select one option based on the task instructions','record':'write down information so it can be used later','write':'put your own response into words','read':'look closely at the supplied text to understand its meaning','select':'choose a particular option or piece of information','find':'locate the requested information','state':'say something clearly and directly','consider':'think carefully about something before deciding','prepare':'get your ideas or materials ready for the next step','review':'look back over work to check or improve it','revise':'change your work to make it clearer, more accurate or stronger','judge':'make a reasoned decision about quality, strength or usefulness','main':'the most important or central one','strong':'well supported, convincing or effective for the purpose','weak':'less supported, less convincing or easier to challenge','fair':'reasonable and accurate to the other side rather than distorted','likely':'reasonably expected to happen or be true','possible':'able to happen or be done','practical':'realistic enough to work in the real situation','current':'the one being used or discussed now','original':'the supplied version before it has been rewritten or changed','assigned':'given to you by the teacher or activity','different':'not the same in an important way','same':'matching or unchanged in the relevant way','role':'the job, position or part someone has in an activity','result':'what happens because of an action or decision','problem':'something that creates difficulty or needs to be solved','risk':'something that could cause a negative result','goal':'the result someone is trying to achieve','idea':'a thought, suggestion or concept','issue':'the topic or problem being discussed','detail':'a specific piece of information','example':'a case used to show or explain an idea','statistic':'a number used to describe data or a pattern','question':'a prompt asking you to think, choose, explain or respond','answer':'your response to a question; the support tools do not create it for you','speaker':'the person or delegation making a statement','person':'an individual human being','country':'a nation represented in the Model UN activity','international':'involving more than one country','national':'connected with one country as a whole','specific':'precise rather than vague','relevant':'directly connected to what the task is asking','accurate':'correctly matching the source or facts','important':'having a strong effect or significance in the task','evidence':'information used to support a claim','claim':'an idea someone wants an audience to accept','reason':'an explanation of why a claim or action makes sense','source':'the text or information supplied for you to use','argument':'a claim supported by reasons and evidence','view':'a way of thinking about an issue','point':'an idea or reason being made in a discussion','response':'what someone says, writes or does after a prompt or argument','effect':'the result something has on an audience, situation or decision','action':'a specific step someone could take','support':'to agree with or provide backing for something','oppose':'to disagree with or argue against something','trust':'confidence that a person or source is dependable','authority':'recognised power, expertise or status','emotion':'a feeling such as fear, hope, anger or sympathy','logic':'reasoning that connects ideas in a sensible way','expert':'a person with specialised knowledge or experience','values':'ideas about what is important, good or worth protecting','limit':'something that restricts what can happen','pressure':'a force or demand that makes a decision harder','benefit':'a positive or useful result','cost':'something that must be given up, paid or risked','agreement':'a point where people or countries accept the same idea','discussion':'a conversation where people exchange and test ideas','plan':'an organised idea for what to do next','help':'support that makes the task clearer without doing the thinking for you','term':'a word or phrase with a particular meaning in the unit','phrase':'a small group of words that work together to express one idea','word':'a single unit of language','meaning':'what a word, phrase or idea is intended to communicate','context':'the surrounding sentence, source or situation that helps explain meaning','current task':'the activity you are working on right now','mission':'one of the three major stages of the unit','progress':'how much genuine unit work has been completed or teacher-skipped','completed':'finished according to the activity requirements','skipped task':'an activity the teacher has chosen to bypass for that learner','transfer':'use the same thinking or skill in a new context','portfolio':'the collection of your saved work that can be reviewed or exported','motivation':'the reason a person or country cares about an issue','conclusion':'the final judgement or idea reached after considering reasons and evidence','accept':'to agree that an idea, claim or position should be treated as true or reasonable','believe':'to think that something is true or likely to be true','matter':'to be important or have an effect','matters':'is important or has an effect','affected':'changed, influenced or impacted by something','directly':'in a clear and immediate connection rather than only loosely related','related':'connected to the topic or idea','topic':'the subject being discussed','exact':'copied or identified without changing the wording or detail','biggest':'the most important, serious or noticeable','strongest':'the most convincing, best supported or most important','understand':'know what something means and how its parts connect','sense':'a reasonable meaning or way of understanding something','still':'continuing to be true or important even after another point is considered','people':'more than one person or a group of human beings','the':'points to a specific person, thing or idea already identified by the sentence','a':'introduces one non-specific person, thing or example','an':'introduces one non-specific person, thing or example before a vowel sound','and':'joins two ideas, items or actions together','or':'shows a choice, alternative or different possibility','but':'introduces a contrast or difference from the idea before it','because':'introduces the reason why something happens or is believed','if':'introduces a condition that may change what happens next','with':'shows that things are connected, together or accompanied by something','without':'shows that something is absent or not included','from':'shows a starting point, source or origin','to':'shows direction, purpose or a connection toward something','in':'shows that something is inside, within or part of a situation','on':'shows contact, position or a topic being discussed','for':'shows purpose, benefit, reason or who something is intended for','of':'shows belonging, connection or what something is made up of','by':'shows who or what performs an action, or the method used','as':'shows a role, comparison or the way something is being treated','this':'points to a nearby or current person, thing or idea','that':'points to a particular person, thing or idea','these':'points to more than one nearby or current thing','those':'points to more than one particular thing','your':'shows something belongs to or is connected with the learner','our':'shows something belongs to or is shared by the speaker and their group','their':'shows something belongs to or is connected with other people or groups'
};
function normalizeLookup(v){return String(v??'').toLocaleLowerCase('en-NZ').replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,'-').replace(/\./g,'').replace(/[^a-z0-9āēīōū\s'\-\/]/g,' ').replace(/\s+/g,' ').trim()}
function entryKeys(entry){return [entry.term,...(entry.aliases||[])].map(normalizeLookup).filter(Boolean)}
function singularForms(q){
 const forms=[q],irregular={'children':'child','men':'man','women':'woman','people':'person','countries':'country','does':'do','did':'do','was':'be','were':'be','has':'have','had':'have','went':'go','said':'say','felt':'feel','thought':'think','taken':'take','given':'give','written':'write','spoke':'speak'};
 if(irregular[q])forms.push(irregular[q]);
 if(q.endsWith("'s")||q.endsWith('’s'))forms.push(q.slice(0,-2));
 if(q.endsWith('ies')&&q.length>4)forms.push(q.slice(0,-3)+'y');
 if(q.endsWith('es')&&q.length>4){forms.push(q.slice(0,-2));forms.push(q.slice(0,-1));}
 if(q.endsWith('s')&&q.length>3)forms.push(q.slice(0,-1));
 if(q.endsWith('ied')&&q.length>4)forms.push(q.slice(0,-3)+'y');
 if(q.endsWith('ing')&&q.length>5){forms.push(q.slice(0,-3));forms.push(q.slice(0,-3)+'e');}
 if(q.endsWith('ed')&&q.length>4){forms.push(q.slice(0,-2));forms.push(q.slice(0,-1));}
 if(q.endsWith('ly')&&q.length>5){forms.push(q.slice(0,-2));forms.push(q.slice(0,-2)+'e');}
 if(q.endsWith('er')&&q.length>4)forms.push(q.slice(0,-2));
 return [...new Set(forms)]
}
function findLexiconExact(query){const forms=singularForms(normalizeLookup(query));return LEXICON.find(x=>entryKeys(x).some(k=>forms.includes(k)))||null}
function activity4SpeechWordEntry(query){
 const q=normalizeLookup(query);if(!q)return null;
 for(const form of singularForms(q)){
  const src=ACTIVITY4_SPEECH_DICTIONARY[form];if(src)return {term:clean(query),definition:src,activity4Speech:true};
  const extra=DIXIE_EXPANDED_WORDS[form]||DIXIE_AUDITED_WORDS[form]||DIXIE_INTERFACE_WORDS[form]||DIXIE_COMPLETE_WORDS[form];if(extra)return {term:clean(query),definition:extra,expanded:true};
 }
 return null;
}
function taskCorpus(route){const parts=[routeLabel(route),PAGE_GUIDE_TASK[route]||'',...(questionInventory(route)||[]).map(q=>q.original)];const visibleRoot=document.getElementById?.('mainContent');if(visibleRoot?.cloneNode){const clone=visibleRoot.cloneNode(true);clone.querySelectorAll?.('.guide-job-panel,.guide-dock,.tour-root').forEach(x=>x.remove());const visibleText=clean(clone.textContent||clone.innerText);if(visibleText)parts.push(visibleText)}if(route==='l1-compare')Object.values(P.reading.passages).forEach(x=>parts.push(x.heading,x.text));else if(route?.startsWith('l1')){const name=(state?.l1?.assigned&&P.reading.passages[state.l1.assigned])?state.l1.assigned:ui.reading;const x=P.reading.passages[name];if(x)parts.push(x.heading,x.text)}if(route==='l2-issue'){const o=M.orientation,r=o.securityCouncilReading||{};parts.push(o.whatIsUNSC,o.issue.title,o.issue.plain,...o.issue.what,...o.issue.why,r.mandate,r.purposesLead,...(r.purposes||[]),r.binding,r.peaceIntro,...(r.peaceActions||[]),r.hostilitiesIntro,...(r.hostilitiesActions||[]),r.enforcementIntro,...(r.enforcementActions||[]),r.focus,o.veto,...o.speakingRules)}if((route?.startsWith('l2')||route?.startsWith('l3'))&&currentCountry()){const co=currentCountry(),speech=M.activity4Readings?.countries?.[state.l2.country];parts.push(co.name,co.status,...(speech?.extracts||[]).map(x=>x.text))}return parts.filter(Boolean).join('\n')}
function contextSentenceForQuery(query,route){const q=normalizeLookup(query);if(!q)return '';const chunks=taskCorpus(route).split(/(?<=[.!?])\s+|\n+/).map(clean).filter(Boolean);return chunks.find(x=>(' '+normalizeLookup(x)+' ').includes(' '+q+' '))||''}
function commonMeaning(query){const q=normalizeLookup(query);for(const form of singularForms(q))if(COMMON_WORD_MEANINGS[form])return COMMON_WORD_MEANINGS[form]||DIXIE_EXPANDED_WORDS[form];return ''}
function phraseBreakdown(query){const tokens=normalizeLookup(query).split(/\s+/).filter(x=>x&&x.length>1);const seen=new Set(),parts=[];for(const token of tokens){if(seen.has(token))continue;seen.add(token);const entry=findLexiconExact(token)||activity4SpeechWordEntry(token),common=commonMeaning(token);if(entry)parts.push(`${token}: ${entry.definition}`);else if(common)parts.push(`${token}: ${common}`);if(parts.length>=5)break}return parts}
function safeFallbackEntry(query,route){const term=clean(query);const common=commonMeaning(term);if(common)return {term,definition:`${term}: ${common}.`,fallback:true};const speaker=Object.keys(P.reading.passages||{}).find(x=>normalizeLookup(x)===normalizeLookup(term));if(speaker)return {term,definition:`${speaker} is one of the named voices in the supplied phone-ban source. Dixie Nary identifies the role only; use the source text to work out that person’s position.`,fallback:true};const country=Object.values(M.countries||{}).find(x=>normalizeLookup(x.name)===normalizeLookup(term));if(country)return {term,definition:`${country.name} is one of the country delegations used in the Model UN part of this unit. Use that delegation’s quoted Security Council statement extracts for its position and evidence.`,fallback:true};const context=contextSentenceForQuery(term,route);const simplified=context?simplifyPrompt(context):'';const pieces=phraseBreakdown(term);if(pieces.length)return {term,definition:`Phrase breakdown - ${pieces.join(' | ')}`,context,simplified,fallback:true};if(context)return {term,definition:`Context meaning: in this task, “${term}” is being used within this idea: ${simplified||context}`,context,simplified,fallback:true};return {term,definition:`This exact expression is not a specialist unit term in the offline glossary. Dixie Nary treats it as ordinary language rather than inventing a definition. Highlight the full sentence it comes from so the tool can explain its meaning in context, or ask your teacher.`,fallback:true}}
// Definitions are available offline for all source-extract terms and many general lesson words.
// A public dictionary service is tried for single unknown words when connected; never transmit pupil answers.
function dixieLocalEntry(query,route){
 const q=clean(query),norm=normalizeLookup(q);
 // Sophia's authored explanations take priority, but both learning paths use
 // the complete offline dictionary and its context fallback.
 const childDefinition=isSophiaPath()&&YEAR3?.VOCAB?.[norm];
 if(childDefinition)return {term:q,definition:childDefinition,expanded:true};
 const exact=findLexiconExact(q),speechWord=activity4SpeechWordEntry(q),common=commonMeaning(q);
 return exact||speechWord||(common?{term:q,definition:common,expanded:true}:safeFallbackEntry(q,route));
}
function dixieSimpleMeaning(term,entry){
 const q=normalizeLookup(term),forms=singularForms(q),authored=forms.map(x=>DIXIE_SIMPLER_WORDS[x]||DIXIE_MORE_SIMPLE_WORDS[x]).find(Boolean);
 if(authored)return authored;
 const base=String(entry.definition||'').trim();
 if(entry.fallback){const context=entry.context||contextSentenceForQuery(term,state?.route||'home');return context?`This is part of a longer idea in the source: ${simplifyPrompt(context).slice(0,240)}`:'Try selecting the whole sentence to see how the word is being used. If the meaning is still unclear, ask your teacher.';}
 let simpler=base.replace(/\binternational\b/gi,'between countries').replace(/\borganisation\b/gi,'group').replace(/\bauthority\b/gi,'right or power').replace(/\bobligated\b/gi,'required').replace(/\bimplement\b/gi,'carry out').replace(/\bbecause of\b/gi,'due to').replace(/\bconcerning\b/gi,'about').replace(/\bprimarily\b/gi,'mainly').replace(/\bapproximately\b/gi,'about').replace(/\bresponsibility\b/gi,'job or duty').replace(/\bprohibits?\b/gi,'does not allow').replace(/\bviolate\b/gi,'break').replace(/\bincluding\b/gi,'such as').replace(/\bparticipating\b/gi,'taking part').replace(/\bconflict\b/gi,'fighting or disagreement').replace(/\bcomprehensive\b/gi,'complete').replace(/\benforcement\b/gi,'making sure rules are followed');
 return simpler.charAt(0).toUpperCase()+simpler.slice(1);
}
function dixieDefinitionCard(query,entry,route,remote=false){
 const sourceLabel=remote?'Online English dictionary (meaning may depend on context)':entry.activity4Speech?'Offline source-vocabulary dictionary':entry.expanded?'Offline classroom dictionary':entry.fallback?'Context help (not a confirmed dictionary definition)':'Offline lesson glossary';
 const simplified=dixieSimpleMeaning(query,entry);
 const extra=entry.fallback?`<p class="dixie-lookup-note" data-dixie-lookup-note>Looking for a dictionary definition online, if internet access is available.</p>`:'';
 return `<article class="term-result dictionary-card" data-dixie-definition="${a(normalizeLookup(query))}"><span class="dictionary-word">${e(entry.term||query)}</span><p class="dixie-main-meaning">${e(entry.definition)}</p><small>${e(sourceLabel)}</small>${extra}<details class="dixie-easier"><summary>Put it more simply</summary><p>${e(simplified)}</p></details></article>`;
}
function termResultMarkup(query,route=state?.route||'home'){
 const q=clean(query);if(!q)return '<div class="dictionary-empty">Select or type a word to see its meaning.</div>';
 return dixieDefinitionCard(q,dixieLocalEntry(q,route),route);
}
function dixieRemoteCandidate(term){const q=normalizeLookup(term);return /^[a-zāēīōū][a-zāēīōū'-]{1,43}$/.test(q)?q.replace(/'s$/,''):null}
async function dixieFetchMeaning(word){
 if(dixieRemoteCache.has(word))return dixieRemoteCache.get(word);
 try{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),4500);
  let response;try{response=await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,{signal:controller.signal,mode:'cors'});}finally{clearTimeout(timeout)}
  if(!response.ok)throw Error('Not available');
  const json=await response.json(),definitions=json?.[0]?.meanings?.flatMap(m=>m.definitions||[])||[];
  const definition=definitions.find(x=>typeof x.definition==='string'&&x.definition.trim())?.definition;
  const result=definition?{term:word,definition:String(definition).slice(0,600)}:null;
  dixieRemoteCache.set(word,result);return result;
 }catch(_){return null}
}
async function dixieTryOnlineMeaning(query,token){if(isSophiaPath())return Promise.resolve(null);
 const word=dixieRemoteCandidate(query),local=dixieLocalEntry(query,state?.route||'home');
 if(!word||!local.fallback)return;
 const result=await dixieFetchMeaning(word);
 if(token!==dixieRemoteQueryToken||ui.termQuery!==query)return;
 const el=document.getElementById('guideTermResults');if(!el)return;
 if(result){el.innerHTML=dixieDefinitionCard(query,result,state?.route||'home',true);}else{
  const note=el.querySelector('[data-dixie-lookup-note]');if(note)note.textContent='No online definition is available right now. The context explanation above works offline; ask your teacher if it is still unclear.';
 }
}
const VIDEO_HINTS={
 1:['Think about why an audience trusts a speaker.','Listen for words such as believable, trustworthy or expert.'],
 2:['Focus on the audience’s trust in the speaker.','Ask what knowledge or qualities make a source believable.'],
 3:['Think about what dentists know professionally.','Ask why their opinion matters more here than an unrelated person’s opinion.'],
 4:['Think about feelings rather than expertise or statistics.','Listen for the part about emotional connection.'],
 5:['Ask what happens when words make an audience feel something strongly.','Think about how feelings can influence a decision or action.'],
 6:['Focus on the feelings caused by the describing words.','Ask what the audience may feel after hearing those words.'],
 7:['Think about reasons, evidence and sensible thinking.','Listen for the part about logical arguments.'],
 8:['Ask what evidence gives the audience that an unsupported claim does not.','Think about a reason for believing the claim.'],
 9:['Look for the numbered evidence in the boating example.','Ask which option gives evidence rather than emotion or celebrity support.'],
 10:['Think about people whose expertise or reputation makes an audience trust them.','Use the final recap rather than an earlier example.'],
 11:['Think about words or images designed to create feelings.','Use the final recap rather than an earlier example.'],
 12:['Think about evidence, numbers and sensible reasons.','Use the final recap rather than an earlier example.']
};
function videoHints(q){return VIDEO_HINTS[q?.id]||['Think about the main idea in this part of the video.','Use the wording of the question to decide what kind of detail you need.']}
function hintMarkup(hints=[]){const list=(hints||[]).filter(Boolean).slice(0,3);if(!list.length)return '';const open=prefs.supportLevel==='more'?' open':'';return `<details class="question-hints"${open}><summary>Need a hint?</summary><div class="hint-chip-row">${list.map((hint,i)=>`<button type="button" class="hint-chip" data-question-hint="${a(hint)}">Hint ${i+1}</button>`).join('')}</div><div class="hint-popover" hidden></div></details>`}
// Claire's one safe fallback. This only fires for a route with no authored
// entry in window.ClaireSupport (see js/claire-support.js) — which should
// not happen for any normal lesson question. It deliberately does NOT try
// to reword the question itself, because a guessed rewording is exactly
// the problem the authored data below replaces.
function claireFallback(original,route){return {label:'Current task',original:original||routeLabel(route),simple:original||routeLabel(route),whatToDo:'No specially written explanation exists for this yet. Read the question slowly, look for its main instruction word (what / why / how / which), and check the source or your saved notes for evidence.',hints:[]}}
function questionInventory(route){
  if(route.startsWith('l3-'))return l3Inventory(route);
  if(isSophiaPath())return [YEAR3.help(state,M)];
 const C=CLAIRE||{};
 if(route==='l1-video'){
  const ordered=videoQuestionsOrdered(),phase=state?.l1?.videoPhase||'answer';
  const visible=phase==='answer'?ordered:phase==='redo'?ordered.filter(q=>q.id===(state.l1.videoWrongIds||[])[state.l1.videoRedoIndex||0]):[];
  return visible.map(q=>{const c=C.video?.[q.id];return {id:q.id,label:`Question ${q.id}`,original:q.question,simple:c?.simple||q.question,whatToDo:c?.whatToDo||claireFallback(q.question,route).whatToDo,hints:videoHints(q)};});
 }
 if(route==='l1-compare'){
  const qs=compareQuestions(),q=qs[Math.max(0,Math.min(state?.l1?.comp?.index||0,qs.length-1))];
  if(!q)return [];
  return [{label:q.label,original:q.question,simple:q.simple||q.question,whatToDo:q.help||claireFallback(q.question,route).whatToDo,hints:q.hints||[]}];
 }
 if(route==='l1-perspective'){
  const q=PERSPECTIVE_STEPS[Math.max(0,Math.min(state?.l1?.perspectiveIndex||0,PERSPECTIVE_STEPS.length-1))];
  if(!q)return [];
  return [{label:q.label,original:q.question,simple:q.simple||q.question,whatToDo:q.help||claireFallback(q.question,route).whatToDo,hints:q.hints||[]}];
 }
 if(route==='l1-defence'||route==='l2-speech1'){
  const isL1=route==='l1-defence',sp=isL1?state.l1.optionalSpeech:state.l2.speeches[0],appealsSrc=isL1?P.appeals:M.appeals,x=appealsSrc[sp.appeal];
  if(!x)return [{label:'Choose a route',original:'Choose one persuasive route before drafting.',simple:'Pick Ethos, Pathos or Logos (C.R.E.D., F.E.E.L. or F.A.C.T.) before you start writing.',whatToDo:'Read the three short descriptions on this page and choose whichever one best fits how you want to persuade your audience.',hints:['Ethos = trust.','Pathos = feeling.','Logos = facts and logic.']}];
  const parts=isL1?x.sections:x.parts,appealKey=String(sp.appeal||'').toLowerCase(),support=C.speech?.[appealKey]||[];
  return parts.map((p,j)=>{const c=support[j]||{};return {label:`${p.letter} - ${isL1?p.instruction:p.name}`,original:p.question,simple:c.simple||p.question,whatToDo:c.whatToDo||claireFallback(p.question,route).whatToDo,hints:c.hints||['Use a sentence starter if you need a way to begin.','Keep every idea connected to your assigned person or country and its source material.']}});
 }
 if(route==='l2-issue'&&state?.l2?.issueQuiz?.phase==='answer'){
  const qs=(Number(state.l2.issueQuiz.index)||0)<L2_VIDEO_COUNT?L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT):[L2_ISSUE_QUIZ[Math.max(0,Math.min(state.l2.issueQuiz.index||0,L2_ISSUE_QUIZ.length-1))]];
  return qs.filter(Boolean).map((q,i)=>{const c=C.l2issue?.[q.id]||{};return {id:q.id,label:`Question ${i+1}`,original:q.question,simple:c.simple||q.question,whatToDo:c.whatToDo||'Use the report or reading to choose your answer.',hints:c.hints||[]};});
 }
 if(route==='l2-analysis'){
  const keys=['bottomLine','priorities','usefulEvidence','councilAction','disagreement'];
  return keys.map(k=>{const c=C.country?.[k]||{};return {label:c.label||k,original:c.original||routeLabel(route),simple:c.simple||c.original||routeLabel(route),whatToDo:c.whatToDo||claireFallback(c.original,route).whatToDo,hints:c.hints||[]}});
 }
 if(route==='l3-intro'){
  if(state?.l3?.mode==='summary')return [{label:'Lesson 3 overview',original:'How does Lesson 3 work?',simple:'What will I do when speeches begin?',whatToDo:'Read the learning intentions, then choose Begin Lesson. After that, the first thing you do for every speech is choose whether you are speaking or not speaking.',hints:['Speaking: use your saved speech, or write one first if needed.','Not speaking: complete one follow-along worksheet, save it, then choose again for the next speech.']}];
  const c=C.listening||{};
  return ['presentation','appeal','plan'].map(k=>{const item=c[k]||{},labels={presentation:'My presentation',appeal:'Spot the appeal',plan:'Rebuild the plan'},originals={presentation:'Present your country speech for teacher assessment.',appeal:'Which persuasive appeal is doing most of the work?',plan:'What main position, priority, problem or benefit, and Security Council action can you reconstruct from the speech?'};return {label:labels[k],original:originals[k],simple:item.simple||originals[k],whatToDo:item.whatToDo||claireFallback(originals[k],route).whatToDo,hints:item.hints||[]}});
 }
 const m=C.misc?.[route];
 if(m)return [{label:m.label,original:m.original,simple:m.simple,whatToDo:m.whatToDo,hints:m.hints||[]}];
 return [claireFallback(null,route)];
}
function guideFigure(id='compass',{compact=false}={}){const g=guideMeta(id);return `<figure class="guide-figure ${compact?'compact':''}"><img src="${a(characterPng(id))}" alt="${e(g.name)} - ${e(g.role)}"><figcaption><strong>${e(g.name)}</strong><span>${e(g.role)}</span></figcaption></figure>`}
function heroCompanion(primary='compass'){const map={
 'compass':{id:'notebook',label:'Save useful ideas',note:'Keep a quick note while you move through the page.'},
 'notebook':{id:'word-lens',label:'Check a word',note:'Look up unfamiliar vocabulary without leaving the lesson.'},
 'word-lens':{id:'plain-talk',label:'Break it down',note:'Simplify the current question if the wording gets in the way.'},
 'plain-talk':{id:'compass',label:'Find your place',note:'Use the page guide if you lose track of where to work next.'}
};const side=map[primary]||map.compass;return `<aside class="hero-sidekick"><div class="hero-sidekick-bubble"><strong>${e(side.label)}</strong><span>${e(side.note)}</span></div>${guideFigure(side.id,{compact:true})}</aside>`}
const PAGE_GUIDE_TASK={
 home:'Use the unit map to choose the next mission. Completed and teacher-skipped work is shown in the progress bar.',
 'l1-intro':'Orient yourself to the NOTICE mission. Your job is to learn the perspective framework before you analyse anyone.',
 'l1-video':'Work through the three appeal sections in order. Answer the follow-along questions, check them, then revise if needed.',
 'l1-reading':'Read the four perspectives together. Watch the teacher model Stella first, then follow the other three texts before starting your own questions.',
 'l1-compare':'Compare the voices using the source beside the task. Focus on claim, reason, evidence and persuasive effect.',
 'l1-perspective':'Build the assigned person accurately rather than giving your own opinion. Use the source as your evidence.',
 'l1-defence':'Choose C.R.E.D., F.E.E.L. or F.A.C.T. and turn your assigned perspective into a complete speech draft.',
 'l1-complete':'Check the hand-forward items. Lesson 2 reuses the same thinking framework with a country instead of a person.',
 'l2-intro':'Notice the transfer: person becomes country, priorities become national interests, and weak spots become constraints or objections.',
 'l2-issue':'Understand the Security Council context before planning action. Check what the Council can and cannot realistically do.',
 'l2-country':'Choose the delegation your teacher assigned. This country will carry into every later Model UN activity.',
 'l2-analysis':'Read your delegation’s quoted Security Council statement and identify its position, priorities, evidence, likely action and what it wants to avoid.',
 'l2-speech1':'Draft one final speech for Lesson 3. Use your country position, evidence and strongest proposed action, then edit the assembled draft for flow.',
 'l2-complete':'Review the final draft hand-forward. Lesson 2 ends here; Lesson 3 is the assessed presentation.',
 'l3-intro':'Start with the Lesson 3 summary and learning intentions. Choose Begin Lesson, then choose your role before every speech: speaking opens your Lesson 3 speech; not speaking opens a fresh follow-along worksheet.',
 'l3-complete':'Review the completed final assessment and export your unit portfolio if your teacher asks.',
 portfolio:'Review the work that will be exported. Hidden answer keys are not included in the learner portfolio.'
};
const NOTEBOOK_PROMPTS={
 home:'Jot down what you need to remember before you begin the next mission.',
 'l1-intro':'Record one thing you want to remember about the perspective framework.',
 'l1-video':'While watching, jot down what ethos, pathos and logos mean. Add any video examples you want to remember.',
 'l1-reading':'Jot down a line from one of the readings that you may want to use later.',
 'l1-compare':'Record the most important difference you notice between two viewpoints.',
 'l1-perspective':'Keep a quick note about your assigned person\'s strongest point or weak spot.',
 'l1-defence':'Jot down a line, quotation or transition you may want to use in your speech draft.',
 'l1-complete':'Record the Lesson 1 idea you most want to carry into Lesson 2.',
 'l2-intro':'Translate one Lesson 1 idea into its country equivalent.',
 'l2-issue':'For the video, note the GCC goal, any numbers from the UAE and Bahrain, and what Qatar sent to the UN. Later, note a Security Council action or limit.',
 'l2-country':'Note what your teacher has told you about your assigned delegation.',
 'l2-analysis':'Capture a useful quotation, priority, risk or likely disagreement from your country’s statement.',
 'l2-speech1':'Rehearse a strong opening, evidence link or final line for your assessment speech.',
 'l2-complete':'Record one delivery reminder for your final speech assessment.',
 'l3-intro':'Note your lesson goal.','l3-triad':'Record one clue that helps you recognise each appeal.','l3-un':'Note one Council action and one limit.','l3-country':'Save a short quotation or a reason from your country statement.','l3-speech':'Record a fact, source or phrase you want to use in your speech.','l3-present':'Note a delivery reminder or an example of an appeal you hear.',
 'l3-complete':'Record one thing you learned from preparing and presenting the final speech.',
 portfolio:'Note anything you want to check before exporting your portfolio.'
};
function guideDock(){return ui.activeGuide&&(ui.activeGuide!=='compass'||isSophiaPath())?guideJobPanel(ui.activeGuide,state.route):''}
function notebookBody(route){if(isSophiaPath()){const note=state.ui?.guideNotes?.[route]||'';return `<p>Hi! I am Nate Taker. Write a little note to help you remember.</p><label class="guide-note-label">My short notes<textarea data-guide-note="${a(route)}" rows="5" placeholder="My idea is...">${e(note)}</textarea></label>`;}const note=state.ui?.guideNotes?.[route]||'';const prompt=NOTEBOOK_PROMPTS[route]||'Keep a quick note for this activity.';return `<p>${e(prompt)}</p><label class="guide-note-label">Notes<textarea data-guide-note="${a(route)}" rows="8" placeholder="Type a note…">${e(note)}</textarea></label>`}
function wordLensBody(route){const selected=clean(ui.selectedSupportText).slice(0,120);return `<p class="dixie-helper-tip">While Dixie is open, click a word in the lesson, or type any word below. Definitions and context help work without internet.</p>${selected?`<button type="button" class="selected-support-text dictionary-selection" data-guide-action="term-selected"><span>Define highlighted text</span><strong>“${e(selected)}”</strong></button>`:''}<label class="term-search-label">Dictionary<input type="search" data-term-search value="${a(ui.termQuery)}" placeholder="Type a word or phrase" autocomplete="off" spellcheck="true"></label><div id="guideTermResults" class="term-results dictionary-result">${termResultMarkup(ui.termQuery,route)}</div>`}
function plainTalkResultMarkup(q){const hints=(q.hints||[]).slice(0,3);return `<div class="plain-card original"><small>ORIGINAL QUESTION</small><p>${e(q.original)}</p></div><div class="plain-card simple"><small>IN EASIER WORDS</small><strong>${e(q.simple)}</strong></div><div class="plain-card whattodo"><small>WHAT YOU NEED TO DO</small><p>${e(q.whatToDo)}</p></div>${hints.length?`<details class="plain-card hint"><summary>Where to look / need a hint?</summary><div class="plain-hint-buttons">${hints.map((x,i)=>`<button type="button" class="hint-chip" data-question-hint="${a(x)}">Hint ${i+1}</button>`).join('')}</div><div class="hint-popover" hidden></div></details>`:''}<button type="button" class="button secondary small" data-guide-action="locate-question">Show question</button>`}
function plainTalkBody(route){const qs=questionInventory(route);const idx=Math.max(0,Math.min(ui.simpleQuestionIndex,qs.length-1)),q=qs[idx];return `${qs.length>1?`<label class="simple-question-label">Question<select data-simple-question>${qs.map((x,i)=>`<option value="${i}" ${i===idx?'selected':''}>${e(x.label)}</option>`).join('')}</select></label>`:''}<div id="plainTalkResult" class="plain-talk-result">${plainTalkResultMarkup(q)}</div>`}
function updateTermResults(query){ui.termQuery=query;const el=document.getElementById('guideTermResults');if(el)el.innerHTML=termResultMarkup(query,state.route);const token=++dixieRemoteQueryToken;dixieTryOnlineMeaning(query,token)}
function updatePlainTalkPanel(){const qs=questionInventory(state.route),idx=Math.max(0,Math.min(ui.simpleQuestionIndex,qs.length-1)),q=qs[idx],el=document.getElementById('plainTalkResult');if(el)el.innerHTML=plainTalkResultMarkup(q)}
function locateCurrentQuestion(){const qs=questionInventory(state.route),idx=Math.max(0,Math.min(ui.simpleQuestionIndex,qs.length-1)),q=qs[idx],needle=normalizeLookup(q.original);const candidates=[...document.querySelectorAll('#mainContent label,#mainContent small,#mainContent p,#mainContent h2,#mainContent h3,#mainContent summary,#mainContent legend')].filter(el=>!el.closest('.guide-job-panel,.guide-dock'));let target=candidates.find(el=>normalizeLookup(el.textContent).includes(needle));if(!target){const words=needle.split(/\s+/).filter(x=>x.length>4);target=candidates.find(el=>words.filter(w=>normalizeLookup(el.textContent).includes(w)).length>=Math.min(2,words.length))}if(!target)target=document.getElementById('mainContent');target?.scrollIntoView({behavior:prefs.effects?'smooth':'auto',block:'center'});if(target){target.classList.add('support-target-flash');setTimeout(()=>target.classList.remove('support-target-flash'),1800)}}
function locateCurrentSource(){const target=document.querySelector('#mainContent .source-reference,#mainContent .reading-panel,#mainContent .reference-rail,#mainContent .country-reference,#mainContent .briefing-section');target?.scrollIntoView({behavior:prefs.effects?'smooth':'auto',block:'center'});if(target){target.classList.add('support-target-flash');setTimeout(()=>target.classList.remove('support-target-flash'),1800)}}
function guidePanelPosition(id){const saved=ui.guidePositions?.[id];if(saved)return saved;const width=Math.min(336,Math.max(260,window.innerWidth-24));return {left:Math.max(8,Math.min(window.innerWidth-width-8,window.innerWidth/2-width/2)),top:Math.max(74,(document.querySelector('.topbar')?.getBoundingClientRect().bottom||70)+8)}}
function guideJobPanel(id,route){const g=guideMeta(id);let body='';if(id==='compass'&&isSophiaPath())body=YEAR3.paige(state);if(id==='notebook')body=notebookBody(route);if(id==='word-lens')body=wordLensBody(route);if(id==='plain-talk')body=plainTalkBody(route);const link={notebook:'Quick notes','word-lens':'Word definitions','plain-talk':'Simpler question + what to do'}[id]||'Task help',pos=guidePanelPosition(id);return `<section class="guide-job-panel draggable-guide-panel guide-${a(id)}" data-guide-panel="${a(id)}" style="left:${Math.round(pos.left)}px;top:${Math.round(pos.top)}px" aria-label="${e(g.name)} tool"><img class="guide-panel-character" src="${a(characterPng(id))}" alt="" aria-hidden="true"><header data-guide-drag-handle title="Drag this tab to move it"><div class="guide-drag-title"><img src="${a(characterPng(id))}" alt=""><div><h3>${e(g.name)}</h3><small>${e(link)} · drag to move</small></div></div><button type="button" class="icon-button" data-guide-action="close" aria-label="Close ${e(g.name)}">×</button></header><div class="guide-job-body">${body}</div></section>`}
function persuasionSourceRail(name=ui.reading,{switchable=false,title='Source reference'}={}){const passage=P.reading.passages[name]||P.reading.passages[ui.reading]||Object.values(P.reading.passages)[0];return `<aside class="reference-rail source-reference sectioned-reference persistent-reference"><div class="reference-window-title"><span>REFERENCE</span><strong>${e(title)}</strong></div>${switchable?`<nav class="source-mini-tabs" aria-label="Choose source to view">${Object.values(P.reading.passages).map((x,i)=>`<button type="button" class="${ui.reading===x.name?'selected':''}" data-reading="${a(x.name)}"><small>Source ${i+1}</small><strong>${e(x.name)}</strong></button>`).join('')}</nav>`:''}<section class="reference-section reference-identity"><div class="reference-section-label">WHO IS SPEAKING?</div><div class="speaker-reference-head">${speakerPortrait(passage.name,{compact:true})}<h2>${e(passage.heading)}</h2></div></section><section class="reference-section reference-reading"><div class="reference-section-label">ORIGINAL READING</div><p class="source-text compact-source">${e(passage.text)}</p></section><section class="reference-section reference-source-note"><div class="reference-section-label">SOURCE NOTE</div><p class="source-status">${e(speakerVisualNote(passage.name))}</p></section></aside>`}
function ribbonTool({label,icon,color,action='',route='',guide='',active=false,title='',image=''}){const attrs=guide?`data-guide="${a(guide)}" aria-pressed="${active?'true':'false'}"`:(action?`data-action="${a(action)}"${route?` data-route="${a(route)}"`:''}`:'');const visual=image?`<img src="${a(image)}" alt="">`:icon;return `<button type="button" class="ribbon-tool ${image?'guide-ribbon-tool':''} ${active?'active':''}" ${attrs} ${title?`title="${a(title)}"`:''}><span class="ribbon-orb ${image?'guide-ribbon-orb':''}" style="--orb:${a(color)}" aria-hidden="true">${visual}</span><span class="ribbon-label">${e(label)}</span></button>`}
const GUIDE_RIBBON_COLORS={compass:'#18a9b8',notebook:'#3d7dcc','word-lens':'#f08a24','plain-talk':'#bf4e9b'};
function guideRibbonTool(id){const g=guideMeta(id);return ribbonTool({label:g.name,image:characterPng(id),color:GUIDE_RIBBON_COLORS[id]||'#64748b',guide:id,active:ui.activeGuide===id,title:`${g.name} - ${g.role}`})}
function lessonRouteKey(route=''){const m=String(route||'').match(/^(l[123])-/);return m?m[1]:''}
function lessonNavigationLocked(route=state?.route||''){return !LESSONS_OPEN_FROM_START&&!!lessonRouteKey(route)&&!String(route).endsWith('-complete')}
function studentRouteAllowed(from,to){if(LESSONS_OPEN_FROM_START)return true;const targetLesson=lessonRouteKey(to);if((targetLesson==='l2'||targetLesson==='l3')&&!l1HandoffReady())return false;if(!lessonNavigationLocked(from))return true;const current=lessonRouteKey(from);return !!current&&targetLesson===current}
function lessonLockMessage(){if(state?.completed?.l1?.complete&&!state?.l1?.teacherEmailConfirmed)return 'Email the Lesson 1 worksheet PDF to your teacher and confirm the checkbox before moving to Lesson 2 or 3.';return 'Finish this lesson before returning to the unit map or moving to another lesson.'}
function backdropCharacters(world='home'){const sets={lab:[['word-lens','backdrop-a'],['compass','backdrop-b'],['plain-talk','backdrop-c']],strategy:[['compass','backdrop-a'],['notebook','backdrop-b'],['plain-talk','backdrop-c']],chamber:[['plain-talk','backdrop-a'],['word-lens','backdrop-b'],['notebook','backdrop-c']],home:[['compass','backdrop-a'],['notebook','backdrop-b']]};const chosen=sets[world]||sets.home;return `<div class="lesson-backdrop-characters" aria-hidden="true">${chosen.map(([id,cls])=>`<img class="${cls} cc0-doodle" src="${a(characterPng(id))}" alt="">`).join('')}</div>`}
function requestTimerPin(){return new Promise(resolve=>{document.getElementById('timerPinDialog')?.remove();const dialog=document.createElement('dialog');dialog.id='timerPinDialog';dialog.className='timer-pin-dialog';dialog.innerHTML=`<form class="timer-pin-form"><p class="eyebrow">TEACHER CONTROL</p><h2>Enter teacher PIN</h2><p></p><label>Teacher PIN<input type="password" inputmode="numeric" autocomplete="off" maxlength="12" data-timer-pin required></label><p class="timer-pin-error" role="alert" hidden>Incorrect PIN. The timer was not changed.</p><div class="timer-pin-actions"><button type="button" class="button quiet" data-timer-pin-cancel>Cancel</button><button type="submit" class="button primary">Apply</button></div></form>`;document.body.appendChild(dialog);const input=dialog.querySelector('[data-timer-pin]'),error=dialog.querySelector('.timer-pin-error');let done=false;const finish=value=>{if(done)return;done=true;try{dialog.close()}catch(_){ }dialog.remove();resolve(value)};dialog.addEventListener('cancel',evt=>{evt.preventDefault();finish(false)});dialog.querySelector('[data-timer-pin-cancel]').addEventListener('click',()=>finish(false));dialog.querySelector('form').addEventListener('submit',evt=>{evt.preventDefault();if(input.value!==TIMER_PIN){input.value='';error.hidden=false;input.focus();return}finish(true)});dialog.showModal();requestAnimationFrame(()=>input.focus())})}
function semanticButtonIcon(button){const raw=(button.textContent||'').trim(),text=raw.toLowerCase(),action=button.dataset.action||'';if(button.querySelector('img,.button-symbol,.ribbon-orb,.node-number')||button.classList.contains('icon-button')||button.classList.contains('circle-utility')||button.classList.contains('home-orb')||/[←→✓×⚙⌂]/.test(raw))return '';if(button.dataset.supportPreset!==undefined)return '◉';if(button.dataset.textSize!==undefined)return 'A';if(button.dataset.prefChoice==='theme')return '◐';if(button.dataset.prefChoice==='fontStyle')return 'Aa';if(button.dataset.prefChoice==='readingSpacing'||button.dataset.prefChoice==='textSpacing')return '↕';if(button.dataset.prefChoice==='contentWidth')return '↔';if(button.dataset.prefChoice==='guideSize')return '⌘';if(button.dataset.settingsReset!==undefined)return '↺';if(button.dataset.l1Appeal||button.dataset.l2Appeal){const key=(button.dataset.l1Appeal||button.dataset.l2Appeal||text).toLowerCase();return key.includes('pathos')?'♥':key.includes('logos')?'∑':'★'}if(action==='start-activity-timer')return '▶';if(action==='adjust-activity-timer')return Number(button.dataset.timerDelta)>0?'＋':'−';if(text.includes('print'))return '⎙';if(action==='restore-backup'||text.includes('open a unit backup'))return '↥';if(action==='switch-learner')return '⇄';if(action==='reset-work'||text.startsWith('reset ')||text.startsWith('clear '))return '↺';if(action.includes('download')||text.includes('download'))return '⇩';if(action.includes('rebuild')||text.includes('rebuild'))return '✎';if(action.includes('check')||text.startsWith('check '))return '✓';if(action.includes('redo')||text.includes('redo')||text.includes('correction'))return '↻';if(action.includes('open-briefing')||text.includes('briefing')||text.includes('source')||text.includes('article'))return '▤';if(action.includes('finish')||text.includes('complete lesson')||text.includes('finish lesson'))return '✓';if(action.includes('unlock')||text.includes('teacher:'))return '⌑';if(action.includes('add-')||text.startsWith('add '))return '＋';if(action.includes('remove')||action.includes('delete')||text.startsWith('remove'))return '−';if(text.includes('previous')||text==='back'||text.startsWith('←'))return '←';if(text.includes('next')||text.includes('continue')||text.includes('start')||text.includes('open my')||text.includes('draft my')||text.includes('review my')||text.endsWith('→'))return '→';if(action==='navigate')return '→';return '◆'}
function enhanceButtonIcons(){document.querySelectorAll('button,a.button').forEach(button=>{if(button.querySelector('.button-symbol'))return;const icon=semanticButtonIcon(button);if(!icon)return;const span=document.createElement('span');span.className='button-symbol';span.setAttribute('aria-hidden','true');span.textContent=icon;button.prepend(span)})}
function shell(content,{energy='low'}={}){const meta=lessonMeta(),stats=lessonProgressStats(),pct=stats.pct,locked=lessonNavigationLocked(state.route),pos=activityPosition(state.route);document.body.dataset.world=meta.world;document.body.dataset.route=state.route||'';const homeControl=locked?`<span class="home-orb lesson-lock-orb" role="img" aria-label="Lesson navigation locked" title="${a(lessonLockMessage())}">🔒</span>`:`<button class="home-orb" type="button" data-action="go-home" aria-label="Return to the unit map">⌂</button>`;return `<div class="app-shell wtl-desktop scene-${energy}">
<header class="topbar"><div class="topbar-left">${homeControl}<div class="document-title"><strong>${e(meta.activity)}</strong><div class="document-subline">${pos?`<span class="activity-position">Activity ${pos.index} of ${pos.total}</span>`:''}<span>${e(meta.lesson)}</span><span id="saveStatus" class="save-status" data-status="saved">Saved</span>${locked?'<span class="lesson-lock-label">Lesson locked</span>':''}</div><div class="title-progress" aria-label="${e(stats.label)} progress"><span style="width:${pct}%"></span></div></div></div><nav class="tool-ribbon guide-tool-ribbon" aria-label="Learning support tools">${guideRibbonTool('compass')}${guideRibbonTool('notebook')}${guideRibbonTool('word-lens')}${guideRibbonTool('plain-talk')}</nav><div class="top-actions" role="group" aria-label="Unit utilities"><button class="circle-utility help" type="button" data-action="open-help" aria-label="Help" title="Help">?</button><button class="circle-utility" type="button" data-action="open-settings" aria-label="Settings" title="Settings">⚙</button><button class="circle-utility" type="button" data-action="open-files" aria-label="My files and backup" title="My files and backup">⇩</button><button class="circle-utility teacher-top-button" type="button" data-action="open-teacher" aria-label="Teacher controls" title="Teacher controls">●</button></div></header>${backdropCharacters(meta.world)}<main id="mainContent" class="main-content">${whyThisMarkup(state.route)}${content}</main>${guideDock()}</div>`}
function hero({eyebrow,title,lead,character='compass',bubble='',className=''}){return `<section class="scene-hero ${className}"><div class="hero-window"><div class="window-titlebar"><span class="window-caret">⌃</span><strong>${e(eyebrow)}</strong><span class="window-dot">×</span></div><div class="hero-copy"><h1>${e(title)}</h1><p class="lede">${e(lead)}</p>${bubble?`<div class="speech-bubble">${e(bubble)}</div>`:''}</div></div><div class="hero-guide">${guideFigure(character)}</div>${heroCompanion(character)}<div class="hero-orb hero-orb-a" aria-hidden="true"></div><div class="hero-orb hero-orb-b" aria-hidden="true"></div></section>`}
function nav(back,next,label,disabled=false,reason=''){const from=state?.route||'',locked=lessonNavigationLocked(from),lesson=lessonRouteKey(from),backAllowed=!!back&&(!locked||lessonRouteKey(back)===lesson),nextAllowed=!!next&&(!locked||lessonRouteKey(next)===lesson);return `<nav class="workspace-nav" aria-label="Activity navigation">${backAllowed?`<button type="button" class="button quiet nav-back" data-action="navigate" data-route="${a(back)}">← Back</button>`:'<span class="nav-lock-spacer" aria-hidden="true"></span>'}<div class="nav-next">${reason?`<span class="microcopy">${e(reason)}</span>`:''}${nextAllowed?`<button type="button" class="button primary nav-continue" data-action="navigate" data-route="${a(next)}" ${disabled?'disabled':''}>${e(label||'Continue')} →</button>`:''}</div></nav>`}
const PERSPECTIVE_STEPS=[
 {key:'claim',label:'Question 1',question:'How could your assigned person introduce their view on phone bans in one persuasive opening sentence?',simple:'Write the first sentence your person could say to persuade the audience about phone bans.',help:'Use what you learned in the comparison, but turn it into a strong opening rather than just writing “supports” or “opposes”.',placeholder:'My assigned person could open by saying…',hints:['State the direction they want people to take on the ban.','Add the most important idea that makes their view matter.','Write it as something the person could actually say to an audience.']},
 {key:'affected',label:'Question 2',question:'How would your assigned person say the phone ban impacts high school students?',simple:'What effect does your person think the phone ban has on high school students?',help:'Use the reading to explain the effect they describe on students.',placeholder:'They would say the ban affects high school students by…',hints:['Look for what the person says students gain, lose, improve or struggle with.','Use the source rather than your own experience.']},
 {key:'reason1',label:'Question 3',question:'What problem, risk or benefit does your assigned person want the audience to notice most?',simple:'What main problem or benefit does your person want people to pay attention to?',subtext:'If the point is not stated directly, describe the view they are challenging.',help:'Focus on the issue they want the audience to care about, not simply whether they support or oppose the ban.',placeholder:'The main problem, risk or benefit they highlight is…',hints:['Ask what the person thinks matters most in this debate.','If it is not stated directly, identify the view or outcome they are warning against.','Do not just repeat “they support/oppose the ban”.']},
 {key:'reason2',label:'Question 4',question:'What does your assigned person think will happen if the phone ban stays in place?',simple:'According to your person, what will happen if schools keep the phone ban?',subtext:'If no change is predicted, explain what would continue.',help:'Use the reading to describe the outcome they predict if the current ban continues.',placeholder:'They think that if the ban stays in place…',hints:['Look for a result the person expects from keeping the ban.','If no new result is stated, ask what would keep happening if nothing changes.','Use the source rather than your own prediction.']},
 {key:'example',label:'Question 5',question:'Look back at your Question 3 idea. What exact words from the reading could you quote as evidence for it?',simple:'Use your Question 3 answer. Which exact words in the source support that idea?',help:'Your Question 3 answer is shown below. Find the matching words in the reading. You may copy and paste the exact words, but put quotation marks around anything you copy.',placeholder:'“Paste or type the exact source words here.”',hints:['Start with the idea you already wrote in Question 3.','Scan the reading for a phrase or sentence that directly supports that idea.','You may copy and paste the exact words. Put quotation marks around the copied words.']},
 {key:'weakSpot',label:'Question 6',question:'Which persuasive appeal — ethos, pathos or logos — would help your assigned person most, and why does it fit their argument?',simple:'Would trust, emotion or logic help your person most? Explain why.',help:'Connect the perspective reading back to the three persuasion techniques from the video.',placeholder:'The most useful appeal would be… because…',hints:['Ethos = trust or credibility.','Pathos = emotion or values.','Logos = reasons, evidence or logic. Choose the one that best fits how this person could persuade the audience.']},
 {key:'opposition',label:'Question 7',question:'What is the strongest challenge someone on the other side could make against your assigned person?',simple:'What is the best argument a person who disagrees could use against your person?',help:'Make the opposing argument fair and strong, not easy to dismiss.',placeholder:'Someone on the other side could argue…',hints:['Think about what the opposite side values or worries about.','Use a challenge your assigned person would genuinely need to answer.','Do not make the other side sound silly or unreasonable.']},
 {key:'rebuttal',label:'Question 8',question:'How could your assigned person answer that challenge without changing their main position?',simple:'What could your person say back while still keeping the same overall view?',help:'Acknowledge the challenge, then explain why they would still hold their position.',placeholder:'They could respond that…',hints:['Begin by recognising the concern instead of ignoring it.','Then return to the outcome or issue that matters to your assigned person.','You are writing what this person could say, not your own view.']},
 {key:'message',label:'Question 9',question:'What final sentence could your assigned person use to leave the audience with their most important message?',simple:'What closing sentence would your person want the audience to remember?',help:'End with the strongest takeaway from the argument without introducing a new idea.',placeholder:'They could finish by saying…',hints:['Use ideas you have already developed.','Aim for one clear sentence that sounds like a conclusion.','Do not add a brand-new reason at the end.']}
];
function compareQuestions(){const out=[];for(const name of Object.keys(P.reading.passages)){out.push({id:`stance:${name}`,label:`${name} - position`,kind:'stance',name,question:`Does ${name} support or oppose the school phone ban?`,simple:`Is ${name} for the phone ban or against it?`,help:`Read ${name}'s source again and look for whether they describe the ban as helpful or as causing problems. Do not guess from their role alone.`,hints:['Look for whether the source describes the ban as helpful or harmful.']});out.push({id:`reason:${name}`,label:`${name} - main reason`,kind:'reason',name,question:`Which option best matches ${name}’s main reason for their view?`,simple:`What is ${name}’s main argument about the ban?`,help:`Look past small details and find the one reason ${name} keeps coming back to. Match it to the option that captures that main idea, not something they only mention once.`,hints:['Choose the main argument, not a smaller example.']})}out.push({id:'different',label:'Compare both sides',kind:'written',question:'Choose one supporter and one opponent. What is the main argument from each side?',simple:'Pick one person for the ban and one person against it. Write the main argument each person gives.',help:'Choose your supporter and opponent first using the dropdowns, then write each person\u2019s reason using only what their own reading actually says.',hints:['For the supporter: What is their main reason for supporting the ban?','For the opponent: What is their main reason for opposing the ban?']});return out}
function videoQuestionsOrdered(){const main=['Ethos','Pathos','Logos'].flatMap(section=>P.video.questions.filter(q=>q.section===section&&!q.recap));const review=P.video.questions.filter(q=>q.recap).sort((a,b)=>a.id-b.id);return main.concat(review)}
function videoGroup(q){if(q.recap)return {key:'review',label:'FINAL REVIEW',detail:'Ethos · Pathos · Logos'};const n={Ethos:1,Pathos:2,Logos:3}[q.section]||1;return {key:q.section.toLowerCase(),label:`SECTION ${n}: ${q.section.toUpperCase()}`,detail:q.section==='Ethos'?'Credibility':q.section==='Pathos'?'Emotion':'Logic'}}
function videoQuestionCorrect(q){return !!state.l1.videoChecks?.[q.id]?.ok||state.l1.videoCorrectionChecks?.[q.id]?.ok}
function allVideoCorrect(){return !!state.l1.videoSubmitted&&videoQuestionsOrdered().every(videoQuestionCorrect)}
function compareValue(q){const c=state.l1.comp;if(q.kind==='stance')return c.stance[q.name]||'';if(q.kind==='reason')return c.reasons[q.name]||'';return [c.supporter,c.opponent,c.supporterReason,c.opponentReason].map(clean).join('|')}
function compareAnswered(q){if(q.kind!=='written')return !!compareValue(q);const c=state.l1.comp;return !!(c.supporter&&c.opponent&&clean(c.supporterReason)&&clean(c.opponentReason))}
function compareClosedCorrect(q){return !!state.l1.comp.checks?.[q.id]?.ok||state.l1.comp.correctionChecks?.[q.id]?.ok}
function allCompareCorrect(){const qs=compareQuestions(),closed=qs.filter(q=>q.kind!=='written');return !!state.l1.comp.submitted&&closed.every(compareClosedCorrect)&&compareAnswered(qs.find(q=>q.kind==='written'))}
function allPerspectivePassed(){return !!state.l1.assigned&&PERSPECTIVE_STEPS.every(q=>clean(state.l1.notes[q.key]))}
function sentenceLikeCount(text){const value=clean(text);if(!value)return 0;const chunks=value.match(/[^.!?\n]+(?:[.!?]+|\n+|$)/g)||[];return chunks.map(clean).filter(x=>x.split(/\s+/).filter(Boolean).length>=2).length}
function hasTwoFullSentences(text){return sentenceLikeCount(text)>=2}
function speechSentenceStatus(text){const count=Math.min(2,sentenceLikeCount(text));return `<span class=\"sentence-requirement ${count>=2?'met':'pending'}\" data-sentence-count>${count}/2 full sentences${count>=2?' ✓':' - add '+(2-count)+' more'}</span>`}
function starterExtras(part={},modelUN=false){const text=`${part.name||''} ${part.instruction||''} ${part.question||''}`.toLowerCase();let extra;if(modelUN&&/establish credibility/.test(text))return ["As our country's delegate, I have a responsibility to ...","Our delegation speaks with authority on ... because ...","Our commitment to ... is shown by the position we have formally taken ...","We ask the Council to trust [named expert or body] on ... because of its professional role in ...","Our country brings relevant experience in ... to this discussion because ..."];if(/connect|begin|start|foundation|feelings first|opening/.test(text))extra=modelUN?["Our country wants the Council to remember that ...","A point many delegations can agree on is ...","Before we decide what to do, we should recognise ..."]:["One point we can agree on is ...","A useful place to begin is ...","Before deciding, we should remember that ..."];else if(/claim|message|raise|position|main/.test(text))extra=modelUN?["Our country's position is that ...","The Council should focus on ...","The most important step is ..."]:["The main point is that ...","Our position is clear: ...","What matters most is ..."];else if(/evidence|credibility|example|story|proof|fact|statistic/.test(text))extra=modelUN?["The evidence available to this Council shows ...","Our country sources give a clear example: ...","One fact the Council should consider is ..."]:["The source gives a clear example: ...","One piece of evidence is ...","The reading shows this when it says ..."];else if(/explain|reason|matter|logic|link|why/.test(text))extra=modelUN?["This matters for our country because ...","This evidence supports our position because ...","The reason this action makes sense is ..."]:["This matters because ...","This supports the argument because ...","The reason this is important is ..."];else if(/action|direct|finish|takeaway|conclusion|call/.test(text))extra=modelUN?["For these reasons, our delegation asks the Council to ...","A realistic next step would be to ...","We therefore call on Council members to ..."]:["For these reasons, we should ...","A sensible next step is to ...","The audience should now consider ..."];else extra=modelUN?["From our country's perspective, ...","Our delegation also believes ...","Another important point is ..."]:["From this perspective, ...","Another important point is ...","The source also suggests ..."];return extra}
function expandedStarters(part,modelUN=false){return [...new Set([...(part?.starters||[]),...starterExtras(part,modelUN)])].slice(0,9)}
function starterMarkup(part,{l1=false,speech=0,appeal='',partIndex=0,modelUN=false}={}){const starters=expandedStarters(part,modelUN);const attrs=l1?`data-starter-target="l1" data-starter-part="${partIndex}"`:`data-starter-target="l2" data-starter-speech="${speech}" data-starter-appeal="${a(appeal)}" data-starter-part="${partIndex}"`;const open=prefs.supportLevel==='more'?' open':'';return `<details class="sentence-starter-panel"${open}><summary>Sentence starters</summary><p class="starter-instruction"><strong>Choose a starter only if it helps.</strong></p><div class="starter-list starter-buttons">${starters.map(x=>`<button type="button" class="starter-chip" ${attrs} data-starter-text="${a(x)}">${e(x)}</button>`).join('')}</div></details>`}
function insertStarter(button){const part=button.closest('.acronym-part'),textarea=part?.querySelector('textarea');if(!textarea)return;let text=String(button.dataset.starterText||'').replace(/(?:\.\.\.|…)+\s*$/,'').trimEnd();if(!text)return;const start=textarea.selectionStart??textarea.value.length,end=textarea.selectionEnd??start,before=textarea.value.slice(0,start),after=textarea.value.slice(end);const needsLead=!!before&&!/[\s\n]$/.test(before),needsTrail=!!after&&!/^[\s\n.,!?;:]/.test(after);const insertion=`${needsLead?' ':''}${text}${needsTrail||state?.route==='l3-speech'&&!after?' ':''}`;textarea.value=before+insertion+after;const caret=before.length+insertion.length;textarea.focus();textarea.setSelectionRange(caret,caret);textarea.dispatchEvent(new Event('input',{bubbles:true}));if(state?.route!=='l3-speech')flash('Sentence starter inserted. Add your own words to finish the sentence.')}
function l1HandoffReady(){return !!(state?.completed?.l1?.complete&&state?.l1?.teacherEmailConfirmed)}
function shuffled(values){const out=[...values];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
function l2OptionOrder(q,{correction=false}={}){const qz=state.l2.issueQuiz,key=correction?'correctionOptionOrders':'optionOrders';qz[key]=qz[key]||{};const allowed=Object.keys(q.options||{}),existing=qz[key][q.id];if(Array.isArray(existing)&&existing.length===allowed.length&&existing.every(x=>allowed.includes(x)))return existing;const order=shuffled(allowed);qz[key][q.id]=order;queueSave();return order}
function l2ChoiceMarkup(q,answer,{correction=false,check=null}={}){const order=l2OptionOrder(q,{correction}),dataAttr=correction?'data-l2-quiz-correction':'data-l2-quiz-answer',name=correction?`l2-correction-${q.id}`:`l2-issue-${q.id}`;return order.map((canonical,idx)=>{const display=String.fromCharCode(65+idx),selected=answer===canonical,fresh=correction&&check&&check.answer===answer&&selected;return `<label class="choice ${selected?'selected':''} ${fresh?(check.ok?'choice-correct':'choice-wrong'):''}"><input type="radio" name="${a(name)}" value="${a(canonical)}" ${dataAttr}="${a(q.id)}" ${selected?'checked':''}><span><b>${display}</b> ${e(q.options[canonical])}</span>${fresh?`<span class="choice-verdict">${check.ok?'✓':'×'}</span>`:''}</label>`}).join('')}
function securityCouncilReadingSections(){const r=M.orientation.securityCouncilReading;return `<section class="reference-section reference-reading unsc-mandate"><div class="reference-section-label">MANDATE</div><p>${e(r.mandate)}</p><p><strong>${e(r.purposesLead)}</strong></p><ul>${r.purposes.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p>${e(r.binding)}</p></section><section class="reference-section reference-can unsc-peace"><div class="reference-section-label">MAINTAINING PEACE AND SECURITY</div><p>${e(r.peaceIntro)}</p><ul>${r.peaceActions.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p>${e(r.hostilitiesIntro)}</p><ul>${r.hostilitiesActions.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p>${e(r.enforcementIntro)}</p><ul>${r.enforcementActions.map(x=>`<li>${e(x)}</li>`).join('')}</ul><p>${e(r.focus)}</p></section><p class="source-note unsc-source-note"><strong>Source:</strong> <a href="${a(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">${e(r.sourceTitle)}</a></p>`}
function activity4UNSCReference(){return `<aside class="reading-panel activity4-unsc-reference persistent-reference sectioned-reference"><div class="reference-window-title"><span>REFERENCE</span><strong>What the Security Council may do</strong></div>${securityCouncilReadingSections()}</aside>`}
function l1SpeechDraftReady(){const sp=state.l1.optionalSpeech;return !!(sp.appeal&&sp.drafts?.[sp.appeal]?.every(hasTwoFullSentences)&&clean(sp.final))}
function l1SpeechComplete(){return l1SpeechDraftReady()&&speechReviewComplete('l1')}
function speechComplete(sp){return !!(sp?.appeal&&sp.drafts?.[sp.appeal]?.every(hasTwoFullSentences)&&hasTwoFullSentences(sp.actionPlan||sp.actionByAppeal?.[sp.appeal])&&clean(sp.final))}
function assembleL2Speech(sp,key){
 const parts=sp.drafts?.[key]||[],action=sp.actionPlan||sp.actionByAppeal?.[key]||'',bridges=sp.transitionsByAppeal?.[key]||[];
 // The first writing prompt is the Security Council action. Keep that paragraph
 // first, then each persuasive section in the order the student answered it.
 // Optional one-sentence links attach to the preceding paragraph, not as separate blocks.
 const paragraphs=[];
 const add=(text,bridge='')=>{const core=clean(text);if(!core)return;paragraphs.push([core,clean(bridge)].filter(Boolean).join(' '))};
 add(action,clean(parts[0])?bridges[0]:'');
 parts.forEach((part,j)=>add(part,clean(parts[j+1])?bridges[j+1]:''));
 return paragraphs.join('\n\n');
}
function syncL2Speech(sp,key=sp.appeal){
 if(!sp||!key||!M.appeals[key])return '';
 sp.finalByAppeal=sp.finalByAppeal||{};
 sp.actionByAppeal=sp.actionByAppeal||{};
 // The action is shared across persuasive approaches, so every screen uses one value.
 for(const route of Object.keys(M.appeals)){
  sp.actionByAppeal[route]=sp.actionPlan||'';
  sp.finalByAppeal[route]=assembleL2Speech(sp,route);
 }
 sp.final=sp.finalByAppeal[sp.appeal]||'';
 return sp.finalByAppeal[key];
}
function updateL2SpeechPreview(sp){
 const text=sp?.final||'';
 app.querySelectorAll('[data-speech-preview], [data-l2-review-preview]').forEach(el=>{
  if(el.tagName==='TEXTAREA')el.value=text;else el.textContent=text;
 });
 updateWordCountEl('l2SpeechWordCount-0',text);
 updateWordCountEl('l2ReviewWordCount',text);
}
function preservedSpeechDraftMarkup(sp){
 const saved=clean(sp.previousStandaloneDrafts?.[sp.appeal]||'');
 if(!saved)return '';
 return `<details class="l2-previous-version"><summary>Earlier full-draft edits (saved copy)</summary><p>An earlier version allowed editing the combined speech separately. That text is kept here so you can copy any useful changes into the matching sections above. Your current speech is now kept in sync automatically.</p><textarea rows="8" readonly aria-label="Saved earlier combined draft">${e(saved)}</textarea></details>`;
}
function resetL2ReviewOnDraftChange(sp){if(sp.reviewFinished){sp.selfCheck={};sp.reviewIndex=0;}sp.reviewFinished=false}
function l2ReviewItems(sp=state?.l2?.speeches?.[0]){return REVIEW.items('l2',sp?.appeal)}
function l2ReviewKey(sp,item){return `${sp.appeal}:${item.key}`}
function l2ReviewComplete(sp=state.l2.speeches[0]){return !!(speechComplete(sp)&&speechReviewComplete('l2'))}
// The journey bar always reflects the ONE shared speech draft across all three screens.
// Five paragraphs to draft, four optional-connection decisions, and eight quality checks.
function l2SpeechJourneyCounts(sp=state?.l2?.speeches?.[0]){
 const writing=sp?(Number(hasTwoFullSentences(sp.actionPlan||sp.actionByAppeal?.[sp.appeal]))+(sp.appeal?(sp.drafts?.[sp.appeal]||[]).filter(hasTwoFullSentences).length:0)):0;
 const flow=sp?Math.max(0,Math.min(4,sp.flowReviewed?4:Number(sp.flowStepsSeen)||0)):0;
 const review=sp?.appeal?l2ReviewItems(sp).filter(item=>!!sp.reviewProof?.[l2ReviewKey(sp,item)]).length:0;
 return {writing:Math.min(5,writing),flow,review:Math.min(8,review),done:Math.min(17,writing+flow+review),total:17};
}
function refreshL2SpeechJourney(){
 const root=document.querySelector('[data-l2-speech-journey]');if(!root||!state)return;
 const p=l2SpeechJourneyCounts(),stageSizes={writing:5,flow:4,review:8};
 const total=root.querySelector('[data-l2-journey-total]');if(total)total.textContent=`${p.done} of 17 steps`;
 const track=root.querySelector('[role="progressbar"]');if(track)track.setAttribute('aria-valuenow',String(p.done));
 for(const [key,n] of Object.entries(stageSizes)){
  const seg=root.querySelector(`[data-l2-journey-segment="${key}"] .l2-journey-fill`);if(seg)seg.style.width=`${Math.round(p[key]/n*100)}%`;
  const count=root.querySelector(`[data-l2-journey-count="${key}"]`);if(count)count.textContent=`${p[key]} of ${n} steps`;
 }
}
// Separate teacher assessment reminder, used alongside the shared speech review.
const L2_SPEECH_DELIVERY_NOTE='When you present this speech live, you will also be assessed on delivery: clear, controlled and diplomatic pace, voice and audience awareness.';
function videoRationale(q,ok){if(ok){if(q.recap)return `Correct. This matches the final recap for ${q.section}.`;if(q.section==='Ethos')return 'Ethos builds trust and credibility.';if(q.section==='Pathos')return 'Pathos appeals to emotions.';return 'Logos uses reasons and evidence.'}if(q.section==='Ethos')return 'Rewatch or reread the Ethos section and look for credibility, trust, expertise or endorsement.';if(q.section==='Pathos')return 'Rewatch or reread the Pathos section and look for feelings, emotional language or emotional connection.';return 'Rewatch or reread the Logos section and look for logic, evidence, facts, statistics or common-sense reasoning.'}
function stepBar(index,total,label='Question'){return `<div class="step-progress"><div><strong>${e(label)} ${index+1} of ${total}</strong><span>${Math.round((index+1)/total*100)}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${(index+1)/total*100}%"></div></div></div>`}


const L2_ISSUE_QUIZ=[
 {"id": "video-prevention", "section": "Video follow-along", "question": "What were Gulf countries trying to do before the war?", "options": {"A": "asking allies to end the fighting", "B": "seeking agreement on new sanctions", "C": "trying to keep it from happening", "D": "forming a shared security response"}, "answer": "C", "why": "The reporter says the GCC countries had been trying to stop the war before it began."},
 {"id": "video-priority", "section": "Video follow-along", "question": "What do Gulf countries want most now?", "options": {"A": "protecting trade routes at any cost", "B": "ending the conflict as soon as possible", "C": "strengthening their military partnerships", "D": "securing control over the whole region"}, "answer": "B", "why": "The report says the GCC countries want the fighting to end as soon as possible."},
 {"id": "video-projectiles", "section": "Video follow-along", "question": "What percentage of Iranian projectiles landed in GCC countries?", "options": {"A": "55 percent", "B": "75 percent", "C": "95 percent", "D": "85 percent"}, "answer": "D", "why": "The reporter says the GCC saw 85 percent of the projectiles fired by Iran land on its sovereign soil."},
 {"id": "video-uae-numbers", "section": "Video follow-along", "question": "How many missiles and drones did the UAE report?", "options": {"A": "at least 19 ballistic missiles and 26 drones", "B": "at least 26 ballistic missiles and 19 drones", "C": "at least 19 ballistic missiles and 16 drones", "D": "at least 16 ballistic missiles and 29 drones"}, "answer": "A", "why": "The reporter specifies the UAE engaged at least 19 ballistic missiles and 26 drones that day."},
 {"id": "video-dubai-interceptions", "section": "Video follow-along", "question": "What does the video say about attacks getting through?", "options": {"A": "There are no targets being hit.", "B": "There are targets that get hit.", "C": "There are few targets that get hit.", "D": "There are targets that may be hit."}, "answer": "B", "why": "The reporter makes clear that not every interception succeeds and some targets are hit."},
 {"id": "video-bahrain-numbers", "section": "Video follow-along", "question": "How many missiles and drones did Bahrain report?", "options": {"A": "10 missiles and two drones", "B": "four missiles and 10 drones", "C": "two missiles and 10 drones", "D": "two missiles and 19 drones"}, "answer": "C", "why": "The reporter says Bahrain confronted two missiles and 10 drones that day."},
 {"id": "video-qatar-un", "section": "Video follow-along", "question": "What did Qatar send to the United Nations?", "options": {"A": "yet another formal complaint to the United Nations", "B": "a new diplomatic request to the United Nations", "C": "yet another peace agreement for the United Nations", "D": "a new trade proposal for the United Nations"}, "answer": "A", "why": "The reporter says Qatar sent another formal complaint calling for the UN to condemn and help stop the attacks."},
 {"id": "video-global", "section": "Video follow-along", "question": "Which types of trade does the video mention?", "options": {"A": "maritime trade, to imports and airline travel", "B": "banking systems, to oil exports and energy supplies", "C": "regional trade, to transport and global markets", "D": "maritime trade, to import and export of goods"}, "answer": "D", "why": "The reporter discusses maritime trade, importing and exporting goods, trade routes, and financial markets."},
 {id:'role',section:'Security Council reading',question:'What primary responsibility does the United Nations Charter give to the Security Council?',options:{A:'Maintaining international peace and security',B:'Coordinating health services between countries',C:'Setting yearly goals for world development',D:'Distributing emergency food and shelter aid'},answer:'A',why:'The reading says the Charter gives primary responsibility for maintaining international peace and security to the Security Council.'},
 {id:'binding',section:'Security Council reading',question:'What makes Security Council decisions different from recommendations made by other UN organs?',options:{A:'UN members agree to carry out its decisions',B:'Members can choose whether to follow its decisions',C:'Decisions only apply to countries in a conflict',D:'Every UN member must vote on each decision'},answer:'A',why:'The reading says all UN members agree to accept and carry out Security Council decisions, while other UN organs make recommendations.'},
 {id:'first-action',section:'Security Council reading',question:'When a complaint about a threat to peace is first brought before the Council, what is its first action usually?',options:{A:'Ask the sides to seek agreement peacefully',B:'Send troops to impose an immediate ceasefire',C:'Punish the countries before discussing their dispute',D:'Announce sanctions without hearing from the parties'},answer:'A',why:'The reading says the Council’s first action is usually to recommend that the parties try to reach agreement by peaceful means.'},
 {id:'hostilities',section:'Security Council reading',question:'If a dispute has already led to hostilities, which response does the reading say the Council may use?',options:{A:'Issue ceasefires or send peace observers',B:'Choose who governs countries affected by the war',C:'Set new borders for the countries in the conflict',D:'Remove UN membership from nearby countries'},answer:'A',why:'The reading says the Council may issue ceasefire directives and dispatch military observers or a peacekeeping force.'},
 {id:'enforcement',section:'Security Council reading',question:'Which option is listed as a possible enforcement measure the Council may use?',options:{A:'Sanctions and limits on trade, money and travel',B:'New leadership chosen for the affected country',C:'A permanent transfer of that country\'s borders',D:'A nationwide change to its school curriculum'},answer:'A',why:'The reading lists economic sanctions, arms embargoes, financial restrictions, travel bans, severing diplomatic relations, blockade and even collective military action.'},
 {id:'limits',section:'Security Council reading',question:'Which statement about the Council’s limits is accurate?',options:{A:'The sides might still refuse to agree',B:'It cannot recommend that the sides meet for talks',C:'It cannot send an envoy to help with negotiations',D:'It cannot investigate reports of threats to peace'},answer:'A',why:'The reading says the Council can recommend, investigate and mediate to help the parties reach agreement. Those steps can support a settlement, but they do not guarantee that the parties will agree.'}
];
const L2_VIDEO_COUNT=L2_ISSUE_QUIZ.filter(q=>q.section==='Video follow-along').length;
window.FPTAWorksheetModel={perspectiveSteps:PERSPECTIVE_STEPS,l2IssueQuiz:L2_ISSUE_QUIZ,compareQuestions,videoQuestionsOrdered,sentenceLikeCount};
function l2QuizQuestionCorrect(q){return !!state.l2.issueQuiz.checks?.[q.id]?.ok||state.l2.issueQuiz.correctionChecks?.[q.id]?.ok}
function allL2IssueQuizCorrect(){return !!state.l2.issueQuiz.submitted&&L2_ISSUE_QUIZ.every(l2QuizQuestionCorrect)}
function l2QuizRationale(q,ok){return ok?`Correct. ${q.why}`:`Not yet. ${q.why}`}

function gateForRoute(){if(!state)return null;const r=state.route;if(isSkipped(r))return {ready:true,reason:'Teacher skipped this activity.'};
 if(r==='l1-video')return {ready:allVideoCorrect(),reason:'Answer all 12 questions, view your score, then correct any missed questions.'};
 if(r==='l1-compare')return {ready:allCompareCorrect(),reason:'Answer every comparison question, check them together, then correct any missed closed questions.'};
 if(r==='l1-perspective')return {ready:allPerspectivePassed(),reason:!state.l1.assigned?'Choose the perspective your teacher assigned.':'Write an answer for each assigned-perspective question.'};
 if(r==='l1-defence')return {ready:l1SpeechDraftReady(),reason:'Write at least two complete sentences in each of the four speech sections.'};
 if(r==='l1-review')return {ready:speechReviewComplete('l1'),reason:'Select a sentence for each review check and make at least one genuine wording improvement.'};
 if(r==='l2-issue')return {ready:allL2IssueQuizCorrect(),reason:'Read the briefing, answer the context quiz, view your score and correct any missed questions.'};
 if(r==='l2-analysis'){const n=state.l2.countryNotes;return {ready:countryNotesReady(n),reason:'Answer the country questions and paste quotations from the statement into the evidence boxes.'};}
 if(r==='l2-speech1')return {ready:!!speechComplete(state.l2.speeches[0]),reason:'Write 2 full sentences in each of the four persuasive parts AND 2 more about the UN action.'};
 if(r==='l2-review')return {ready:l2ReviewComplete(),reason:'Select a sentence for each review check and make at least one genuine wording improvement.'};
 return null;}
function syncGates(){if(!state)return;const gate=gateForRoute(),navNext=app.querySelector('.workspace-nav .nav-next button[data-action="navigate"]');if(gate&&navNext){navNext.disabled=!gate.ready;let note=app.querySelector('.workspace-nav .nav-next .microcopy');if(!gate.ready){if(!note){note=document.createElement('span');note.className='microcopy';navNext.before(note)}note.textContent=gate.reason}else if(note)note.remove()}if(state.route==='l2-speech1'&&state.l3?.returnAfterSpeech){const returnButton=app.querySelector('[data-action="l3-return-after-writing"]'),ready=speechComplete(state.l2.speeches?.[0]||{});if(returnButton)returnButton.disabled=!ready;const note=returnButton?.closest('.nav-next')?.querySelector('.microcopy');if(ready&&note)note.remove()}if(state.route==='l1-compare'&&(state.l1.comp.phase||'answer')==='answer'){const qs=compareQuestions(),q=qs[Math.max(0,Math.min(Number(state.l1.comp.index)||0,qs.length-1))],b=app.querySelector('[data-action="compare-next"]');if(b)b.disabled=!compareAnswered(q)}if(state.route==='l1-perspective'&&state.l1.assigned){const q=PERSPECTIVE_STEPS[Math.max(0,Math.min(Number(state.l1.perspectiveIndex)||0,PERSPECTIVE_STEPS.length-1))],ready=!!clean(state.l1.notes[q.key]);app.querySelectorAll('[data-action="perspective-next"]').forEach(b=>b.disabled=!ready)}}

function updateSentenceRequirement(textarea){const status=textarea?.nextElementSibling;if(!status?.matches?.('[data-sentence-count]'))return;const count=Math.min(2,sentenceLikeCount(textarea.value));status.classList.toggle('met',count>=2);status.classList.toggle('pending',count<2);status.textContent=`${count}/2 full sentences${count>=2?' ✓':' - add '+(2-count)+' more'}`}
function taskCoach(route=state?.route||''){if(route==='l3-triad')return {id:'plain-talk',line:'Look for the main persuasive appeal.'};if(route==='l3-un')return {id:'word-lens',line:'Listen for the answer in the video.'};if(route==='l3-speech')return {id:'notebook',line:'Use your notes and evidence to write one persuasive speech.'};if(route==='l3-country')return {id:'notebook',line:'Read and find evidence in your country statement.'};if(isSophiaPath())return {id:'compass',line:YEAR3.help(state,M).whatToDo};if(route==='l1-video')return {id:'word-lens',line:'Spot the persuasive move.'};if(route==='l1-reading'||route==='l1-compare'||route==='l1-perspective')return {id:'compass',line:'Keep the source close.'};if(route==='l1-defence')return {id:'notebook',line:'Build it one section at a time.'};if(route==='l1-flow'||route==='l1-review')return {id:'notebook',line:'Find and read your own sentences before making changes.'};if(route==='l2-issue')return {id:'compass',line:'Track the situation before deciding.'};if(route==='l2-country')return {id:'notebook',line:'Get ready to represent one delegation.'};if(route==='l2-analysis')return {id:'notebook',line:'Read and mark the speech evidence.'};if(route==='l2-speech1')return {id:'notebook',line:'Turn evidence into a persuasive speech.'};if(route==='l2-flow'||route==='l2-review')return {id:'notebook',line:'Find and read your own sentences before making changes.'};if(route.startsWith('l3-'))return {id:'word-lens',line:'Listen closely for ethos, pathos or logos.'};return {id:'plain-talk',line:'Focus on the next clear step.'}}
function taskHead(kicker,title,instruction){const meta=lessonMeta(),stats=lessonProgressStats(),coach=taskCoach();return `<header class="task-head tool-window"><div class="window-titlebar"><span class="window-caret">⌃</span><strong>${e(kicker)}</strong><span class="task-progress-chip">${stats.done}/${stats.total}</span></div><div class="task-head-body"><div class="task-title-row"><div><p class="task-lesson-label">${e(meta.lesson)}</p><h1>${e(title)}</h1></div><span class="task-status-orb" aria-hidden="true">${Math.min(stats.total,stats.done+1)}</span></div><p>${e(instruction)}</p></div><aside class="task-coach" aria-label="${e(guideMeta(coach.id).name)} prompt"><div class="task-coach-bubble">${e(coach.line)}</div>${guideFigure(coach.id,{compact:true})}</aside></header>`}
function mark(section,key,value=true){state.completed[section][key]=value;queueSave()}
function navigate(route,{replace=false,direction=null}={}){if(!state)return;tickSpeechPacing({pause:true});const targetLesson=lessonRouteKey(route);if(!LESSONS_OPEN_FROM_START&&(targetLesson==='l2'||targetLesson==='l3')&&!state.completed.l1.complete){flash('Complete Lesson 1 to unlock Lessons 2 and 3.');return}ui.activeGuide=null;const leaving=state.route;const fromIndex=FLOW_ROUTES.indexOf(leaving),toIndex=FLOW_ROUTES.indexOf(route),dir=direction??(fromIndex>=0&&toIndex>=0&&toIndex<fromIndex?-1:1);if(route==='home'&&leaving&&leaving!=='home'&&leaving!=='portfolio')state.ui.resumeRoute=leaving;route=resolveSkippedRoute(route,dir);if(route!=='home'&&route!=='portfolio')state.ui.resumeRoute=route;state.route=route;saveNow();render();safeHistory(route,{replace});window.scrollTo({top:0,behavior:prefs.effects?'smooth':'auto'})}
function renderWelcome(){document.body.dataset.world='home';app.innerHTML=`<main class="welcome-page wtl-welcome"><button class="welcome-home-orb" type="button" aria-label="Home" disabled>⌂</button><div class="welcome-scenery" aria-hidden="true"><span class="scenery-blob blob-one"></span><span class="scenery-blob blob-two"></span><span class="scenery-blob blob-three"></span><div class="welcome-character character-a">${guideFigure('word-lens',{compact:true})}</div><div class="welcome-callout welcome-callout-a"><strong>Notice the move.</strong><span>Then work out why it persuades.</span></div><div class="welcome-character character-b">${guideFigure('compass',{compact:true})}</div><div class="welcome-callout welcome-callout-b"><strong>Follow the evidence.</strong><span>Each lesson carries ideas forward.</span></div><div class="welcome-character character-c">${guideFigure('plain-talk',{compact:true})}</div><div class="welcome-character character-d">${guideFigure('notebook',{compact:true})}</div></div><section class="welcome-modal"><div class="welcome-modal-mark"><img src="assets/art/unit-emblem.svg" alt=""><span>FROM PERSUASION TO ACTION</span></div><h1>Welcome to your persuasion journey</h1><p class="welcome-lead">Three lessons. Your work saves as you go.</p>${classroomBannerMarkup()}<div class="welcome-stage-icons" aria-label="Unit stages"><span><b>1</b>NOTICE</span><i>→</i><span><b>2</b>APPLY</span><i>→</i><span><b>3</b>PRESENT</span></div><form id="profileForm" class="auth-card"><div class="welcome-fields"><label for="studentName">Student name<input id="studentName" name="studentName" autocomplete="name" placeholder="First and last name" required></label><label for="classInfo">Class / teacher <span class="muted">(optional)</span><input id="classInfo" name="classInfo" maxlength="100" placeholder="e.g. 10ENG - Mr Smith"></label></div><button class="button primary large" type="submit">Get started →</button><p id="profileError" class="notice caution" hidden></p></form><button class="welcome-teacher-link" type="button" data-action="open-teacher">Teacher controls</button></section></main>`;applyPrefs();enhanceButtonIcons()}
function savedResumeRoute(){const r=state.ui?.resumeRoute;if(r&&r!=='home'&&r!=='portfolio'&&FLOW_ROUTES.includes(r)&&!isSkipped(r)){if(!LESSONS_OPEN_FROM_START&&(lessonRouteKey(r)==='l2'||lessonRouteKey(r)==='l3')&&!l1HandoffReady())return 'l1-complete';return r}if(!state.completed.l1.complete)return resolveSkippedRoute('l1-intro',1);if(!LESSONS_OPEN_FROM_START&&!l1HandoffReady())return 'l1-complete';if(!state.completed.l2.complete)return resolveSkippedRoute('l2-intro',1);if(!state.completed.l3.complete)return resolveSkippedRoute('l3-intro',1);return 'l3-complete'}
function resumeFor(prefix,fallback){const r=savedResumeRoute();return r.startsWith(prefix)?r:fallback}
function renderHome(){const l1=state.completed.l1.complete,l2=state.completed.l2.complete,l3=state.completed.l3.complete,co=currentCountry(),resume=savedResumeRoute(),resume1=resumeFor('l1','l1-intro'),resume2=resumeFor('l2','l2-intro'),laterLessonsLocked=!LESSONS_OPEN_FROM_START&&!l1HandoffReady();const lesson2Node=laterLessonsLocked?`<button class="journey-node node-2 locked" type="button" disabled aria-disabled="true" title="Complete Lesson 1 and email the worksheet PDF to unlock Lesson 2"><span class="node-number">2</span><span class="node-card"><small>APPLY</small><strong>Model UN</strong><em>🔒 Email Lesson 1 worksheet to unlock</em></span></button>`:`<button class="journey-node node-2 ${l2?'complete':''}" type="button" data-action="navigate" data-route="${l2?'l2-complete':resume2}"><span class="node-number">2</span><span class="node-card"><small>APPLY</small><strong>Model UN</strong><em>${co?e(co.name):l2?'Complete':'Ready'}</em></span></button>`;const lesson3Node=laterLessonsLocked?`<button class="journey-node node-3 locked" type="button" disabled aria-disabled="true" title="Complete Lesson 1 and email the worksheet PDF to unlock Lesson 3"><span class="node-number">3</span><span class="node-card"><small>PRESENT</small><strong>Present & Listen</strong><em>🔒 Email Lesson 1 worksheet to unlock</em></span></button>`:`<button class="journey-node node-3 ${l3?'complete':''}" type="button" data-action="${l3?'navigate':'start-l3'}" data-route="${l3?'l3-complete':'l3-intro'}"><span class="node-number">3</span><span class="node-card"><small>PRESENT</small><strong>Present & Listen</strong><em>${l3?'Complete':'Ready'}</em></span></button>`;const launchText=l1?'Open Lesson 1':'Start Lesson 1';return shell(`<section class="journey-map-screen"><div class="journey-message"><p class="eyebrow">${e(state.student.name)}'S LEARNING JOURNEY</p><h1>From Persuasion to Action</h1><p>Choose a lesson to start or continue.</p>${classroomBannerMarkup()}<div class="journey-launcher"><button class="button primary" type="button" data-action="start-l1" data-route="${a(l1?'l1-complete':resume1)}">${e(launchText)} →</button><small>${LESSONS_OPEN_FROM_START?'Choose any lesson to start or continue.':'Lessons 2 and 3 unlock after Lesson 1 is complete and you confirm its worksheet PDF has been emailed to your teacher.'}</small></div></div><svg class="journey-path" viewBox="0 0 1200 650" preserveAspectRatio="none" aria-hidden="true"><path class="journey-path-shadow" d="M120 425 C220 560, 340 520, 380 370 S510 110, 650 210 S790 530, 910 410 S1050 250, 1120 320"/><path d="M120 425 C220 560, 340 520, 380 370 S510 110, 650 210 S790 530, 910 410 S1050 250, 1120 320"/></svg><button class="journey-node node-1 ${l1?'complete':''}" type="button" data-action="start-l1" data-route="${l1?'l1-complete':resume1}" aria-label="${l1?'Open completed Lesson 1':'Start or resume Lesson 1'}"><span class="node-number">1</span><span class="node-card"><small>NOTICE</small><strong>The Persuasion Lab</strong><em>${l1?'Complete':resume1!=='l1-intro'?'Resume':'Start'}</em></span></button>${lesson2Node}${lesson3Node}</section>`,{energy:'high'})}

function renderL1Intro(){return shell(`${hero({eyebrow:'LESSON 1 · NOTICE',title:'The Persuasion Lab',lead:'Spot persuasive techniques, then write from someone else’s point of view.',character:'notebook'})}${lessonGoals(LESSON_GOALS.l1.goals,LESSON_GOALS.l1.outcomes)}${oneLineFramework()}${nav('home','l1-video','Start Activity 1')}`.replace('data-route="l1-video"', 'data-route="l1-video" data-mark="l1:intro"'),{energy:'high'})}

function videoFollowQuestionMarkup(q,number,choiceMarkup){return `<fieldset class="question-card video-follow-question" data-follow-question="${a(q.id)}"><legend><span>Question ${number}</span>${e(q.question)}</legend><div class="choice-list">${choiceMarkup}</div></fieldset>`}
function videoFollowProgress(answered,total){return `<div class="video-follow-progress" role="status" aria-live="polite"><strong data-video-answered>${answered}</strong> of ${total} answered</div>`}
function updateVideoFollowSelection(input){const field=input.closest('.video-follow-question');if(field){field.querySelectorAll('.choice').forEach(label=>label.classList.toggle('selected',!!label.querySelector('input:checked')))}const isL1=state.route==='l1-video',questions=isL1?videoQuestionsOrdered():L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT),answers=isL1?state.l1.videoAnswers:state.l2.issueQuiz.answers,answered=questions.filter(q=>!!answers[q.id]).length;const count=document.querySelector('[data-video-answered]');if(count)count.textContent=String(answered);const submit=document.querySelector('[data-video-submit]');if(submit)submit.disabled=answered!==questions.length;}
function renderL1Video(){const ordered=videoQuestionsOrdered(),total=ordered.length,phase=state.l1.videoPhase||'answer';
 if(phase==='results'){const score=Number(state.l1.videoScore)||0,wrong=state.l1.videoWrongIds||[],corrected=wrong.filter(id=>state.l1.videoCorrectionChecks?.[id]?.ok).length,remaining=wrong.length-corrected;const groups=[['Ethos',ordered.filter(q=>q.section==='Ethos'&&!q.recap)],['Pathos',ordered.filter(q=>q.section==='Pathos'&&!q.recap)],['Logos',ordered.filter(q=>q.section==='Logos'&&!q.recap)],['Final review',ordered.filter(q=>q.recap)]];return shell(`${taskHead('ACTIVITY 1 · VIDEO NOTES','Your results','Check your score and retry missed questions.')}<section class="task-card assessment-summary"><div class="score-card"><span>FIRST-ATTEMPT SCORE</span><strong>${score} / ${total}</strong><small>${Math.round(score/total*100)}%</small></div><div class="section-score-grid">${groups.map(([label,qs])=>`<article><strong>${e(label)}</strong><span>${qs.filter(q=>state.l1.videoChecks?.[q.id]?.ok).length} / ${qs.length}</span></article>`).join('')}</div><div class="result-list">${ordered.map((q,i)=>{const c=state.l1.videoChecks?.[q.id],ans=q.options?.[c?.answer]||'No answer';return `<article class="result-row ${c?.ok?'correct':'incorrect'}"><span class="result-icon" aria-hidden="true">${c?.ok?'✓':'×'}</span><div><strong>Question ${i+1}: ${e(q.question)}</strong><p>Your answer: ${e(ans)}</p><small>${e(videoRationale(q,!!c?.ok))}</small></div></article>`}).join('')}</div>${wrong.length?`<div class="correction-callout ${remaining?'':'complete'}"><div><strong>${remaining?`${remaining} correction${remaining===1?'':'s'} still to do`:'Corrections complete'}</strong><p>${remaining?'Retry the questions you missed.':'You have corrected every missed question.'}</p></div>${remaining?'<button class="button primary" type="button" data-action="start-video-redo">Redo missed questions →</button>':'<button class="button primary" type="button" data-action="finish-video-review">Continue →</button>'}</div>`:`<div class="correction-callout complete"><div><strong>Full marks on the first attempt</strong><p>You do not need a correction round.</p></div><button class="button primary" type="button" data-action="finish-video-review">Continue →</button></div>`}<p class="automark-note">Corrections do not change your first-attempt score.</p></section>${nav('l1-intro',null,'')}`,{energy:'medium'})}
 if(phase==='redo'){const ids=state.l1.videoWrongIds||[],idx=Math.max(0,Math.min(Number(state.l1.videoRedoIndex)||0,Math.max(0,ids.length-1))),id=ids[idx],q=ordered.find(x=>x.id===id)||ordered[0],answer=state.l1.videoCorrections?.[q.id]||'',check=state.l1.videoCorrectionChecks?.[q.id],fresh=check&&check.answer===answer;return shell(`${taskHead('ACTIVITY 1 · CORRECTIONS','Redo missed questions','Choose a new answer and check it.')}<section class="task-card sequential-assessment">${stepBar(idx,ids.length,'Correction')}<div class="question-section-pill">${e(videoGroup(q).label)}</div><fieldset class="question-card single-question"><legend><span>Correction ${idx+1} of ${ids.length}</span>${e(q.question)}</legend>${hintMarkup(videoHints(q))}<div class="choice-list">${Object.entries(q.options).map(([letter,text])=>`<label class="choice ${answer===letter?'selected':''} ${fresh&&answer===letter?(check.ok?'choice-correct':'choice-wrong'):''}"><input type="radio" name="video-correction-${q.id}" value="${a(letter)}" data-video-correction="${q.id}" ${answer===letter?'checked':''}><span><b>${letter}</b> ${e(text)}</span>${fresh&&answer===letter?`<span class="choice-verdict">${check.ok?'✓':'×'}</span>`:''}</label>`).join('')}</div>${fresh?`<div class="answer-verdict ${check.ok?'pass':'fail'}" role="status"><span class="verdict-icon">${check.ok?'✓':'×'}</span><div><strong>${check.ok?'Corrected':'Try this one again'}</strong><p>${e(videoRationale(q,check.ok))}</p></div></div>`:''}</fieldset><div class="sequential-actions"><button class="button quiet" type="button" data-action="video-redo-prev" ${idx===0?'disabled':''}>← Previous correction</button><button class="button secondary" type="button" data-action="check-video-redo" ${answer?'':'disabled'}>Check correction</button><button class="button primary" type="button" data-action="video-redo-next" ${fresh&&check.ok?'':'disabled'}>${idx===ids.length-1?'Return to results':'Next correction →'}</button></div></section>${nav('l1-intro',null,'')}`,{energy:'medium'})}
 const answered=ordered.filter(q=>state.l1.videoAnswers[q.id]).length;
 const groups=[['Ethos',ordered.filter(q=>q.section==='Ethos'&&!q.recap)],['Pathos',ordered.filter(q=>q.section==='Pathos'&&!q.recap)],['Logos',ordered.filter(q=>q.section==='Logos'&&!q.recap)],['Final review',ordered.filter(q=>q.recap)]];
 const sections=groups.map(([label,questions])=>`<section class="video-follow-section"><h3>${e(label)}</h3>${questions.map(q=>videoFollowQuestionMarkup(q,ordered.indexOf(q)+1,Object.entries(q.options).map(([letter,text])=>`<label class="choice ${state.l1.videoAnswers[q.id]===letter?'selected':''}"><input type="radio" name="video-${q.id}" value="${a(letter)}" data-video-answer="${q.id}" ${state.l1.videoAnswers[q.id]===letter?'checked':''}><span><b>${letter}</b> ${e(text)}</span></label>`).join(''))).join('')}</section>`).join('');
 return shell(`${taskHead('ACTIVITY 1 · VIDEO NOTES','Ethos, pathos and logos','Watch the video. Read each short question and choose the words you hear. Answer all 12, then check them together at the bottom.')}<section class="task-card video-follow-page"><div class="video-follow-intro"><strong>Listen and choose</strong><p>The questions follow the video. You can change any choice before checking.</p></div>${sections}<div class="video-follow-submit">${videoFollowProgress(answered,total)}<button type="button" class="button primary" data-action="video-submit-all" data-video-submit ${answered===total?'':'disabled'}>Check My Answers →</button></div></section>${nav('l1-intro',null,'')}`,{energy:'medium'})}

function renderL1Reading(){const passage=P.reading.passages[ui.reading],names=Object.keys(P.reading.passages),idx=Math.max(0,names.indexOf(ui.reading)),isModel=ui.reading==='Stella';return shell(`${taskHead('ACTIVITY 2 · READ TOGETHER',"Let's read it together",'Read all four views. Your teacher will model the first.') }<div class="reading-layout"><aside class="source-tabs" aria-label="Choose a perspective">${names.map((name,i)=>{const x=P.reading.passages[name];return `<button type="button" class="source-tab ${ui.reading===x.name?'selected':''}" data-reading="${a(x.name)}"><span class="source-tab-person"><img src="${a(SPEAKER_VISUALS[x.name]?.photo||`assets/people/${SPEAKER_VISUALS[x.name]?.file||''}`)}" alt="${a(SPEAKER_VISUALS[x.name]?.placeholder?`Royalty-free stand-in photo for ${x.name}; not the real person`:`Photograph of ${x.name}`)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/people/${a(SPEAKER_VISUALS[x.name]?.file||'')}'"><b>${i+1}. ${e(x.name)}</b></span><small>${i===0?'Teacher model':'Read together'}</small></button>`}).join('')}</aside><article class="reading-panel"><p class="eyebrow">${isModel?'TEACHER MODEL':`READ TOGETHER · ${idx+1} OF ${names.length}`}</p><div class="speaker-reading-head">${speakerPortrait(passage.name)}<div><h2>${e(passage.heading)}</h2><p class="speaker-note">${e(speakerVisualNote(passage.name))}</p></div></div><p class="source-text">${e(passage.text)}</p></article></div>${nav('l1-video','l1-compare','Start your questions')}`.replace('data-route="l1-compare"','data-route="l1-compare" data-mark="l1:reading"'),{energy:'low'})}
function renderL1Compare(){const qs=compareQuestions(),c=state.l1.comp,phase=c.phase||'answer';
 if(phase==='results'){const closed=qs.filter(q=>q.kind!=='written'),score=Number(c.score)||0,wrong=c.wrongIds||[],corrected=wrong.filter(id=>c.correctionChecks?.[id]?.ok).length,remaining=wrong.length-corrected;return shell(`${taskHead('ACTIVITY 3 · INDIVIDUAL READ & REFLECT','Check your answers','Check your score and retry missed questions.')}<section class="task-card assessment-summary"><div class="score-card compact-score"><span>CLOSED-QUESTION SCORE</span><strong>${score} / ${closed.length}</strong><small>First attempt</small></div><div class="result-list">${closed.map((q,i)=>{const ch=c.checks?.[q.id],val=ch?.value||'',display=q.kind==='stance'?(val==='supports'?'Supports the ban':'Opposes the ban'):(P.comprehension.reasons.options[val]||'No answer');return `<article class="result-row ${ch?.ok?'correct':'incorrect'}"><span class="result-icon">${ch?.ok?'✓':'×'}</span><div><strong>${e(q.name)} · ${q.kind==='stance'?'position':'main reason'}</strong><p>Your answer: ${e(display)}</p><small>${e(ch?.message||'')}</small></div></article>`}).join('')}</div><article class="written-feedback-card on-topic"><strong>Main arguments saved</strong><p>Your teacher can review them.</p></article><div class="correction-callout ${remaining?'':'complete'}"><div><strong>${remaining?`${remaining} closed question${remaining===1?'':'s'} to correct`:'Perspective check complete'}</strong><p>${remaining?'Correct the missed multiple-choice questions.':'All closed questions are now correct.'}</p></div>${remaining?'<button class="button primary" type="button" data-action="start-compare-redo">Correct missed questions →</button>':'<button class="button primary" type="button" data-action="finish-compare-review">Continue to assigned perspective →</button>'}</div></section>${nav('l1-reading',null,'')}`,{energy:'medium'})}
 if(phase==='redo'){const ids=c.wrongIds||[],idx=Math.max(0,Math.min(Number(c.redoIndex)||0,Math.max(0,ids.length-1))),q=qs.find(x=>x.id===ids[idx])||qs[0],answer=c.corrections?.[q.id]||'',check=c.correctionChecks?.[q.id],fresh=check&&check.value===answer;let input='';if(q.kind==='stance')input=`<div class="choice-list compact"><label class="choice ${answer==='supports'?'selected':''} ${fresh&&answer==='supports'?(check.ok?'choice-correct':'choice-wrong'):''}"><input type="radio" name="compare-correction-${a(q.id)}" value="supports" data-compare-correction="${a(q.id)}" ${answer==='supports'?'checked':''}><span>Supports the ban</span></label><label class="choice ${answer==='opposes'?'selected':''} ${fresh&&answer==='opposes'?(check.ok?'choice-correct':'choice-wrong'):''}"><input type="radio" name="compare-correction-${a(q.id)}" value="opposes" data-compare-correction="${a(q.id)}" ${answer==='opposes'?'checked':''}><span>Opposes the ban</span></label></div>`;else input=`<div class="reason-bank compact-bank">${Object.entries(P.comprehension.reasons.options).map(([k,v])=>`<label class="reason-choice ${answer===k?'selected':''} ${fresh&&answer===k?(check.ok?'choice-correct':'choice-wrong'):''}"><input type="radio" name="compare-correction-${a(q.id)}" value="${k}" data-compare-correction="${a(q.id)}" ${answer===k?'checked':''}><span><b>${k}</b> ${e(v)}</span></label>`).join('')}</div>`;return shell(`${taskHead('ACTIVITY 3 · INDIVIDUAL READ & REFLECT','Correct missed questions','Choose a new answer and check it.')}<div class="analysis-layout">${persuasionSourceRail(q.name,{switchable:false,title:'SOURCE FOR THIS QUESTION'})}<section class="task-card sequential-assessment">${stepBar(idx,ids.length,'Correction')}<article class="question-card single-question"><p class="eyebrow">${e(q.label)}</p><h2>${e(q.question)}</h2>${input}${fresh?`<div class="answer-verdict ${check.ok?'pass':'fail'}"><span class="verdict-icon">${check.ok?'✓':'×'}</span><div><strong>${check.ok?'Corrected':'Try again'}</strong><p>${e(check.message)}</p></div></div>`:''}</article><div class="sequential-actions"><button class="button quiet" type="button" data-action="compare-redo-prev" ${idx===0?'disabled':''}>← Previous</button><button class="button secondary" type="button" data-action="check-compare-redo" ${answer?'':'disabled'}>Check correction</button><button class="button primary" type="button" data-action="compare-redo-next" ${fresh&&check.ok?'':'disabled'}>${idx===ids.length-1?'Return to results':'Next correction →'}</button></div></section></div>${nav('l1-reading',null,'')}`,{energy:'medium'})}
 const idx=Math.max(0,Math.min(Number(c.index)||0,qs.length-1)),q=qs[idx],isWritten=q.kind==='written';let current=compareValue(q),input='';if(q.kind==='stance'){input=`<div class="choice-list compact"><label class="choice ${current==='supports'?'selected':''}"><input type="radio" name="compare-${a(q.id)}" value="supports" data-compare-current="stance" data-person="${a(q.name)}" ${current==='supports'?'checked':''}><span>Supports the ban</span></label><label class="choice ${current==='opposes'?'selected':''}"><input type="radio" name="compare-${a(q.id)}" value="opposes" data-compare-current="stance" data-person="${a(q.name)}" ${current==='opposes'?'checked':''}><span>Opposes the ban</span></label></div>`}else if(q.kind==='reason'){input=`<div class="reason-bank compact-bank">${Object.entries(P.comprehension.reasons.options).map(([k,v])=>`<label class="reason-choice ${current===k?'selected':''}"><input type="radio" name="compare-${a(q.id)}" value="${k}" data-compare-current="reason" data-person="${a(q.name)}" ${current===k?'checked':''}><span><b>${k}</b> ${e(v)}</span></label>`).join('')}</div>`}else{input=`<div class="scaffold-card final-comparison"><p class="scaffold-intro"><strong>Choose one person from each side.</strong></p><div class="form-grid"><label>1. Choose a supporter<select data-comp-open="supporter"><option value="">Choose a supporter</option>${['Stella','Erica Stanford'].map(n=>`<option value="${a(n)}" ${c.supporter===n?'selected':''}>${e(n)}</option>`).join('')}</select></label><label>2. Choose an opponent<select data-comp-open="opponent"><option value="">Choose an opponent</option>${['Emily','Kirsty'].map(n=>`<option value="${a(n)}" ${c.opponent===n?'selected':''}>${e(n)}</option>`).join('')}</select></label></div><label>3. What is the supporter’s main argument for the ban?<textarea data-comp-open="supporterReason" rows="3" placeholder="Write their main argument.">${e(c.supporterReason)}</textarea></label><label>4. What is the opponent’s main argument against the ban?<textarea data-comp-open="opponentReason" rows="3" placeholder="Write their main argument.">${e(c.opponentReason)}</textarea></label></div>`}const source=isWritten?`<aside class="reference-rail source-reference compare-final-sources sectioned-reference persistent-reference"><div class="reference-window-title"><span>COMPARE SOURCES</span><strong>Keep both readings beside your answer</strong></div>${c.supporter?`<section class="reference-section reference-support"><div class="reference-section-label">SUPPORTER SOURCE · ${e(c.supporter)}</div>${speakerPortrait(c.supporter,{compact:true})}<p class="source-text compact-source">${e(P.reading.passages[c.supporter].text)}</p></section>`:`<section class="reference-section reference-source-note"><div class="reference-section-label">SUPPORTER SOURCE</div><p>Choose a supporter in Question 1 to show their reading here.</p></section>`}${c.opponent?`<section class="reference-section reference-oppose"><div class="reference-section-label">OPPONENT SOURCE · ${e(c.opponent)}</div>${speakerPortrait(c.opponent,{compact:true})}<p class="source-text compact-source">${e(P.reading.passages[c.opponent].text)}</p></section>`:`<section class="reference-section reference-source-note"><div class="reference-section-label">OPPONENT SOURCE</div><p>Choose an opponent in Question 2 to show their reading here.</p></section>`}</aside>`:persuasionSourceRail(q.name,{switchable:false,title:'SOURCE FOR THIS QUESTION'});const answered=qs.filter(compareAnswered).length;return shell(`${taskHead('ACTIVITY 3 · INDIVIDUAL READ & REFLECT','Understand the different perspectives','For each person, identify their position and main reason.')}<div class="analysis-layout">${source}<section class="task-card sequential-assessment">${stepBar(idx,qs.length)}<article class="question-card single-question"><p class="eyebrow">${e(q.label)}</p><h2>${e(q.question)}</h2>${hintMarkup(q.hints)}${input}</article><div class="sequential-actions"><button class="button quiet" type="button" data-action="compare-prev" ${idx===0?'disabled':''}>← Previous</button><div class="check-zone"><span>${answered} of ${qs.length} answered · checked at the end</span></div><button class="button primary" type="button" data-action="compare-next" ${compareAnswered(q)?'':'disabled'}>${idx===qs.length-1?'Check all answers →':'Next question →'}</button></div></section></div>${nav('l1-reading',null,'')}`,{energy:'medium'})}

function perspectiveQuestionHelp(q){
 const extra=[q.help,q.subtext].filter(Boolean),hints=(q.hints||[]).filter(Boolean);
 if(!extra.length&&!hints.length)return '';
 const open=prefs.supportLevel==='more'?' open':'';
 return `<details class="question-hints perspective-task-help"${open}><summary>Need help with this question?</summary><div class="perspective-task-help-content">${extra.map(x=>`<p>${e(x)}</p>`).join('')}${hints.length?`<ul>${hints.map(x=>`<li>${e(x)}</li>`).join('')}</ul>`:''}</div></details>`;
}
function renderL1Perspective(){
 const comparisonReady=state.completed.l1.compare||isSkipped('l1-compare');
 if(!comparisonReady)return shell(`${taskHead('ACTIVITY 4 · ASSIGNED PERSPECTIVE','Assigned perspective','Finish the comparison first.')}<section class="empty-state"><img src="${a(characterPng('compass'))}" alt="Compass guide"><h2>Finish the comparison first</h2><p>Your teacher can also skip that task.</p></section>${nav('l1-compare',null,'')}`,{energy:'low'});
 const assigned=state.l1.assigned,n=state.l1.notes,idx=Math.max(0,Math.min(Number(state.l1.perspectiveIndex)||0,PERSPECTIVE_STEPS.length-1)),q=PERSPECTIVE_STEPS[idx],passage=P.reading.passages[assigned],value=clean(n[q.key]);
 const selector=!assigned||ui.assignmentUnlocked?`<div><label for="assignedPerspective"><strong>${assigned?'Teacher unlocked perspective':'My assigned perspective'}</strong></label><select id="assignedPerspective" data-assigned><option value="">Choose the person your teacher assigned</option>${Object.keys(P.assignment.descriptions).map(name=>`<option value="${a(name)}" ${assigned===name?'selected':''}>${e(P.assignment.descriptions[name].role)}</option>`).join('')}</select>${assigned?'<p class="microcopy">Changing the person clears their saved answers and speech.</p>':''}</div>`:`<div class="locked-assignment"><span class="lock-badge">🔒 Assigned perspective locked</span><strong>${e(P.assignment.descriptions[assigned]?.role||assigned)}</strong><small>Only a teacher can change this assignment.</small></div>`;
 const q5Carry=q.key==='example'?`<aside class="carry-forward-card"><p class="eyebrow">YOUR QUESTION 3 ANSWER</p><p>${e(n.reason1||'You have not written Question 3 yet.')}</p><p class="notice info"><strong>Use that idea now.</strong> Find a matching phrase in the reading. Copy it into your answer with quotation marks.</p></aside>`:'';
 return shell(`${taskHead('ACTIVITY 4 · ASSIGNED PERSPECTIVE','Understand your assigned perspective','Answer each question using the reading beside you.') }<section class="role-selector">${selector}<div>${assigned&&!ui.assignmentUnlocked?'<button class="button quiet small" type="button" data-action="unlock-assigned">Teacher: change perspective</button>':''}${assigned?`<div class="role-summary"><strong>${e(P.assignment.descriptions[assigned].role)}</strong><span>${e(P.assignment.descriptions[assigned].description)}</span></div>`:''}</div></section>${assigned?`<div class="analysis-layout"><article class="reading-panel sticky-ref persistent-reference sectioned-reference"><div class="reference-window-title"><span>REFERENCE</span><strong>Assigned perspective source</strong></div><section class="reference-section reference-identity"><div class="reference-section-label">WHO IS SPEAKING?</div><div class="speaker-reference-head">${speakerPortrait(passage.name,{compact:false})}<h2>${e(passage.heading)}</h2></div></section><section class="reference-section reference-reading"><div class="reference-section-label">ORIGINAL READING</div><p class="source-text compact-source">${e(passage.text)}</p></section><section class="reference-section reference-source-note"><div class="reference-section-label">SOURCE NOTE</div><p class="source-status">${e(speakerVisualNote(passage.name))}</p></section></article><section class="task-card sequential-assessment">${stepBar(idx,PERSPECTIVE_STEPS.length)}<article class="question-card single-question"><p class="eyebrow">${e(q.label)}</p><h2>${e(q.question)}</h2>${perspectiveQuestionHelp(q)}${q5Carry}<label class="response-field"><span>Your answer</span><textarea data-l1-note="${a(q.key)}" rows="5" placeholder="${a(q.placeholder||'Write one source-based answer…')}">${e(n[q.key])}</textarea></label></article><div class="sequential-actions"><button class="button quiet" type="button" data-action="perspective-prev" ${idx===0?'disabled':''}>← Previous</button><span class="check-zone">Saved</span><button class="button primary" type="button" data-action="perspective-next" ${value?'':'disabled'}>${idx===PERSPECTIVE_STEPS.length-1?'Finish assigned voice':'Next question →'}</button></div></section></div>`:`<section class="empty-state"><img src="${a(characterPng('compass'))}" alt="Compass guide"><h2>Choose the perspective your teacher assigned</h2><p>Once selected, only the teacher can change it.</p></section>`}${nav('l1-compare',null,'')}`,{energy:'low'})
}
function syncL1Speech(sp=state.l1.optionalSpeech){
 if(!sp.appeal||!P.appeals[sp.appeal])return '';
 sp.transitionsByAppeal=sp.transitionsByAppeal||{};
 sp.finalByAppeal=sp.finalByAppeal||{};
 const parts=sp.drafts[sp.appeal]||[],bridges=sp.transitionsByAppeal[sp.appeal]||[];
 sp.final=parts.map((part,i)=>[clean(part),i<parts.length-1?clean(bridges[i]):''].filter(Boolean).join(' ')).filter(Boolean).join('\n\n');
 sp.finalByAppeal[sp.appeal]=sp.final;
 return sp.final;
}
function rebuildSpeech(i){const sp=state.l2.speeches[i];return syncL2Speech(sp)}
function speechContext(scope){
 const l1=scope==='l1',sp=l1?state.l1.optionalSpeech:state.l2.speeches[0];
 const aData=l1?P.appeals[sp.appeal]:M.appeals[sp.appeal];
 const parts=l1?(aData?.sections||[]):(aData?.parts||[]);
 const title=l1?'Perspective speech: school phone restrictions':'Country speech: Security Council response';
 return {scope,l1,sp,aData,parts,title,back:l1?'l1-defence':'l2-speech1',flow:l1?'l1-flow':'l2-flow',review:l1?'l1-review':'l2-review',complete:l1?'l1-complete':'l2-complete'};
}
function speechDraftReady(scope){return scope==='l1'?l1SpeechDraftReady():speechComplete(state.l2.speeches[0])}
function speechProofKey(ctx,item){return `${ctx.sp.appeal}:${item.key}`}
function speechProofCount(scope){const ctx=speechContext(scope);return REVIEW.items(scope,ctx.sp.appeal).filter(item=>!!ctx.sp.reviewProof?.[speechProofKey(ctx,item)]).length}
function speechHasSubstantiveRevision(scope){
 const {sp}=speechContext(scope),before=sp.originalDraftByAppeal?.[sp.appeal]||'';
 return !!before&&REVIEW.different(before,sp.final);
}
function speechReviewComplete(scope){
 const ctx=speechContext(scope),{sp}=ctx;
 return !!(sp.reviewFinished&&speechDraftReady(scope)&&speechHasSubstantiveRevision(scope)&&speechProofCount(scope)===REVIEW.items(scope,ctx.sp.appeal).length);
}
function captureSpeechFirstDraft(scope){
 const {sp}=speechContext(scope);
 if(!sp.appeal||!speechDraftReady(scope))return;
 sp.originalDraftByAppeal=sp.originalDraftByAppeal||{};
 if(!clean(sp.originalDraftByAppeal[sp.appeal]))sp.originalDraftByAppeal[sp.appeal]=sp.final;
}
function speechPartsForReview(ctx){
 const out=[];
 if(!ctx.l1)out.push({kind:'action',index:-1,label:'My Security Council action',text:ctx.sp.actionPlan||''});
 ctx.parts.forEach((part,i)=>out.push({kind:'part',index:i,label:`${part.letter||i+1} - ${part.name||part.instruction||'Speech section'}`,text:ctx.sp.drafts[ctx.sp.appeal]?.[i]||''}));
 (ctx.sp.transitionsByAppeal?.[ctx.sp.appeal]||[]).forEach((text,i)=>{if(clean(text))out.push({kind:'bridge',index:i,label:`Link between parts ${i+1} and ${i+2}`,text})});
 return out;
}
function speechSectionText(ctx,kind,index){
 if(kind==='action'&&!ctx.l1)return ctx.sp.actionPlan||'';
 if(kind==='bridge')return ctx.sp.transitionsByAppeal?.[ctx.sp.appeal]?.[index]||'';
 if(kind==='part')return ctx.sp.drafts?.[ctx.sp.appeal]?.[index]||'';
 return '';
}
function writeSpeechSection(ctx,kind,index,value){
 if(kind==='action'&&!ctx.l1)ctx.sp.actionPlan=value;
 else if(kind==='bridge'){
  ctx.sp.transitionsByAppeal=ctx.sp.transitionsByAppeal||{};
  const arr=ctx.sp.transitionsByAppeal[ctx.sp.appeal]=ctx.sp.transitionsByAppeal[ctx.sp.appeal]||[];
  arr[index]=value;
 }else if(kind==='part'&&index>=0&&index<4)ctx.sp.drafts[ctx.sp.appeal][index]=value;
 else return false;
 if(ctx.l1)syncL1Speech(ctx.sp);else syncL2Speech(ctx.sp);
 ctx.sp.reviewFinished=false;
 if(ctx.l1)state.completed.l1.defence=false;else state.completed.l2.speech1=false;
 return true;
}
function speechFlowPieces(ctx){
 const chunks=speechPartsForReview(ctx).filter(x=>x.kind!=='bridge');
 const pairs=[];
 for(let i=0;i<chunks.length-1;i++)pairs.push({first:chunks[i],second:chunks[i+1],bridgeIndex:i});
 return pairs;
}
function speechJourneyMarkup(ctx,route){
 const {sp}=ctx,items=REVIEW.items(ctx.scope,ctx.sp.appeal),sections=ctx.l1?4:5,connections=sections-1;
 const writing=sp.appeal?(sp.drafts[sp.appeal]||[]).filter(hasTwoFullSentences).length+(!ctx.l1&&hasTwoFullSentences(sp.actionPlan)?1:0):0;
 const flow=Math.min(connections,Number(sp.flowStepsSeen)||0),review=speechProofCount(ctx.scope),total=sections+connections+items.length,done=Math.min(total,writing+flow+review);
 const stages=[['Draft',writing,sections],['Connect',flow,connections],['Review',review,items.length]];
 return `<section class="l2-journey speech-review-journey" aria-label="Speech writing stages"><div class="l2-journey-header"><div><p class="eyebrow">YOUR SPEECH - THREE STAGES</p><h2>Speech-making progress</h2><p>Draft, check the connections, then find evidence in your own writing.</p></div><strong class="l2-journey-total">${done} of ${total} steps</strong></div><div class="l2-journey-track" role="progressbar" aria-label="Speech preparation steps completed" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}">${stages.map(([name,n,max],i)=>`<div class="l2-journey-segment ${route===(i===0?ctx.back:i===1?ctx.flow:ctx.review)?'current':''}" style="--stage-flex:${max}"><span class="l2-journey-fill" style="width:${Math.round((n/max)*100)}%"></span></div>`).join('')}</div><ol class="l2-journey-legend">${stages.map(([name,n,max],i)=>`<li class="${route===(i===0?ctx.back:i===1?ctx.flow:ctx.review)?'current':''}"><span class="l2-journey-order">${i+1}</span><span><strong>${name}</strong><small>${n} of ${max} steps</small></span></li>`).join('')}</ol></section>`;
}
function speechAssignmentBanner(scope){
 if(scope==='l1'){
  const person=state.l1.assigned||'your assigned person';
  const stance=P.comprehension.key.stance[person];
  const side=stance==='supports'?'Argue FOR keeping the ban.':stance==='opposes'?'Argue AGAINST keeping the ban.':'Use your assigned person’s position.';
  return `<section class="speech-assignment" aria-label="Lesson 1 speech question"><p class="speech-assignment-eyebrow">LESSON 1 · YOUR SPEECH QUESTION</p><h2>Should we keep the phone ban?</h2><p class="speech-assignment-context"><strong>Speak as ${e(person)}.</strong> ${e(side)} Support that viewpoint with reasons and evidence from the reading.</p></section>`;
 }
 const co=currentCountry()?.name||'your assigned country';
 return `<section class="speech-assignment" aria-label="Lesson 2 speech question"><p class="speech-assignment-eyebrow">LESSON 2 · YOUR SPEECH QUESTION</p><h2>What should the UNSC do about Iran's attacks on the Gulf states?</h2><p class="speech-assignment-context"><strong>Represent ${e(co)}.</strong> Propose an action for the Council and persuade other delegates to support it using your country’s position and evidence.</p></section>`;
}
function renderL1Defence(){
 const ctx=speechContext('l1'),{sp,aData,parts}=ctx,assigned=state.l1.assigned,ready=l1SpeechDraftReady();
 const choice=`<section class="appeal-chooser"><h2>Choose how you will persuade your audience</h2>${Object.values(P.appeals).map(x=>`<button type="button" class="appeal-card ${sp.appeal===x.name?'selected':''}" data-l1-appeal="${a(x.name)}"><strong>${e(x.name)}</strong><span>${e(x.acronym)}</span><small>${e(x.definition)}</small></button>`).join('')}</section>`;
 const partsMarkup=aData?`<div class="speech-workspace"><section class="task-card quiet"><p class="target-banner"><strong>Drafting:</strong> Write at least two full sentences in each ${e(aData.acronym)} part. You will revise these words in the next two stages.</p>${parts.map((part,i)=>`<article class="acronym-part"><div class="part-title"><span>${e(part.letter)}</span><div><h3>${e(part.instruction)}</h3><p>${e(part.question)}</p></div></div><textarea data-l1-speech-part="${i}" rows="5" aria-label="${e(aData.acronym)} ${e(part.letter)} response" placeholder="Write at least 2 full sentences...">${e(sp.drafts[sp.appeal][i])}</textarea>${speechSentenceStatus(sp.drafts[sp.appeal][i])}${starterMarkup(part,{l1:true,partIndex:i})}</article>`).join('')}<label class="final-speech"><strong>My complete speech - live preview</strong><span>This copy is built from the four boxes above. You will revise each part in the next stages.</span><span class="word-count" id="l1SpeechWordCount">${wordCount(sp.final)} words</span><textarea data-l1-speech-final rows="11" readonly>${e(sp.final)}</textarea></label>${clean(sp.previousStandaloneDrafts?.[sp.appeal])?`<details><summary>Earlier independently edited speech (saved copy)</summary><textarea rows="8" readonly>${e(sp.previousStandaloneDrafts[sp.appeal])}</textarea></details>`:''}</section>${assigned?`<aside class="reference-rail speech-source-rail sectioned-reference persistent-reference"><div class="speech-source-head"><div class="reference-window-title"><span>REFERENCE</span><strong>${e(assigned)} - source and saved ideas</strong></div><p class="microcopy">Use the original perspective reading and your notes while drafting.</p></div><div class="speech-source-scroll"><section class="reference-section reference-reading"><div class="reference-section-label">ORIGINAL READING</div><p class="source-text compact-source">${e(P.reading.passages[assigned]?.text||'')}</p></section><section class="reference-section reference-ideas"><div class="reference-section-label">YOUR SAVED IDEAS</div>${[['Opening',state.l1.notes.claim],['Main issue',state.l1.notes.reason1],['Supporting quotation',state.l1.notes.example],['Other view',state.l1.notes.opposition],['Response',state.l1.notes.rebuttal]].map(([title,text])=>`<p><strong>${e(title)}:</strong> ${e(text||'Not written yet')}</p>`).join('')}</section></div></aside>`:''}</div>`:'';
 return shell(`${taskHead('ACTIVITY 5 - SPEECH WRITING','Draft your perspective speech','Write your first draft about school phone rules. You will check your own sentences afterwards.')}${speechAssignmentBanner('l1')}${speechJourneyMarkup(ctx,'l1-defence')}${choice}${partsMarkup}${nav('l1-perspective','l1-flow','Check how my speech flows',!ready,!ready?'Finish two sentences in each of the four sections before continuing.':'')}`,{energy:'low'});
}
function renderL1Complete(){const ready=['video','reading','compare','perspective','defence'].every(k=>state.completed.l1[k]||isSkipped(`l1-${k}`)),finished=!!state.completed.l1.complete,emailed=!!state.l1.teacherEmailConfirmed;return shell(`${hero({eyebrow:'LESSON 1 HAND-FORWARD',title:'You can now analyse a perspective.',lead:'Next: use these skills to write a country speech.',character:'compass',bubble:'Same thinking. New speaker.'})}<section class="transfer-board"><div><strong>Person</strong><span>→</span><strong>Country</strong></div><div><span>Supporting quotation</span><b>→</b><span>Country evidence</span></div><div><span>Persuasive speech draft</span><b>→</b><span>Model UN speech draft</span></div></section>${!finished?`<section class="completion-panel"><div><h2>Hand-forward evidence</h2><p>Finish to download your Lesson 1 worksheet PDF.</p></div><button class="button primary" data-action="finish-l1" ${ready?'':'disabled'}>Complete Lesson 1 & download worksheet PDF ↓</button></section>`:`<section class="lesson-submit-panel"><div class="submit-step"><span>1</span><div><h2>Save your Lesson 1 worksheet</h2><p>Download another copy if needed.</p><button class="button secondary" type="button" data-action="download-lesson-pdf" data-lesson="1">Download Lesson 1 worksheet PDF again ↓</button></div></div><div class="submit-step"><span>2</span><div><h2>Email the PDF to your teacher</h2><p>Email the downloaded PDF to your teacher.</p><label class="email-confirm"><input type="checkbox" data-l1-email-confirmed ${emailed?'checked':''}><span>I have emailed my Lesson 1 worksheet PDF to my teacher.</span></label></div></div><div class="submit-step"><span>3</span><div><h2>Continue to Lesson 2</h2><p>${LESSONS_OPEN_FROM_START?'Lesson 2 is available now. You can continue whenever you are ready.':emailed?'Your hand-forward is confirmed. Lesson 2 is now unlocked.':'Confirm the email step above to unlock Lesson 2.'}</p><button class="button primary" type="button" data-action="continue-after-l1-submission" ${!LESSONS_OPEN_FROM_START&&!emailed?'disabled':''}>Continue to Lesson 2 →</button></div></div></section>`}${nav('l1-review',null,'')}`,{energy:'high'})}
function renderL2Intro(){return shell(`${hero({eyebrow:'LESSON 2 · APPLY',title:'From crisis to country speech',lead:'Investigate the crisis, then argue for action as a country delegate.',character:'compass'})}${lessonGoals(LESSON_GOALS.l2.goals,LESSON_GOALS.l2.outcomes)}${teacherNoteMarkup(teacherSettings().l2VideoNote,'Before you continue')}<section class="transfer-board compact"><div><strong>1</strong><span>Video check</span></div><div><strong>2</strong><span>Security Council learning</span></div><div><strong>3</strong><span>Get my country</span></div><div><strong>4</strong><span>Learn my country</span></div><div><strong>5</strong><span>Draft my country speech</span></div></section>${nav('home','l2-issue','Start Activity 1')}`.replace('data-route="l2-issue"','data-route="l2-issue" data-mark="l2:intro"'),{energy:'high'})}

function renderL2Issue(){const o=M.orientation,qz=state.l2.issueQuiz;
 // A student using an earlier version may have completed only the five-question video check.
 // Keep every earlier response and ask only the newly missing items before showing results.
 if(qz.submitted&&L2_ISSUE_QUIZ.some(q=>!qz.answers?.[q.id])){
  qz.submitted=false;qz.phase='answer';qz.index=Math.max(0,L2_ISSUE_QUIZ.findIndex(q=>!qz.answers?.[q.id]));
  qz.score=0;qz.wrongIds=[];state.completed.l2.issue=false;saveNow();
 }
 const phase=qz.phase||'answer';
 const videoQs=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT),councilQs=L2_ISSUE_QUIZ.slice(L2_VIDEO_COUNT);
 const stageStrip=active=>`<div class="lesson2-stage-strip" aria-label="Lesson 2 check sections"><div class="lesson2-stage ${active==='video'?'active':active==='done'?'complete':''}"><span>PART 1</span><strong>Video multiple-choice</strong><small>Questions 1-${L2_VIDEO_COUNT}</small></div><div class="stage-arrow">→</div><div class="lesson2-stage ${active==='council'?'active':active==='done'?'complete':''}"><span>PART 2</span><strong>Security Council learning</strong><small>Questions ${L2_VIDEO_COUNT+1}-${L2_ISSUE_QUIZ.length}</small></div></div>`;
 const councilReference=`<aside class="reference-rail source-reference sectioned-reference persistent-reference issue-council-reference"><div class="reference-window-title"><span>UNITED NATIONS READING</span><strong>Security Council mandate and powers</strong></div>${securityCouncilReadingSections()}</aside>`;
 const resultGroup=(qs,label,detail,start)=>{const score=qs.filter(q=>qz.checks?.[q.id]?.ok).length;return `<section class="task-card assessment-section"><div class="assessment-section-head"><div><p class="eyebrow">${e(label)}</p><h2>${e(detail)}</h2></div><div class="section-score"><strong>${score} / ${qs.length}</strong><span>first attempt</span></div></div><div class="result-list">${qs.map((q,i)=>{const c=qz.checks?.[q.id],ans=q.options?.[c?.answer]||'No answer';return `<article class="result-row ${c?.ok?'correct':'incorrect'}"><span class="result-icon">${c?.ok?'✓':'×'}</span><div><strong>Question ${start+i}: ${e(q.question)}</strong><p>Your answer: ${e(ans)}</p><small>${e(l2QuizRationale(q,!!c?.ok))}</small></div></article>`}).join('')}</div></section>`};
 if(phase==='video-results'){
  const wrong=videoQs.filter(q=>!qz.checks?.[q.id]?.ok),remaining=wrong.filter(q=>!qz.correctionChecks?.[q.id]?.ok);
  const score=videoQs.filter(q=>qz.checks?.[q.id]?.ok).length;
  return shell(`${taskHead('ACTIVITY 1 · VIDEO CHECK','Your video answers','Review your first-attempt score and correct any missed questions.')} ${stageStrip('video')}<section class="task-card assessment-summary"><div class="score-card"><span>VIDEO FIRST-ATTEMPT SCORE</span><strong>${score} / ${videoQs.length}</strong><small>Corrections do not change this score.</small></div><div class="result-list">${videoQs.map((q,i)=>{const c=qz.checks?.[q.id],ans=q.options?.[c?.answer]||'No answer';return `<article class="result-row ${c?.ok?'correct':'incorrect'}"><span class="result-icon" aria-hidden="true">${c?.ok?'✓':'×'}</span><div><strong>Question ${i+1}: ${e(q.question)}</strong><p>Your answer: ${e(ans)}</p><small>${e(l2QuizRationale(q,!!c?.ok))}</small></div></article>`}).join('')}</div><div class="correction-callout ${remaining.length?'':'complete'}"><div><strong>${remaining.length?`${remaining.length} correction${remaining.length===1?'':'s'} to do`:'Video check complete'}</strong><p>${remaining.length?'Try the video questions you missed before continuing.':'You can now continue to the Security Council reading.'}</p></div><button class="button primary" type="button" data-action="${remaining.length?'start-l2-video-redo':'l2-video-continue'}">${remaining.length?'Correct missed video answers →':'Continue to mission →'}</button></div></section>${nav('l2-intro',null,'')}`,{energy:'medium'});
 }
 if(phase==='video-redo'){
  const ids=videoQs.filter(q=>!qz.checks?.[q.id]?.ok).map(q=>q.id),index=Math.max(0,Math.min(Number(qz.videoRedoIndex)||0,Math.max(0,ids.length-1))),q=videoQs.find(q=>q.id===ids[index])||videoQs[0],answer=qz.corrections?.[q.id]||'',check=qz.correctionChecks?.[q.id],fresh=check&&check.answer===answer;
  return shell(`${taskHead('ACTIVITY 1 · VIDEO CORRECTIONS','Try the video question again','Choose a new answer, check it, then continue.')} ${stageStrip('video')}<section class="task-card sequential-assessment">${stepBar(index,ids.length,'Correction')}<fieldset class="question-card single-question"><legend><span>Correction ${index+1} of ${ids.length}</span>${e(q.question)}</legend><div class="choice-list">${l2ChoiceMarkup(q,answer,{correction:true,check:fresh?check:null})}</div>${fresh?`<div class="answer-verdict ${check.ok?'pass':'fail'}" role="status"><strong>${check.ok?'Corrected':'Try again'}</strong><p>${e(l2QuizRationale(q,check.ok))}</p></div>`:''}</fieldset><div class="sequential-actions"><button class="button quiet" type="button" data-action="l2-video-redo-prev" ${index===0?'disabled':''}>← Previous correction</button><button class="button secondary" type="button" data-action="check-l2-video-redo" ${answer?'':'disabled'}>Check correction</button><button class="button primary" type="button" data-action="l2-video-redo-next" ${fresh&&check.ok?'':'disabled'}>${index===ids.length-1?'Return to video results':'Next correction →'}</button></div></section>${nav('l2-intro',null,'')}`,{energy:'medium'});
 }
 if(phase==='mission')return shell(`${stageStrip('video')}<section class="l2-mission-slide" aria-labelledby="l2MissionTitle"><div class="l2-mission-kicker">FROM THE NEWS REPORT TO YOUR SPEECH</div><div class="l2-mission-art" aria-hidden="true"><span>1</span><b>Watch and understand</b><i>→</i><span>2</span><b>Represent a country</b><i>→</i><span>3</span><b>Argue for an action</b></div><h1 id="l2MissionTitle">Today you are preparing a country speech.</h1><p>You will give a short speech <strong>as a delegate of your assigned country</strong> about Iran’s attacks on civilians.</p><p>Argue for <strong>an action the UN Security Council should take</strong> that matches your country’s position.</p><div class="l2-mission-buttons"><button class="button quiet" type="button" data-action="l2-mission-back">← Review video results</button><button class="button primary large" type="button" data-action="l2-mission-next">Continue to the UN reading →</button></div></section>`,{energy:'high'});
 if(phase==='results'){const wrong=qz.wrongIds||[],corrected=wrong.filter(id=>qz.correctionChecks?.[id]?.ok).length,remaining=wrong.length-corrected;return shell(`${taskHead('LESSON 2 · RESULTS','Two separate checks','Check each score below.')} ${stageStrip('done')}${resultGroup(videoQs,'ACTIVITY 1 · VIDEO MULTIPLE-CHOICE','What is happening in the Gulf?',1)}${resultGroup(councilQs,'ACTIVITY 2 · SECURITY COUNCIL LEARNING','What can the Security Council do?',L2_VIDEO_COUNT+1)}${wrong.length?`<div class="correction-callout ${remaining?'':'complete'}"><div><strong>${remaining?`${remaining} correction${remaining===1?'':'s'} still to do`:'Corrections complete'}</strong><p>${remaining?'Retry missed questions.':'Both sections are complete.'}</p></div>${remaining?'<button class="button primary" type="button" data-action="start-l2-quiz-redo">Redo missed questions →</button>':'<button class="button primary" type="button" data-action="finish-l2-issue-review">Get my country →</button>'}</div>`:`<div class="correction-callout complete"><div><strong>Full marks in both sections</strong></div><button class="button primary" type="button" data-action="finish-l2-issue-review">Get my country →</button></div>`}${nav('l2-intro',null,'')}`,{energy:'medium'})}
 if(phase==='redo'){const ids=qz.wrongIds||[],idx=Math.max(0,Math.min(Number(qz.redoIndex)||0,Math.max(0,ids.length-1))),id=ids[idx],q=L2_ISSUE_QUIZ.find(x=>x.id===id)||L2_ISSUE_QUIZ[0],answer=qz.corrections?.[q.id]||'',check=qz.correctionChecks?.[q.id],fresh=check&&check.answer===answer,isVideo=videoQs.some(x=>x.id===q.id),task=`<section class="task-card sequential-assessment">${stepBar(idx,ids.length,'Correction')}<div class="question-section-pill">${isVideo?'ACTIVITY 1 · VIDEO MULTIPLE-CHOICE':'ACTIVITY 2 · SECURITY COUNCIL LEARNING'}</div><fieldset class="question-card single-question"><legend><span>Correction ${idx+1} of ${ids.length}</span>${e(q.question)}</legend><div class="choice-list">${l2ChoiceMarkup(q,answer,{correction:true,check:fresh?check:null})}</div>${fresh?`<div class="answer-verdict ${check.ok?'pass':'fail'}"><span class="verdict-icon">${check.ok?'✓':'×'}</span><div><strong>${check.ok?'Corrected':'Try again'}</strong><p>${e(l2QuizRationale(q,check.ok))}</p></div></div>`:''}</fieldset><div class="sequential-actions"><button class="button quiet" type="button" data-action="l2-quiz-redo-prev" ${idx===0?'disabled':''}>← Previous</button><button class="button secondary" type="button" data-action="check-l2-quiz-redo" ${answer?'':'disabled'}>Check correction</button><button class="button primary" type="button" data-action="l2-quiz-redo-next" ${fresh&&check.ok?'':'disabled'}>${idx===ids.length-1?'Return to results':'Next →'}</button></div></section>`;return shell(`${taskHead(isVideo?'PART 1 · VIDEO CORRECTION':'PART 2 · UNSC CORRECTION',isVideo?'Correct the video check':'Correct the Security Council check',isVideo?'Use what you heard in the report.':'Use the UN reading to check your answer.')} ${stageStrip(isVideo?'video':'council')}${isVideo?task:`<div class="analysis-layout">${councilReference}${task}</div>`}${nav('l2-intro',null,'')}`,{energy:'medium'})}
 if((Number(qz.index)||0)<L2_VIDEO_COUNT){
  const answered=videoQs.filter(q=>qz.answers?.[q.id]).length;
  const items=videoQs.map((q,i)=>videoFollowQuestionMarkup(q,i+1,l2ChoiceMarkup(q,qz.answers?.[q.id]||''))).join('');
  return shell(`${taskHead('ACTIVITY 1 OF 5 · VIDEO CHECK','Video follow-along','Watch the report. Read each short question and choose the answer you hear. Check all eight answers together at the bottom.')} ${stageStrip('video')}<section class="task-card video-follow-page"><div class="video-follow-intro"><strong>Listen and choose</strong><p>The questions follow the news report. You can change any answer before checking.</p></div><div class="video-follow-section">${items}</div><div class="video-follow-submit">${videoFollowProgress(answered,videoQs.length)}<button class="button primary" type="button" data-action="l2-video-submit-all" data-video-submit ${answered===videoQs.length?'':'disabled'}>Check My Answers →</button></div></section>${nav('l2-intro',null,'')}`,{energy:'medium'});
 }
 const idx=Math.max(0,Math.min(Number(qz.index)||0,L2_ISSUE_QUIZ.length-1)),q=L2_ISSUE_QUIZ[idx],answer=qz.answers?.[q.id]||'',videoPart=idx<L2_VIDEO_COUNT,stageQs=videoPart?videoQs:councilQs,stageIndex=videoPart?idx:idx-L2_VIDEO_COUNT,stageAnswered=stageQs.filter(x=>qz.answers?.[x.id]).length;const question=`<section class="task-card medium-energy sequential-assessment ${videoPart?'video-quick-quiz':''}"><div class="question-section-pill"><strong>${videoPart?'ACTIVITY 1 · VIDEO MULTIPLE-CHOICE':'ACTIVITY 2 · SECURITY COUNCIL LEARNING'}</strong></div>${stepBar(stageIndex,stageQs.length,videoPart?'Video question':'UNSC question')}<fieldset class="question-card single-question"><legend><span>Question ${stageIndex+1} of ${stageQs.length} in this section</span>${e(q.question)}</legend><div class="choice-list">${l2ChoiceMarkup(q,answer)}</div></fieldset><div class="sequential-actions"><button class="button quiet" type="button" data-action="l2-quiz-prev" ${idx===L2_VIDEO_COUNT?'disabled':''}>← Previous</button><div class="check-zone"><span>${stageAnswered} of ${stageQs.length} answered in this section</span></div><button class="button primary" type="button" data-action="l2-quiz-next" ${answer?'':'disabled'}>${idx===L2_VIDEO_COUNT-1?'Continue to Security Council learning →':idx===L2_ISSUE_QUIZ.length-1?'Check both sections →':'Next question →'}</button></div></section>`;const videoIntro=`<p class="video-quick-hint">Choose the answer you hear in the report.</p>`;return shell(`${taskHead(videoPart?'ACTIVITY 1 OF 5 · VIDEO CHECK':'ACTIVITY 2 OF 5 · SECURITY COUNCIL LEARNING',videoPart?'Video multiple-choice check':'Learn what the Security Council can do',videoPart?'Watch the report and choose your answers.':'Use the UN reading beside the questions.')} ${stageStrip(videoPart?'video':'council')}${videoPart?`${videoIntro}${question}`:`<div class="analysis-layout">${councilReference}${question}</div>`}${nav('l2-intro',null,'')}`,{energy:'medium'})}
function renderL2Country(){const selected=state.l2.country;return shell(`${hero({eyebrow:'ACTIVITY 3 OF 5 · ASSIGNED DELEGATION',title:'Which country are you representing?',lead:'Choose the country your teacher assigned.',character:'compass'})}<section class="country-grid">${Object.entries(M.countries).map(([id,co])=>`<button type="button" class="country-card ${selected===id?'selected':''}" data-country="${a(id)}"><img src="assets/flags/${a(id)}.svg" alt="Flag of ${e(co.name)}"><span><strong>${e(co.name)}</strong><small>${e(co.status)}</small></span>${selected===id?'<b>Selected</b>':''}</button>`).join('')}</section>${selected?`<section class="selection-confirm"><strong>${e(M.countries[selected].name)} selected.</strong><span>You will represent this country in your speech.</span></section>`:''}${nav('l2-issue','l2-analysis','Open my country statement',!selected,!selected?'Choose the country your teacher assigned.':'')}`,{energy:'high'})}
const ACTIVITY4_READING_VERSION='official-speech-v2-position-summary';
function activity4CleanReadingHTML(co){
 const country=M.activity4Readings?.countries?.[state.l2.country]||{},extracts=Array.isArray(country.extracts)?country.extracts:[],summary=country.positionSummary||{};
 const sourceLabel=country.speaker||co.name,referenceLead=state.l2.country==='dr-congo'?sourceLabel:`Statement by ${sourceLabel}`;
 const summaryHTML=summary.attitude?`<details class="reference-section activity4-position-summary"><summary class="activity4-hint-toggle"><span class="activity4-hint-icon" aria-hidden="true">?</span><span><strong>Put simply: help understanding this position</strong><small>Optional hint · click to open</small></span><span class="activity4-hint-chevron" aria-hidden="true">⌄</span></summary><div class="activity4-hint-body"><p><strong>Overall view:</strong> ${e(summary.attitude)}</p><p><strong>May support:</strong> ${e(summary.support||'')}</p><p><strong>May be less likely to support:</strong> ${e(summary.avoid||'')}</p><small>Use the original statement as your evidence.</small></div></details>`:'';
 return `<span data-reading-version="${ACTIVITY4_READING_VERSION}" hidden></span><section class="reference-section reference-reading activity4-official-statement"><div class="reference-section-label">STATEMENT EXTRACTS</div><h3>${e(co.name)}</h3>${extracts.map((x,i)=>{const pages=String(x.pages||'').trim(),pageWord=pages.includes('–')||pages.includes('-')?'pp.':'p.';return `<div class="activity4-extract"><blockquote class="source-text activity4-speech-extract activity4-article-paragraph">“${e(x.text||'')}”</blockquote><p class="activity4-source-reference"><strong>Reference:</strong> ${e(referenceLead)}, UN Security Council meeting record S/PV.10119, ${pageWord} ${e(pages)}.</p></div>`}).join('')}</section>${summaryHTML}`;
}
function l2HumanSourceReading(co){
 const raw=state.l2.sourceHighlights?.[state.l2.country],saved=typeof raw==='string'&&raw.includes(`data-reading-version="${ACTIVITY4_READING_VERSION}"`)?raw:'';
 const cleanMarkup=activity4CleanReadingHTML(co),newHint=cleanMarkup.match(/<details class="reference-section activity4-position-summary">[\s\S]*?<\/details>/)?.[0]||'';
 const migrated=saved&&!saved.includes('activity4-hint-toggle')&&newHint?saved.replace(/<section class="reference-section activity4-position-summary">[\s\S]*?<\/section>/,newHint):saved;
 return `<div class="activity4-reading-tools"><div class="activity4-reading-tool-copy"><strong>Find useful evidence.</strong><span>Select text to highlight it or look up a word with Dixie.</span></div><div class="activity4-tool-buttons"><button class="button quiet small" type="button" data-action="highlight-activity4-source">Highlight selection</button><button class="button quiet small dixie-inline-button" type="button" data-action="open-dixie-selection">Dixie Nary: define word</button><button class="button quiet small" type="button" data-action="clear-activity4-highlights">Clear highlights</button></div></div><div class="activity4-native-reading" data-activity4-reading>${migrated||cleanMarkup}</div>`;
}
function highlightActivity4Selection(){
 const reader=app.querySelector('[data-activity4-reading]'),sel=window.getSelection?.();
 if(!reader||!sel||sel.rangeCount===0||sel.isCollapsed){flash('Select a phrase in one speech extract first.');return}
 const range=sel.getRangeAt(0),start=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement,end=range.endContainer.nodeType===1?range.endContainer:range.endContainer.parentElement,startBlock=start?.closest?.('.activity4-article-paragraph'),endBlock=end?.closest?.('.activity4-article-paragraph');
 if(!startBlock||startBlock!==endBlock||!reader.contains(startBlock)){flash('Highlight one phrase or sentence inside a single speech extract at a time.');return}
 const mark=document.createElement('mark');mark.className='student-source-highlight';
 try{range.surroundContents(mark)}catch(_){flash('Try selecting a slightly smaller phrase.');return}
 sel.removeAllRanges();state.l2.sourceHighlights=state.l2.sourceHighlights||{};state.l2.sourceHighlights[state.l2.country]=reader.innerHTML;queueSave();flash('Speech highlight saved.');
}

function countryQuoteSlots(key,notes){
 const values=Array.isArray(notes.noteQuotes?.[key])&&notes.noteQuotes[key].length?notes.noteQuotes[key]:[''];
 const prompt=key==='councilAction'?'Choose words showing why your delegation would support that response. The statement may not name the exact UN measure.':'Choose words from the actual statement that support the answer you just wrote.';
 return `<div class="country-quote-area" role="group" aria-label="Quotations for ${a(key)}"><div class="country-quote-intro"><strong>Quote from your country brief</strong><small>Paste an exact quote from the statement. ${e(prompt)}</small></div>${values.map((value,i)=>`<label class="country-quote-input"><span>${i===0?'Paste your supporting quote':`Extra quote ${i+1} · optional`}</span><textarea rows="2" data-note-quote="${a(key)}" data-note-quote-index="${i}" placeholder="Copy a short quote from the country statement and paste here…">${e(value)}</textarea></label>${i>0?`<button class="country-quote-remove" type="button" data-action="remove-note-quote" data-note-key="${a(key)}" data-quote-index="${i}" aria-label="Remove extra quote ${i+1}">Remove extra quote</button>`:''}`).join('')}<button class="country-quote-add" type="button" data-action="add-note-quote" data-note-key="${a(key)}">+ ${values.length===1?'Add a second quote (optional)':'Add another quote (optional)'}</button></div>`;
}
function countryQuoteSummary(values){return (values||[]).map((v,i)=>clean(v)?`Quote ${i+1}: ${clean(v)}`:'').filter(Boolean).join('\n\n')}
function countryNotesReady(n){return ['bottomLine','priorities','councilAction'].every(key=>clean(n[key])&&(n.noteQuotes?.[key]||[]).some(clean))}
function countryNotePair(number,key,title,description,notes){
 return `<article class="activity4-question activity4-quote-pair"><span class="activity4-question-number">${number}</span><h3 class="activity4-question-copy">${e(title)}</h3>${description?`<p class="activity4-question-tip">${e(description)}</p>`:''}<label class="activity4-pair-answer"><span>Write in your own words</span><textarea data-country-note="${a(key)}" rows="3" placeholder="Write what your country's delegate would say…">${e(notes[key]||'')}</textarea></label>${countryQuoteSlots(key,notes)}</article>`;
}
function speechActionPlanMarkup(sp){const action=sp.actionPlan||sp.actionByAppeal?.[sp.appeal]||'';return `<section class="l2-speech-first-question task-card quiet"><div class="l2-speech-first-label"><span>1</span><div><p class="eyebrow">FIRST · DECIDE WHAT YOUR SPEECH WILL ARGUE</p><h2>What action will your delegation recommend?</h2></div></div><p>Write two sentences: what the Council should do and why your country supports it.</p><article class="acronym-part speech-action-part speech-action-first" style="--appeal:#206f76"><textarea data-speech-action="0" rows="5" placeholder="As the delegate of …, I call on the Security Council to …  Our delegation supports this because …">${e(action)}</textarea>${speechSentenceStatus(action)}<details class="sentence-starter-panel"><summary>Need a sentence starter?</summary><p class="starter-instruction">Speak as your country’s delegate.</p><div class="starter-buttons"><button class="starter-chip" type="button" data-starter-target="l2-action" data-starter-speech="0" data-starter-text="Our delegation calls on the Security Council to ...">Our delegation calls on the Security Council to ...</button><button class="starter-chip" type="button" data-starter-target="l2-action" data-starter-speech="0" data-starter-text="We support this action because ...">We support this action because ...</button></div></details></article></section>`}
function renderL2Analysis(){
 const co=currentCountry();if(!co)return renderL2Country();
 const n=state.l2.countryNotes,ready=countryNotesReady(n);
 const q1=countryNotePair(1,'bottomLine','What is your country’s main position on this crisis?','Describe its overall view of the conflict.',n);
 const q2=countryNotePair(2,'priorities','What does your country most want to protect or achieve?','Look for what matters most to your country.',n);
 const q3=countryNotePair(3,'councilAction','What Security Council action would your country support?','Choose a realistic action using the UN reading, then support it with a quote.',n);
 const extras=`<div class="activity4-extra-note"><label for="countryDisagreement"><strong>Extra note (optional)</strong><span>What action or outcome would your country want to avoid?</span></label><textarea id="countryDisagreement" data-country-note="disagreement" rows="3" placeholder="For example, what could make the conflict worse from your country's viewpoint?">${e(n.disagreement||'')}</textarea></div>`;
 return shell(`${taskHead('ACTIVITY 4 OF 6 · LEARN YOUR COUNTRY',`${co.name}: find the evidence you need`,'Answer three questions in your own words. Paste one exact quote under each answer.')}<div class="activity4-workspace"><article class="reading-panel country-brief activity4-country-reading persistent-reference sectioned-reference"><div class="reference-window-title"><span>DELEGATE FILE</span><strong>${e(co.name)} statement</strong></div><section class="reference-section reference-identity"><div class="country-heading"><img src="assets/flags/${a(state.l2.country)}.svg" alt="Flag of ${e(co.name)}"><div><div class="reference-section-label">YOUR DELEGATION</div><h2>${e(co.name)}</h2><p>${e(co.status)}</p></div></div></section>${l2HumanSourceReading(co)}</article><section class="task-card quiet form-stack country-notes activity4-question-panel"><div class="activity4-question-head"><p class="eyebrow">QUESTION → ANSWER → QUOTE</p><h2>Build your country notes</h2></div>${q1}${q2}${q3}${extras}</section>${activity4UNSCReference()}</div>${nav('l2-country','l2-speech1','Draft my country speech',!ready,!ready?'Write an answer and paste a supporting quote under each of the three questions.':'')}`,{energy:'low'});
}
// The flow check has its own screen: compare two answers, and add a link only if it improves the speaking flow.
function renderL2Flow(){return renderSpeechFlow('l2')}
function l2SpeechSourceRailMarkup(co,n){
 const saved=text=>e(text||'Not written yet');
 const q=(key)=>saved(countryQuoteSummary(n.noteQuotes?.[key]));
 return `<aside class="reference-rail speech-source-rail sectioned-reference persistent-reference" aria-label="Your saved country answers"><div class="speech-source-head"><div class="reference-window-title"><span>YOUR PREVIOUS ANSWERS</span><strong>${e(co?.name||'Country')} · reference</strong></div><p class="microcopy">Your saved answers and quotes.</p></div><div class="speech-source-scroll" tabindex="0" role="region" aria-label="Scrollable answers from previous country activities"><section class="reference-section reference-ideas"><div class="reference-section-label">1 · POSITION</div><p>${saved(n.bottomLine)}</p><p class="prewrap"><strong>Source quotation:</strong> ${q('bottomLine')}</p></section><section class="reference-section reference-ideas"><div class="reference-section-label">2 · PRIORITIES</div><p>${saved(n.priorities)}</p><p class="prewrap"><strong>Source quotation:</strong> ${q('priorities')}</p></section><section class="reference-section reference-actions"><div class="reference-section-label">3 · SECURITY COUNCIL ACTION</div><p>${saved(n.councilAction)}</p><p class="prewrap"><strong>Source quotation:</strong> ${q('councilAction')}</p>${clean(n.disagreement)?`<p><strong>What your country wants to avoid:</strong> ${e(n.disagreement)}</p>`:''}</section></div></aside>`;
}
function renderL2Speech(i=0){
 const sp=state.l2.speeches[0],appeal=sp.appeal,aData=M.appeals[appeal],co=currentCountry(),ready=speechComplete(sp),n=state.l2.countryNotes,fromL3=!!state.l3.returnAfterSpeech;
 const backToL3=fromL3?`<section class="l3-return-to-speech-banner"><div><p class="eyebrow">LESSON 3 · SPEAKING TURN</p><strong>Prepare your speech here first</strong><p>You chose <b>I am speaking</b>, but you do not have a finished speech yet. Complete this Lesson 2 writing section, then return to Lesson 3.</p></div></section>`:'';
 const chooseAppeal=`<section class="appeal-chooser modelun"><h2>2 · Choose how you will persuade the Council</h2>${Object.entries(M.appeals).map(([key,x])=>`<button type="button" class="appeal-card ${appeal===key?'selected':''}" data-l2-appeal="${a(key)}" data-speech="0" style="--appeal:${a(x.colour)}"><strong>${e(x.name)}</strong><span>${e(x.acronym)}</span><small>${e(x.definition)}</small></button>`).join('')}</section>`;
 const sections=aData?`<p class="target-banner"><strong>Speech requirement:</strong> Write at least two sentences in each ${e(aData.acronym)} part.</p>${aData.parts.map((part,j)=>`<article class="acronym-part" style="--appeal:${a(aData.colour)}"><div class="part-title"><span>${e(part.letter)}</span><div><h3>${e(part.name)}</h3><p>${e(part.instruction)}</p></div></div><p><strong>Guiding question:</strong> ${e(part.question)}</p><textarea data-speech-part="${j}" data-speech="0" data-appeal="${a(appeal)}" rows="5" placeholder="Write at least 2 full sentences…">${e(sp.drafts[appeal][j])}</textarea>${speechSentenceStatus(sp.drafts[appeal][j])}${starterMarkup(part,{speech:0,appeal,partIndex:j,modelUN:true})}</article>`).join('')}
 <div class="l2-flow-prep"><strong>Next: check your speech flow</strong></div>
 <label class="final-speech l2-speech-live-copy"><strong>My complete speech · live preview</strong><span>This preview updates when you edit the linked sections.</span><span class="word-count" id="l2SpeechWordCount-0">${wordCount(sp.final)} words</span><textarea data-speech-preview="0" rows="14" readonly aria-label="Live preview of your combined speech; edit the writing sections above to change it">${e(sp.final||rebuildSpeech(0))}</textarea></label>${preservedSpeechDraftMarkup(sp)}<p class="support-note">${e(aData.warning)}</p><p class="microcopy l2-delivery-note">${e(L2_SPEECH_DELIVERY_NOTE)}</p>`:`<div class="l2-choose-prompt"><strong>Start with your decision above.</strong><p>Choose ETHOS, PATHOS or LOGOS to write your four sections.</p></div>`;
 const nextNav=fromL3?`<nav class="workspace-nav" aria-label="Activity navigation"><button type="button" class="button quiet nav-back" data-action="navigate" data-route="l2-analysis">← Back</button><div class="nav-next">${!ready?'<span class="microcopy">Write two sentences in each part and two about the Council action.</span>':''}<button type="button" class="button primary nav-continue" data-action="l3-return-after-writing" ${ready?'':'disabled'}>Check how my speech flows →</button></div></nav>`:nav('l2-analysis','l2-flow','Check how my speech flows',!ready,!ready?'Write two sentences in each part and two about the Council action.':'');
 return shell(`${backToL3}${taskHead('ACTIVITY 5 OF 5 · ARISTOTLE’S TRIAD SPEECH','Draft your country speech','Choose a Council action, then persuade others to support it.')}${speechAssignmentBanner('l2')}${speechJourneyMarkup(speechContext('l2'),'l2-speech1')}<div class="speech-workspace l2-speech-workspace"><section class="task-card quiet l2-speech-writing"><section class="context-pin"><img src="assets/flags/${a(state.l2.country)}.svg" alt=""><div><strong>${e(co?.name||'Country')}</strong><span>Position: ${e(n.bottomLine||'Not written yet')}</span><span>Action: ${e(n.councilAction||'Not written yet')}</span></div><button class="button quiet small" type="button" data-action="open-briefing">Open country reference</button></section>${speechActionPlanMarkup(sp)}${chooseAppeal}${sections}</section>${l2SpeechSourceRailMarkup(co,n)}</div>${nextNav}`,{energy:'low'});
}
function renderL2Review(){return renderSpeechReview('l2')}
// Both Year 10 lessons use this identical workflow: draft -> links -> proof from own writing.
function renderSpeechFlow(scope){
 const ctx=speechContext(scope),{sp}=ctx;
 if(!speechDraftReady(scope))return shell(`<section class="task-card"><h1>Finish your draft first</h1><p>Write the required sentences in every part before checking how they connect.</p><button class="button primary" type="button" data-action="navigate" data-route="${ctx.back}">Back to drafting</button></section>`,{energy:'low'});
 captureSpeechFirstDraft(scope);
 const pairs=speechFlowPieces(ctx),idx=Math.max(0,Math.min(pairs.length-1,Number(sp.flowIndex)||0)),pair=pairs[idx];
 const wrap=(part)=>`<article class="l2-flow-section"><div class="l2-flow-section-title"><strong>${e(part.label)}</strong></div><label class="l2-flow-edit"><span>Read this part aloud. Edit it only if it needs to be clearer.</span><textarea data-coach-flow-kind="${a(part.kind)}" data-coach-flow-index="${part.index}" data-coach-flow-scope="${a(scope)}" rows="6">${e(speechSectionText(ctx,part.kind,part.index))}</textarea></label></article>`;
 const bridges=sp.transitionsByAppeal?.[sp.appeal]||[];
 return shell(`${taskHead('SPEECH WRITING - STAGE 2','Check the connections in your speech','Read each pair aloud. Improve any sentence that does not sound natural.')} ${speechAssignmentBanner(scope)}${speechJourneyMarkup(ctx,ctx.flow)}<section class="l2-flow-editor"><div class="l2-flow-editor-head"><div><p class="eyebrow">STAGE 2 OF 3 - CONNECT</p><h2>Do these two parts sound right together?</h2><p>Read the ending of the first part and the start of the second part. You may leave the link blank if the ideas already connect.</p></div><div class="l2-flow-progress"><strong>Pair ${idx+1} of ${pairs.length}</strong></div></div><div class="l2-flow-comparison">${wrap(pair.first)}<div class="l2-flow-join" aria-hidden="true"><span>then</span><span>↓</span></div>${wrap(pair.second)}</div><div class="l2-flow-connector"><div><h3>Would a link help?</h3><p>Optional: write a short linking sentence. Do not add one if your speech already flows.</p></div><label><strong>Link to the next part (optional)</strong><textarea rows="3" data-coach-flow-bridge="${idx}" data-coach-flow-scope="${a(scope)}" placeholder="For this reason, ...">${e(bridges[idx]||'')}</textarea></label></div><div class="speech-proof-actions"><button class="button quiet" data-action="speech-flow-prev" data-scope="${a(scope)}" ${idx===0?'disabled':''}>Previous pair</button><button class="button primary" data-action="speech-flow-next" data-scope="${a(scope)}">${idx===pairs.length-1?'Find evidence in my speech':'Next pair'}</button></div></section><div class="l2-flow-footer"><button class="button quiet" type="button" data-action="navigate" data-route="${ctx.back}">Back to draft sections</button></div>`,{energy:'low'});
}
function reviewCurrent(ctx){
 const items=REVIEW.items(ctx.scope,ctx.sp.appeal),idx=Math.max(0,Math.min(items.length-1,Number(ctx.sp.reviewIndex)||0));
 const item=items[idx],key=speechProofKey(ctx,item);
 ctx.sp.reviewSelections=ctx.sp.reviewSelections||{};
 ctx.sp.reviewProof=ctx.sp.reviewProof||{};
 return {items,idx,item,key,sel:ctx.sp.reviewSelections[key]||null,proof:ctx.sp.reviewProof[key]||null};
}
function selectedSpeechSectionMarkup(ctx){
 const source=ctx.l1?`<p><strong>Your assigned reading:</strong> ${e(P.reading.passages[state.l1.assigned]?.text||'No reading selected yet.')}</p>`:`<p><strong>Your delegation:</strong> ${e(currentCountry()?.name||'Not selected')}</p><p><strong>Position:</strong> ${e(state.l2.countryNotes?.bottomLine||'Not recorded')}</p><p><strong>Relevant source quote:</strong> ${e(countryQuoteSummary(state.l2.countryNotes?.noteQuotes?.bottomLine)||'Check your country source')}</p>`;
 return `<details class="speech-proof-source"><summary>Open the original source for this speech</summary><div class="speech-review-instructions">${source}</div></details>`;
}
function speechEditingChoices(ctx,sel){
 const parts=speechPartsForReview(ctx).filter(x=>x.kind!=='bridge');
 const options=parts.map(p=>`<option value="${a(p.kind)}:${p.index}" ${sel?.kind===p.kind&&sel?.index===p.index?'selected':''}>${e(p.label)}</option>`).join('');
 return `<label><strong>Which speech part will you improve?</strong><select data-review-edit-target="${a(ctx.scope)}"><option value="">Choose a part...</option>${options}</select></label>`;
}
function focusSpeechReviewPanel(){
 requestAnimationFrame(()=>{
  const heading=app.querySelector('#speech-review-action-title');
  if(!heading)return;
  try{heading.focus({preventScroll:true});}catch(_){heading.focus();}
  if(window.innerWidth<=900)heading.scrollIntoView({block:'start',behavior:'auto'});
 });
}
function renderSpeechReview(scope){
 const ctx=speechContext(scope),{sp}=ctx;
 if(!speechDraftReady(scope))return shell(`<section class="task-card"><h1>Finish your speech first</h1><p>Complete the draft before reviewing your sentences.</p><button type="button" class="button primary" data-action="navigate" data-route="${ctx.back}">Back to drafting</button></section>`,{energy:'low'});
 captureSpeechFirstDraft(scope);
 const {items,idx,item,sel,proof}=reviewCurrent(ctx);
 const sentences=REVIEW.sentences(speechPartsForReview(ctx));
 const count=speechProofCount(scope),haveChanged=speechHasSubstantiveRevision(scope);
 const sourceOriginal=sp.originalDraftByAppeal?.[sp.appeal]||sp.final;
 const step=proof?'saved':!sel?'find':sel.mode==='improve'?'improve':'check';
 const stepLabels={find:'1 · FIND',check:'2 · CHECK',improve:'3 · IMPROVE',saved:'✓ SAVED'};
 const stepTitles={find:'Choose a sentence',check:'Read your sentence again',improve:'Improve your writing',saved:'This check is complete'};
 const stepGuides={
  find:'Click a sentence from your speech that answers the question above.',
  check:'Read the sentence you selected, then choose whether it answers the question.',
  improve:'Edit the speech section below, then save your changes.',
  saved:'Continue to the next question, or review this check again.'
 };
 const chosen=sel?.kind?`<blockquote class="speech-review-selected-quote"><span>YOUR CHOSEN SENTENCE</span>${e(sel.quote||'')}</blockquote>`:'';
 let controls='';
 if(proof){
  const result=proof.outcome==='revised'?'You edited this part of your speech.':'You selected a sentence and checked its purpose.';
  controls=`<div class="speech-review-saved" role="status"><strong>✓ Check saved</strong><p>${e(result)}</p></div><button type="button" class="button secondary" data-action="speech-proof-retry" data-scope="${a(scope)}">Review this check again</button>`;
 }else if(!sel){
  controls=`<button type="button" class="button quiet speech-review-missing" data-action="speech-proof-missing" data-scope="${a(scope)}">I cannot find a sentence</button>`;
 }else if(sel.mode==='improve'){
  const current=sel.kind?speechSectionText(ctx,sel.kind,sel.index):'';
  const changed=!!sel.kind&&REVIEW.different(sel.beforeText,current);
  controls=`${chosen}<div class="speech-review-improve-tip"><strong>What to improve</strong><p>${e(item.help)}</p></div><div class="speech-proof-edit">${speechEditingChoices(ctx,sel)}${sel.kind?`<label><strong>Edit this part of your speech</strong><textarea data-review-edit="${a(scope)}" data-review-edit-kind="${a(sel.kind)}" data-review-edit-index="${sel.index}" rows="7">${e(current)}</textarea></label><p class="speech-review-edit-status" role="status">${changed?'Your wording has changed. Save it when you are ready.':'Change the wording before saving this check.'}</p>`:'<p>Choose the speech part you need to improve.</p>'}</div><details class="speech-review-extra-help"><summary>${e(item.exampleLabel||'See a sentence starter if you need help')}</summary><p>${e(item.example)}</p><p>Use your own ideas and sources. Do not copy the example.</p></details><button class="button primary speech-review-save" type="button" data-action="speech-proof-save" data-scope="${a(scope)}" ${changed?'':'disabled'}>Save my improvement</button>`;
 }else if(sel.mode==='works'){
  controls=`${chosen}<p class="speech-review-criterion">${e(item.question)}</p><button class="button primary" type="button" data-action="speech-proof-save" data-scope="${a(scope)}">Save this check</button><button class="button quiet" type="button" data-action="speech-proof-improve" data-scope="${a(scope)}">Actually, I need to improve it</button>`;
 }else{
  controls=`${chosen}<div class="speech-review-criterion"><strong>Check your sentence</strong><p>${e(item.question)}</p></div><div class="speech-proof-choices"><button class="button primary" type="button" data-action="speech-proof-works" data-scope="${a(scope)}">Yes, it answers the question</button><button class="button secondary" type="button" data-action="speech-proof-improve" data-scope="${a(scope)}">No, I need to improve it</button></div>`;
 }
 const sentenceMarkup=sentences.map((s,i)=>`<button type="button" class="speech-proof-sentence" data-action="speech-proof-select" data-scope="${a(scope)}" data-sentence-index="${i}" aria-pressed="${!!(sel&&sel.quote===s.text&&sel.kind===s.kind&&sel.index===s.index)}"><span class="speech-proof-part">${e(s.label)}</span>${e(s.text)}</button>`).join('');
 const allReviewed=count===items.length;
 const noChangeMessage=allReviewed&&!haveChanged?`<div class="speech-review-needs-change" role="status"><strong>One revision is still needed.</strong><p>You have checked your sentences, but your speech has not changed since the first draft. Choose a check to improve.</p><button class="button secondary" type="button" data-action="speech-proof-restart" data-scope="${a(scope)}">Return to first check</button></div>`:'';
 const compare=`<details class="speech-before-after speech-review-comparison"><summary>Compare your first draft and revised speech</summary><p>New or changed words are highlighted. This comparison does not judge the quality of your speech.</p><div class="speech-before-after-grid"><div><h3>First draft</h3><p>${e(sourceOriginal)}</p></div><div><h3>Current speech</h3><p>${REVIEW.addedWords(sourceOriginal,sp.final,e)}</p></div></div></details>`;
 const selectionTip=step==='find'?'Click a sentence below.':step==='check'?'Your selection is highlighted below.':step==='improve'?'Edit the section on the right.':'This review question is saved.';
 return shell(`${taskHead('SPEECH WRITING · STAGE 3','Review your speech','Work through one question at a time.')} ${speechAssignmentBanner(scope)}<section class="speech-review-wrapper" aria-label="Speech review activity"><header class="speech-review-question" aria-labelledby="speech-review-question-title"><div class="speech-review-question-top"><span class="speech-review-counter">REVIEW QUESTION ${idx+1} OF ${items.length}</span><span class="speech-review-count">${count} of ${items.length} saved</span></div><h2 id="speech-review-question-title">${e(item.title)}</h2><p class="speech-review-question-text">${e(item.prompt||item.find)}</p><div class="speech-review-question-progress" role="progressbar" aria-label="Completed speech review questions" aria-valuemin="0" aria-valuemax="${items.length}" aria-valuenow="${count}"><span style="width:${Math.round(count/items.length*100)}%"></span></div></header><div class="speech-proof-layout speech-review-work-layout"><section class="speech-proof-draft" aria-labelledby="speech-review-draft-title"><div class="speech-review-panel-head"><span class="speech-review-panel-label">YOUR WRITING</span><h3 id="speech-review-draft-title">Your speech sentences</h3><p>${e(selectionTip)}</p></div><div class="speech-proof-sentences" aria-label="Choose a sentence from your own speech">${sentenceMarkup||'<p>Write your speech before reviewing it.</p>'}</div>${selectedSpeechSectionMarkup(ctx)}</section><aside class="speech-proof-step speech-review-action-panel" aria-labelledby="speech-review-action-title"><div class="speech-review-panel-head"><span class="speech-review-panel-label">${stepLabels[step]}</span><h3 id="speech-review-action-title" tabindex="-1">${stepTitles[step]}</h3><p>${stepGuides[step]}</p></div><div class="speech-review-controls">${controls}</div></aside></div><div class="speech-review-bottom"><div class="speech-proof-actions"><button class="button quiet" type="button" data-action="speech-proof-prev" data-scope="${a(scope)}" ${idx===0?'disabled':''}>Previous question</button><button class="button primary" type="button" data-action="speech-proof-next" data-scope="${a(scope)}" ${proof?'':'disabled'}>${idx===items.length-1?'Finish speech review':'Next question →'}</button></div>${noChangeMessage}</div></section>${compare}<nav class="workspace-nav"><button class="button quiet" type="button" data-action="navigate" data-route="${ctx.flow}">Back to connection editing</button></nav>`,{energy:'medium'});
}
function renderL2Complete(){const co=currentCountry(),ready=state.completed.l2.complete||l2ReviewComplete();return shell(`${hero({eyebrow:'LESSON 2 COMPLETE',title:'Your country speech draft is ready.',lead:'Your speech is ready for Lesson 3.',character:'compass',bubble:'Next: present and listen.'})}<section class="handoff-folder"><div class="folder-tab">COUNTRY SPEECH FOLDER</div><div class="folder-body"><h2>${e(co?.name||'No country selected')}</h2><div class="handoff"><span>✓ Situation understood</span><span>✓ Security Council powers reviewed</span><span>✓ Country position prepared</span><span>✓ ${e((M.appeals[state.l2.speeches[0].appeal]||{}).name||'Triad route')} speech drafted</span></div><details open><summary>Read my draft</summary><p class="source-text compact-source prewrap">${e(state.l2.speeches[0].final||'No draft saved yet.')}</p></details></div></section><section class="completion-panel"><div><h2>Next lesson</h2><p>Present your speech. While others present, identify whether they mainly use ethos, pathos or logos and explain why.</p></div><div class="l2-completion-buttons"><button class="button primary" data-action="finish-l2" ${ready?'':'disabled'}>Complete Lesson 2 &amp; download worksheet PDF →</button><button class="button secondary" data-action="download-speech-pdf" ${clean(state.l2.speeches[0].final)?'':'disabled'}>Download printable speech PDF</button></div></section>${nav('l2-review',null,'')}`,{energy:'high'})}

function renderBriefingHTML(){const co=currentCountry();if(!co)return '<p>No country has been selected yet.</p>';const n=state.l2.countryNotes;const note=(k,title)=>`<section><h3>${e(title)}</h3><p>${e(n[k]||'Not recorded')}</p><p class="prewrap"><strong>Supporting quotes:</strong> ${e(countryQuoteSummary(n.noteQuotes?.[k])||'Not recorded')}</p></section>`;return `<div class="briefing-country"><img src="assets/flags/${a(state.l2.country)}.svg" alt="Flag of ${e(co.name)}"><div><h2>${e(co.name)}</h2><p>${e(co.status)}</p></div></div><section class="briefing-source">${activity4CleanReadingHTML(co)}</section><div class="briefing-grid">${note('bottomLine','Country position')}${note('priorities','Country priorities')}${note('councilAction','Preferred Security Council action')}${clean(n.disagreement)?`<section><h3>What the delegation wants to avoid</h3><p>${e(n.disagreement)}</p></section>`:''}</div><section><h3>Country speech draft</h3><p class="pre-wrap">${e(state.l2.speeches[0].final||'Not recorded')}</p></section>`}

// Lesson 3 uses the original controller, timer, workspace and navigation. New fields are additive.
function l3Data(){const l=state.l3;l.learning=l.learning||{};l.learning.quizzes=l.learning.quizzes||{};l.learning.countryAnswers=l.learning.countryAnswers||{};l.learning.countrySentences=l.learning.countrySentences||{};return l.learning}
function l3CountryId(){return (isSophiaPath()?YEAR3.ensure(state).l2.country:state.l2.country)||l3Data().country||''}
function l3SpeakingText(){return clean(l3Data().speechDrafts?.[l3CountryId()]?.text||'')}
function l3Questions(route){return L3.quizzes[route].map(q=>({...q,question:isSophiaPath()?q.simple:q.question,options:Object.fromEntries(q.options.map((x,i)=>[String(i),x]))}))}
function l3Quiz(route){const d=l3Data();return d.quizzes[route]||(d.quizzes[route]={answers:{},first:{},checks:{},tries:{},submitted:false})}
function l3CountryActionKey(){const value=String(l3Data().countryAnswers[2]||'');return Object.keys(L3_UNSC_ACTIONS).find(k=>L3_UNSC_ACTIONS[k].label===value||k===value)||''}
function l3ActionOptions(selected){return ['Peaceful steps','Non-military pressure'].map(group=>`<optgroup label="${group}">${Object.entries(L3_UNSC_ACTIONS).filter(([,x])=>x.group===group).map(([key,x])=>`<option value="${key}" ${selected===key?'selected':''}>${e(x.label)}</option>`).join('')}</optgroup>`).join('')}
function l3CountryActionNote(){const key=l3CountryActionKey(),x=L3_UNSC_ACTIONS[key];return x?`<strong>${e(x.label)} · ${e(x.law)}</strong><p>${e(x.description)}</p>${x.group==='Non-military pressure'?'<p>Check who the measure would affect and whether your country would support it.</p>':''}`:l3Data().countryAnswers[2]?`<p>Your earlier written answer: ${e(l3Data().countryAnswers[2])}. Choose an action from the list to confirm your plan.</p>`:'<p>Choose the action that best matches your country’s statement.</p>'}
function l3CountryActionField(){return `<p class="microcopy">Choose one authorised Security Council action that best fits your country. This is your proposal, not a claim that the Council has already approved it.</p><select id="l3-note-2" data-l3-note="2" required><option value="">Choose an action…</option>${l3ActionOptions(l3CountryActionKey())}</select><div id="l3CountryActionDetails" class="l3-action-description" aria-live="polite">${l3CountryActionNote()}</div>`}
function l3SeedAction(sp,key){if(M.appeals[key]&&!Object.prototype.hasOwnProperty.call(sp.actionByAppeal,key)&&l3CountryActionKey()){sp.actionByAppeal[key]=l3CountryActionKey();return true}return false}
function l3Ready(route){if(isSkipped(route))return true;if(L3.quizzes[route]){const z=l3Quiz(route);return (route!=='l3-un'||z.submitted)&&l3Questions(route).every(q=>z.checks[q.id]===true)}if(route==='l3-country')return !!L3.countries[l3CountryId()]&&L3.prompts.every((_,i)=>l3CountryQuestionReady(i));if(route==='l3-speech'){const sp=l3Data().speechDrafts?.[l3CountryId()];return !!L3.countries[l3CountryId()]&&!!sp&&(sp.parts?l3SpeechPartsReady(sp):state.route!=='l3-speech'&&!!clean(sp.text));}if(route==='l3-download')return l3DownloadCurrent();if(route==='l3-present')return !!state.l3.presented&&new Set((state.l3.listening||[]).filter(x=>x.saved&&x.country!==l3CountryId()).map(x=>x.country)).size>=3;return true}
function l3Inventory(route){if(route==='l3-speech')return l3WritingInventory();if(L3.quizzes[route])return l3Questions(route).map((q,i)=>({id:q.id,label:`Question ${i+1}`,original:q.question,simple:route==='l3-triad'?'Is the statement mainly about trust, feelings or facts?':q.simple,whatToDo:route==='l3-triad'?'Look for the clue in the statement. Choose the main appeal.':'Listen for this part of the video or read the video summary.',hints:[]}));if(route==='l3-country')return L3.prompts.map((q,i)=>({id:'c'+i,label:`Question ${i+1}`,original:q[isSophiaPath()?1:0],simple:q[1],whatToDo:['Write the country’s overall opinion in a full sentence.','Write one reason in a full sentence.','Choose an authorised Council action and explain your choice in a full sentence.','Copy and paste or type one complete sentence from the reading.','Choose an appeal and give a short reason.'][i],hints:[]}));return [{label:'Current task',original:route==='l3-present'?'Are you speaking or listening?':'What will you do in this lesson?',simple:route==='l3-present'?'Is it your turn to speak?':'Choose Begin Lesson.',whatToDo:route==='l3-present'?'Read your prepared speech or record a country, appeal, example and reason as you listen.':'Start the next activity when your teacher is ready.',hints:[]}]}
function renderL3Overview(){return shell(`${hero({eyebrow:'LESSON 3 · PRESENT',title:'Revise, prepare and present',lead:'Recognise persuasion, understand UN actions, read your country’s position, write your speech and present it.',character:'compass'})}${lessonGoals(LESSON_GOALS.l3.goals,LESSON_GOALS.l3.outcomes)}${teacherNoteMarkup(teacherSettings().l3SpeechNote,'Teacher note')}<section class="transfer-board compact">${['Triad practice · 5 min','UN video · 3 min','Country stance · 10 min','Speech writing · 12 min','Download completed work','Present & listen · 15 min'].map((v,i)=>`<div><strong>${i+1}</strong><span>${e(v)}</span></div>`).join('')}</section>${nav('home','l3-triad','Start Activity 1')}`,{energy:'high'})}
function l3Choices(q,z,route){const answer=z.answers[q.id]??'',check=z.checks[q.id];return Object.entries(q.options).map(([key,v],i)=>`<label class="choice ${answer===key?'selected':''} ${answer===key&&check!==undefined&&(route==='l3-triad'||z.submitted)?(check?'choice-correct':'choice-wrong'):''}"><input type="radio" name="l3-${a(q.id)}" value="${a(key)}" data-l3-answer="${a(q.id)}" ${answer===key?'checked':''}><span><b>${String.fromCharCode(65+i)}</b> ${e(v)}</span></label>`).join('')}
function l3Verdict(q,z,route){if(z.checks[q.id]===undefined||route==='l3-un'&&!z.submitted)return '';const ok=z.checks[q.id];return `<div class="answer-verdict ${ok?'pass':'fail'}"><span class="verdict-icon">${ok?'✓':'×'}</span><div><strong>${ok?(z.revealed?.[q.id]?'Answer shown':'Correct'):'Try again'}</strong><p>${e(ok?q.feedback:route==='l3-triad'?q.feedback+' Try a different appeal.':'Listen again or read the video summary. Choose a different answer.')}</p>${!ok&&isSophiaPath()&&z.tries[q.id]>=5?`<button type="button" class="button secondary small" data-action="l3-help-answer" data-question="${a(q.id)}">Show the answer</button>`:''}</div></div>`}
function renderL3Quiz(route){const z=l3Quiz(route),questions=l3Questions(route),triad=route==='l3-triad',answered=questions.filter(q=>z.answers[q.id]!==undefined).length,first=questions.filter(q=>String(z.first[q.id])===String(q.answer)).length,ready=l3Ready(route);const items=questions.map((q,i)=>videoFollowQuestionMarkup(q,i+1,l3Choices(q,z,route)+l3Verdict(q,z,route))).join('');return shell(`${taskHead(triad?'ACTIVITY 1 OF 6 · TRIAD PRACTICE':'ACTIVITY 2 OF 6 · VIDEO CHECK',triad?'Identify the main appeal':'UN video follow-along',triad?'Choose ethos, pathos or logos. Read the feedback and correct mistakes.':'Watch the teacher’s video. Choose each answer as you hear it, then check all six together.')}<section class="task-card video-follow-page"><div class="video-follow-intro"><strong>${triad?'Trust · feelings · facts':'Listen and choose'}</strong><p>${triad?'These are practice examples, not actual delegate quotations.':'Questions follow the order of the video. You can change selections before checking.'}</p>${triad?'':`<details><summary>Video reading alternative</summary><p>${e(L3.summary)}</p><p class="microcopy">Source: UN Story, Can WAR be Stopped Before it Begins? | The UN Explained.</p><a href="https://www.youtube.com/watch?v=s8HKpn4IEHg" target="_blank" rel="noopener">Optional video link</a></details>`}</div><div class="video-follow-section">${items}</div><div class="video-follow-submit">${videoFollowProgress(answered,questions.length)}${!triad?`<button class="button primary" data-action="l3-check-all" ${answered===questions.length?'':'disabled'}>${z.submitted?'Check corrections':'Check My Answers →'}</button>`:''}${Object.keys(z.first).length===questions.length?`<div class="section-score"><strong>${first} / ${questions.length}</strong><span>first attempt</span></div>`:''}</div></section>${nav(triad?'l3-intro':'l3-triad',triad?'l3-un':'l3-country','Continue',!ready,!ready?'Answer and correct all questions before continuing.':'')}`,{energy:'medium'})}
function l3CountryChoices(id,i){const c=L3.countries[id];if(i===4)return ['Ethos','Pathos','Logos'];if(i===3)return c.paragraphs.flatMap(p=>p.match(/[^.!?]+[.!?]+/g)||[p]).map(x=>x.trim()).filter(x=>x.length>=15).slice(0,24);const support=L3.sophiaNotes[id];return [support[i],...['Change the subject to a different conflict.','Ask countries to stop talking and ignore the conflict.','Focus only on matters inside our country.'].filter((_,j)=>j!==i)].sort((a,b)=>a.localeCompare(b))}
// Country notes retain the selected action and appeal as well as the student's own explanation.
function l3CountrySentence(i){const d=l3Data();return String((i===2||i===4?d.countrySentences[i]:d.countryAnswers[i])||'')}
function l3FullSentence(value){const t=String(value||'').trim().replace(/^[“"‘']+|[”"’']+$/g,'').trim();return /^[A-Z\p{Lu}]/u.test(t)&&/[.!?]$/.test(t)&&(t.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length>=3}
// Compare complete source sentences, ignoring case, quotation marks, punctuation and spacing.
// Keep the wording visible so a learner can revise it instead of losing their work.
const L3_SENTENCE_SEGMENTER=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en-NZ',{granularity:'sentence'}):null;
function l3SentenceUnits(text){const value=String(text||'');return (L3_SENTENCE_SEGMENTER?Array.from(L3_SENTENCE_SEGMENTER.segment(value),x=>x.segment):value.match(/[^.!?]+[.!?]?/g)||[]).map(l3NormalModel).filter(Boolean)}
function l3CountryContainsCopy(text){const country=L3.countries[l3CountryId()];if(!country||!clean(text))return false;const norm=' '+l3NormalModel(text)+' ';return country.paragraphs.flatMap(l3SentenceUnits).some(sentence=>norm.includes(' '+sentence+' '))}
function l3CountryQuestionReady(i){const value=l3CountrySentence(i),own=i===3||!l3CountryContainsCopy(value);if(!own)return false;if(i===4)return ['Ethos','Pathos','Logos'].includes(l3Data().countryAnswers[4])&&!!clean(value);return l3FullSentence(value)&&(i!==2||!!l3CountryActionKey())}
function l3CountryStatus(i){const value=l3CountrySentence(i);if(i!==3&&l3CountryContainsCopy(value))return 'Use your own words, not a sentence from the statement.';if(l3CountryQuestionReady(i))return 'Complete ✓';if(i===2&&!l3CountryActionKey())return 'Choose an action and explain it.';if(i===4)return 'Choose an appeal and give a short reason.';return 'Write a full sentence.'}
function l3CountryField(id,i){const notes=l3Data().countryAnswers,choice=i===2||i===4,fieldId=choice?`l3-note-sentence-${i}`:`l3-note-${i}`,support=isSophiaPath()&&i<2?`<details class="l3-country-help"><summary>Need a reading clue?</summary><p>${e(L3.sophiaNotes[id]?.[i]||'Look for the main idea in your statement.')}</p></details>`:'';return `${i===2?l3CountryActionField():i===4?`<label for="l3-note-4" class="l3-country-select-label">Choose an appeal</label><select id="l3-note-4" data-l3-note="4" required><option value="">Choose an appeal…</option>${['Ethos','Pathos','Logos'].map(v=>`<option value="${a(v)}" ${notes[4]===v?'selected':''}>${v}</option>`).join('')}</select>`:''}${support}<p class="l3-country-instruction ${i===3?'copy-allowed':''}" id="l3-note-instruction-${i}">${i===3?'You may copy and paste your answer. Choose one complete sentence from the country statement.':i===2?'Type a full sentence explaining the action your country supports.':i===4?'Choose an appeal and give a short reason. A full sentence is not needed.':'Type your answer in a full sentence, using your own words.'}</p><textarea id="${fieldId}" class="l3-country-answer ${l3CountryQuestionReady(i)?'l3-answer-valid':'l3-answer-incomplete'}" aria-invalid="${!l3CountryQuestionReady(i)}" rows="3" ${choice?`data-l3-country-sentence="${i}"`:`data-l3-note="${i}"`} ${i===3?'':'data-l3-no-paste'} aria-describedby="l3-note-instruction-${i} l3-note-status-${i}" placeholder="${i===3?'Copy or type one complete sentence…':i===2?'Our country supports…':i===4?'Why would this appeal help?' :'Write a full sentence…'}" required>${e(l3CountrySentence(i))}</textarea><small id="l3-note-status-${i}" class="l3-country-status ${l3CountryQuestionReady(i)?'ready':''}" aria-live="polite">${e(l3CountryStatus(i))}</small>`}
function l3UpdateCountryGates(){const ready=l3Ready('l3-country');L3.prompts.forEach((_,i)=>{const valid=l3CountryQuestionReady(i),status=document.getElementById('l3-note-status-'+i),field=document.getElementById(i===2||i===4?'l3-note-sentence-'+i:'l3-note-'+i);if(field){field.classList.toggle('l3-answer-valid',valid);field.classList.toggle('l3-answer-incomplete',!valid);field.setAttribute('aria-invalid',String(!valid))}if(status){const text=l3CountryStatus(i);if(status.textContent!==text)status.textContent=text;status.classList.toggle('ready',valid)}});const b=app.querySelector('.workspace-nav .nav-next button');if(b){b.disabled=!ready;let note=app.querySelector('.workspace-nav .nav-next .microcopy');if(ready)note?.remove();else{if(!note){note=document.createElement('span');note.className='microcopy';b.before(note)}note.textContent='Complete the questions marked in red.'}}}
function renderL3Country(){const id=l3CountryId(),c=L3.countries[id],notes=l3Data().countryAnswers;const choices=Object.entries(L3.countries).map(([k,v])=>`<option value="${a(k)}" ${k===id?'selected':''}>${e(v.name)}</option>`).join('');if(!c)return shell(`${taskHead('ACTIVITY 3 OF 6 · LEARN YOUR COUNTRY','Choose your assigned country','Select the country your teacher assigned. You do not need to repeat Lesson 2.')}<section class="task-card form-stack"><label>Your country<select data-l3-country-select><option value="">Choose...</option>${choices}</select></label></section>${nav('l3-un',null,'')}`,{energy:'low'});const locked=!!(isSophiaPath()?YEAR3.ensure(state).l2.country:state.l2.country);const fields=L3.prompts.map((q,i)=>`<article class="activity4-quote-pair"><span class="part-number">${i+1}</span><div><label for="${i===2||i===4?`l3-note-sentence-${i}`:`l3-note-${i}`}"><strong>${e(q[isSophiaPath()?1:0])}</strong></label></div><div style="grid-column:1/-1">${l3CountryField(id,i)}</div></article>`).join('');return shell(`${taskHead('ACTIVITY 3 OF 6 · LEARN YOUR COUNTRY',`${c.name}: find the evidence you need`,'Read your country’s statement and answer the questions.')}<div class="activity4-workspace"><article tabindex="0" aria-label="Country statement, scroll to read" class="reading-panel country-brief activity4-country-reading persistent-reference sectioned-reference"><div class="reference-window-title"><span>DELEGATE FILE</span><strong>${e(c.name)} statement</strong></div><section class="reference-section reference-identity"><div class="country-heading"><img src="assets/flags/${a(id)}.svg" alt="Flag of ${e(c.name)}"><div><div class="reference-section-label">YOUR DELEGATION</div><h2>${e(c.name)}</h2><p>${e(M.countries[id]?.status||'')}</p></div></div>${!locked?`<label>Assigned country<select data-l3-country-select>${choices}</select></label>`:''}</section><section class="reference-section activity4-official-statement"><div class="reference-section-label">COUNTRY STATEMENT</div><div class="source-text l3-verbatim">${c.paragraphs.map(x=>`<p>${e(x)}</p>`).join('')}</div><p class="microcopy l3-source-note">${e(c.source)}</p><details><summary>UN actions and limits</summary><p>${e(L3.summary)}</p></details></section></article><section tabindex="0" aria-label="Country questions, scroll to answer" class="task-card quiet form-stack country-notes activity4-question-panel"><div class="activity4-question-head"><p class="eyebrow">QUESTION → ANSWER → EVIDENCE</p><h2>Build your country notes</h2><p>Use your own words for Questions 1, 2, 3 and 5. You may copy a sentence for Question 4.</p></div>${fields}</section></div>${nav('l3-un','l3-speech','Draft your speech',!l3Ready('l3-country'),!l3Ready('l3-country')?'Complete the questions marked in red.':'')}`,{energy:'low'})}
// Lesson 3 uses a single fresh editable draft, separate from Lesson 2 storage.
// Lesson 3 uses the same four-part drafting workflow as Lesson 2, with separate saved drafts per appeal.
const L3_SPEECH_QUESTION="According to your country's position, what should the United Nations Security Council (UNSC) do in response to Iran's attacks on the Middle East?";
function l3QuestionNormal(text){return String(text||'').normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase()}
function l3QuestionCopyReady(){return l3QuestionNormal(l3Data().questionCopy)===l3QuestionNormal(L3_SPEECH_QUESTION)}
function l3UpdateQuestionCopy(){const ok=l3QuestionCopyReady(),status=document.getElementById('l3QuestionCopyStatus'),button=app.querySelector('[data-action="start-activity-timer"][data-timer-id="l3-speech"]');if(button)button.disabled=!ok;if(status){const msg=ok?'Question matched ✓':clean(l3Data().questionCopy)?'Keep typing. Check that your question matches the one above.':'Type it yourself, then start the 12-minute timer.';if(status.textContent!==msg)status.textContent=msg;status.classList.toggle('ready',ok)}}
const L3_APPEAL_SCAFFOLDS={
  "ethos": [
    [
      "Connect with your audience. Introduce your country and say what you all care about.",
      "Connect with your audience. Introduce your country and say what you all care about.",
      "President, I speak for Harbourland with respect for every country represented here. We may disagree, but we all share a responsibility to protect peace.",
      [
        "President, I speak on behalf of …",
        "Thank you, President. I represent …",
        "As the representative of …",
        "I am here today to speak for …",
        "On behalf of our people in …",
        "Whatever our differences, we share a responsibility to …",
        "Every country here has a reason to care about …",
        "We may disagree, but we all want …",
        "Our nations share a duty to …",
        "What brings us together today is …"
      ],
      [
        "Introduce your country.",
        "Name a goal you share with the audience."
      ],
      [
        "Introduce your country.",
        "Name a goal you share with the audience."
      ],
      "Build trust through common ground."
    ],
    [
      "Relate your country's view of the attacks to what it believes is right or wrong.",
      "Relate your country's view of the attacks to what it believes is right or wrong.",
      "Our nation opposes Iran's attacks on its neighbours. We believe the rules of war must protect ordinary people, no matter which side is fighting.",
      [
        "Our nation believes these attacks …",
        "Our position on the attacks is clear: …",
        "From our country's point of view, the attacks …",
        "Our country is concerned that …",
        "We believe the attacks on neighbouring countries …",
        "No nation should be allowed to …",
        "We believe it is wrong to …",
        "The same rules must apply to …",
        "Every country has the right to …",
        "We believe every government has a duty to …"
      ],
      [
        "Say what your country thinks about the attacks.",
        "Say what it believes is right or wrong."
      ],
      [
        "Say what your country thinks about the attacks.",
        "Say what it believes is right or wrong."
      ],
      "State the position and the belief behind it."
    ],
    [
      "Explain why people should trust your country or a source that supports its argument.",
      "Explain why people should trust your country or a source that supports its argument.",
      "Red Cross President Mirjana Spoljaric has made clear that following the rules of war is an obligation. Her organisation's humanitarian work gives her a trusted voice on the treatment of civilians.",
      [
        "Our country has shown its commitment by …",
        "Our nation has worked with others to …",
        "Our experience of this issue includes …",
        "Our country has made a commitment to …",
        "That is why our country understands …",
        "These actions give others a reason to trust us when …",
        "This commitment shows that our country …",
        "Our experience matters here because …",
        "The UN Secretary-General has reminded us that …",
        "The Red Cross President has made it clear that …",
        "A warning we take seriously comes from …",
        "We have listened to the concerns raised by …",
        "Their work on this issue makes them a reliable voice on …",
        "Their experience gives them a better understanding of …",
        "We should take this advice seriously because …",
        "Their role gives them the knowledge to speak about …"
      ],
      [
        "Use a real country action or commitment, or name a trusted source and what they said.",
        "Explain why it makes your argument believable."
      ],
      [
        "Use a real country action or commitment, or name a trusted source and what they said.",
        "Explain why it makes your argument believable."
      ],
      "Give a reason to trust the speaker or source."
    ],
    [
      "Describe what you want the UN to do and how it would put your country's beliefs into action.",
      "Describe what you want the UN to do and how it would put your country's beliefs into action.",
      "We urge the Security Council to call for the protection of civilians. A clear request to spare homes and essential services would give governments a standard they can be held to.",
      [
        "This action would put our beliefs into practice by …",
        "Our country supports this action because it would …",
        "By taking this step, the UN could uphold …",
        "A response like this would help countries respect …",
        "This would give governments a clear responsibility to …",
        "Our nation stands behind this action because …",
        "This is a responsible step towards …",
        "This approach could hold those involved to …",
        "Taking this action would show a commitment to …",
        "We believe this step would help protect …"
      ],
      [
        "Choose or confirm a UN action.",
        "Explain how it would put your country's beliefs into action."
      ],
      [
        "Choose or confirm a UN action.",
        "Explain how it would put your country's beliefs into action."
      ],
      "Turn a trusted belief into a responsible action."
    ]
  ],
  "pathos": [
    [
      "Focus on the people your country is worried about and how they might feel.",
      "Focus on the people your country is worried about and how they might feel.",
      "Harbourland opposes the attacks on neighbouring countries because we stand with families living in fear. Imagine waking each morning unsure whether your children will be safe.",
      [
        "Our nation stands with …",
        "Behind these attacks are people who …",
        "Our hearts go out to …",
        "We cannot ignore the fear of …",
        "We are deeply concerned for …",
        "Imagine what it must be like to …",
        "Think of a parent who has to …",
        "How would any of us feel if …",
        "For someone living through this, each day could …",
        "Try to imagine the worry of …"
      ],
      [
        "Say who your country is worried about.",
        "Help your audience imagine their feelings."
      ],
      [
        "Say who your country is worried about.",
        "Help your audience imagine their feelings."
      ],
      "Make the audience care about people."
    ],
    [
      "Explain one real event and how it could affect people's daily lives.",
      "Explain one real event and how it could affect people's daily lives.",
      "The UN human rights chief reported damage to water systems in the Gulf and Jordan. For parents, that could mean struggling to find safe water for their children.",
      [
        "The UN human rights chief reported that …",
        "A published report from …",
        "One example, reported by …",
        "According to a report from …",
        "We cannot ignore what was reported by …",
        "For the people affected, this could mean …",
        "A family facing this problem might struggle to …",
        "Imagine trying to carry on with daily life when …",
        "For someone who depends on these services, …",
        "Even an everyday task becomes harder when …"
      ],
      [
        "Describe one real event and name the source.",
        "Show how it could make daily life harder."
      ],
      [
        "Describe one real event and name the source.",
        "Show how it could make daily life harder."
      ],
      "Show a real human experience."
    ],
    [
      "Explain what those people deserve and why your country cares.",
      "Explain what those people deserve and why your country cares.",
      "Children have no say in the decisions that start wars. Our nation believes their right to grow up safely should matter more than disputes between governments.",
      [
        "Every child deserves …",
        "No family should have to live without …",
        "Nobody should have to choose between …",
        "Every person has the right to …",
        "People caught up in a war deserve …",
        "We cannot let political disagreements take away …",
        "We would want the same for our own families because …",
        "Our country cares about this because …",
        "No dispute is worth sacrificing …",
        "To our nation, protecting this right matters because …"
      ],
      [
        "Name a basic need or right.",
        "Explain why your country cares about protecting it."
      ],
      [
        "Name a basic need or right.",
        "Explain why your country cares about protecting it."
      ],
      "Explain the human value at stake."
    ],
    [
      "Link your UN action to one way it could make life better for those people.",
      "Link your UN action to one way it could make life better for those people.",
      "We urge the Security Council to call for the protection of civilians. This could press those fighting to spare the water systems families need to stay healthy.",
      [
        "This could help families …",
        "By taking this step, we could give people a chance to …",
        "We owe it to those affected to help …",
        "This action could ease the fear of …",
        "Such a response could protect people from …",
        "Together, we could help those who …",
        "We support this step so that families can …",
        "This could make daily life safer by …",
        "For those living in fear, this could mean …",
        "Taking this step could bring relief by …"
      ],
      [
        "Choose or confirm a UN action.",
        "Explain one way it could help those people."
      ],
      [
        "Choose or confirm a UN action.",
        "Explain one way it could help those people."
      ],
      "Turn concern into practical help."
    ]
  ],
  "logos": [
    [
      "Focus on your country's view of the attacks and name one problem.",
      "Focus on your country's view of the attacks and name one problem.",
      "Harbourland opposes Iran's attacks on neighbouring countries. Our main concern is the disruption to Gulf oil supplies that many other nations rely on.",
      [
        "Our country believes these attacks …",
        "Our delegation opposes …",
        "From our point of view, the attacks …",
        "Our nation is concerned about …",
        "While we recognise the wider conflict, we are concerned about …",
        "Our main concern is …",
        "One problem that needs attention is …",
        "The issue we want to address is …",
        "The immediate problem is …",
        "A key concern for our country is …"
      ],
      [
        "State your country's view of the attacks.",
        "Name one specific problem, without explaining its causes yet."
      ],
      [
        "State your country's view of the attacks.",
        "Name one specific problem, without explaining its causes yet."
      ],
      "Identify the problem."
    ],
    [
      "Add a fact or number from a trusted source that shows how serious the problem is.",
      "Add a fact or number from a trusted source that shows how serious the problem is.",
      "The International Energy Agency reported that Gulf countries had cut oil production by at least 10 million barrels per day by 12 March. It linked the cuts to shipping disruption and limited storage.",
      [
        "According to a report from …",
        "Figures published by …",
        "The International Energy Agency reported that …",
        "An estimate published by …",
        "A finding from …",
        "The report also explains that …",
        "This figure refers to …",
        "The estimate covers …",
        "The report links this change to …",
        "To put this figure in context, …"
      ],
      [
        "Give a fact or number and name its source.",
        "Give a detail that helps explain the figure. Keep estimates as estimates."
      ],
      [
        "Give a fact or number and name its source.",
        "Give a detail that helps explain the figure. Keep estimates as estimates."
      ],
      "Show the scale of the problem."
    ],
    [
      "Connect your evidence to a likely consequence. Explain why it could happen.",
      "Connect your evidence to a likely consequence. Explain why it could happen.",
      "When less oil reaches buyers, fuel prices may rise. Higher fuel costs can then make food and other goods more expensive to transport.",
      [
        "If this continues, …",
        "When supplies are disrupted, …",
        "One likely result is …",
        "A change of this kind could cause …",
        "The evidence points to a risk of …",
        "That could lead to …",
        "This in turn could make …",
        "As a result, people or businesses may …",
        "The next effect could be …",
        "This could make the problem worse by …"
      ],
      [
        "Explain what might happen as a result of the evidence.",
        "Explain the next effect and why it matters."
      ],
      [
        "Explain what might happen as a result of the evidence.",
        "Explain the next effect and why it matters."
      ],
      "Explain cause and effect."
    ],
    [
      "Tell us what you want the UN to do and how it could reduce the problem.",
      "Tell us what you want the UN to do and how it could reduce the problem.",
      "We urge the Security Council to call for a ceasefire. Stopping further attacks could help restore shipping and oil supplies, easing pressure on prices.",
      [
        "Given the evidence, this action makes sense because …",
        "This could help solve the problem by …",
        "By addressing the cause, this step could …",
        "If this action succeeds, it could …",
        "The benefit of this response would be …",
        "This approach could reduce the risk of …",
        "Taking this step could help restore …",
        "Such a response could limit further …",
        "We support this action because it targets …",
        "This is a practical way to …"
      ],
      [
        "Choose or confirm a UN action.",
        "Explain how it could reduce the problem you described."
      ],
      [
        "Choose or confirm a UN action.",
        "Explain how it could reduce the problem you described."
      ],
      "Reach a conclusion based on the evidence."
    ]
  ]
};
const L3_UNSC_ACTIONS={
 "talks": {
  "label": "Peace negotiations",
  "clause": "recommend peace negotiations",
  "group": "Peaceful steps",
  "law": "Articles 33 and 36",
  "description": "Recommend talks or mediation between the parties. The Council can encourage an agreement, not guarantee one."
 },
 "ceasefire": {
  "label": "Ceasefire",
  "clause": "call for a ceasefire",
  "group": "Peaceful steps",
  "law": "Article 40",
  "description": "Call for fighting to stop to prevent the situation getting worse. The Council cannot promise that every side will comply."
 },
 "civilians": {
  "label": "Protection of civilians",
  "clause": "call for the protection of civilians",
  "group": "Peaceful steps",
  "law": "Articles 36 and 40",
  "description": "Call on the parties to protect civilians and essential services, and respect international humanitarian law."
 },
 "investigate": {
  "label": "Investigation",
  "clause": "launch an investigation into the reported attacks",
  "group": "Peaceful steps",
  "law": "Article 34",
  "description": "Investigate a dispute or situation to understand what happened and whether it threatens international peace."
 },
 "sanctions": {
  "label": "Targeted economic sanctions",
  "clause": "impose targeted economic sanctions",
  "group": "Non-military pressure",
  "law": "Articles 39 and 41",
  "description": "After determining a threat to or breach of peace, the Council can require members to restrict specified economic activities or freeze designated assets. Explain the target and why this would help."
 },
 "embargo": {
  "label": "Arms embargo",
  "clause": "impose an arms embargo",
  "group": "Non-military pressure",
  "law": "Articles 39 and 41",
  "description": "After the required peace and security determination, the Council can restrict the supply of weapons to designated parties. Explain who would be affected and why."
 },
 "travel": {
  "label": "Travel bans",
  "clause": "impose travel bans",
  "group": "Non-military pressure",
  "law": "Articles 39 and 41",
  "description": "After the required peace and security determination, the Council can require members to restrict travel by designated individuals. Explain whose travel would be restricted and why."
 }
};
const L3_COUNTRY_ACTION_CUES={
 "united-states": "Your statement condemns Iran’s attacks, defends US actions under Article 51, and asks the Council to put pressure on Iran and protect people and shipping.",
 "france": "Your statement calls for Iran to stop attacking its neighbours and for talks leading to a lasting agreement that can be checked.",
 "colombia": "Your statement condemns the US and Israeli attacks on Iran as well as attacks on the Gulf countries. It calls for all sides to stop fighting and work towards a lasting agreement.",
 "china": "Your statement opposes both the initial US and Israeli attacks and Iran’s attacks on Gulf countries. It calls for an end to military action and a return to talks by all sides.",
 "dr-congo": "Your statement represents three African members, opposes attacks on Gulf countries and Jordan, and supports international law, de-escalation and renewed talks.",
 "united-kingdom": "Your statement opposes Iran’s attacks, describes defensive support for regional partners, and calls for an end to attacks, respect for law and safe shipping.",
 "bahrain": "Your statement describes attacks on Bahrain and its neighbours, calls for attacks to stop, and prioritises protection of civilians, independence and safe shipping.",
 "russia": "Your statement argues the Council should consider the causes of the wider conflict, not blame only Iran, and calls for every side to stop military action and return to talks.",
 "pakistan": "Your statement opposes attacks on both the Gulf countries and Iran, and calls for safe shipping, an end to fighting and peaceful talks.",
 "panama": "Your statement opposes Iran’s attacks on countries that wish to stay out of the conflict and calls for an end to attacks and safe, open shipping routes."
};
const L3_COUNTRY_CREDIBILITY={
  "united-states": "Your statement says the US will work with other countries to hold Iran responsible. Explain why that promise matters.",
  "france": "Your statement says France and its European partners are ready to help reach an agreement. Explain why their willingness to help makes France worth listening to.",
  "colombia": "Your statement says the same rules should apply to countries Colombia agrees with and those it disagrees with. Explain why judging everyone fairly builds trust.",
  "china": "Your statement says China opposes attacks on ordinary people and will keep working towards peace. Explain why that promise matters.",
  "dr-congo": "Your statement speaks for three African members of the UN. Explain why speaking for other countries gives your words weight.",
  "united-kingdom": "Your statement says the UK has worked with regional partners to provide defensive support. Explain why that experience makes the UK worth listening to.",
  "bahrain": "Your statement describes Bahrain’s own experience of the attacks. Explain why people should listen to a country that has been directly affected.",
  "russia": "Your statement says Russia has worked to reduce the fighting and wants all sides considered. Explain why that stated commitment matters.",
  "pakistan": "Your statement says Iran is Pakistan’s neighbour and calls for protection of all affected countries. Explain why this relationship or commitment matters.",
  "panama": "Your statement says smaller and larger countries deserve the same respect for their independence. Explain why treating countries fairly builds trust."
};
const L3_LEGACY_MODELS=["As Harbourland’s delegate, I have a duty to speak honestly about this conflict. We will apply the same standards to our own country and to others.", "Our delegation opposes Iran’s attacks on its neighbours. We base our position on the duty of every country to respect international law.", "Red Cross President Mirjana Spoljaric has stressed that the rules of war must be followed. Her role in a humanitarian organisation gives her advice authority on protecting civilians.", "We urge the Security Council to recommend peace negotiations. Our delegation supports this step because it gives all parties a chance to meet their responsibilities under international law.", "Harbourland is deeply concerned about people living through Iran’s attacks on its neighbours. Imagine the fear of a parent who cannot be sure their child is safe.", "The UN human rights chief described damage to services such as water systems and airports in the Gulf and Jordan. Imagine families trying to meet their basic needs when these services are disrupted.", "No family should have to suffer because of a war they did not choose. Our delegation believes that protecting innocent lives must come before political disagreements.", "We urge the Security Council to call for the protection of civilians. Our country supports this action because families deserve safety and the chance to rebuild their lives.", "Harbourland opposes Iran’s attacks because disruption to energy supplies can affect countries far from the conflict. The Council must consider how reduced production affects trade.", "The International Energy Agency reported that Gulf oil production had fallen by at least ten million barrels per day by 12 March. This indicates a major reduction in available supply.", "When less oil is available, fuel prices may rise. This can raise transport costs for households and businesses, which is why our delegation wants to limit further disruption.", "We urge the Security Council to call for a ceasefire. Our country supports this step because ending the fighting could reduce the risk of further damage to energy supplies.", "As Harbourland’s delegate, I owe this Council an honest account of our position. We must follow the same rules we ask others to respect.", "Our delegation condemns Iran’s attacks on its neighbours. We base that judgement on respect for international law, not on which countries are our friends.", "Red Cross President Mirjana Spoljaric says that following the rules of war is an obligation. Her humanitarian role gives her advice authority on protecting people during war.", "We urge the Security Council to recommend peace negotiations. Our delegation supports this step because a fair agreement must hold every party to those same rules.", "Harbourland is deeply concerned for families facing Iran’s attacks on neighbouring countries. Imagine fearing for your children’s safety every time you hear an alarm.", "Think of the families who depend on those services each day.", "No parent should have to fear for their children because of a war they did not choose. Our delegation believes their safety must be at the heart of our response.", "We urge the Security Council to call for the protection of civilians. Our country supports this action because families deserve to feel safe again.", "Harbourland opposes Iran’s attacks because disruption to energy supplies reaches far beyond the Gulf. Reduced production can affect countries that are not involved in the fighting.", "The International Energy Agency reported that Gulf oil production had been cut by at least 10 million barrels a day by 12 March. That means less oil is available to buyers.", "When supplies fall, prices may rise, making transport and goods more expensive. Continued fighting could increase these costs for households and businesses worldwide.", "We urge the Security Council to call for a ceasefire. Our country supports this action because stopping further attacks could limit disruption to energy supplies.", "As the representative of Harbourland, I address this Council with respect for the views of every delegation. We share a responsibility to protect peace, even when our nations disagree.", "Our delegation opposes Iran’s attacks on its neighbours. We believe that no nation should violate another country’s independence or target civilians.", "Red Cross President Mirjana Spoljaric reminds us that following the rules of war is an obligation. Her humanitarian role makes her advice on protecting civilians worth listening to.", "We urge the Security Council to recommend peace negotiations. Our delegation supports this step because talks could establish commitments to respect neighbouring countries’ borders and protect civilians.", "Harbourland is deeply concerned for families living through Iran’s attacks on neighbouring countries. Imagine a parent wondering whether their child will return home safely.", "Damage to water systems puts essential daily supplies at risk.", "Every person deserves access to the basic necessities of life. Our nation believes that protecting those needs should come before political differences.", "We urge the Security Council to call for the protection of civilians. Our delegation supports this step to help prevent further damage to the services families depend on.", "Harbourland opposes Iran’s attacks because the conflict threatens international energy supplies. Our concern is that continued disruption could make everyday goods more expensive.", "The International Energy Agency reported that Gulf oil production had fallen by at least 10 million barrels per day by 12 March. The same report linked these cuts to shipping disruption and limited storage.", "When less oil is available, fuel prices may rise. More expensive fuel can increase transport costs, which can push up the price of goods.", "We urge the Security Council to call for a ceasefire. Our country supports this step because stopping further attacks could help limit disruption to energy supplies.", "Our delegation commits to judging all parties by the same rules, including our own partners. By accepting the same standards ourselves, we give the Council a reason to trust our judgement."];
const L3_OWN_ETHOS_MODEL="Our country has worked with other nations to help defend our partners in the region. That practical experience gives us a reason to be heard when we discuss their safety.";
function l3SpeechDraft(){const d=l3Data(),id=l3CountryId();d.speechDrafts=d.speechDrafts||{};const sp=d.speechDrafts[id]||(d.speechDrafts[id]={text:'',appeal:'',slide:1});let changed=false;if(!sp.parts){if(clean(sp.text))sp.previousFreeform=sp.text;sp.parts={ethos:['','','',''],pathos:['','','',''],logos:['','','','']};changed=true}for(const k of Object.keys(M.appeals)){const old=Array.isArray(sp.parts[k])?sp.parts[k]:[];if(old.length!==4||old.some(x=>typeof x!=='string')){sp.parts[k]=Array.from({length:4},(_,i)=>typeof old[i]==='string'?old[i]:'');changed=true}}if(!M.appeals[sp.appeal])sp.appeal='';if(!sp.actionByAppeal||typeof sp.actionByAppeal!=='object'){sp.actionByAppeal={};changed=true}if(l3SeedAction(sp,sp.appeal)){sp.text=l3CombinedSpeech(sp);changed=true}if(!sp.reviewByAppeal||typeof sp.reviewByAppeal!=='object'){sp.reviewByAppeal={};changed=true}if(!['answers','slides','country'].includes(sp.evidenceTab)){sp.evidenceTab='answers';changed=true}if(!['text','image'].includes(sp.evidenceMode)){sp.evidenceMode='text';changed=true}if(!L3.evidenceSlides.some(x=>x.id===Number(sp.slide))){sp.slide=L3.evidenceSlides.find(x=>x.appeal===sp.appeal)?.id||1;changed=true}if(!sp.stepByAppeal||typeof sp.stepByAppeal!=='object'||Array.isArray(sp.stepByAppeal)){sp.stepByAppeal={};changed=true}if(sp.appeal&&!Number.isInteger(sp.stepByAppeal[sp.appeal])){const next=[0,1,2,3].find(i=>!l3StepReady(sp,i));sp.stepByAppeal[sp.appeal]=next??3;changed=true}if(sp.writingStage==='review'&&l3DraftReady(sp)&&!l3EditRecord(sp)){l3OpenEdit(sp);changed=true}if(sp.appeal&&sp.evidenceFocusVersion!==1){sp.evidenceFocusVersion=1;if(!l3IsReviewStage(sp))l3ApplyFocus(sp);changed=true}if(changed)saveNow();return sp}
function l3SelectedAction(sp){return L3_UNSC_ACTIONS[sp?.actionByAppeal?.[sp.appeal]]||null}
function l3ActionSentence(sp){const action=l3SelectedAction(sp);return action?`We urge the Security Council to ${action.clause}.`:''}
function l3PartText(sp,i){const value=String(sp.parts?.[sp.appeal]?.[i]||'').trim();return i===3?[l3ActionSentence(sp),value].filter(Boolean).join(' '):value}
function l3CombinedSpeech(sp){return [0,1,2,3].map(i=>l3PartText(sp,i)).filter(Boolean).join(' ')}
function l3NormalModel(text){return String(text||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}']+/gu,' ').trim()}
const L3_MODEL_SENTENCES=Object.values(L3_APPEAL_SCAFFOLDS).flatMap(parts=>parts.map(p=>p[2])).concat(L3_OWN_ETHOS_MODEL,L3_LEGACY_MODELS).flatMap(l3SentenceUnits);
const L3_ALLOWED_ACTION_SENTENCES=new Set(Object.values(L3_UNSC_ACTIONS).map(action=>l3NormalModel(`We urge the Security Council to ${action.clause}.`)));
const L3_SOURCE_TEXTS=[...L3.evidenceSlides.map(x=>x.lines.join(' ')),...Object.values(L3.countries).map(x=>x.paragraphs.join(' '))].map(t=>' '+l3NormalModel(t)+' ');
const L3_PROTECTED_MODEL_SENTENCES=L3_MODEL_SENTENCES.filter(x=>!L3_ALLOWED_ACTION_SENTENCES.has(x)&&!L3_SOURCE_TEXTS.some(t=>t.includes(' '+x+' ')));
function l3ContainsModel(text){const norm=l3NormalModel(text);return /\bharbourland\b/i.test(norm)||L3_PROTECTED_MODEL_SENTENCES.some(x=>(' '+norm+' ').includes(' '+x+' '))}
function l3DraftHasModel(sp){return (sp.parts?.[sp.appeal]||[]).some(l3ContainsModel)}
function l3DraftReady(sp){return !!(M.appeals[sp?.appeal]&&Array.isArray(sp.parts?.[sp.appeal])&&sp.parts[sp.appeal].length===4&&sp.parts[sp.appeal].slice(0,3).every(hasTwoFullSentences)&&l3SelectedAction(sp)&&sentenceLikeCount(sp.parts[sp.appeal][3])>=1&&!l3DraftHasModel(sp))}
// A final edit is independent of the scaffold; each appeal keeps its own edited copy.
function l3EditRecord(sp){return sp?.editByAppeal?.[sp.appeal]||null}
function l3NewEdit(sp){const pieces=[0,1,2,3].map(i=>l3PartText(sp,i)),text=pieces.join(' ');let pos=0;const ends=pieces.map((p,i)=>(pos+=p.length+(i<3?1:0)));sp.editByAppeal=sp.editByAppeal||{};return sp.editByAppeal[sp.appeal]={text,source:text,ends}}
function l3EditEnds(record){const len=record.text.length,old=record.ends||[];let prev=0;return [0,1,2,3].map(i=>{prev=i===3?len:Math.min(len,Math.max(prev,Number.isFinite(old[i])?old[i]:prev));return prev})}
const l3EditHistory=new WeakMap();
function l3EditReplace(record,next){const old=record.text;if(old===next)return;const ends=l3EditEnds(record);let history=l3EditHistory.get(record);if(!history){history=new Map();l3EditHistory.set(record,history)}history.set(old,ends);while(history.size>40)history.delete(history.keys().next().value);if(history.has(next)){record.ends=[...history.get(next)];record.text=next;return}let start=0,tail=0;while(start<old.length&&start<next.length&&old[start]===next[start])start++;while(tail<old.length-start&&tail<next.length-start&&old[old.length-1-tail]===next[next.length-1-tail])tail++;const end=old.length-tail,inserted=next.length-start-tail,delta=next.length-old.length;let remap=b=>b<=start?b:b>=end?b+delta:start+inserted;const m=end-start,n=inserted;if(m&&n&&m*n<=1600000&&ends.slice(0,3).some(b=>b>start&&b<end)){// Preserve matching text across multiple edits, e.g. when a student pastes a revised version.
 const width=n+1,dp=new Uint32Array((m+1)*width);for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i*width+j]=old[start+i]===next[start+j]?1+dp[(i+1)*width+j+1]:Math.max(dp[(i+1)*width+j],dp[i*width+j+1]);if(dp[0]>=Math.min(m,n)*.45){const positions=new Uint32Array(m+1);let i=0,j=0;while(i<m){positions[i]=j;if(j<n&&old[start+i]===next[start+j]){i++;j++}else if(j<n&&dp[i*width+j+1]>dp[(i+1)*width+j])j++;else i++}positions[m]=n;remap=b=>b<=start?b:b>=end?b+delta:start+positions[b-start]}}
 record.ends=ends.map((b,i)=>i===3?next.length:remap(b));record.text=next}
function l3EditHighlight(record){let start=0;return l3EditEnds(record).map((end,i)=>{const text=record.text.slice(start,end);start=end;return `<span class="l3-edit-colour-${i}">${e(text)}</span>`}).join('')+'&#8203;'}
let l3EditorObserver=null,l3ObservedField=null;
function l3SyncEditor(update=true){const field=document.getElementById('l3FinalSpeech'),mirror=document.getElementById('l3EditHighlight');if(!field||!mirror){l3EditorObserver?.disconnect();l3ObservedField=null;return}if(field!==l3ObservedField&&typeof ResizeObserver!=='undefined'){l3EditorObserver?.disconnect();l3ObservedField=field;l3EditorObserver=new ResizeObserver(()=>l3SyncEditor(false));l3EditorObserver.observe(field)}const record=l3EditRecord(l3SpeechDraft());if(update&&record)mirror.innerHTML=l3EditHighlight(record);mirror.style.width=field.clientWidth+'px';mirror.style.height=field.clientHeight+'px';mirror.scrollTop=field.scrollTop;mirror.scrollLeft=field.scrollLeft}
function l3ReviewComplete(sp){if(!l3DraftReady(sp)||sp.writingStage!=='review')return false;const r=l3EditRecord(sp);if(r)return r.source===l3CombinedSpeech(sp)&&!!clean(r.text)&&!l3ContainsModel(r.text);const legacy=sp.reviewByAppeal?.[sp.appeal];return !!(legacy?.opened&&legacy.snapshot===l3CombinedSpeech(sp)&&clean(sp.text)&&!l3ContainsModel(sp.text))}
function l3SpeechPartsReady(sp){return l3ReviewComplete(sp)}
function l3ResetReview(sp){sp.writingStage='draft'}
function l3IsReviewStage(sp){return sp.writingStage==='review'&&l3DraftReady(sp)&&!!l3EditRecord(sp)}
function l3DisplaySpeech(sp){return l3IsReviewStage(sp)?l3EditRecord(sp).text:l3CombinedSpeech(sp)}
function l3OpenEdit(sp){const current=l3CombinedSpeech(sp);let r=l3EditRecord(sp);if(!r||r.source!==current&&r.text===r.source)r=l3NewEdit(sp);sp.writingStage='review';sp.text=r.text;return r}
// The main twelve-minute activity timer remains authoritative. Section budgets are pacing guides.
const L3_STEP_SECONDS=150;
function l3StepIndex(sp){return Math.min(3,Math.max(0,Number(sp.stepByAppeal?.[sp.appeal])||0))}
function l3StepReady(sp,i){if(!M.appeals[sp.appeal]||!sp.parts?.[sp.appeal])return false;const value=sp.parts[sp.appeal][i];return !l3ContainsModel(value)&&(i===3?!!l3SelectedAction(sp)&&sentenceLikeCount(value)>=1:hasTwoFullSentences(value))}
function l3StepClock(sp){const rec=timerRecord('l3-speech');if(!rec?.startedAt||!M.appeals[sp.appeal])return null;const step=l3IsReviewStage(sp)?4:l3StepIndex(sp),now=Date.now();let p=rec.l3StepPacing;if(!p||!Array.isArray(p.used)||p.used.length!==4){p=rec.l3StepPacing={used:[0,0,0,0],step,enteredAt:now};saveNow()}else if(p.step!==step){if(Number.isInteger(p.step)&&p.step>=0&&p.step<4)p.used[p.step]=Math.max(0,Number(p.used[p.step])||0)+Math.max(0,now-(Number(p.enteredAt)||now))/1000;p.step=step;p.enteredAt=now;saveNow()}return p}
function l3MicroRemaining(sp){const total=timerRemainingSeconds('l3-speech')??720,p=l3StepClock(sp);if(!p)return 0;if(p.step===4)return total;const spent=(Number(p.used[p.step])||0)+Math.max(0,Date.now()-p.enteredAt)/1000;return Math.max(0,Math.min(total,Math.ceil(L3_STEP_SECONDS-spent)))}
function l3MicroMarkup(sp){const remaining=l3MicroRemaining(sp);return `<div class="l3-micro-timer ${remaining===0?'at-limit':''}" aria-label="Suggested section time remaining"><span>Section time</span><strong id="l3MicroClock">${formatTimer(remaining)}</strong></div>`}
function l3UpdateMicroTimer(){const clock=document.getElementById('l3MicroClock');if(state?.route!=='l3-speech'||!clock)return;const remaining=l3MicroRemaining(l3SpeechDraft());clock.textContent=formatTimer(remaining);clock.closest('.l3-micro-timer')?.classList.toggle('at-limit',remaining===0)}
function l3StepNav(sp){const ap=M.appeals[sp.appeal],idx=l3StepIndex(sp),ready=l3DraftReady(sp);return `<div class="l3-step-header"><div class="l3-step-status"><div><strong class="l3-current-letter"><span>${e(ap.parts[idx].letter)}</span><span class="l3-current-name">${e(ap.parts[idx].name)}</span></strong></div>${l3MicroMarkup(sp)}</div><nav class="l3-step-track" aria-label="Choose a writing section">${ap.parts.map((part,i)=>`<button type="button" class="button quiet ${idx===i?'l3-active':''}" data-action="l3-part-jump" data-target="l3Part${i}" aria-current="${idx===i?'step':'false'}" title="${a(part.name)}" aria-label="${a(part.letter+' — '+part.name)}"><span>${e(part.letter)}</span></button>`).join('')}${idx<3?`<button type="button" class="button primary l3-sticky-next" data-action="l3-part-jump" data-target="l3Part${idx+1}">Next →</button>`:''}<button type="button" class="button ${idx===3?'primary':'quiet'} l3-edit-nav" data-action="l3-open-review" ${idx<3?'data-l3-early-edit':''} ${idx<3&&!ready?'hidden':''} ${ready?'':'disabled'}>Edit speech</button></nav></div>`}
function l3WritingInventory(){const sp=l3SpeechDraft(),ap=M.appeals[sp.appeal];if(!ap)return [{id:'l3-choose-appeal',label:'Choose an appeal',original:'Choose how you will persuade the Council',simple:'Choose trust, feelings or facts.',whatToDo:'Choose one appeal to begin its first writing section.'}];if(l3IsReviewStage(sp))return [{id:'l3-review',label:'Final edit',original:'Read and improve your speech',simple:'Read and improve your whole speech.',whatToDo:'Edit your speech directly. Improve the flow, remove repetition and keep your country’s position and action clear.',hints:[]}];const i=l3StepIndex(sp),part=ap.parts[i],[original,simple,model,starters,cues,scues]=L3_APPEAL_SCAFFOLDS[sp.appeal][i];return [{id:`l3-${sp.appeal}-${i}`,label:part.name,original:isSophiaPath()?simple:original,simple,whatToDo:(isSophiaPath()?scues:cues).map((x,j)=>`Sentence ${j+1}: ${x}`).join(' '),hints:starters}]}
function l3EvidenceSlide(sp){return L3.evidenceSlides.find(x=>x.id===Number(sp.slide))||L3.evidenceSlides[0]}
// Original slide image with a native selectable HTML text layer. Positions come from the rendered PowerPoint.
const l3SlideMeasure=document.createElement('canvas').getContext('2d');
function l3SlideTextMarkup(slide){return (slide.textLayer||[]).map(([text,x,y,w,size,height,bold,italic,serif,block,line])=>{const family=serif?'"Noto Serif", Georgia, serif':'Arial, sans-serif',style=italic?'italic':'normal',weight=bold?'700':'400';let scale=1;if(l3SlideMeasure){l3SlideMeasure.font=`${style} ${weight} 1000px ${family}`;const measured=l3SlideMeasure.measureText(text).width;scale=measured>0?w/(size*measured/1000):1}return `<span class="l3-slide-text-run" data-block="${block}" data-line="${line}" style="left:${x}%;top:${y}%;font-size:${size}cqw;line-height:${height}cqw;font-family:${a(family)};font-style:${style};font-weight:${weight};transform:scaleX(${scale.toFixed(5)})">${e(text)}</span>`}).join('')}
function l3SelectableSlide(slide,src){return `<div class="l3-slide-canvas" role="group" aria-label="${a(slide.appeal+' evidence: '+slide.title)}"><img class="l3-evidence-image" src="${a(src||slide.image)}" alt="" draggable="false" width="1601" height="900"><div class="l3-slide-text-layer" aria-label="Selectable slide text">${l3SlideTextMarkup(slide)}</div></div>`}
function l3CopySlideSelection(ev){const sel=window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount||!ev.clipboardData)return;const r=sel.getRangeAt(0),node=n=>n.nodeType===1?n:n.parentElement,layer=node(r.startContainer)?.closest('.l3-slide-text-layer');if(!layer||layer!==node(r.endContainer)?.closest('.l3-slide-text-layer'))return;let text='',prev=null;for(const span of layer.querySelectorAll('.l3-slide-text-run')){if(!r.intersectsNode(span))continue;const t=span.firstChild;if(!t)continue;const start=r.startContainer===t?r.startOffset:0,end=r.endContainer===t?r.endOffset:t.length;const part=t.data.slice(start,end);if(!part)continue;if(prev&&prev.dataset.block!==span.dataset.block)text=text.trimEnd()+'\n';else if(prev&&prev.dataset.line!==span.dataset.line&&!/\s$/.test(text)&&!/^\s/.test(part))text+=' ';text+=part;prev=span}if(text){ev.clipboardData.setData('text/plain',text);ev.preventDefault()}}
function l3SpeechSlideMarkup(sp){const appeal=l3EvidenceSlide(sp).appeal;return `<div class="l3-slide-gallery">${L3.evidenceSlides.filter(x=>x.appeal===appeal).sort((x,y)=>Number(y.id===Number(sp.slide))-Number(x.id===Number(sp.slide))).map(slide=>`<figure class="l3-evidence-slide" data-slide-id="${slide.id}"><div class="l3-slide-tools"><button type="button" class="button quiet small l3-slide-link" data-l3-enlarge="${slide.id}" aria-label="Enlarge ${a(slide.title)}">Enlarge ↗</button></div>${l3SelectableSlide(slide)}</figure>`).join('')}</div>`}
function l3EvidenceBody(c,sp){const d=l3Data();if(sp.evidenceTab==='country')return `<section class="l3-evidence-pane"><h2>${e(c.name)}</h2>${sp.appeal==='ethos'&&l3StepIndex(sp)===2&&!l3IsReviewStage(sp)?`<p class="l3-country-credibility-focus">${e(L3_COUNTRY_CREDIBILITY[l3CountryId()]||'Look for a real action, responsibility or commitment.')}</p>`:''}<div class="l3-reference-reading">${c.paragraphs.map(p=>`<p>${e(p)}</p>`).join('')}</div><p class="l3-evidence-source">${e(c.source||'')}</p></section>`;if(sp.evidenceTab==='slides'){const appeal=l3EvidenceSlide(sp).appeal;return `<section id="l3EvidenceSlides" class="l3-evidence-pane"><div class="l3-evidence-filters" role="group" aria-label="Choose slides by persuasive appeal">${['ethos','pathos','logos'].map(k=>`<button type="button" class="button quiet small ${appeal===k?'l3-active':''}" aria-pressed="${appeal===k}" data-action="l3-evidence-appeal" data-appeal="${k}">${e(M.appeals[k].name)}</button>`).join('')}</div><p class="l3-slide-copy-hint">Select text to copy. Enlarge if needed.</p>${l3SpeechSlideMarkup(sp)}</section>`}const qAnswers=L3.prompts.map((q,i)=>`<article class="l3-note-card" id="l3EvidenceNote${i}"><h3>${e(['Country position','Reason','Earlier UNSC action','Supporting words or evidence','Suggested appeal'][i])}</h3><p class="prewrap l3-note-answer">${e(i===2&&l3CountryActionKey()?L3_UNSC_ACTIONS[l3CountryActionKey()].label:d.countryAnswers[i]||'Not answered yet')}${i===2&&!l3CountryActionKey()&&d.countryAnswers[i]?' (Earlier note; action not confirmed)':''}</p>${(i===2||i===4)&&clean(d.countrySentences[i])?`<p class="prewrap l3-note-answer">${e(d.countrySentences[i])}</p>`:''}${i===2&&sp.appeal&&sp.actionByAppeal[sp.appeal]!==l3CountryActionKey()?`<p class="l3-current-action-note"><strong>Current speech choice:</strong> ${e(l3SelectedAction(sp)?.label||'Not selected yet')}</p>`:''}</article>`);const relevant=l3FocusSpec(sp)?.notes||[0,1,2,3,4],notes=relevant.map(i=>qAnswers[i]).join(''),other=qAnswers.filter((_,i)=>!relevant.includes(i)).join('');const quizzes=Object.entries(L3.quizzes).map(([route,qs])=>`<details class="l3-evidence-accordion"><summary>${route==='l3-triad'?'Earlier answers · Triad practice':'Earlier answers · UN video quiz'}</summary>${qs.map(q=>{const z=d.quizzes?.[route]||{},v=z.answers?.[q.id],checked=z.checks?.[q.id];return `<div class="l3-previous-quiz"><strong>${e(isSophiaPath()?q.simple:q.question)}</strong><p>${e(q.options[v]||'Not answered')} ${checked===true?'✓':checked===false?' · Needs correction':' · Not checked'}</p></div>`}).join('')}</details>`).join('');return `<section class="l3-evidence-pane" id="l3PreviousAnswers"><h2>Your country notes</h2>${notes}${other?`<details class="l3-evidence-accordion"><summary>Other country answers</summary>${other}</details>`:''}${quizzes}</section>`}
const L3_EVIDENCE_FOCUS={
 ethos:[{tab:'answers',notes:[0,1],label:'Your country and its beliefs'},{tab:'answers',notes:[0,1,3],label:'Your position and reason'},{tab:'slides',slide:8,notes:[1,3],label:'Trusted voices',alternate:true},{tab:'answers',notes:[2,1],label:'Your chosen UN action'}],
 pathos:[{tab:'answers',notes:[0,1,3],label:'Who your country cares about'},{tab:'slides',slide:5,notes:[3],label:'Real effects on people'},{tab:'answers',notes:[1,3,0],label:'What your country cares about'},{tab:'answers',notes:[2,1],label:'Your chosen UN action'}],
 logos:[{tab:'answers',notes:[0,1,3],label:'Your position and reason'},{tab:'slides',slide:2,notes:[3],label:'Facts and figures'},{tab:'slides',slide:2,notes:[1,3],label:'Use your evidence to explain the effect'},{tab:'answers',notes:[2,1],label:'Your chosen UN action'}]
};
function l3FocusSpec(sp){return sp.appeal&&!l3IsReviewStage(sp)?L3_EVIDENCE_FOCUS[sp.appeal]?.[l3StepIndex(sp)]:null}
function l3ApplyFocus(sp,keepSlide=false){const f=l3FocusSpec(sp);if(!f)return;const prior=sp.evidenceTab;sp.evidenceTab=f.tab;if(f.slide&&!(keepSlide&&prior==='slides'&&l3EvidenceSlide(sp).appeal===sp.appeal))sp.slide=f.slide;saveNow()}
function l3FocusMarkup(sp){const f=l3FocusSpec(sp);if(!f)return '';return `<div class="l3-evidence-focus"><span>For this part</span><button type="button" class="button quiet small" data-action="l3-focus-evidence">${e(f.label)} \u2192</button>${f.alternate?'<button type="button" class="button quiet small" data-action="l3-evidence-tab" data-tab="country">Country credibility</button>':''}</div>`}
function l3EvidenceHeader(c,sp){return `<div class="reference-window-title"><span>FIND THE EVIDENCE YOU NEED</span><strong>${e(c.name)} · reference</strong></div><div class="l3-evidence-tabs" role="group" aria-label="Choose evidence source">${[['answers','My answers'],['slides','Evidence slides'],['country','Country statement']].map(([key,label])=>`<button class="button quiet small ${sp.evidenceTab===key?'l3-active':''}" type="button" data-action="l3-evidence-tab" data-tab="${key}" aria-pressed="${sp.evidenceTab===key}">${label}</button>`).join('')}</div>${l3FocusMarkup(sp)}`}
function l3SpeechRail(c,sp){return `<aside class="reference-rail speech-source-rail sectioned-reference persistent-reference l3-speech-reference" aria-label="Supporting evidence"><div class="speech-source-head">${l3EvidenceHeader(c,sp)}</div><div class="speech-source-scroll" tabindex="0" role="region" aria-label="Scroll supporting evidence">${l3EvidenceBody(c,sp)}</div></aside>`}
function l3RefreshEvidence(sp,kind){const c=L3.countries[l3CountryId()],rail=app.querySelector('.l3-speech-reference'),head=rail?.querySelector('.speech-source-head'),scroll=rail?.querySelector('.speech-source-scroll');if(!c||!head||!scroll)return;const oldTop=scroll.scrollTop,oldSlideIds=[...scroll.querySelectorAll('.l3-evidence-slide')].map(el=>el.dataset.slideId).join(','),sameReading=sp.evidenceTab==='country'&&!!scroll.querySelector('.l3-reference-reading');if(kind==='tab'||kind==='context'){head.innerHTML=l3EvidenceHeader(c,sp)}scroll.innerHTML=l3EvidenceBody(c,sp);const newSlideIds=[...scroll.querySelectorAll('.l3-evidence-slide')].map(el=>el.dataset.slideId).join(','),keepPosition=kind==='context'&&((oldSlideIds&&oldSlideIds===newSlideIds)||sameReading);scroll.scrollTop=(kind==='mode'||kind==='action'||keepPosition)?oldTop:0;enhanceButtonIcons();const target=kind==='tab'?head.querySelector(`[data-tab="${sp.evidenceTab}"]`):kind==='appeal'?scroll.querySelector(`[data-appeal="${l3EvidenceSlide(sp).appeal}"]`):kind==='slide'?scroll.querySelector(`[data-slide="${sp.slide}"]`):scroll.querySelector(`[data-mode="${sp.evidenceMode}"]`);target?.focus({preventScroll:true})}
function l3ModelMarkup(sp,i,example){const own=sp.appeal==='ethos'&&i===2;const citation=own?'Source: ICRC (Red Cross), 28 Feb 2026 · Rules of War slide.':sp.appeal==='pathos'&&i===1?'Source: UN Human Rights Office, 25 Mar 2026 · Disruption to Everyday Life slide.':sp.appeal==='logos'&&i===1?'Source: International Energy Agency, 12 Mar 2026 · Global and Local Disruptions slide.':'';return `<div class="l3-part-example" data-l3-model draggable="false"><strong>Example · Harbourland (practice country)</strong>${own?'<span class="l3-model-label">Option: use a trusted authority</span>':''}<p>${e(example)}</p>${citation?`<small>${e(citation)}</small>`:''}${own?`<details class="l3-model-alt"><summary>Alternative: use your country’s experience</summary><p>${e(L3_OWN_ETHOS_MODEL)}</p><small>Example based on the supplied United Kingdom statement. Use evidence from your own country.</small></details>`:''}</div>`}
function l3ActionDetails(sp){const x=l3SelectedAction(sp);return x?`<div class="l3-inserted-sentence"><strong>Added to your speech</strong><p id="l3ActionSentence">${e(l3ActionSentence(sp))}</p></div><details class="l3-action-info"><summary>What this action can do</summary><span class="l3-law-label">UN Charter \u00b7 ${e(x.law)}</span><p>${e(x.description)}</p></details>${x.group==='Non-military pressure'?'<p class="l3-action-caution">Check that your country would support this measure. It is your proposal, not an agreed decision.</p>':''}`:`<p class="l3-action-placeholder" role="status">Choose an action first.</p>`}
function l3ActionPicker(sp){return `<section class="l3-action-picker" aria-label="Choose an authorised Council action"><details class="l3-country-fit"><summary>Does this fit ${e(L3.countries[l3CountryId()].name)}’s position?</summary><p>${e(L3_COUNTRY_ACTION_CUES[l3CountryId()]||'Check the country statement and your notes.')}</p><button type="button" class="button quiet small" data-action="l3-evidence-tab" data-tab="country">Read country statement</button></details><label for="l3ActionChoice"><strong>Choose a UN action that fits your country</strong></label><select id="l3ActionChoice" data-l3-action-choice required><option value="">Choose an action…</option>${l3ActionOptions(sp.actionByAppeal[sp.appeal])}</select><div id="l3ActionDetails" aria-live="polite">${l3ActionDetails(sp)}</div><details class="l3-law-details"><summary>What can the Council legally do?</summary><p>Peaceful steps are covered by the UN Charter. Non-military sanctions require the Council to determine a threat to peace, breach of peace or act of aggression. Substantive decisions generally need nine votes and no permanent member veto. Force is a separate last-resort power under Article 42 if non-military measures are inadequate; it is not included in this classroom shortlist.</p><p>Sources: <a href="https://www.un.org/about-us/un-charter/chapter-6" target="_blank" rel="noopener">UN Charter, Chapter VI</a> · <a href="https://www.un.org/about-us/un-charter/chapter-7" target="_blank" rel="noopener">Chapter VII</a> · <a href="https://main.un.org/securitycouncil/en/content/voting-system" target="_blank" rel="noopener">Voting system</a>.</p></details></section>`}
function l3StarterGroup(starters,heading,disabled){return `${heading?`<p class="l3-starter-heading">${e(heading)}</p>`:''}<div class="starter-list starter-buttons">${starters.map(x=>`<button type="button" class="starter-chip" data-starter-text="${a(x)}" ${disabled?'disabled':''}>${e(x)}</button>`).join('')}</div>`}
function l3PartMarkup(sp,ap,part,i){const [question,simple,example,starters,cues,scues]=L3_APPEAL_SCAFFOLDS[sp.appeal][i],q=isSophiaPath()?simple:question,value=sp.parts[sp.appeal][i],isAction=i===3,blocked=isAction&&!l3SelectedAction(sp),own=sp.appeal==='ethos'&&i===2,steps=isSophiaPath()?scues:cues;return `<article class="acronym-part l3-structured-part l3-focused-part" id="l3Part${i}" style="--appeal:${a(ap.colour)}"><div class="part-title"><h3 id="l3PartQuestion${i}">${e(part.letter)} \u2014 ${e(q)}</h3></div>${isAction?l3ActionPicker(sp):''}<label class="l3-part-answer"><strong>${isAction?'Write one sentence explaining your choice':'Write two sentences'}</strong><textarea data-l3-speech-part="${i}" aria-invalid="${l3ContainsModel(value)}" aria-labelledby="l3PartQuestion${i}" rows="4" ${blocked?'disabled':''} placeholder="${isAction?'Explain why this action would help.':'Start writing your own response...'}">${e(value)}</textarea></label><p class="l3-model-warning" data-l3-model-warning="${i}" ${l3ContainsModel(value)?'':'hidden'}>Rewrite the example sentence in your own words.</p><div class="l3-writing-help"><details class="l3-example-help"><summary>Example and writing help</summary><div class="l3-sentence-plan" id="l3SentencePlan${i}">${steps.map((cue,j)=>`<div><span class="l3-cue-num">${j+1}</span><span>${e(cue)}</span></div>`).join('')}</div>${l3ModelMarkup(sp,i,example)}${own?`<p class="l3-own-help">${e(L3_COUNTRY_CREDIBILITY[l3CountryId()]||'Check your country statement for a real responsibility or commitment.')}</p>`:''}</details><details class="sentence-starter-panel"><summary>Optional sentence starters</summary>${own?l3StarterGroup(starters.slice(0,4),'Your country: what it has done or promised',blocked)+l3StarterGroup(starters.slice(4,8),'Your country: why that builds trust',blocked)+l3StarterGroup(starters.slice(8,12),'Trusted source: what they say',blocked)+l3StarterGroup(starters.slice(12),'Trusted source: why they know about this',blocked):isAction?l3StarterGroup(starters,'Explain why it helps',blocked):l3StarterGroup(starters.slice(0,5),'Sentence 1',blocked)+l3StarterGroup(starters.slice(5),'Sentence 2',blocked)}</details></div></article>`}
function l3StageNav(sp,review){return `<div class="l3-stage-nav" role="group" aria-label="Writing stages"><button type="button" class="button quiet small ${review?'':'l3-active'}" data-action="l3-back-draft" aria-pressed="${!review}">1 · Draft</button><button type="button" class="button quiet small ${review?'l3-active':''}" data-action="l3-open-review" aria-pressed="${review}" ${l3DraftReady(sp)?'':'disabled'}>2 · Edit</button><span class="l3-stage-tip" id="l3StageTip">${review?'Read and improve your whole speech.':'Aim to leave 2 minutes to edit.'}</span></div>`}
function l3ReviewMarkup(sp){const r=l3EditRecord(sp),ap=M.appeals[sp.appeal],stale=r.source!==l3CombinedSpeech(sp);l3StepClock(sp);return `<section class="l3-review-stage l3-free-review" id="l3ReviewStage"><div class="l3-edit-heading"><div><h2>Polish your speech</h2></div></div><p>Read the whole speech. Join ideas, remove repetition and keep your request clear.</p>${stale?`<div class="l3-edit-conflict" role="status"><strong>Your scaffold has changed.</strong><p>Your edited speech is still saved. Keep it and make any needed changes here, or replace it with your updated four sections.</p><div class="inline-actions"><button type="button" class="button secondary small" data-action="l3-keep-edit">Keep edited speech</button><button type="button" class="button quiet small" data-action="l3-rebuild-edit">Use updated scaffold</button></div></div>`:''}<div class="l3-edit-key" aria-label="Colour key for the four original sections">${ap.parts.map((p,i)=>`<span class="l3-edit-colour-${i}">${e(p.letter)} · ${e(p.name)}</span>`).join('')}</div><label for="l3FinalSpeech" class="l3-edit-label">Your speech · edit any part</label><div class="l3-edit-field"><div id="l3EditHighlight" class="l3-edit-mirror" aria-hidden="true">${l3EditHighlight(r)}</div><textarea id="l3FinalSpeech" data-l3-final-speech aria-invalid="${l3ContainsModel(r.text)}" aria-describedby="l3EditHelp" spellcheck="true" rows="10">${e(r.text)}</textarea></div><p id="l3EditHelp" class="l3-edit-help">Colours mark your original sections. Edit anywhere; changes save automatically.</p><p id="l3FinalEditWarning" class="l3-model-warning" role="status" ${l3ContainsModel(r.text)?'':'hidden'}>Rewrite the example sentence in your own words before continuing.</p><div class="l3-edit-actions"><button type="button" class="button quiet small" data-action="l3-back-draft">← Back to scaffold</button><button type="button" class="button primary" data-action="navigate" data-route="l3-download" data-l3-finalise ${l3ReviewComplete(sp)?'':'disabled'}>Finalise speech →</button></div></section>`}
function l3WritingSections(sp){const ap=M.appeals[sp.appeal];if(!ap)return '';const review=l3IsReviewStage(sp),i=l3StepIndex(sp);return review?l3ReviewMarkup(sp):l3StepNav(sp)+`${l3PartMarkup(sp,ap,ap.parts[i],i)}${i===3?`<p class="l3-review-reminder" id="l3DraftStatus" role="status" ${l3DraftReady(sp)?'hidden':''}>${e(l3DraftMessage(sp))}</p>`:''}<details class="l3-step-preview"><summary>Read my speech so far</summary><textarea id="l3SpeechText" rows="5" readonly aria-label="Combined speech preview">${e(l3CombinedSpeech(sp))}</textarea></details>`}
function l3DraftMessage(sp){if(!sp.appeal)return 'Choose your persuasive appeal.';if(l3IsReviewStage(sp)){const r=l3EditRecord(sp);if(r.source!==l3CombinedSpeech(sp))return 'Choose which draft to keep.';if(!clean(r.text))return 'Write your speech before finalising.';if(l3ContainsModel(r.text))return 'Rewrite the example sentence in your own words.';return ''}if(l3DraftHasModel(sp))return 'Rewrite the practice model in your own words before editing.';if(!l3SelectedAction(sp))return 'Choose a UN action.';const missing=M.appeals[sp.appeal].parts.slice(0,3).filter((_,i)=>!l3StepReady(sp,i)).map(p=>p.letter+' — '+p.name);if(missing.length)return 'Write two full sentences in: '+missing.join('; ')+'.';if(!l3StepReady(sp,3))return 'Write a full sentence explaining your chosen action.';return ''}
function renderL3Speech(){const id=l3CountryId(),c=L3.countries[id];if(!c)return shell(`${taskHead('ACTIVITY 4 OF 6 · SPEECH WRITING','Choose your country first','Return to the country activity to choose your delegation.')}<section class="task-card"><button class="button primary" data-action="navigate" data-route="l3-country">Choose your country</button></section>`,{energy:'low'});const sp=l3SpeechDraft();return shell(`<div class="speech-workspace l2-speech-workspace l3-speech-workspace"><section class="task-card quiet l2-speech-writing l3-speech-writing" aria-label="Speech writing panel"><header class="l3-draft-head"><h1>${e(L3_SPEECH_QUESTION)}</h1></header><div class="l3-writing-scroll" tabindex="0" role="region" aria-label="Scroll the speech writing tools"><section class="context-pin"><img src="assets/flags/${a(id)}.svg" alt="Flag of ${a(c.name)}"><div><strong>${e(c.name)}</strong><span>${sp.appeal?e(M.appeals[sp.appeal].name+' · '+M.appeals[sp.appeal].acronym):'Write as your country’s delegate.'}</span></div></section><div class="l3-writing-controls ${sp.appeal?'has-appeal':''}">${sp.appeal?'<details class="l3-change-appeal"><summary>Change appeal</summary>':''}<section class="appeal-chooser modelun l3-appeal-chooser"><h2>Choose your appeal</h2>${Object.entries(M.appeals).map(([key,x])=>`<button type="button" class="appeal-card ${sp.appeal===key?'selected':''}" data-action="l3-writing-appeal" data-appeal="${a(key)}" aria-pressed="${sp.appeal===key}" style="--appeal:${a(x.colour)}"><strong>${e(x.name)}</strong><span>${e(x.acronym)} · ${e(x.short)}</span></button>`).join('')}</section>${sp.appeal?'</details>':''}</div>${sp.previousFreeform?`<details class="l3-previous-draft"><summary>Earlier free-written draft (saved)</summary><p>Use these ideas if helpful; write your own sections below.</p><textarea readonly rows="5" aria-label="Earlier saved draft">${e(sp.previousFreeform)}</textarea></details>`:''}<div id="l3WritingSections">${l3WritingSections(sp)}</div></div></section>${l3SpeechRail(c,sp)}</div><div class="l3-draft-footer"><div class="l3-time-warning" role="status" aria-live="polite" id="l3WritingWarning" hidden></div>${nav('l3-country','l3-download','Finalise speech',!l3Ready('l3-speech'),!l3Ready('l3-speech')?l3DraftMessage(sp):'')}</div>`,{energy:'low'})}
function l3RefreshWriting(sp,target){const wrap=app.querySelector('#l3WritingSections'),panel=app.querySelector('.l3-writing-scroll');if(!wrap||!panel)return;const match=/^l3Part([0-3])$/.exec(target||'');if(match){const prior=l3StepIndex(sp);sp.stepByAppeal[sp.appeal]=Number(match[1]);if(prior!==Number(match[1]))l3ApplyFocus(sp,true);saveNow()}wrap.innerHTML=l3WritingSections(sp);l3RefreshEvidence(sp,'context');ui.simpleQuestionIndex=0;enhanceQuestionUI();enhanceButtonIcons();l3UpdateWriting();l3UpdateMicroTimer();panel.scrollTop=0;const heading=wrap.querySelector(l3IsReviewStage(sp)?'.l3-review-stage h2':'.l3-structured-part h3');if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}if(ui.activeGuide==='plain-talk')updatePlainTalkPanel()}
function l3UpdateActionUI(sp){const details=document.getElementById('l3ActionDetails'),active=!!l3SelectedAction(sp);if(details)details.innerHTML=l3ActionDetails(sp);const field=app.querySelector('[data-l3-speech-part="3"]');if(field)field.disabled=!active;app.querySelectorAll('#l3Part3 .starter-chip').forEach(b=>b.disabled=!active)}
function l3UpdateWriting(){const sp=l3SpeechDraft(),text=l3DisplaySpeech(sp),preview=document.getElementById('l3SpeechText');if(preview)preview.value=text;app.querySelectorAll('[data-l3-speech-part]').forEach(el=>{const i=Number(el.dataset.l3SpeechPart),warning=app.querySelector(`[data-l3-model-warning="${i}"]`);if(warning)warning.hidden=!l3ContainsModel(el.value);el.setAttribute('aria-invalid',String(l3ContainsModel(el.value)))});const ready=l3Ready('l3-speech'),draftReady=l3DraftReady(sp);app.querySelectorAll('[data-action="l3-open-review"]').forEach(b=>{b.disabled=!draftReady;if(b.hasAttribute('data-l3-early-edit'))b.hidden=!draftReady});app.querySelectorAll('.workspace-nav .nav-next button,[data-l3-finalise]').forEach(b=>b.disabled=!ready);const draftStatus=document.getElementById('l3DraftStatus');if(draftStatus){const message=l3DraftMessage(sp);draftStatus.textContent=message;draftStatus.hidden=!message}const warning=document.getElementById('l3FinalEditWarning');if(warning)warning.hidden=!l3ContainsModel(text);const finalField=document.getElementById('l3FinalSpeech');if(finalField)finalField.setAttribute('aria-invalid',String(l3ContainsModel(text)));l3SyncEditor();const b=app.querySelector('.workspace-nav .nav-next button'),note=app.querySelector('.workspace-nav .nav-next .microcopy');if(note&&ready)note.remove();else if(b&&!ready){const msg=note||document.createElement('span');msg.className='microcopy';msg.textContent=l3DraftMessage(sp);if(!note)b.before(msg)}}

// The pre-presentation worksheet contains only work completed up to this point.
function l3CompletedWork(){const d=l3Data(),id=l3CountryId(),sp=d.speechDrafts?.[id],ap=M.appeals[sp?.appeal],groups=[];for(const [route,title] of [['l3-triad','1. Aristotle’s Triad practice'],['l3-un','2. UN video quiz']]){const quiz=l3Questions(route),z=d.quizzes?.[route]||{};groups.push({title,rows:quiz.map((q,i)=>({question:(i+1)+'. '+q.question,answer:q.options[z.answers?.[q.id]]||'Not answered'}))})}groups.push({title:'3. Learn your country',rows:L3.prompts.map((q,i)=>({question:(i+1)+'. '+q[isSophiaPath()?1:0],answer:[d.countryAnswers?.[i],(i===2||i===4)?d.countrySentences?.[i]:null].filter(clean).join('\n')||'Not answered'}))});const rows=[{question:'Speech question (typed before drafting)',answer:d.questionCopy||'Not recorded'},{question:'Chosen persuasive appeal',answer:ap?ap.name+' · '+ap.acronym:'Not selected'}];if(ap&&sp.parts)ap.parts.forEach((part,i)=>rows.push({question:part.letter+' — '+L3_APPEAL_SCAFFOLDS[sp.appeal][i][isSophiaPath()?1:0],answer:l3PartText(sp,i)||'Not answered'}));groups.push({title:'4. Draft your country speech',rows});return {student:state.student?.name||'',classInfo:state.student?.classInfo||'',date:state.student?.date||'',country:L3.countries[id]?.name||'Not selected',appeal:ap?.name||'Not selected',question:L3_SPEECH_QUESTION,groups,speech:sp?.text||''}}
function l3DownloadCurrent(){return state.l3?.prePresentationDownload?.snapshot===JSON.stringify(l3CompletedWork())}
function renderL3Download(){const ready=l3DownloadCurrent();return shell(`<section class="task-card l3-download-card" aria-labelledby="l3DownloadTitle"><h1 id="l3DownloadTitle">Download your completed work</h1><p>Save your printable worksheet before you present. It includes your quiz answers, country notes, writing responses and your final edited speech on its own page.</p><button class="button primary large" type="button" data-action="l3-download-work">${ready?'Download worksheet again':'Download worksheet PDF'}</button><p class="l3-download-status ${ready?'ready':''}" role="status">${ready?'✓ Download started. You can continue to Present and listen.':'Download the PDF to continue.'}</p><p class="microcopy">Keep the file so you can print it or hand it in.</p></section>${nav('l3-speech','l3-present','Present and listen',!ready)}`,{energy:'low'})}
function l3DownloadWork(){try{const data=l3CompletedWork();const blob=X.generateCompletedWork(data),student=(data.student||'Student').replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_+|_+$/g,'')||'Student';downloadBlob(blob,`Lesson_3_Completed_Work_${student}.pdf`);state.l3.prePresentationDownload={snapshot:JSON.stringify(data),at:new Date().toISOString()};state.completed.l3.download=true;saveNow();render()}catch(err){console.error(err);flash('Could not create your worksheet. Please try downloading again.')}}
function l3SpeakRemaining(){return state?.l3?.speakEndsAt?Math.max(0,Math.ceil((state.l3.speakEndsAt-Date.now())/1000)):60}
function l3Finish(){if(!l3Ready('l3-present')){flash('Present and save three listening sheets first.');return}state.completed.l3.intro=true;state.completed.l3.present=true;state.completed.l3.complete=true;state.l3.lessonPdfDownloadedAt=new Date().toISOString();saveNow();downloadLessonPDF(3);navigate('l3-complete')}
function l3Check(q,z){const answer=z.answers[q.id];if(answer===undefined)return;if(z.first[q.id]===undefined)z.first[q.id]=answer;z.checks[q.id]=String(answer)===String(q.answer);if(!z.checks[q.id])z.tries[q.id]=(z.tries[q.id]||0)+1}
function l3Change(t){if(state?.route==='l3-speech'&&t.dataset.l3ActionChoice!==undefined){const sp=l3SpeechDraft();if(!M.appeals[sp.appeal]||t.value&&!L3_UNSC_ACTIONS[t.value])return true;const old=sp.actionByAppeal[sp.appeal]||'';if(t.value!==old){sp.actionByAppeal[sp.appeal]=t.value;l3ResetReview(sp);sp.text=l3CombinedSpeech(sp);saveNow();l3UpdateActionUI(sp);l3UpdateWriting();if(sp.evidenceTab==='answers')l3RefreshEvidence(sp,'action');}return true}if(state?.route==='l3-speech'&&t.dataset.l3Slide!==undefined){const sp=l3SpeechDraft();if(!L3.evidenceSlides.some(x=>x.id===Number(t.value)))return true;sp.slide=Number(t.value);saveNow();l3RefreshEvidence(sp,'slide');return true}if(!state?.route?.startsWith('l3-'))return false;if(t.dataset.l3Answer!==undefined){const r=state.route,q=l3Questions(r).find(x=>x.id===t.dataset.l3Answer),z=l3Quiz(r);if(!q)return true;z.answers[q.id]=t.value;if(r==='l3-triad')l3Check(q,z);else if(z.submitted)delete z.checks[q.id];saveNow();const y=window.scrollY;render();window.scrollTo(0,y);const same=app.querySelector(`[data-l3-answer="${q.id}"][value="${t.value}"]`);same?.focus({preventScroll:true});return true}if(t.dataset.l3CountrySelect!==undefined){if(!L3.countries[t.value])return true;const d=l3Data();if(d.country&&d.country!==t.value&&Object.values(d.countryAnswers).some(clean)&&!confirm('Change country? Your existing country answers will be cleared.')){render();return true}d.country=t.value;d.countryAnswers={};d.countrySentences={};saveNow();render();return true}if(t.dataset.l3Note!==undefined){l3Input(t);return true}return false}
function l3Input(t){if(state?.route==='l3-speech'&&t.dataset.l3QuestionCopy!==undefined){l3Data().questionCopy=t.value;saveNow();l3UpdateQuestionCopy();return true}if(state?.route==='l3-country'&&t.dataset.l3CountrySentence!==undefined){const i=Number(t.dataset.l3CountrySentence);if(i===2||i===4){l3Data().countrySentences[i]=t.value;saveNow();l3UpdateCountryGates()}return true}if(state?.route==='l3-speech'&&t.dataset.l3FinalSpeech!==undefined){const sp=l3SpeechDraft(),r=l3EditRecord(sp);if(!l3IsReviewStage(sp)||!r)return true;l3EditReplace(r,t.value);sp.text=r.text;saveNow();l3UpdateWriting();return true}if(state?.route==='l3-speech'&&t.dataset.l3SpeechPart!==undefined){const sp=l3SpeechDraft(),i=Number(t.dataset.l3SpeechPart);if(!M.appeals[sp.appeal]||i<0||i>3||!Number.isInteger(i))return true;if(i===3&&!l3SelectedAction(sp)){t.value=sp.parts[sp.appeal][i];return true}if(sp.parts[sp.appeal][i]!==t.value){sp.parts[sp.appeal][i]=t.value;l3ResetReview(sp);sp.text=l3CombinedSpeech(sp);saveNow()}l3UpdateWriting();return true}if(!state?.route?.startsWith('l3-')||t.dataset.l3Note===undefined)return false;if(t.dataset.l3Note==='2'){if(t.value&&!Object.prototype.hasOwnProperty.call(L3_UNSC_ACTIONS,t.value))return true;l3Data().countryAnswers[2]=t.value?L3_UNSC_ACTIONS[t.value].label:'';const details=document.getElementById('l3CountryActionDetails');if(details)details.innerHTML=l3CountryActionNote()}else l3Data().countryAnswers[t.dataset.l3Note]=t.value;saveNow();l3UpdateCountryGates();return true}
function l3Click(b){if(!state?.route?.startsWith('l3-'))return false;const action=b.dataset.action;if(state.route==='l3-download'&&action==='l3-download-work'){l3DownloadWork();return true}if(state.route==='l3-download'&&action==='navigate'&&b.dataset.route==='l3-present'&&!l3DownloadCurrent()){flash('Download your completed work first.');return true}if(state.route==='l3-country'&&action==='navigate'&&b.dataset.route==='l3-speech'&&!l3Ready('l3-country')){flash('Complete the questions marked in red.');return true}if(state.route==='l3-speech'){
 if(action==='navigate'&&['l3-download','l3-present'].includes(b.dataset.route)&&!l3Ready('l3-speech')){flash('Complete the four sections and final edit first.');return true}
 if(action==='l3-open-review'){const sp=l3SpeechDraft();if(!l3DraftReady(sp)){flash('Complete all four parts and choose an action before reviewing.');return true}l3OpenEdit(sp);saveNow();l3RefreshWriting(sp);return true}
 if(action==='l3-keep-edit'||action==='l3-rebuild-edit'){const sp=l3SpeechDraft();if(!l3IsReviewStage(sp))return true;const r=l3EditRecord(sp);if(action==='l3-rebuild-edit'){if(!confirm('Replace your edited speech with the updated scaffold?'))return true;l3NewEdit(sp)}else r.source=l3CombinedSpeech(sp);sp.text=l3EditRecord(sp).text;saveNow();l3RefreshWriting(sp);return true} if(action==='l3-back-draft'){const sp=l3SpeechDraft();sp.writingStage='draft';l3ApplyFocus(sp,true);saveNow();l3RefreshWriting(sp,b.dataset.target);return true}
 if(action==='l3-focus-evidence'){const sp=l3SpeechDraft();l3ApplyFocus(sp,true);l3RefreshEvidence(sp,'context');app.querySelector('[data-action="l3-focus-evidence"]')?.focus({preventScroll:true});return true}
 if(action==='l3-evidence-tab'){const sp=l3SpeechDraft();if(!['answers','slides','country'].includes(b.dataset.tab))return true;sp.evidenceTab=b.dataset.tab;saveNow();l3RefreshEvidence(sp,'tab');return true}
 if(action==='l3-evidence-appeal'){const sp=l3SpeechDraft(),first=L3.evidenceSlides.find(x=>x.appeal===b.dataset.appeal);if(!first)return true;sp.slide=first.id;saveNow();l3RefreshEvidence(sp,'appeal');return true}
 if(action==='l3-evidence-slide'){const sp=l3SpeechDraft(),id=Number(b.dataset.slide);if(!L3.evidenceSlides.some(x=>x.id===id))return true;sp.slide=id;saveNow();l3RefreshEvidence(sp,'slide');return true}
 if(action==='l3-evidence-mode'){const sp=l3SpeechDraft();if(!['text','image'].includes(b.dataset.mode))return true;sp.evidenceMode=b.dataset.mode;saveNow();l3RefreshEvidence(sp,'mode');return true}
 }if(state.route==='l3-speech'&&action==='l3-writing-appeal'){const sp=l3SpeechDraft(),key=b.dataset.appeal;if(!M.appeals[key])return true;if(sp.appeal!==key){sp.appeal=key;sp.writingStage='draft';l3SeedAction(sp,key);sp.text=l3CombinedSpeech(sp);const preferred=L3.evidenceSlides.find(x=>x.appeal===key);if(preferred)sp.slide=preferred.id;l3SpeechDraft();l3ApplyFocus(sp);saveNow();render();app.querySelector('.l3-writing-scroll')?.scrollTo(0,0);app.querySelector('.l3-step-header .l3-active')?.focus({preventScroll:true});}return true}if(state.route==='l3-speech'&&action==='l3-part-jump'){const sp=l3SpeechDraft();if(!/^l3Part[0-3]$/.test(b.dataset.target||'')||!M.appeals[sp.appeal])return true;sp.writingStage='draft';l3RefreshWriting(sp,b.dataset.target);return true}if(state.route==='l3-speech'&&action==='l3-ref-jump'){const rail=app.querySelector('.speech-source-scroll'),target=document.getElementById(b.dataset.target);if(rail&&target){rail.scrollTop+=target.getBoundingClientRect().top-rail.getBoundingClientRect().top;rail.focus({preventScroll:true})}return true}if(action==='l3-check-all'){const z=l3Quiz('l3-un'),qs=l3Questions('l3-un');if(qs.some(q=>z.answers[q.id]===undefined))return true;z.submitted=true;qs.forEach(q=>l3Check(q,z));saveNow();render();return true}if(action==='l3-help-answer'){const r=state.route,z=l3Quiz(r),q=l3Questions(r).find(x=>x.id===b.dataset.question);if(isSophiaPath()&&q&&z.tries[q.id]>=5){z.answers[q.id]=String(q.answer);z.checks[q.id]=true;z.revealed=z.revealed||{};z.revealed[q.id]=true;saveNow();render()}return true}if(action==='l3-size'){state.l3.speechSize=Math.max(16,Math.min(38,(Number(state.l3.speechSize)||20)+Number(b.dataset.delta)));saveNow();document.getElementById('l3SpeakText').style.fontSize=state.l3.speechSize+'px';return true}if(action==='l3-speak-start'||action==='l3-speak-reset'){state.l3.speakEndsAt=action==='l3-speak-start'?Date.now()+60000:0;saveNow();updateActivityTimerUI();return true}if(action==='l3-download-speech'){try{downloadBlob(X.generateSpeech(state,M,3),'Country_Speaking_Copy.pdf')}catch(err){console.error(err);flash('Could not save speaking copy.')}return true}return false}

function l3BlankListeningEntry(){return {speaker:'',country:'',appeal:'',evidence:'',why:'',saved:false,completedAt:''}}
function l3ListenerFormReady(x){return !!(clean(x?.country)&&x.country!==l3CountryId()&&clean(x?.appeal)&&clean(x?.evidence)&&clean(x?.why))}
function listeningEntryReady(x){return !!x?.saved}
function l3CountryOptions(selected=''){return `<option value="">Choose the country...</option>${Object.entries(M.countries||{}).map(([key,c])=>`<option value="${a(key)}" ${selected===key?'selected':''}>${e(c.name)}</option>`).join('')}`}
function l3ListenerWorksheet(){
 const items=state.l3.listening=Array.isArray(state.l3.listening)?state.l3.listening:[];
 const i=Number.isInteger(state.l3.activeListeningIndex)?state.l3.activeListeningIndex:-1;
 if(i<0||i>=items.length)return '';
 const x=items[i]||l3BlankListeningEntry(),ready=l3ListenerFormReady(x),editing=!!x.saved;
 return `<div class="l3-listener-overlay" role="presentation"><section class="l3-listener-dialog" role="dialog" aria-modal="true" aria-labelledby="l3ListenTitle"><header class="l3-dialog-head"><div><p class="eyebrow">FOLLOW-ALONG WORKSHEET</p><h2 id="l3ListenTitle">Analyse this speaker while they talk</h2><p>Use <strong>keywords or short phrases</strong> while you listen.</p></div><div class="l3-dialog-support"><button class="button secondary small" type="button" data-action="paige-listener">Show me how</button><button class="icon-button" type="button" data-action="l3-close-listener" aria-label="Close worksheet">×</button></div></header><div class="l3-speed-note"><span aria-hidden="true">◷</span><div><strong>Follow along while the speech is happening.</strong><small>If you miss an answer, write “not clear”.</small></div></div><div class="l3-listener-meta"><label>Name of person speaking (optional)<input data-listening-field="speaker" data-listening="${i}" value="${e(x.speaker||'')}" placeholder="Speaker name"></label><label>Country they represent<select data-listening-field="country" data-listening="${i}">${l3CountryOptions(x.country||'')}</select></label></div><fieldset class="l3-appeal-picker"><legend>1. Which appeal is doing most of the persuading?</legend><div class="l3-appeal-options">${[['ethos','ETHOS','trust / credibility'],['pathos','PATHOS','emotion / values'],['logos','LOGOS','facts / reasons']].map(([v,title,desc])=>`<label class="l3-appeal-choice ${x.appeal===v?'selected':''}"><input type="radio" name="l3-appeal-${i}" value="${v}" data-listening-appeal="${i}" ${x.appeal===v?'checked':''}><strong>${title}</strong><span>${desc}</span></label>`).join('')}</div></fieldset><div class="l3-plan-rebuild"><div class="l3-plan-title"><span>2</span><div><strong>Evidence and explanation</strong><small>Short words or phrases are enough.</small></div></div><label><span>What phrase, fact or example did you hear?</span><input data-listening-field="evidence" data-listening="${i}" value="${e(x.evidence||'')}" placeholder="A phrase or fact..." maxlength="220"></label><label><span>Why does it show this appeal?</span>${isSophiaPath()?`<select data-listening-field="why" data-listening="${i}"><option value="">Choose a reason...</option>${['It helps us trust the speaker.','It makes us feel something.','It uses facts or reasons.'].map(v=>`<option ${x.why===v?'selected':''}>${e(v)}</option>`).join('')}</select>`:`<input data-listening-field="why" data-listening="${i}" value="${e(x.why||'')}" placeholder="It uses this appeal because..." maxlength="220">`}</label></div><footer class="l3-dialog-actions"><button class="button secondary" type="button" data-action="l3-close-listener">${editing?'Close':'Save draft & go back'}</button><button class="button primary" type="button" data-action="l3-save-listener">${editing?'Save changes':'Save this worksheet'} &amp; choose again →</button></footer><p class="l3-required-note ${ready?'ready':''}">${ready?'Ready to save.':'Choose another country and an appeal, then add evidence and a short reason.'}</p></section></div>`
}
function renderL3Intro(){
 const co=M.countries[l3CountryId()],draft=l3SpeakingText();
 state.l3.mode=['summary','choice','speaker','listener'].includes(state.l3.mode)?state.l3.mode:'summary';
 const items=Array.isArray(state.l3.listening)?state.l3.listening:[],completeItems=items.map((x,i)=>({x,i})).filter(({x})=>listeningEntryReady(x)),count=completeItems.length;
 if(state.l3.mode==='summary')state.l3.mode='choice';
 if(state.l3.mode==='speaker'){
  return shell(`${hero({eyebrow:'LESSON 3 · I AM SPEAKING',title:'Give your country speech',lead:'Read your newly written Lesson 3 speech when it is your turn.',character:'notebook'})}<section class="l3-speaker-screen"><div class="l3-speaker-status"><span class="l3-minute-badge" id="l3SpeakClock">${formatTimer(l3SpeakRemaining())}</span><div><p class="eyebrow">YOUR SPEAKING TURN</p><h2>${e(state.student.name)}${co?` · ${e(co.name)}`:''}</h2><p>Mark your turn complete when you finish.</p></div></div><div class="l3-speaking-copy"><p class="eyebrow">YOUR SPEAKING COPY</p>${co?`<img width="75" src="assets/flags/${a(l3CountryId())}.svg" alt="Flag of ${e(co.name)}">`:''}<div class="inline-actions"><button class="button secondary small" data-action="l3-size" data-delta="-2">A−</button><button class="button secondary small" data-action="l3-size" data-delta="2">A+</button><button class="button secondary small" data-action="l3-speak-start">Start 1 minute</button><button class="button secondary small" data-action="l3-speak-reset">Reset</button>${draft?'<button class="button secondary small" data-action="l3-download-speech">Download speaking copy</button>':''}</div><p class="source-text prewrap" id="l3SpeakText" style="font-size:${Number(state.l3.speechSize)||20}px">${e(draft||'No saved Lesson 3 speech. Return to speech writing or use your prepared paper speech.')}</p><details><summary>Presentation criteria</summary><ul><li>Voice and clarity: speak clearly and audibly.</li><li>Pace and fluency: use a suitable pace and pauses.</li><li>Audience engagement: use eye contact, expression or other suitable engagement cues.</li><li>Persuasive delivery: use tone and emphasis.</li><li>Professionalism: stay in character as a diplomat.</li></ul><p>Reading your prepared speech is allowed.</p></details></div><div class="inline-actions l3-speaker-actions"><button class="button secondary" type="button" data-action="l3-role-choice">← Back to role choice</button><button class="button primary" type="button" data-action="l3-speaker-done">I finished my speech ✓</button></div></section>`,{energy:'high'});
 }
 const savedCards=items.length?`<section class="l3-saved-analyses"><div class="l3-section-heading"><div><p class="eyebrow">FOLLOW-ALONG WORKSHEETS</p><h2>${count} saved</h2></div><span class="l3-progress-pill complete">${count} complete</span></div><div class="l3-analysis-list">${items.map((x,i)=>({x,i})).map(({x,i},n)=>{const c=M.countries?.[x.country];return `<article class="l3-analysis-summary"><div><span>${n+1}</span><div><strong>${e(x.speaker||'Speaker')} · ${e(c?.name||x.country||'Country')}</strong><small>${e((x.appeal||'').toUpperCase())} · ${e(x.evidence||x.mainPosition||'')} · ${x.saved?'Saved':'Draft'}</small></div></div><button class="button quiet small" type="button" data-action="l3-edit-listener" data-index="${i}">Open</button></article>`}).join('')}</div></section>`:'';
 const ready=l3Ready('l3-present');
 const base=`<section class="l3-role-card l3-role-first" aria-labelledby="l3RoleTitle"><div class="l3-role-intro"><p class="eyebrow">CHOOSE FIRST</p><h1 id="l3RoleTitle">What are you doing for this speech?</h1></div><div class="l3-role-grid"><button class="l3-role-option speaker" type="button" data-action="l3-role-speaker"><span class="l3-role-icon" aria-hidden="true">🎙</span><strong>I am speaking</strong><small>${draft?'Open my speaking copy.':'Use my prepared paper or digital speech.'}</small>${state.l3.presented?'<em>My presentation is complete ✓</em>':''}</button><button class="l3-role-option listener" type="button" data-action="l3-role-listener"><span class="l3-role-icon" aria-hidden="true">✎</span><strong>I am not speaking</strong><small>Open a new listening worksheet.</small></button></div></section>${savedCards}<section class="completion-panel l3-completion"><div><h2>When the speaking round is finished</h2><p>${ready?`Three listening sheets and your speaking turn are saved. Finish when your teacher ends the round.`:`Present your speech and save at least three listening sheets. You can do these in any order.`}</p></div><button class="button primary" type="button" data-action="finish-l3" ${ready?'':'disabled'}>Speaking round finished · Complete Lesson 3 ✓</button></section>${nav('l3-download',null,'')}`;
 return shell(base+(state.l3.mode==='listener'?l3ListenerWorksheet():''),{energy:'high'});
}
function renderL3Complete(){const co=M.countries[l3CountryId()],count=(state.l3.listening||[]).filter(listeningEntryReady).length;return shell(`${hero({eyebrow:'UNIT COMPLETE',title:'From persuasion to presentation',lead:'You have completed Lesson 3.',character:'notebook',bubble:'Your teacher will assess your presentation separately.'})}<section class="completion-journey"><div><strong>1 NOTICE</strong><span>Persuasion analysed</span></div><b>→</b><div><strong>2 APPLY</strong><span>${e(co?.name||'Country')} speech drafted</span></div><b>→</b><div><strong>3 PRESENT & LISTEN</strong><span>${count} peer speech${count===1?'':'es'} reconstructed</span></div></section><section class="completion-panel"><div><h2>Keep your work</h2><p>Download your speech and listening notes.</p></div><div class="inline-actions"><button class="button primary" data-action="download-lesson-pdf" data-lesson="3">Download Lesson 3 worksheet again</button><button class="button secondary" data-action="download-pdf">Download unit portfolio PDF</button><button class="button secondary" data-action="print-portfolio">Print / Save as PDF</button></div></section>${nav('l3-intro','home','Return to unit map')}`,{energy:'high'})}
function renderPortfolio(){X.fillPrint(printRoot,state,P,M);return shell(`${taskHead('UNIT PORTFOLIO','Review and export your work','Download your work from all three lessons. Your presentation mark is recorded separately.')}<section class="portfolio-preview"><div><h2>Lesson 1 - Notice</h2><p><strong>Assigned perspective:</strong> ${e(state.l1.assigned||'Not recorded')}</p><p><strong>Lesson 1 speech draft:</strong></p><p class="prewrap">${e(state.l1.optionalSpeech.final||'No speech draft written.')}</p></div><div><h2>Lesson 2 - Apply</h2><p><strong>Country:</strong> ${e(currentCountry()?.name||'Not selected')}</p><p><strong>Final speech draft:</strong></p><p>${e(state.l2.speeches[0]?.final||'No draft recorded.')}</p></div><div><h2>Lesson 3 - Present & Listen</h2><p><strong>Lesson 3 speech:</strong></p><p class="prewrap">${e(l3SpeakingText()||'No Lesson 3 draft recorded.')}</p><p><strong>Presentation completed:</strong> ${state.l3.presented?'Yes':'Not yet'}</p><p><strong>Peer speech plans reconstructed:</strong> ${(state.l3.listening||[]).filter(listeningEntryReady).length}</p></div></section><div class="download-panel"><button class="button primary" data-action="download-lesson-pdf" data-lesson="3">Download Lesson 3 worksheet again</button><button class="button secondary" data-action="download-pdf">Download unit portfolio PDF</button><button class="button secondary" data-action="print-portfolio">Print / Save as PDF</button><button class="button secondary" data-action="download-backup">Download complete backup</button></div>${nav('home',null,'')}`,{energy:'low'})}

function fieldHasValue(control){if(!control)return false;if(control.matches('input[type=checkbox],input[type=radio]'))return !!control.checked;if(control.tagName==='SELECT')return clean(control.value)!=='';return clean(control.value)!==''}
function enhanceQuestionUI(){
 const controls=[...app.querySelectorAll('main input, main textarea, main select')].filter(c=>!c.matches('input[type=checkbox],input[type=radio]')&&!c.closest('.choice,.check-row,.fact-item,.guide-job-panel,.source-tabs,.source-mini-tabs'));
 for(const control of controls){const label=control.closest('label');if(label){label.classList.add('response-field');label.classList.toggle('answered',fieldHasValue(control));}}
 app.querySelectorAll('.compare-row label').forEach(label=>{const radio=label.querySelector('input[type=radio]');if(radio)label.classList.toggle('selected-option',radio.checked)});
}
function bindJourneyMapControls(){
 if(!state||state.route!=='home')return;
 app.querySelectorAll('.journey-map-screen button[data-action]').forEach(button=>{
  if(button.disabled||button.dataset.boundJourney==='1')return;
  button.dataset.boundJourney='1';
  button.addEventListener('click',evt=>{
   evt.preventDefault();
   evt.stopPropagation();
   const action=button.dataset.action;
   const target=button.dataset.route||'';
   if(action==='start-l1'){
    navigate(target||resumeFor('l1','l1-intro'));
    return;
   }
   if(action==='start-l3'){
    saveNow();navigate(resumeFor('l3','l3-intro'));
    return;
   }
   if(action==='navigate'){
    if(!studentRouteAllowed(state.route,target)){flash(lessonLockMessage());return}
    markTransition(state.route,target);
    navigate(target);
   }
  });
 });
}
function render(){const writingScroll=state?.route==='l3-speech'&&document.body.dataset.route==='l3-speech'?[...app.querySelectorAll('.l3-writing-scroll,.speech-source-scroll')].map(el=>el.scrollTop):null;const l3Scroll=state?.route==='l3-country'&&document.body.dataset.route==='l3-country'?[...app.querySelectorAll('.activity4-country-reading,.activity4-question-panel')].map(el=>el.scrollTop):null;window.FPTASupportUX?.restoreClarence();window.FPTASupportUX?.enableDixie(ui.activeGuide==='word-lens');if(!profile||!state){renderWelcome();return}if(isSophiaPath()&&!String(state.route).startsWith('l3-')){clearInterval(timerTicker);timerTicker=null;closeTimeUpDialog();const html=YEAR3.render(state,{shell,hero,M,taskHead,stepBar,lessonGoals});app.innerHTML=html;document.body.dataset.sophia='year3';setSaveStatus('saved','Saved');applyPrefs();document.title=`${YEAR3.ROUTES[state.route]?.title||'My lessons'} - From Persuasion to Action`;enhanceQuestionUI();enhanceButtonIcons();window.FPTATour?.onRender({route:state.route,isSophia:true,instruction:YEAR3.help(state,M).whatToDo});return;}document.body.dataset.sophia='standard';if(['l3-download','l3-present'].includes(state.route)&&!(state.route==='l3-present'&&(state.l3.presented||state.completed.l3.complete))){let target=state.route;if(!l3Ready('l3-country'))target='l3-country';else if(!l3Ready('l3-speech'))target='l3-speech';else if(state.route==='l3-present'&&!l3DownloadCurrent())target='l3-download';if(target!==state.route){state.route=target;state.ui.resumeRoute=target;saveNow();safeHistory(target,{replace:true})}}const r=state.route||'home';let html;const startCfg=currentTimedActivity(),showStart=!!startCfg&&!timerRecord(startCfg.id)?.startedAt;if(showStart){html=shell(activityStartGateMarkup(startCfg),{energy:'low'});}else switch(r){case'home':html=renderHome();break;case'l1-intro':html=renderL1Intro();break;case'l1-video':html=renderL1Video();break;case'l1-reading':html=renderL1Reading();break;case'l1-compare':html=renderL1Compare();break;case'l1-perspective':html=renderL1Perspective();break;case'l1-defence':html=renderL1Defence();break;case'l1-flow':html=renderSpeechFlow('l1');break;case'l1-review':html=renderSpeechReview('l1');break;case'l1-complete':html=renderL1Complete();break;case'l2-intro':html=renderL2Intro();break;case'l2-issue':html=renderL2Issue();break;case'l2-country':html=renderL2Country();break;case'l2-analysis':html=renderL2Analysis();break;case'l2-speech1':html=renderL2Speech(0);break;case'l2-flow':html=renderL2Flow();break;case'l2-review':html=renderL2Review();break;case'l2-complete':html=renderL2Complete();break;case'l3-intro':html=renderL3Overview();break;case'l3-practice':state.route='l3-triad';html=renderL3Quiz('l3-triad');break;case'l3-triad':case'l3-un':html=renderL3Quiz(r);break;case'l3-country':html=renderL3Country();break;case'l3-speech':html=renderL3Speech();break;case'l3-download':html=renderL3Download();break;case'l3-present':html=renderL3Intro();break;case'l3-complete':html=renderL3Complete();break;case'portfolio':html=renderPortfolio();break;default:state.route='home';html=renderHome()}app.innerHTML=html;setSaveStatus('saved','Saved');applyPrefs();document.title=`${routeLabel(state.route)} - From Persuasion to Action`;syncGates();enhanceQuestionUI();applyActivityTimerUI();enhanceButtonIcons();bindJourneyMapControls();if(writingScroll)app.querySelectorAll('.l3-writing-scroll,.speech-source-scroll').forEach((el,i)=>el.scrollTop=writingScroll[i]||0);if(l3Scroll)app.querySelectorAll('.activity4-country-reading,.activity4-question-panel').forEach((el,i)=>el.scrollTop=l3Scroll[i]||0);if(state.route==='l3-speech')l3SyncEditor();window.FPTATour?.onRender({route:state.route});if(ui.activeGuide==='word-lens'&&ui.termQuery){const token=++dixieRemoteQueryToken;dixieTryOnlineMeaning(ui.termQuery,token)}}

function hasCountryDependentWork(){return Object.values(state.l2.countryNotes).some(clean)||state.l2.evidenceBank.length||state.l2.speeches.some(sp=>sp.appeal||sp.final)||(state.l3.listening||[]).some(x=>Object.values(x).some(clean))}
function changeCountry(id){if(!M.countries[id])return;if(state.l2.country&&state.l2.country!==id&&hasCountryDependentWork()){const ok=window.confirm(`Change delegation from ${M.countries[state.l2.country].name} to ${M.countries[id].name}? Country-dependent notes, speeches and Lesson 3 assessment status will be cleared so nothing is misattributed.`);if(!ok)return;const fresh=S.defaultState(profile);state.l2={...fresh.l2,country:id};state.l3=fresh.l3;state.completed.l2={...fresh.completed.l2,intro:state.completed.l2.intro,issue:state.completed.l2.issue,country:true};state.completed.l3=fresh.completed.l3;}else state.l2.country=id;state.completed.l2.country=true;queueSave();render()}
function markTransition(from,to){const forward={
'l1-intro|l1-video':['l1','intro'],'l1-video|l1-reading':['l1','video'],'l1-reading|l1-compare':['l1','reading'],'l1-compare|l1-perspective':['l1','compare'],'l1-perspective|l1-defence':['l1','perspective'],'l1-review|l1-complete':['l1','defence'],
'l2-intro|l2-issue':['l2','intro'],'l2-issue|l2-country':['l2','issue'],'l2-country|l2-analysis':['l2','country'],'l2-analysis|l2-speech1':['l2','analysis'],'l2-speech1|l2-flow':['l2','speech1'],
'l3-intro|l3-triad':['l3','intro'],'l3-triad|l3-un':['l3','triad'],'l3-un|l3-country':['l3','un'],'l3-country|l3-speech':['l3','country'],'l3-speech|l3-download':['l3','speech'],'l3-download|l3-present':['l3','download'],'l3-present|l3-complete':['l3','present']};
const m=forward[`${from}|${to}`];if(m)state.completed[m[0]][m[1]]=true;if(to==='l3-complete')state.completed.l3.complete=true}

function openBriefing(){briefingContent.innerHTML=renderBriefingHTML();briefingDialog.showModal()}
function downloadBackup(){saveNow();const data={kind:'from-persuasion-to-action-progress',version:1,exportedAt:new Date().toISOString(),studentName:state.student.name,state};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});downloadBlob(blob,`From_Persuasion_to_Action_${state.student.name.replace(/[^\p{L}\p{N}]+/gu,'_')}_Backup.json`);flash('Complete unit backup downloaded.')}
function restoreBackup(file){if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);if(data.kind!=='from-persuasion-to-action-progress'||!data.state)throw Error('This is not a From Persuasion to Action backup.');if(S.nameKey(data.studentName||data.state.student?.name)!==S.nameKey(profile.name))throw Error('This backup belongs to a different learner name. Sign in with that learner name first.');pendingRestore=data.state;const currentVideoFirst={...state.l1.videoFirstAttempt},currentCompFirst=state.l1.comp.firstAttempt;state=S.normalize(pendingRestore,profile);if(Object.keys(currentVideoFirst).length)state.l1.videoFirstAttempt=currentVideoFirst;if(currentCompFirst)state.l1.comp.firstAttempt=currentCompFirst;saveNow();render();flash('Backup restored. Existing first-checked answer records were kept.')}catch(err){flash(err.message||'Could not restore that backup.')}finally{backupInput.value='';pendingRestore=null}};reader.readAsText(file)}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function downloadLessonPDF(lesson){try{if(![1,2,3].includes(Number(lesson)))throw new Error('Unknown lesson');const blob=X.generateLesson(Number(lesson),state,P,M);const student=(state.student.name||'Student').replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_+|_+$/g,'')||'Student';downloadBlob(blob,`From_Persuasion_to_Action_${student}_Lesson_${Number(lesson)}_Worksheet.pdf`);flash(`Lesson ${Number(lesson)} worksheet PDF downloaded.`)}catch(err){console.error(err);flash('The lesson worksheet PDF could not be created on this browser.')}}
function downloadPDF(){try{X.fillPrint(printRoot,state,P,M);const blob=X.generate(state,P,M);downloadBlob(blob,`From_Persuasion_to_Action_${state.student.name.replace(/[^\p{L}\p{N}]+/gu,'_')}.pdf`);flash('Portfolio PDF created.')}catch(err){console.error(err);flash('The direct PDF could not be created. Use Print / Save as PDF instead.')}}
function printPortfolio(){X.fillPrint(printRoot,state,P,M);setTimeout(()=>window.print(),50)}

// Typed responses and question transcription require student input. Do not restrict Q4 or the reading itself.
for(const event of ['copy','cut','paste','drop','dragstart','beforeinput'])app.addEventListener(event,ev=>{const field=ev.target.closest?.('[data-l3-no-paste]');if(!field||!['l3-country','l3-speech'].includes(state?.route))return;if(event==='beforeinput'&&!['insertFromPaste','insertFromPasteAsQuotation','insertFromDrop'].includes(ev.inputType))return;ev.preventDefault();if(event==='paste'||event==='drop'||event==='beforeinput')flash(state.route==='l3-country'?'Type this answer in your own words. Only Question 4 allows copying and pasting.':'Type the speech question yourself.');},true);
// Model text is visible to assistive technology, but ordinary copy/drag is disabled only for exemplars.
function l3SelectionTouchesModel(){const sel=window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return false;const range=sel.getRangeAt(0);return [...app.querySelectorAll('.l3-part-example')].some(el=>{try{return range.intersectsNode(el)}catch(_){return false}})}
document.addEventListener('copy',ev=>{if(state?.route==='l3-speech'&&(ev.target.closest?.('.l3-part-example')||l3SelectionTouchesModel())){ev.preventDefault();flash('Use the model to learn the structure. Write your own country-specific sentences.')}},true);
app.addEventListener('dragstart',ev=>{if(state?.route==='l3-speech'&&ev.target.closest?.('.l3-part-example'))ev.preventDefault()});
for(const event of ['paste','drop'])app.addEventListener(event,ev=>{if(state?.route!=='l3-speech'||!ev.target.matches?.('[data-l3-speech-part],[data-l3-final-speech]'))return;const text=(ev.clipboardData||ev.dataTransfer)?.getData('text/plain')||'';if(l3ContainsModel(text)){ev.preventDefault();flash('Use the example as a model, not as your own speech. You can copy evidence from the reference panel.')}},true);
app.addEventListener('scroll',ev=>{if(ev.target.id==='l3FinalSpeech')l3SyncEditor(false)},true);
window.addEventListener('resize',()=>l3SyncEditor(false));
app.addEventListener('submit',evt=>{if(evt.target.id!=='profileForm')return;evt.preventDefault();const f=new FormData(evt.target),error=document.getElementById('profileError');try{const result=S.enterByName(f.get('studentName'),f.get('classInfo'));profile=result.profile;state=S.load(profile);if(result.created)state.route='home';saveNow();safeHistory(state.route,{replace:true});render();flash(result.created?'Local learner profile created.':'Saved unit work resumed.')}catch(err){error.textContent=err.message;error.hidden=false;document.getElementById('studentName')?.focus()}});
app.addEventListener('pointerdown',evt=>{if(evt.target.closest?.('[data-action="highlight-activity4-source"]'))evt.preventDefault()});
// Activity 4 uses the browser's native wheel/trackpad scrolling inside each pane.
// Only stop scroll chaining when the pane is already at an edge (or has no overflow).
app.addEventListener('wheel',evt=>{
 if(state?.route!=='l2-analysis'||evt.ctrlKey||!window.matchMedia('(min-width:1001px)').matches)return;
 const pane=evt.target.closest?.('.activity4-country-reading,.activity4-question-panel,.activity4-unsc-reference');
 if(!pane)return;
 const max=Math.max(0,pane.scrollHeight-pane.clientHeight),top=pane.scrollTop,dy=evt.deltaY;
 const cannotScroll=max<=1;
 const atTop=top<=1&&dy<0;
 const atBottom=top>=max-1&&dy>0;
 if(cannotScroll||atTop||atBottom)evt.preventDefault();
},{passive:false});
document.addEventListener('copy',ev=>{if(state?.route==='l3-speech'&&!ev.defaultPrevented)l3CopySlideSelection(ev)});
app.addEventListener('click',evt=>{const button=evt.target.closest?.('[data-l3-enlarge]');if(state?.route!=='l3-speech'||!button)return;const slide=L3.evidenceSlides.find(x=>x.id===Number(button.dataset.l3Enlarge)),image=button.closest('.l3-evidence-slide')?.querySelector('img');if(!slide||!image)return;if(typeof HTMLDialogElement==='undefined'){window.open(slide.image,'_blank','noopener');return}evt.preventDefault();document.getElementById('l3SlideDialog')?.remove();const dialog=document.createElement('dialog');dialog.id='l3SlideDialog';dialog.className='l3-slide-dialog';dialog.setAttribute('aria-label','Enlarged evidence slide: '+slide.title);const close=document.createElement('button');close.type='button';close.className='button quiet small';close.textContent='Close slide ×';close.addEventListener('click',()=>dialog.close());dialog.append(close);const canvas=document.createElement('div');canvas.innerHTML=l3SelectableSlide(slide,image.src);dialog.append(canvas.firstElementChild);document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();button.focus({preventScroll:true})},{once:true});dialog.showModal();close.focus()});
app.addEventListener('click',async evt=>{const b=evt.target.closest('button');if(!b)return;if(state&&l3Click(b))return;if(isSophiaPath()&&b.dataset.sophiaAction){
 if(b.dataset.sophiaAction==='paige-listener'){
  window.FPTATour?.open(state.route);return;
 }
 const action=b.dataset.sophiaAction,routeBefore=state.route;
 const cardKey=b.dataset.sophiaCard||b.dataset.listenValue||'',questionId=b.dataset.questionId||'';
 YEAR3.handleClick(b,state,{go:navigate,render,save:saveNow,flash,downloadLesson:downloadLessonPDF,downloadSpeech:()=>{try{const blob=X.generateSpeech(state,M);downloadBlob(blob,`Country_Speaking_Copy.pdf`)}catch(err){console.error(err);flash('Could not save speaking copy.')}},downloadUnit:downloadPDF,print:printPortfolio});
 // Returning keyboard focus to a matching control makes touch-free participation possible.
 if(routeBefore===state.route&&action!=='listener-choice'){
  const matches=[...app.querySelectorAll('[data-sophia-action]')].filter(el=>el.dataset.sophiaAction===action);
  const target=matches.find(el=>questionId&&el.dataset.questionId===questionId)||matches.find(el=>cardKey&&(el.dataset.sophiaCard===cardKey||el.dataset.listenValue===cardKey))||matches[0];
  if(target&&!target.disabled){try{target.focus({preventScroll:true});}catch(_){target.focus();}}
 }
 return;
 }
 if(b.dataset.action==='start-activity-timer'){startActivityTimer(b.dataset.timerId);return}
 if(b.dataset.action==='adjust-activity-timer'){const ok=await requestTimerPin();if(!ok)return;adjustActivityTimer(b.dataset.timerId,Number(b.dataset.timerDelta)||0);flash(`${Number(b.dataset.timerDelta)>0?'+':''}${Number(b.dataset.timerDelta)||0} minutes applied.`);return}
 if(b.dataset.starterText!==undefined){insertStarter(b);return}
 if(b.dataset.action==='download-lesson-pdf'){downloadLessonPDF(Number(b.dataset.lesson));return}
 if(b.dataset.action==='continue-after-l1-submission'){if(!LESSONS_OPEN_FROM_START&&!l1HandoffReady()){flash('Email your Lesson 1 worksheet PDF to your teacher, then confirm the checkbox.');return}navigate('l2-intro');return}
 if(b.dataset.questionHint!==undefined){const wrap=b.closest('.question-hints,.plain-card.hint'),box=wrap?.querySelector('.hint-popover');if(box){box.textContent=b.dataset.questionHint;box.hidden=false;wrap.querySelectorAll('.hint-chip').forEach(x=>x.classList.toggle('active',x===b));}return}
 if(b.dataset.guide){const id=b.dataset.guide;
  if(id==='compass'){
   ui.activeGuide=null;render();
   requestAnimationFrame(()=>window.FPTATour?.open(state.route));return;
  }
  if(id==='plain-talk'){
   ui.activeGuide=null;window.FPTASupportUX?.enableDixie(false);
   app.querySelector('.guide-job-panel')?.remove();
   window.FPTASupportUX?.openClarence(questionInventory(state.route),isSophiaPath(),state.route);
   return;
  }
  if(ui.activeGuide===id){ui.activeGuide=null;render();return} const rect=b.getBoundingClientRect(),panelWidth=Math.min(336,Math.max(260,window.innerWidth-24)),topbarBottom=document.querySelector('.topbar')?.getBoundingClientRect().bottom||rect.bottom;ui.guidePositions[id]={left:Math.max(8,Math.min(rect.left,window.innerWidth-panelWidth-8)),top:Math.max(topbarBottom+8,rect.bottom+8)};ui.activeGuide=id;render();return}
 if(b.dataset.guideAction){const ga=b.dataset.guideAction;if(ga==='close'){ui.activeGuide=null;render();return}if(ga==='term-pick'){ui.termQuery=b.dataset.term||'';const input=app.querySelector('[data-term-search]');if(input)input.value=ui.termQuery;updateTermResults(ui.termQuery);return}if(ga==='term-selected'){ui.termQuery=ui.selectedSupportText||'';const input=app.querySelector('[data-term-search]');if(input)input.value=ui.termQuery;updateTermResults(ui.termQuery);return}if(ga==='plain-term'){if(ui.activeGuide&&ui.guidePositions?.[ui.activeGuide])ui.guidePositions['word-lens']={...ui.guidePositions[ui.activeGuide]};ui.activeGuide='word-lens';ui.termQuery=b.dataset.term||'';render();return}if(ga==='locate-question'){locateCurrentQuestion();return}if(ga==='locate-source'){ui.activeGuide=null;render();requestAnimationFrame(()=>locateCurrentSource());return}if(ga==='focus-task'){ui.activeGuide=null;render();requestAnimationFrame(()=>document.getElementById('mainContent')?.scrollIntoView({behavior:prefs.effects?'smooth':'auto',block:'start'}));return}if(ga==='open-briefing'){openBriefing();return}}
 if(b.dataset.mark){const [section,key]=b.dataset.mark.split(':');state.completed[section][key]=true;queueSave()}
 if(b.dataset.action==='start-l1'){const target=b.dataset.route||resumeFor('l1','l1-intro');navigate(target);return}
 if(b.dataset.action==='start-l3'){saveNow();navigate(resumeFor('l3','l3-intro'));return}
 if(b.dataset.action==='navigate'){const target=b.dataset.route;if(target==='l2-flow'&&state.route==='l2-speech1')state.l2.speeches[0].flowIndex=0;if(target==='l1-flow'&&state.route==='l1-defence')state.l1.optionalSpeech.flowIndex=0;if(!studentRouteAllowed(state.route,target)){flash(lessonLockMessage());return}markTransition(state.route,target);navigate(target);return}
 if(b.dataset.action==='go-home'){if(!studentRouteAllowed(state.route,'home')){flash(lessonLockMessage());return}navigate('home');return}
 if(b.dataset.action==='open-teacher'){window.FPTATeacher?.open();return}
 if(b.dataset.action==='paige-listener'){window.FPTATour?.open('l3-present');return}
 if(b.dataset.action==='open-help'){helpDialog.showModal();return}
 if(b.dataset.action==='open-settings'){applyPrefs();settingsDialog.showModal();return}
 if(b.dataset.action==='open-files'){X.fillPrint(printRoot,state,P,M);filesDialog.showModal();return}
 if(b.dataset.action==='open-briefing'){openBriefing();return}
 if(b.dataset.videoSection){ui.videoSection=b.dataset.videoSection;render();return}
 if(b.dataset.reading){ui.reading=b.dataset.reading;state.l1.readingVisited[ui.reading]=true;queueSave();render();return}
 if(b.dataset.country){changeCountry(b.dataset.country);return}
 if(b.dataset.l1Appeal){const sp=state.l1.optionalSpeech;if(sp.appeal!==b.dataset.l1Appeal){sp.flowIndex=0;sp.flowStepsSeen=0;sp.flowReviewed=false;}sp.appeal=b.dataset.l1Appeal;syncL1Speech(sp);state.completed.l1.defence=l1SpeechComplete();queueSave();render();return}
 if(b.dataset.l2Appeal){const i=Number(b.dataset.speech),key=b.dataset.l2Appeal;if(state.l2.speeches[i].appeal!==key){state.l2.speeches[i].flowStepsSeen=0;state.l2.speeches[i].flowReviewed=false;state.l2.speeches[i].flowIndex=0;}state.l2.speeches[i].appeal=key;syncL2Speech(state.l2.speeches[i],key);resetL2ReviewOnDraftChange(state.l2.speeches[i]);queueSave();render();return}
 const action=b.dataset.action;
 if(action==='speech-flow-prev'||action==='speech-flow-next'){
  const scope=b.dataset.scope;if(scope!=='l1'&&scope!=='l2')return;
  const ctx=speechContext(scope),sp=ctx.sp,pairs=speechFlowPieces(ctx);
  if(!speechDraftReady(scope)){flash('Finish the speech draft first.');navigate(ctx.back);return;}
  if(action==='speech-flow-prev')sp.flowIndex=Math.max(0,(Number(sp.flowIndex)||0)-1);
  else {const idx=Math.max(0,Math.min(pairs.length-1,Number(sp.flowIndex)||0));sp.flowStepsSeen=Math.max(Number(sp.flowStepsSeen)||0,idx+1);if(idx<pairs.length-1)sp.flowIndex=idx+1;else{sp.flowReviewed=true;captureSpeechFirstDraft(scope);saveNow();navigate(ctx.review);return;}}
  saveNow();render();return;
 }
 if(action?.startsWith('speech-proof-')){
  const scope=b.dataset.scope;if(scope!=='l1'&&scope!=='l2')return;
  const ctx=speechContext(scope),sp=ctx.sp,{items,idx,item,key,sel,proof}=reviewCurrent(ctx);
  if(action==='speech-proof-prev'){sp.reviewIndex=Math.max(0,idx-1);saveNow();render();return;}
  if(action==='speech-proof-next'){
   if(!proof){flash('Find and check a real sentence before continuing.');return;}
   if(idx<items.length-1){sp.reviewIndex=idx+1;saveNow();render();return;}
   if(!speechHasSubstantiveRevision(scope)){flash('Make at least one genuine change to your draft before finishing.');render();return;}
   if(speechProofCount(scope)!==items.length){flash('Finish all eight checks.');return;}
   sp.reviewFinished=true;
   if(scope==='l1'){state.completed.l1.defence=true;saveNow();navigate('l1-complete');}
   else {state.completed.l2.speech1=true;saveNow();if(state.l3.returnAfterSpeech){state.l3.returnAfterSpeech=false;state.l3.mode='speaker';saveNow();navigate('l3-intro');}else navigate('l2-complete');}
   return;
  }
  if(action==='speech-proof-restart'){sp.reviewIndex=0;saveNow();render();return;}
  if(action==='speech-proof-select'){
   const sentences=REVIEW.sentences(speechPartsForReview(ctx)),picked=sentences[Number(b.dataset.sentenceIndex)];if(!picked)return;
   sp.reviewSelections[key]={kind:picked.kind,index:picked.index,quote:picked.text,beforeText:speechSectionText(ctx,picked.kind,picked.index),mode:'',reason:''};
   delete sp.reviewProof[key];sp.reviewFinished=false;saveNow();render();focusSpeechReviewPanel();return;
  }
  if(action==='speech-proof-missing'){
   sp.reviewSelections[key]={kind:'',index:-1,quote:'',beforeText:'',mode:'improve',reason:'missing'};
   delete sp.reviewProof[key];sp.reviewFinished=false;saveNow();render();focusSpeechReviewPanel();return;
  }
  if(!sel){flash('Choose a sentence from your speech first.');return;}
  if(action==='speech-proof-works'){
   if(!sel.kind||!clean(sel.quote)){flash('Choose a sentence from your speech first.');return;}
   sel.mode='works';sel.reason='matches';
   sp.reviewProof[key]={kind:sel.kind,index:sel.index,selectedSentence:sel.quote,outcome:'found',reason:'The student selected a sentence and checked it against the review question.',savedAt:new Date().toISOString()};
   sp.reviewFinished=false;saveNow();render();return;
  }
  if(action==='speech-proof-retry'){
   delete sp.reviewProof[key];delete sp.reviewSelections[key];sp.reviewFinished=false;
   saveNow();render();return;
  }
  if(action==='speech-proof-improve'){sel.mode='improve';sel.reason='';saveNow();render();focusSpeechReviewPanel();return;}
  if(action==='speech-proof-reason'){sel.reason=b.dataset.value==='matches'?'matches':'unclear';saveNow();render();return;}
  if(action==='speech-proof-save'){
   if(sel.mode==='works'){
    if(!clean(sel.quote)||sel.reason!=='matches'){flash('Read your selected sentence and explain what it does first.');return;}
    sp.reviewProof[key]={kind:sel.kind,index:sel.index,selectedSentence:sel.quote,outcome:'found',reason:'The student identified where this check is shown.',savedAt:new Date().toISOString()};
   }else if(sel.mode==='improve'){
    const current=speechSectionText(ctx,sel.kind,sel.index);
    if(!sel.kind||!REVIEW.different(sel.beforeText,current)){flash('Make a real change to your speech wording, then save it.');return;}
    sp.reviewProof[key]={kind:sel.kind,index:sel.index,selectedSentence:sel.quote||'The feature was missing',outcome:'revised',before:sel.beforeText,after:current,reason:item.help,savedAt:new Date().toISOString()};
   }else return;
   sp.reviewSelections[key]={...sel,mode:sel.mode,reason:sel.reason};sp.reviewFinished=false;
   saveNow();render();return;
  }
 }
 if(action==='video-prev'){state.l1.videoIndex=Math.max(0,(Number(state.l1.videoIndex)||0)-1);queueSave();render();return}
 if(action==='video-submit-all'||action==='video-next'){const ordered=videoQuestionsOrdered(),idx=Math.max(0,Math.min(Number(state.l1.videoIndex)||0,ordered.length-1)),q=ordered[idx];if(ordered.some(q=>!state.l1.videoAnswers[q.id]))return;const checks={},first={};ordered.forEach(x=>{const ans=state.l1.videoAnswers[x.id]||'';first[x.id]=ans;checks[x.id]={answer:ans,ok:ans===x.correct}});state.l1.videoFirstAttempt=first;state.l1.videoChecks=checks;state.l1.videoScore=ordered.filter(x=>checks[x.id].ok).length;state.l1.videoWrongIds=ordered.filter(x=>!checks[x.id].ok).map(x=>x.id);state.l1.videoSubmitted=true;state.l1.videoPhase='results';state.l1.videoRedoIndex=0;state.l1.videoCorrections={};state.l1.videoCorrectionChecks={};state.l1.videoChecked=state.l1.videoWrongIds.length===0;if(state.l1.videoChecked)state.completed.l1.video=true;saveNow();render();window.scrollTo(0,0);return}
 if(action==='start-video-redo'){state.l1.videoPhase='redo';state.l1.videoRedoIndex=Math.max(0,(state.l1.videoWrongIds||[]).findIndex(id=>!state.l1.videoCorrectionChecks?.[id]?.ok));if(state.l1.videoRedoIndex<0)state.l1.videoRedoIndex=0;queueSave();render();return}
 if(action==='check-video-redo'){const ids=state.l1.videoWrongIds||[],id=ids[state.l1.videoRedoIndex],q=videoQuestionsOrdered().find(x=>x.id===id),answer=state.l1.videoCorrections?.[id]||'';if(!q||!answer)return;state.l1.videoCorrectionChecks[id]={answer,ok:answer===q.correct};if(answer===q.correct&&ids.every(x=>state.l1.videoCorrectionChecks?.[x]?.ok)){state.l1.videoChecked=true;state.completed.l1.video=true}saveNow();render();return}
 if(action==='video-redo-prev'){state.l1.videoRedoIndex=Math.max(0,(Number(state.l1.videoRedoIndex)||0)-1);queueSave();render();return}
 if(action==='video-redo-next'){const ids=state.l1.videoWrongIds||[],idx=Number(state.l1.videoRedoIndex)||0,id=ids[idx],check=state.l1.videoCorrectionChecks?.[id];if(!check?.ok)return;if(idx<ids.length-1){state.l1.videoRedoIndex=idx+1;queueSave();render();return}state.l1.videoPhase='results';state.l1.videoChecked=ids.every(x=>state.l1.videoCorrectionChecks?.[x]?.ok);if(state.l1.videoChecked)state.completed.l1.video=true;saveNow();render();return}
 if(action==='finish-video-review'){if(!allVideoCorrect())return;state.l1.videoChecked=true;state.completed.l1.video=true;saveNow();navigate('l1-reading');return}
 if(action==='compare-prev'){state.l1.comp.index=Math.max(0,(Number(state.l1.comp.index)||0)-1);queueSave();render();return}
 if(action==='compare-next'){const qs=compareQuestions(),idx=Math.max(0,Math.min(Number(state.l1.comp.index)||0,qs.length-1)),q=qs[idx];if(!compareAnswered(q))return;if(idx<qs.length-1){state.l1.comp.index=idx+1;queueSave();render();return}const checks={},closed=qs.filter(x=>x.kind!=='written');closed.forEach(x=>{const value=compareValue(x),expected=x.kind==='stance'?P.comprehension.key.stance[x.name]:P.comprehension.key.reasons[x.name],ok=value===expected;checks[x.id]={value,ok,message:ok?'Correct. This matches the supplied reading.':x.kind==='stance'?`Re-read ${x.name}’s source and check whether they support or oppose the ban.`:`Re-read ${x.name}’s source and choose the option that best matches their main reason.`}});state.l1.comp.firstAttempt={stance:{...state.l1.comp.stance},reasons:{...state.l1.comp.reasons},written:{supporter:state.l1.comp.supporter,opponent:state.l1.comp.opponent,supporterReason:state.l1.comp.supporterReason,opponentReason:state.l1.comp.opponentReason}};state.l1.comp.checks=checks;state.l1.comp.score=closed.filter(x=>checks[x.id].ok).length;state.l1.comp.wrongIds=closed.filter(x=>!checks[x.id].ok).map(x=>x.id);state.l1.comp.corrections={};state.l1.comp.correctionChecks={};state.l1.comp.submitted=true;state.l1.comp.phase='results';state.l1.comp.checked=state.l1.comp.wrongIds.length===0;if(state.l1.comp.checked)state.completed.l1.compare=true;saveNow();render();window.scrollTo(0,0);return}
 if(action==='start-compare-redo'){state.l1.comp.phase='redo';state.l1.comp.redoIndex=Math.max(0,(state.l1.comp.wrongIds||[]).findIndex(id=>!state.l1.comp.correctionChecks?.[id]?.ok));if(state.l1.comp.redoIndex<0)state.l1.comp.redoIndex=0;queueSave();render();return}
 if(action==='check-compare-redo'){const qs=compareQuestions(),ids=state.l1.comp.wrongIds||[],id=ids[state.l1.comp.redoIndex],q=qs.find(x=>x.id===id),value=state.l1.comp.corrections?.[id]||'';if(!q||!value)return;const expected=q.kind==='stance'?P.comprehension.key.stance[q.name]:P.comprehension.key.reasons[q.name],ok=value===expected;state.l1.comp.correctionChecks[id]={value,ok,message:ok?'Correct. This now matches the supplied reading.':q.kind==='stance'?`Check ${q.name}’s source again: are they supporting or opposing the ban?`:`Look again for ${q.name}’s main reason, then choose the closest option.`};if(ok&&ids.every(x=>state.l1.comp.correctionChecks?.[x]?.ok)){state.l1.comp.checked=true;state.completed.l1.compare=true}saveNow();render();return}
 if(action==='compare-redo-prev'){state.l1.comp.redoIndex=Math.max(0,(Number(state.l1.comp.redoIndex)||0)-1);queueSave();render();return}
 if(action==='compare-redo-next'){const ids=state.l1.comp.wrongIds||[],idx=Number(state.l1.comp.redoIndex)||0,id=ids[idx],check=state.l1.comp.correctionChecks?.[id];if(!check?.ok)return;if(idx<ids.length-1){state.l1.comp.redoIndex=idx+1;queueSave();render();return}state.l1.comp.phase='results';state.l1.comp.checked=ids.every(x=>state.l1.comp.correctionChecks?.[x]?.ok);if(state.l1.comp.checked)state.completed.l1.compare=true;saveNow();render();return}
 if(action==='finish-compare-review'){if(!allCompareCorrect())return;state.l1.comp.checked=true;state.completed.l1.compare=true;saveNow();navigate('l1-perspective');return}
 if(action==='perspective-prev'){state.l1.perspectiveIndex=Math.max(0,(Number(state.l1.perspectiveIndex)||0)-1);queueSave();render();return}
 if(action==='perspective-next'){const idx=Math.max(0,Math.min(Number(state.l1.perspectiveIndex)||0,PERSPECTIVE_STEPS.length-1)),q=PERSPECTIVE_STEPS[idx],value=clean(state.l1.notes[q.key]);if(!value)return;if(idx<PERSPECTIVE_STEPS.length-1){state.l1.perspectiveIndex=idx+1;saveNow();render();return}state.completed.l1.perspective=allPerspectivePassed();saveNow();navigate('l1-defence');return}
 if(action==='unlock-assigned'){const code=window.prompt('Teacher code required to change the assigned perspective:');if(code===null)return;try{const ok=await S.verifyTeacher(code);if(!ok){flash('That teacher code is not correct.');return}ui.assignmentUnlocked=true;render();flash('Perspective unlocked for this change only.')}catch(err){flash(err.message||'Teacher code could not be checked.')}return}
 if(action==='rebuild-l1-speech'){syncL1Speech(state.l1.optionalSpeech);state.completed.l1.defence=l1SpeechComplete();queueSave();render();return}
 if(action==='l2-video-submit-all'){
  const qz=state.l2.issueQuiz,video=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT);
  if(video.some(q=>!qz.answers?.[q.id]))return;
  qz.checks=qz.checks||{};video.forEach(q=>{const answer=qz.answers[q.id];qz.checks[q.id]={answer,ok:answer===q.answer}});
  qz.videoSubmitted=true;qz.videoScore=video.filter(q=>qz.checks[q.id].ok).length;
  qz.phase='video-results';qz.videoRedoIndex=0;qz.index=L2_VIDEO_COUNT-1;
  qz.corrections=qz.corrections||{};qz.correctionChecks=qz.correctionChecks||{};
  video.forEach(q=>{delete qz.corrections[q.id];delete qz.correctionChecks[q.id]});
  saveNow();render();window.scrollTo(0,0);return;
 }
 if(action==='start-l2-video-redo'){
  const qz=state.l2.issueQuiz,video=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT),wrong=video.filter(q=>!qz.checks?.[q.id]?.ok);
  qz.videoRedoIndex=Math.max(0,wrong.findIndex(q=>!qz.correctionChecks?.[q.id]?.ok));qz.phase='video-redo';saveNow();render();return;
 }
 if(action==='check-l2-video-redo'){
  const qz=state.l2.issueQuiz,wrong=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT).filter(q=>!qz.checks?.[q.id]?.ok),q=wrong[qz.videoRedoIndex||0],answer=qz.corrections?.[q?.id];
  if(!q||!answer)return;qz.correctionChecks[q.id]={answer,ok:answer===q.answer};saveNow();render();return;
 }
 if(action==='l2-video-redo-prev'){state.l2.issueQuiz.videoRedoIndex=Math.max(0,(state.l2.issueQuiz.videoRedoIndex||0)-1);queueSave();render();return}
 if(action==='l2-video-redo-next'){
  const qz=state.l2.issueQuiz,wrong=L2_ISSUE_QUIZ.slice(0,L2_VIDEO_COUNT).filter(q=>!qz.checks?.[q.id]?.ok),i=qz.videoRedoIndex||0,q=wrong[i];
  if(!qz.correctionChecks?.[q?.id]?.ok)return;
  if(i<wrong.length-1){qz.videoRedoIndex=i+1}else{qz.phase='video-results'}
  saveNow();render();return;
 }
 if(action==='l2-video-continue'){state.l2.issueQuiz.phase='mission';saveNow();render();return}
 if(action==='l2-mission-back'){state.l2.issueQuiz.phase='video-results';state.l2.issueQuiz.index=L2_VIDEO_COUNT-1;saveNow();render();return}
 if(action==='l2-mission-next'){state.l2.issueQuiz.phase='answer';state.l2.issueQuiz.index=L2_VIDEO_COUNT;saveNow();render();return}
 if(action==='l2-quiz-prev'){if((Number(state.l2.issueQuiz.index)||0)<=L2_VIDEO_COUNT){state.l2.issueQuiz.phase='mission';saveNow();render();return}state.l2.issueQuiz.index=Math.max(L2_VIDEO_COUNT,(Number(state.l2.issueQuiz.index)||0)-1);queueSave();render();return}
 if(action==='l2-quiz-next'){const qz=state.l2.issueQuiz,idx=Math.max(0,Math.min(Number(qz.index)||0,L2_ISSUE_QUIZ.length-1)),q=L2_ISSUE_QUIZ[idx];if(!qz.answers?.[q.id])return;if(idx===L2_VIDEO_COUNT-1){qz.phase='mission';saveNow();render();return}if(idx<L2_ISSUE_QUIZ.length-1){qz.index=idx+1;saveNow();render();return}qz.checks={};let score=0,wrong=[];for(const item of L2_ISSUE_QUIZ){const answer=qz.answers?.[item.id]||'',ok=answer===item.answer;qz.checks[item.id]={answer,ok};if(ok)score++;else wrong.push(item.id)}qz.score=score;qz.wrongIds=wrong;qz.submitted=true;qz.phase='results';qz.redoIndex=0;state.completed.l2.issue=wrong.length===0;saveNow();render();return}
 if(action==='start-l2-quiz-redo'){state.l2.issueQuiz.phase='redo';state.l2.issueQuiz.redoIndex=0;saveNow();render();return}
 if(action==='check-l2-quiz-redo'){const qz=state.l2.issueQuiz,ids=qz.wrongIds||[],id=ids[Math.max(0,Math.min(Number(qz.redoIndex)||0,ids.length-1))],q=L2_ISSUE_QUIZ.find(x=>x.id===id),answer=qz.corrections?.[id]||'';if(!q||!answer)return;qz.correctionChecks[id]={answer,ok:answer===q.answer};state.completed.l2.issue=allL2IssueQuizCorrect();saveNow();render();return}
 if(action==='l2-quiz-redo-prev'){state.l2.issueQuiz.redoIndex=Math.max(0,(Number(state.l2.issueQuiz.redoIndex)||0)-1);queueSave();render();return}
 if(action==='l2-quiz-redo-next'){const qz=state.l2.issueQuiz,ids=qz.wrongIds||[],idx=Math.max(0,Math.min(Number(qz.redoIndex)||0,ids.length-1)),id=ids[idx],check=qz.correctionChecks?.[id],answer=qz.corrections?.[id]||'';if(!check||check.answer!==answer||!check.ok)return;if(idx<ids.length-1){qz.redoIndex=idx+1;qz.phase='redo'}else{qz.phase='results';state.completed.l2.issue=allL2IssueQuizCorrect()}saveNow();render();return}
 if(action==='finish-l2-issue-review'){if(!allL2IssueQuizCorrect())return;state.completed.l2.issue=true;saveNow();navigate('l2-country');return}
 if(action==='open-dixie-selection'){const selected=clean(ui.selectedSupportText||'');ui.activeGuide='word-lens';ui.termQuery=selected;render();if(!selected)flash('Select or double-click a word in the speech, then choose Dixie Nary.');return}
 if(action==='highlight-activity4-source'){highlightActivity4Selection();return}
 if(action==='clear-activity4-highlights'){state.l2.sourceHighlights=state.l2.sourceHighlights||{};delete state.l2.sourceHighlights[state.l2.country];queueSave();render();flash('Source highlights cleared.');return}
 if(action==='add-note-quote'){const key=b.dataset.noteKey,n=state.l2.countryNotes;if(!['bottomLine','priorities','councilAction'].includes(key))return;n.noteQuotes=n.noteQuotes||{};n.noteQuotes[key]=Array.isArray(n.noteQuotes[key])?n.noteQuotes[key]:[''];n.noteQuotes[key].push('');saveNow();render();const fields=app.querySelectorAll(`[data-note-quote="${key}"]`);fields[fields.length-1]?.focus();return}
 if(action==='remove-note-quote'){const key=b.dataset.noteKey,i=Number(b.dataset.quoteIndex),n=state.l2.countryNotes;if(!['bottomLine','priorities','councilAction'].includes(key)||!Number.isInteger(i)||i<1)return;if(Array.isArray(n.noteQuotes?.[key]))n.noteQuotes[key].splice(i,1);saveNow();render();return}
 if(action==='flow-prev'){const sp=state.l2.speeches[0];sp.flowIndex=Math.max(0,(Number(sp.flowIndex)||0)-1);saveNow();render();return}
 if(action==='flow-next'){const sp=state.l2.speeches[0];if(!speechComplete(sp)){navigate('l2-speech1');flash('Complete the five required paragraphs first.');return}const i=Math.max(0,Math.min(3,Number(sp.flowIndex)||0));sp.flowStepsSeen=Math.max(Number(sp.flowStepsSeen)||0,i+1);if(i<3){sp.flowIndex=i+1;saveNow();render()}else{sp.flowStepsSeen=4;sp.flowReviewed=true;saveNow();navigate('l2-review')}return}
 if(action==='remove-evidence'){state.l2.evidenceBank.splice(Number(b.dataset.index),1);queueSave();render();return}
 if(action==='l2-review-prev'){const sp=state.l2.speeches[0];sp.reviewIndex=Math.max(0,(Number(sp.reviewIndex)||0)-1);saveNow();render();return}
 if(action==='l2-review-to-draft'){navigate(speechComplete(state.l2.speeches[0])?'l2-flow':'l2-speech1');return}
 if(action==='l2-review-next'){const sp=state.l2.speeches[0],items=l2ReviewItems(sp),idx=Math.max(0,Math.min(Number(sp.reviewIndex)||0,items.length-1)),item=items[idx];if(!sp.selfCheck?.[l2ReviewKey(sp,item)]){flash('Check this item and tick it before you move on.');return}if(idx<items.length-1){sp.reviewIndex=idx+1;saveNow();render();return}if(!items.every(x=>sp.selfCheck?.[l2ReviewKey(sp,x)])||!speechComplete(sp)){flash('Please complete every check and keep the two-sentence action in your draft.');return}sp.reviewFinished=true;state.completed.l2.speech1=true;saveNow();if(state.l3.returnAfterSpeech){state.l3.returnAfterSpeech=false;state.l3.mode='speaker';saveNow();navigate('l3-intro');}else navigate('l2-complete');return}
 if(action==='download-speech-pdf'){try{const pdf=X.generateSpeech(state,M);const student=(state.student.name||'Student').replace(/[^\p{L}\p{N}]+/gu,'_');downloadBlob(pdf,`From_Persuasion_to_Action_${student}_Country_Speech_Print.pdf`);flash('Printable speech PDF downloaded.')}catch(err){console.error(err);flash('The speech PDF could not be created on this browser.')}return}
 if(action==='rebuild-speech'){const sp=state.l2.speeches[Number(b.dataset.speech)];syncL2Speech(sp);updateL2SpeechPreview(sp);queueSave();return}
 if(action==='finish-l1'){if(!l1SpeechComplete()&&!isSkipped('l1-defence'))return;state.completed.l1.complete=true;state.completed.l1.defence=l1SpeechComplete()||isSkipped('l1-defence');state.l1.teacherEmailConfirmed=false;state.l1.lessonPdfDownloadedAt=new Date().toISOString();saveNow();downloadLessonPDF(1);render();return}
 if(action==='finish-l2'){state.completed.l2.complete=true;state.completed.l2.speech1=true;state.l2.lessonPdfDownloadedAt=new Date().toISOString();state.l3.mode='summary';state.l3.activeListeningIndex=null;saveNow();downloadLessonPDF(2);navigate('l3-intro');return}
 if(action==='l3-begin'){state.l3.listening=Array.isArray(state.l3.listening)?state.l3.listening.filter(x=>x?.saved):[];state.completed.l3.intro=true;state.l3.mode='choice';state.l3.activeListeningIndex=null;saveNow();render();return}
 if(action==='l3-role-speaker'){state.l3.activeListeningIndex=null;state.l3.returnAfterSpeech=false;state.l3.mode='speaker';saveNow();render();return}
 if(action==='l3-return-after-writing'){if(!speechComplete(state.l2.speeches?.[0]||{})){flash('Finish the speech, including two sentences on the UN action.');return}saveNow();navigate('l2-flow');return}
 if(action==='l3-role-listener'){state.l3.listening=Array.isArray(state.l3.listening)?state.l3.listening:[];state.l3.listening.push(l3BlankListeningEntry());state.l3.activeListeningIndex=state.l3.listening.length-1;state.l3.mode='listener';saveNow();render();return}
 if(action==='l3-role-choice'){state.l3.mode='choice';state.l3.activeListeningIndex=null;saveNow();render();return}
 if(action==='l3-close-listener'){state.l3.mode='choice';state.l3.activeListeningIndex=null;saveNow();render();return}
 if(action==='l3-speaker-done'){state.l3.presented=true;state.l3.mode='choice';saveNow();render();flash('Your presentation turn is recorded as complete.');return}
 if(action==='l3-edit-listener'){const i=Number(b.dataset.index);if(!Number.isInteger(i)||i<0||i>=(state.l3.listening||[]).length)return;state.l3.activeListeningIndex=i;state.l3.mode='listener';saveNow();render();return}
 if(action==='l3-save-listener'){const i=Number(state.l3.activeListeningIndex),x=(state.l3.listening||[])[i];if(!x||!l3ListenerFormReady(x)){flash('Choose another country and an appeal, then add evidence and a short reason.');return}x.saved=true;x.completedAt=x.completedAt||new Date().toISOString();state.l3.mode='choice';state.l3.activeListeningIndex=null;saveNow();render();flash('Follow-along worksheet saved. Choose your role for the next speech.');return}
 if(action==='finish-l3'){l3Finish();return}
 if(action==='download-backup'){downloadBackup();return}
 if(action==='restore-backup'){backupInput.click();return}
 if(action==='download-pdf'){downloadPDF();return}
 if(action==='print-portfolio'){printPortfolio();return}
 if(action==='switch-learner'){saveNow();S.signOut();profile=null;state=null;filesDialog.close();safeHistory('',{clear:true});render();return}
 if(action==='reset-work'){const phrase=window.prompt(`Type RESET to permanently clear ${state.student.name}'s saved unit work on this browser.`);if(phrase==='RESET'){S.removeWork(profile);state=S.defaultState(profile);saveNow();filesDialog.close();navigate('home',{replace:true});flash('This learner’s local unit work was reset.')}return}
});
// The Files dialog lives outside #app, so it needs its own click listener.
// This also restores the original application's backup, PDF and learner-switch actions.
filesDialog.addEventListener('click',evt=>{
 const b=evt.target.closest('button[data-action]');if(!b)return;
 const action=b.dataset.action;
 if(action==='download-backup'){downloadBackup();return}
 if(action==='restore-backup'){backupInput.click();return}
 if(action==='download-pdf'){downloadPDF();return}
 if(action==='print-portfolio'){printPortfolio();return}
 if(action==='switch-learner'){saveNow();S.signOut();profile=null;state=null;filesDialog.close();safeHistory('',{clear:true});render();return}
 if(action==='reset-work'){
  const phrase=window.prompt(`Type RESET to permanently clear ${state.student.name}'s saved unit work on this browser.`);
  if(phrase==='RESET'){S.removeWork(profile);state=S.defaultState(profile);saveNow();filesDialog.close();navigate('home',{replace:true});flash('This learner’s local unit work was reset.')}
 }
});
app.addEventListener('input',evt=>{if(!state)return;const t=evt.target;if(l3Input(t))return;if(isSophiaPath()&&t.dataset.sophiaField!==undefined){YEAR3.handleInput(t,state,{save:queueSave});const preview=app.querySelector('.sophia-speech-preview');if(preview&&(state.route==='l1-defence'||state.route==='l2-speech1'))preview.textContent=state.route==='l1-defence'?YEAR3.speech1(state.sophia):YEAR3.speech2(state.sophia,M);return;}
 if(t.dataset.coachFlowKind!==undefined){
  const scope=t.dataset.coachFlowScope,ctx=scope==='l1'||scope==='l2'?speechContext(scope):null;
  if(ctx&&writeSpeechSection(ctx,t.dataset.coachFlowKind,Number(t.dataset.coachFlowIndex),t.value)){queueSave();}return;
 }
 if(t.dataset.coachFlowBridge!==undefined){
  const scope=t.dataset.coachFlowScope,ctx=scope==='l1'||scope==='l2'?speechContext(scope):null;
  if(ctx&&writeSpeechSection(ctx,'bridge',Number(t.dataset.coachFlowBridge),t.value)){queueSave();}return;
 }
 if(t.dataset.reviewEdit!==undefined){
  const scope=t.dataset.reviewEdit,ctx=scope==='l1'||scope==='l2'?speechContext(scope):null;
  if(!ctx)return;
  const entry=reviewCurrent(ctx),sel=entry.sel;
  if(!sel||sel.mode!=='improve'||sel.kind!==t.dataset.reviewEditKind||sel.index!==Number(t.dataset.reviewEditIndex))return;
  if(writeSpeechSection(ctx,sel.kind,sel.index,t.value)){
   const changed=REVIEW.different(sel.beforeText,t.value),btn=app.querySelector('[data-action="speech-proof-save"]');
   if(btn)btn.disabled=!changed;
   queueSave();
  }
  return;
 }
 if(t.dataset.termSearch!==undefined){updateTermResults(t.value);return}
 if(t.dataset.guideNote!==undefined){state.ui=state.ui||{};state.ui.guideNotes=state.ui.guideNotes||{};state.ui.guideNotes[t.dataset.guideNote]=t.value;queueSave();return}
 if(t.dataset.compOpen){state.l1.comp[t.dataset.compOpen]=t.value;state.l1.comp.submitted=false;state.l1.comp.phase='answer';state.l1.comp.checked=false;queueSave();return}
 if(t.dataset.l1Note){state.l1.notes[t.dataset.l1Note]=t.value;delete state.l1.perspectiveChecks[t.dataset.l1Note];queueSave();const v=t.closest('.question-card')?.querySelector('.answer-verdict');if(v)v.remove();return}
 if(t.dataset.l1SpeechPart!==undefined){const appeal=state.l1.optionalSpeech.appeal;if(appeal){const sp=state.l1.optionalSpeech;sp.drafts[appeal][Number(t.dataset.l1SpeechPart)]=t.value;syncL1Speech(sp);sp.reviewFinished=false;state.completed.l1.defence=l1SpeechComplete();const finalEl=app.querySelector('[data-l1-speech-final]');if(finalEl)finalEl.value=sp.final;updateSentenceRequirement(t);updateWordCountEl('l1SpeechWordCount',sp.final);syncGates();queueSave()}return}
 if(t.dataset.l1SpeechFinal!==undefined)return;
 if(t.dataset.noteQuote!==undefined){const n=state.l2.countryNotes,key=t.dataset.noteQuote,i=Number(t.dataset.noteQuoteIndex);if(!['bottomLine','priorities','councilAction'].includes(key)||!Number.isInteger(i)||i<0)return;n.noteQuotes=n.noteQuotes||{};n.noteQuotes[key]=Array.isArray(n.noteQuotes[key])?n.noteQuotes[key]:[''];n.noteQuotes[key][i]=t.value;syncGates();queueSave();return}
 if(t.dataset.countryNote){state.l2.countryNotes[t.dataset.countryNote]=t.value;syncGates();queueSave();return}
 if(t.dataset.l2ReviewEdit!==undefined){const sp=state.l2.speeches[0],key=sp.appeal,j=Number(t.dataset.l2ReviewPart);if(t.dataset.l2ReviewEdit==='action'){sp.actionPlan=t.value;}else if(t.dataset.l2ReviewEdit==='part'&&Number.isInteger(j)&&j>=0&&j<4){sp.drafts[key][j]=t.value;}else if(t.dataset.l2ReviewEdit==='bridge'&&Number.isInteger(j)&&j>=0&&j<4){sp.transitionsByAppeal[key][j]=t.value;}else return;syncL2Speech(sp,key);resetL2ReviewOnDraftChange(sp);updateL2SpeechPreview(sp);queueSave();return}
 if(t.dataset.speechAction!==undefined){const i=Number(t.dataset.speechAction),sp=state.l2.speeches[i],key=sp.appeal;sp.actionPlan=t.value;if(key)syncL2Speech(sp,key);resetL2ReviewOnDraftChange(sp);sp.countryAtLastEdit=state.l2.country;updateSentenceRequirement(t);updateL2SpeechPreview(sp);syncGates();queueSave();return}
 if(t.dataset.flowEdit!==undefined){const sp=state.l2.speeches[0],key=sp.appeal,i=Number(t.dataset.flowPart);if(t.dataset.flowEdit==='action'){sp.actionPlan=t.value;}else if(t.dataset.flowEdit==='part'&&i>=0&&i<4){sp.drafts[key][i]=t.value;}else return;syncL2Speech(sp,key);sp.flowReviewed=false;resetL2ReviewOnDraftChange(sp);queueSave();return}
 if(t.dataset.speechTransition!==undefined){const i=Number(t.dataset.speech),key=t.dataset.appeal,j=Number(t.dataset.speechTransition),sp=state.l2.speeches[i];if(!sp||!['ethos','pathos','logos'].includes(key)||!Number.isInteger(j)||j<0||j>3)return;sp.transitionsByAppeal=sp.transitionsByAppeal||{};sp.transitionsByAppeal[key]=Array.isArray(sp.transitionsByAppeal[key])?sp.transitionsByAppeal[key]:['','','',''];sp.transitionsByAppeal[key][j]=t.value;resetL2ReviewOnDraftChange(sp);syncL2Speech(sp,key);sp.countryAtLastEdit=state.l2.country;updateL2SpeechPreview(sp);queueSave();return}
 if(t.dataset.speechPart!==undefined){const i=Number(t.dataset.speech),key=t.dataset.appeal,j=Number(t.dataset.speechPart),sp=state.l2.speeches[i];sp.drafts[key][j]=t.value;resetL2ReviewOnDraftChange(sp);syncL2Speech(sp,key);sp.countryAtLastEdit=state.l2.country;updateSentenceRequirement(t);updateL2SpeechPreview(sp);syncGates();queueSave();return}
 // The combined Lesson 2 speech is a live preview, not a second disconnected editing copy.
 if(t.dataset.listeningField!==undefined){const i=Number(t.dataset.listening);state.l3.listening=state.l3.listening||[];state.l3.listening[i]=state.l3.listening[i]||l3BlankListeningEntry();state.l3.listening[i][t.dataset.listeningField]=t.value;queueSave();return}
});
app.addEventListener('change',evt=>{if(!state)return;const t=evt.target;if(l3Change(t))return;if(isSophiaPath()&&(t.dataset.sophiaField!==undefined||t.dataset.sophiaAnswer!==undefined)){const selectedRadio=t.dataset.sophiaAnswer!==undefined?{route:t.dataset.sophiaAnswer,id:t.dataset.questionId,val:t.value}:null;
 YEAR3.handleChange(t,state,{save:saveNow,render});
 if(selectedRadio){
  const inputs=[...app.querySelectorAll('input[data-sophia-answer]')];
  const same=inputs.find(input=>input.dataset.sophiaAnswer===selectedRadio.route&&input.dataset.questionId===selectedRadio.id&&input.value===selectedRadio.val);
  if(same){try{same.focus({preventScroll:true});}catch(_){same.focus();}}
 }
 return;}
 if(t.dataset.reviewEditTarget!==undefined){
  const scope=t.dataset.reviewEditTarget,ctx=scope==='l1'||scope==='l2'?speechContext(scope):null;
  if(!ctx)return;
  const {key,sel}=reviewCurrent(ctx);if(!sel||sel.mode!=='improve')return;
  const [kind,indexValue]=String(t.value||'').split(':');const index=Number(indexValue);
  if((kind!=='part'&&kind!=='action')||!Number.isInteger(index))return;
  sel.kind=kind;sel.index=index;sel.beforeText=speechSectionText(ctx,kind,index);
  saveNow();render();return;
 }
 if(t.dataset.listeningField!==undefined){const i=Number(t.dataset.listening);state.l3.listening=state.l3.listening||[];state.l3.listening[i]=state.l3.listening[i]||l3BlankListeningEntry();state.l3.listening[i][t.dataset.listeningField]=t.value;queueSave();return}
 if(t.dataset.l1EmailConfirmed!==undefined){state.l1.teacherEmailConfirmed=!!t.checked;saveNow();render();return}
 if(t.dataset.compOpen&&t.tagName==='SELECT'){state.l1.comp[t.dataset.compOpen]=t.value;state.l1.comp.submitted=false;state.l1.comp.phase='answer';state.l1.comp.checked=false;queueSave();render();return}
 if(t.dataset.simpleQuestion!==undefined){ui.simpleQuestionIndex=Number(t.value)||0;updatePlainTalkPanel();return}
 if(t.dataset.l2QuizAnswer!==undefined){const qz=state.l2.issueQuiz;qz.answers[t.dataset.l2QuizAnswer]=t.value;qz.submitted=false;qz.phase='answer';state.completed.l2.issue=false;queueSave();if((Number(qz.index)||0)<L2_VIDEO_COUNT){updateVideoFollowSelection(t);return}render();return}
 if(t.dataset.l2QuizCorrection!==undefined){const qz=state.l2.issueQuiz,id=t.dataset.l2QuizCorrection;qz.corrections[id]=t.value;delete qz.correctionChecks[id];state.completed.l2.issue=false;queueSave();render();return}
 if(t.dataset.videoAnswer){state.l1.videoAnswers[t.dataset.videoAnswer]=t.value;state.l1.videoSubmitted=false;state.l1.videoPhase='answer';state.l1.videoChecked=false;queueSave();updateVideoFollowSelection(t);return}
 if(t.dataset.videoCorrection){const id=Number(t.dataset.videoCorrection);state.l1.videoCorrections[id]=t.value;delete state.l1.videoCorrectionChecks[id];queueSave();render();return}
 if(t.dataset.compareCurrent==='stance'){state.l1.comp.stance[t.dataset.person]=t.value;state.l1.comp.submitted=false;state.l1.comp.phase='answer';state.l1.comp.checked=false;queueSave();render();return}
 if(t.dataset.compareCurrent==='reason'){state.l1.comp.reasons[t.dataset.person]=t.value;state.l1.comp.submitted=false;state.l1.comp.phase='answer';state.l1.comp.checked=false;queueSave();render();return}
 if(t.dataset.compareCorrection){state.l1.comp.corrections[t.dataset.compareCorrection]=t.value;delete state.l1.comp.correctionChecks[t.dataset.compareCorrection];queueSave();render();return}
 if(t.dataset.compStance){state.l1.comp.stance[t.dataset.compStance]=t.value;queueSave();return}
 if(t.dataset.compReason){state.l1.comp.reasons[t.dataset.compReason]=t.value;queueSave();return}
 if(t.dataset.assigned!==undefined){const newName=t.value;if(!newName)return;if(state.l1.assigned&&state.l1.assigned!==newName){if(!ui.assignmentUnlocked){flash('Assigned perspective is locked. A teacher must unlock it first.');render();return}const fresh=S.defaultState(profile);state.l1.notes=fresh.l1.notes;state.l1.perspectiveChecks={};state.l1.perspectiveIndex=0;state.l1.optionalSpeech=fresh.l1.optionalSpeech;state.completed.l1.perspective=false;state.completed.l1.defence=false;}state.l1.assigned=newName;ui.assignmentUnlocked=false;queueSave();render();return}
 if(t.dataset.listeningAppeal!==undefined){const i=Number(t.dataset.listeningAppeal);state.l3.listening=state.l3.listening||[];state.l3.listening[i]=state.l3.listening[i]||l3BlankListeningEntry();state.l3.listening[i].appeal=t.value;queueSave();render();return}
 if(t.dataset.l2ReviewCheck!==undefined){const sp=state.l2.speeches[0],items=l2ReviewItems(sp),key=t.dataset.l2ReviewCheck;if(!items.some(x=>l2ReviewKey(sp,x)===key))return;sp.selfCheck=sp.selfCheck||{};sp.selfCheck[key]=!!t.checked;sp.reviewFinished=false;saveNow();render();return}
 if(t.dataset.selfcheckItem!==undefined){const scope=t.dataset.selfcheckScope||'l1',key=t.dataset.selfcheckItem,target=scope==='l1'?state.l1.optionalSpeech:state.l2.speeches[Number((scope.split(':')[1]))||0];if(!target)return;target.selfCheck=target.selfCheck||{};target.selfCheck[key]=!!t.checked;queueSave();const panel=t.closest('.speech-selfcheck');if(panel){const boxes=[...panel.querySelectorAll('[data-selfcheck-item]')],doneCount=boxes.filter(b=>b.checked).length,countEl=panel.querySelector('[data-selfcheck-count]');if(countEl)countEl.textContent=`${doneCount} of ${boxes.length} checked`}return}
});

settingsDialog.addEventListener('click',evt=>{const b=evt.target.closest('button');if(!b)return;if(b.dataset.textSize){setDisplayPref('textSize',b.dataset.textSize);return}if(b.dataset.prefChoice){setDisplayPref(b.dataset.prefChoice,b.dataset.prefValue);return}if(b.dataset.supportPreset){applySupportPreset(b.dataset.supportPreset);return}if(b.dataset.settingsReset!==undefined){resetDisplayPrefs();return}});
settingsDialog.addEventListener('change',evt=>{const t=evt.target;if(t.matches('[data-pref]'))setDisplayPref(t.dataset.pref,t.checked)});
let guideDrag=null;
function clampGuidePanelPosition(panel,left,top){const pad=8,w=panel?.offsetWidth||336,h=panel?.offsetHeight||260,maxLeft=Math.max(pad,window.innerWidth-w-pad),maxTop=Math.max(pad,window.innerHeight-Math.min(h,120));return {left:Math.max(pad,Math.min(left,maxLeft)),top:Math.max(pad,Math.min(top,maxTop))}}
app.addEventListener('pointerdown',evt=>{const handle=evt.target.closest?.('[data-guide-drag-handle]');if(!handle||evt.target.closest('button,input,textarea,select,a,summary'))return;const panel=handle.closest('.draggable-guide-panel');if(!panel)return;const rect=panel.getBoundingClientRect();guideDrag={panel,id:panel.dataset.guidePanel,pointerId:evt.pointerId,startX:evt.clientX,startY:evt.clientY,startLeft:rect.left,startTop:rect.top};panel.classList.add('dragging');try{handle.setPointerCapture(evt.pointerId)}catch(_){ }evt.preventDefault()});
app.addEventListener('pointermove',evt=>{if(!guideDrag||evt.pointerId!==guideDrag.pointerId)return;const pos=clampGuidePanelPosition(guideDrag.panel,guideDrag.startLeft+(evt.clientX-guideDrag.startX),guideDrag.startTop+(evt.clientY-guideDrag.startY));guideDrag.panel.style.left=`${Math.round(pos.left)}px`;guideDrag.panel.style.top=`${Math.round(pos.top)}px`;ui.guidePositions[guideDrag.id]=pos;evt.preventDefault()});
function finishGuideDrag(evt){if(!guideDrag||evt.pointerId!==guideDrag.pointerId)return;guideDrag.panel.classList.remove('dragging');const rect=guideDrag.panel.getBoundingClientRect();ui.guidePositions[guideDrag.id]={left:rect.left,top:rect.top};guideDrag=null}
app.addEventListener('pointerup',finishGuideDrag);app.addEventListener('pointercancel',finishGuideDrag);
window.addEventListener('resize',()=>{const panel=document.querySelector('.draggable-guide-panel');if(!panel||!ui.activeGuide)return;const rect=panel.getBoundingClientRect(),pos=clampGuidePanelPosition(panel,rect.left,rect.top);panel.style.left=`${Math.round(pos.left)}px`;panel.style.top=`${Math.round(pos.top)}px`;ui.guidePositions[ui.activeGuide]=pos});
function captureSupportSelection(){const sel=window.getSelection?.();if(!sel||sel.rangeCount===0)return;const text=clean(sel.toString()).replace(/\s+/g,' ').slice(0,120);if(!text)return;const node=sel.anchorNode?.nodeType===1?sel.anchorNode:sel.anchorNode?.parentElement;if(node?.closest?.('#mainContent,#briefingDialog')&&!node.closest('.guide-job-panel,.guide-dock,input,textarea')){ui.selectedSupportText=text;const box=document.querySelector('.selected-support-text strong');if(box)box.textContent=`“${text}”`}}
document.addEventListener('fpta-dixie-lookup',evt=>{
 if(!state||ui.activeGuide!=='word-lens')return;
 const term=clean(evt.detail?.term||'').slice(0,75);
 if(!term)return;
 ui.selectedSupportText=term;ui.termQuery=term;
 const input=app.querySelector('[data-term-search]');if(input)input.value=term;
 updateTermResults(term);
 const results=document.getElementById('guideTermResults');
 results?.scrollIntoView({block:'nearest',behavior:'auto'});
});
document.addEventListener('selectionchange',captureSupportSelection);
document.addEventListener('dblclick',()=>{if(ui.activeGuide!=='word-lens')return;setTimeout(()=>{captureSupportSelection();if(!ui.selectedSupportText)return;ui.termQuery=ui.selectedSupportText;const input=app.querySelector('[data-term-search]');if(input)input.value=ui.termQuery;updateTermResults(ui.termQuery)},0)});
const rulerTargets='.source-text,.reading-panel,.guide-source-text,.briefing-section,.reference-text,.country-reference';
document.addEventListener('pointermove',evt=>{if(!readingRuler||!prefs.readingRuler){if(readingRuler)readingRuler.hidden=true;return}const target=evt.target.closest?.(rulerTargets);if(!target){readingRuler.hidden=true;return}const rect=target.getBoundingClientRect();readingRuler.hidden=false;readingRuler.style.top=`${evt.clientY}px`;readingRuler.style.left=`${Math.max(0,rect.left)}px`;readingRuler.style.width=`${Math.min(window.innerWidth-Math.max(0,rect.left),rect.width)}px`});
document.addEventListener('pointerleave',()=>{if(readingRuler)readingRuler.hidden=true});
document.addEventListener('click',evt=>{const close=evt.target.closest('[data-close-dialog]');if(close){document.getElementById(close.dataset.closeDialog)?.close();return}});
app.addEventListener('input',()=>queueMicrotask(()=>{syncGates();enhanceQuestionUI();refreshL2SpeechJourney()}));
app.addEventListener('change',()=>queueMicrotask(()=>{syncGates();enhanceQuestionUI()}));
backupInput.addEventListener('change',()=>restoreBackup(backupInput.files?.[0]));
window.addEventListener('fpta-classroom-settings-updated',()=>{render()});
window.addEventListener('fpta-teacher-updated',evt=>{const detail=evt.detail||{};if(detail.deletedAll||(profile&&detail.deleted&&detail.profileId===profile.id)){S.signOut();profile=null;state=null;safeHistory('',{clear:true});render();flash(detail.deletedAll?'Teacher controls deleted all local learner profiles and progress.':'Teacher controls deleted this learner profile and progress.');return}if(!profile||!state)return;if(!detail.all&&detail.profileId!==profile.id)return;state=S.load(profile);if(isSkipped(state.route))state.route=resolveSkippedRoute(state.route,1);saveNow();safeHistory(state.route,{replace:true});render();flash(detail.all?'Teacher controls reset saved learner progress on this browser.':'Teacher controls updated this learner.');});
window.addEventListener('popstate',()=>{if(!state)return;let route=location.hash.replace(/^#/,'');if(route){route=resolveSkippedRoute(route,1);if(!studentRouteAllowed(state.route,route)){safeHistory(state.route,{replace:true});flash(lessonLockMessage());return}state.route=route;saveNow();safeHistory(route,{replace:true});render();window.scrollTo(0,0)}});
document.addEventListener('visibilitychange',()=>{tickSpeechPacing({pause:document.hidden});if(document.hidden)saveNow();});
window.addEventListener('beforeunload',()=>{tickSpeechPacing({pause:true});clearTimeout(saveTimer);saveNow()});
function boot(){applyPrefs();if(profile){state=S.load(profile);for(const timer of Object.values(state.timers||{})){if(timer?.speechPacing){timer.speechPacing.lastAt=0;timer.speechPacing.lastPhase='';}}if(!LESSONS_OPEN_FROM_START&&!l1HandoffReady()&&(lessonRouteKey(state.route)==='l2'||lessonRouteKey(state.route)==='l3'))state.route=state.completed.l1.complete?'l1-complete':'home';const hash=location.hash.replace(/^#/,'');if(hash&&studentRouteAllowed(state.route,hash))state.route=hash;if(state.route&&state.route!=='home'&&state.route!=='portfolio')state.ui.resumeRoute=state.route;if(isSkipped(state.route))state.route=resolveSkippedRoute(state.route,1);safeHistory(state.route,{replace:true})}render()}
boot();
})();
