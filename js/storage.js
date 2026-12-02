(() => {
'use strict';
const INDEX='fpta-profiles-v1';
const SESSION='fpta-session-v1';
const PREFIX='fpta-work-v1-';
const PREFS='fpta-prefs-v1';
const TEACHER_SETTINGS='fpta-teacher-settings-v1';
const VERSION=17;
const TEACHER_DIGEST='418f3800155bc4f04467cb965fd62602e3b38a7ea8e4d4312164dd8f4c7b89db';
const PATH=window.FPTALearningPath;
const fullName=v=>PATH.normalizeName(v);
const nameKey=v=>fullName(v).toLocaleLowerCase('en-NZ');
const isSophiaName=name=>PATH.isYear3Name(name);
const learningPathForName=name=>PATH.forName(name);
const isFullName=name=>{const n=fullName(name),parts=n.split(' ');return n.length>=3&&n.length<=90&&(parts.length>=2||isSophiaName(n))&&parts.every(w=>/^[\p{L}][\p{L}\p{M}'\-]*$/u.test(w));};
const localDate=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;};
function id(){try{const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')}catch{return 'p'+Date.now()+Math.random().toString(16).slice(2)}}
function getProfiles(){try{const p=JSON.parse(localStorage.getItem(INDEX)||'[]');return Array.isArray(p)?p.filter(x=>x&&x.id&&x.name):[]}catch{return []}}
function setProfiles(p){localStorage.setItem(INDEX,JSON.stringify(p))}
function session(){try{const sid=sessionStorage.getItem(SESSION);return getProfiles().find(p=>p.id===sid)||null}catch{return null}}
function begin(profile){sessionStorage.setItem(SESSION,profile.id)}
function signOut(){try{sessionStorage.removeItem(SESSION)}catch{}}
function enterByName(name,classInfo=''){
  name=fullName(name); if(!isFullName(name))throw Error('Please enter your first and last name, with a space between them.');
  let profiles=getProfiles(),profile=profiles.find(p=>nameKey(p.name)===nameKey(name));
  if(profile){const ci=String(classInfo||'').trim().slice(0,100);if(ci&&ci!==profile.classInfo){profile={...profile,classInfo:ci};profiles=profiles.map(p=>p.id===profile.id?profile:p);setProfiles(profiles)}begin(profile);return {profile,created:false};}
  profile={id:id(),name,classInfo:String(classInfo||'').trim().slice(0,100),createdAt:new Date().toISOString()};setProfiles([...profiles,profile]);begin(profile);return {profile,created:true};
}
const blankL1Speech=()=>({appeal:'',drafts:{Ethos:['','','',''],Pathos:['','','',''],Logos:['','','','']},finalByAppeal:{Ethos:'',Pathos:'',Logos:''},final:'',selfCheck:{},transitionsByAppeal:{Ethos:['','',''],Pathos:['','',''],Logos:['','','']},flowIndex:0,flowStepsSeen:0,flowReviewed:false,reviewIndex:0,reviewFinished:false,reviewProof:{},reviewSelections:{},originalDraftByAppeal:{},previousStandaloneDrafts:{}});
const blankSpeech=()=>({appeal:'',actionPlan:'',flowIndex:0,flowStepsSeen:0,flowReviewed:false,drafts:{ethos:['','','',''],pathos:['','','',''],logos:['','','','']},finalByAppeal:{ethos:'',pathos:'',logos:''},final:'',countryAtLastEdit:'',selfCheck:{},actionByAppeal:{ethos:'',pathos:'',logos:''},transitionsByAppeal:{ethos:['','','',''],pathos:['','','',''],logos:['','','','']},reviewIndex:0,reviewFinished:false,reviewProof:{},reviewSelections:{},originalDraftByAppeal:{}});
function defaultState(profile){return {
  version:VERSION,profileId:profile.id,
  student:{name:profile.name,classInfo:profile.classInfo||'',date:localDate()},
  route:'home',lastSavedAt:'',ui:{toursSeen:{},guideNotes:{},resumeRoute:'l1-intro'},teacher:{skippedRoutes:[]},timers:{},
  completed:{
    l1:{intro:false,video:false,reading:false,compare:false,perspective:false,defence:false,complete:false},
    l2:{intro:false,issue:false,country:false,analysis:false,speech1:false,complete:false},
    l3:{intro:false,triad:false,un:false,country:false,speech:false,download:false,present:false,complete:false}
  },
  l1:{
    videoAnswers:{},videoFirstAttempt:{},videoChecks:{},videoCorrections:{},videoCorrectionChecks:{},videoIndex:0,videoRedoIndex:0,videoScore:0,videoWrongIds:[],videoSubmitted:false,videoPhase:'answer',videoChecked:false,readingVisited:{},
    comp:{stance:{},reasons:{},supporter:'',opponent:'',supporterReason:'',opponentReason:'',explanation:'',checks:{},corrections:{},correctionChecks:{},index:0,redoIndex:0,score:0,wrongIds:[],submitted:false,phase:'answer',checked:false,firstAttempt:null},
    assigned:'',notes:{claim:'',affected:'',reason1:'',reason2:'',example:'',opposition:'',rebuttal:'',message:'',weakSpot:''},perspectiveChecks:{},perspectiveIndex:0,
    optionalSpeech:blankL1Speech(),lessonPdfDownloadedAt:'',teacherEmailConfirmed:false
  },
  l2:{
    issueQuiz:{answers:{},checks:{},corrections:{},correctionChecks:{},optionOrders:{},correctionOptionOrders:{},index:0,videoRedoIndex:0,videoSubmitted:false,videoScore:0,redoIndex:0,score:0,wrongIds:[],submitted:false,phase:'answer'},
    country:'',countryNotes:{priorities:'',motivations:'',usefulEvidence:'',positionEvidence:['','',''],actionEvidence:['','',''],noteQuotes:{bottomLine:[''],priorities:[''],councilAction:['']},pressures:'',disagreement:'',bottomLine:'',councilAction:''},
    evidenceBank:[],sourceHighlights:{},speeches:[blankSpeech(),blankSpeech()],lessonPdfDownloadedAt:''
  },
  // Year 3 answers belong only to a real signed-in Sophia learner.
  // The Year 3 questions and reading are always provided by content-sophia.js.
  ...(isSophiaName(profile.name)?{sophia:window.SophiaPath?.EMPTY?.()||null}:{}),
  l3:{
    mode:'summary',presented:false,activeListeningIndex:null,listening:[],returnAfterSpeech:false,lessonPdfDownloadedAt:''
  }
};}
function arr4(v){return Array.isArray(v)?[...v,'','','',''].slice(0,4):['','','',''];}
function arr3(v){return Array.isArray(v)?[...v,'','',''].slice(0,3).map(x=>String(x||'')):['','',''];}
function normalize(raw,profile){
  const d=defaultState(profile),x=(raw&&typeof raw==='object')?raw:{};
  const out={...d,...x,student:{...d.student,...(x.student||{}),name:profile.name,classInfo:x.student?.classInfo??profile.classInfo??''},ui:{...d.ui,...(x.ui||{}),toursSeen:{...d.ui.toursSeen,...(x.ui?.toursSeen||{})},guideNotes:{...d.ui.guideNotes,...(x.ui?.guideNotes||{})},resumeRoute:(x.ui?.resumeRoute&&typeof x.ui.resumeRoute==='string')?x.ui.resumeRoute:d.ui.resumeRoute},teacher:{...d.teacher,...(x.teacher||{}),skippedRoutes:Array.isArray(x.teacher?.skippedRoutes)?[...new Set(x.teacher.skippedRoutes.filter(v=>typeof v==='string'))]:[]},timers:(x.timers&&typeof x.timers==='object'&&!Array.isArray(x.timers))?{...x.timers}:{},completed:{l1:{...d.completed.l1,...(x.completed?.l1||{})},l2:{...d.completed.l2,...(x.completed?.l2||{})},l3:{...d.completed.l3,...(x.completed?.l3||{})}}};
  out.l1={...d.l1,...(x.l1||{}),videoChecks:{...d.l1.videoChecks,...(x.l1?.videoChecks||{})},videoCorrections:{...d.l1.videoCorrections,...(x.l1?.videoCorrections||{})},videoCorrectionChecks:{...d.l1.videoCorrectionChecks,...(x.l1?.videoCorrectionChecks||{})},videoWrongIds:Array.isArray(x.l1?.videoWrongIds)?x.l1.videoWrongIds:[],comp:{...d.l1.comp,...(x.l1?.comp||{}),checks:{...d.l1.comp.checks,...(x.l1?.comp?.checks||{})},corrections:{...d.l1.comp.corrections,...(x.l1?.comp?.corrections||{})},correctionChecks:{...d.l1.comp.correctionChecks,...(x.l1?.comp?.correctionChecks||{})},wrongIds:Array.isArray(x.l1?.comp?.wrongIds)?x.l1.comp.wrongIds:[]},notes:{...d.l1.notes,...(x.l1?.notes||{})},perspectiveChecks:{...d.l1.perspectiveChecks,...(x.l1?.perspectiveChecks||{})},optionalSpeech:{...d.l1.optionalSpeech,...(x.l1?.optionalSpeech||{})}};
  out.l1.optionalSpeech.drafts={Ethos:arr4(x.l1?.optionalSpeech?.drafts?.Ethos),Pathos:arr4(x.l1?.optionalSpeech?.drafts?.Pathos),Logos:arr4(x.l1?.optionalSpeech?.drafts?.Logos)};
  out.l1.optionalSpeech.finalByAppeal={Ethos:String(x.l1?.optionalSpeech?.finalByAppeal?.Ethos||''),Pathos:String(x.l1?.optionalSpeech?.finalByAppeal?.Pathos||''),Logos:String(x.l1?.optionalSpeech?.finalByAppeal?.Logos||'')};
  out.l1.optionalSpeech.final=String(x.l1?.optionalSpeech?.final||out.l1.optionalSpeech.finalByAppeal[out.l1.optionalSpeech.appeal]||'');
  // Lesson 1 now uses the same draft -> connections -> evidence-based review process as Lesson 2.
  // Keep any manually edited combined speech as a recoverable earlier draft.
  const l1Speech=out.l1.optionalSpeech,oldL1=x.l1?.optionalSpeech||{};
  l1Speech.transitionsByAppeal={Ethos:arr3(oldL1.transitionsByAppeal?.Ethos),Pathos:arr3(oldL1.transitionsByAppeal?.Pathos),Logos:arr3(oldL1.transitionsByAppeal?.Logos)};
  l1Speech.flowIndex=Math.max(0,Math.min(2,Number(oldL1.flowIndex)||0));
  l1Speech.flowStepsSeen=Math.max(0,Math.min(3,Number(oldL1.flowStepsSeen)||0));
  l1Speech.flowReviewed=!!oldL1.flowReviewed;
  l1Speech.reviewIndex=Math.max(0,Math.min(7,Number(oldL1.reviewIndex)||0));
  l1Speech.reviewFinished=!!oldL1.reviewFinished;
  l1Speech.reviewProof={...(oldL1.reviewProof||{})};
  l1Speech.reviewSelections={...(oldL1.reviewSelections||{})};
  l1Speech.originalDraftByAppeal={...(oldL1.originalDraftByAppeal||{})};
  l1Speech.previousStandaloneDrafts={...(oldL1.previousStandaloneDrafts||{})};
  for(const route of ['Ethos','Pathos','Logos']){
    const parts=l1Speech.drafts[route],bridges=l1Speech.transitionsByAppeal[route],blocks=[];
    parts.forEach((part,j)=>{const text=String(part||'').trim();if(text)blocks.push([text,j<3?String(bridges[j]||'').trim():''].filter(Boolean).join(' '))});
    const assembled=blocks.join('\n\n');
    const legacy=String(route===l1Speech.appeal?(oldL1.final||''):(oldL1.finalByAppeal?.[route]||'')).trim();
    if(legacy&&legacy!==assembled&&!l1Speech.previousStandaloneDrafts[route])l1Speech.previousStandaloneDrafts[route]=legacy;
    l1Speech.finalByAppeal[route]=assembled;
    if(route===l1Speech.appeal)l1Speech.final=assembled;
  }

  out.l1.teacherEmailConfirmed=typeof x.l1?.teacherEmailConfirmed==='boolean'?x.l1.teacherEmailConfirmed:!!(x.completed?.l2?.intro||x.completed?.l2?.issue||x.completed?.l2?.country||x.completed?.l2?.analysis||x.completed?.l2?.speech1||x.completed?.l2?.complete||x.completed?.l3?.intro||x.completed?.l3?.complete);
  out.l1.lessonPdfDownloadedAt=String(x.l1?.lessonPdfDownloadedAt||'');
  out.l2={...d.l2,...(x.l2||{}),issueQuiz:{...d.l2.issueQuiz,...(x.l2?.issueQuiz||{}),answers:{...d.l2.issueQuiz.answers,...(x.l2?.issueQuiz?.answers||{})},checks:{...d.l2.issueQuiz.checks,...(x.l2?.issueQuiz?.checks||{})},corrections:{...d.l2.issueQuiz.corrections,...(x.l2?.issueQuiz?.corrections||{})},correctionChecks:{...d.l2.issueQuiz.correctionChecks,...(x.l2?.issueQuiz?.correctionChecks||{})},optionOrders:{...d.l2.issueQuiz.optionOrders,...(x.l2?.issueQuiz?.optionOrders||{})},correctionOptionOrders:{...d.l2.issueQuiz.correctionOptionOrders,...(x.l2?.issueQuiz?.correctionOptionOrders||{})},wrongIds:Array.isArray(x.l2?.issueQuiz?.wrongIds)?x.l2.issueQuiz.wrongIds:[]},countryNotes:{...d.l2.countryNotes,...(x.l2?.countryNotes||{})},evidenceBank:Array.isArray(x.l2?.evidenceBank)?x.l2.evidenceBank:[],sourceHighlights:(x.l2?.sourceHighlights&&typeof x.l2.sourceHighlights==='object'&&!Array.isArray(x.l2.sourceHighlights))?{...x.l2.sourceHighlights}:{}};
  // Preserve earlier single-box evidence and previous speech drafts without cloning it into three boxes.
  out.l2.countryNotes.positionEvidence=arr3(x.l2?.countryNotes?.positionEvidence);
  if(!out.l2.countryNotes.positionEvidence.some(v=>v.trim())&&String(x.l2?.countryNotes?.usefulEvidence||'').trim())out.l2.countryNotes.positionEvidence[0]=String(x.l2.countryNotes.usefulEvidence);
  out.l2.countryNotes.actionEvidence=arr3(x.l2?.countryNotes?.actionEvidence);
  const storedQuotes=x.l2?.countryNotes?.noteQuotes;
  const legacyPosition=out.l2.countryNotes.positionEvidence.filter(v=>v.trim());
  const legacyAction=out.l2.countryNotes.actionEvidence.filter(v=>v.trim());
  const noteDefaults={bottomLine:legacyPosition.slice(0,1),priorities:legacyPosition.slice(1),councilAction:legacyAction};
  out.l2.countryNotes.noteQuotes={};
  for(const key of ['bottomLine','priorities','councilAction']){
    const existing=storedQuotes&&Array.isArray(storedQuotes[key])?storedQuotes[key].map(v=>String(v||'')):null;
    out.l2.countryNotes.noteQuotes[key]=existing&&existing.length?existing:(noteDefaults[key].length?noteDefaults[key]:['']);
  }
  // Existing five-minute video starts gain two minutes once, without losing teacher adjustments.
  const videoTimer=out.timers?.['l2-issue-video'];
  if(videoTimer?.startedAt&&Number(videoTimer.baseMinutes)===5&&Number.isFinite(Number(videoTimer.endsAt))){
    out.timers['l2-issue-video']={...videoTimer,baseMinutes:7,endsAt:Number(videoTimer.endsAt)+120000};
  }
  out.l2.speeches=[0,1].map(i=>{
    const src=x.l2?.speeches?.[i]||{},base=d.l2.speeches[i];
    const speech={...base,...src,drafts:{ethos:arr4(src.drafts?.ethos),pathos:arr4(src.drafts?.pathos),logos:arr4(src.drafts?.logos)},finalByAppeal:{...base.finalByAppeal,...(src.finalByAppeal||{})},actionByAppeal:{...base.actionByAppeal,...(src.actionByAppeal||{})},transitionsByAppeal:{ethos:arr4(src.transitionsByAppeal?.ethos),pathos:arr4(src.transitionsByAppeal?.pathos),logos:arr4(src.transitionsByAppeal?.logos)},selfCheck:{...(src.selfCheck||{})},reviewProof:{...(src.reviewProof||{})},reviewSelections:{...(src.reviewSelections||{})},originalDraftByAppeal:{...(src.originalDraftByAppeal||{})},reviewIndex:Math.max(0,Number(src.reviewIndex)||0),reviewFinished:!!src.reviewFinished,flowIndex:Math.max(0,Math.min(3,Number(src.flowIndex)||0)),flowReviewed:!!src.flowReviewed,flowStepsSeen:Math.max(0,Math.min(4,src.flowReviewed?4:Number(src.flowStepsSeen)||0))};
    // Earlier releases automatically appended the action last. Move it to the
    // beginning only when the saved draft exactly matches that generated order.
    // Never change a learner's manually revised speech or saved link sentences.
    for(const key of ['ethos','pathos','logos']){
      const parts=speech.drafts[key].map(v=>String(v||'').trim()).filter(Boolean),action=String(speech.actionPlan||speech.actionByAppeal[key]||'').trim();
      const legacy=[...parts,action].filter(Boolean).join('\n\n');
      const reordered=[action,...parts].filter(Boolean).join('\n\n');
      if(legacy&&legacy!==reordered&&!(speech.transitionsByAppeal[key]||[]).some(v=>v.trim())){
        if(String(speech.finalByAppeal[key]||'').trim()===legacy)speech.finalByAppeal[key]=reordered;
        if(speech.appeal===key&&String(speech.final||'').trim()===legacy)speech.final=reordered;
      }
    }
    // A complete speech is assembled from the five linked answers and optional connectors.
    // Preserve earlier free-edited combined drafts separately instead of silently discarding them.
    if(!String(speech.actionPlan||'').trim())speech.actionPlan=String(speech.actionByAppeal?.[speech.appeal]||'');
    speech.previousStandaloneDrafts={...(src.previousStandaloneDrafts||{})};
    for(const key of ['ethos','pathos','logos']){
      const action=String(speech.actionPlan||'').trim(),parts=speech.drafts[key]||[],bridges=speech.transitionsByAppeal[key]||[],blocks=[];
      const add=(paragraph,bridge='')=>{const core=String(paragraph||'').trim();if(core)blocks.push([core,String(bridge||'').trim()].filter(Boolean).join(' '))};
      add(action,String(parts[0]||'').trim()?bridges[0]:'');
      parts.forEach((part,j)=>add(part,String(parts[j+1]||'').trim()?bridges[j+1]:''));
      const canonical=blocks.join('\n\n');
      const previouslySaved=key===speech.appeal?String(src.final||src.finalByAppeal?.[key]||''):String(src.finalByAppeal?.[key]||'');
      if(previouslySaved.trim()&&previouslySaved.trim()!==canonical.trim()&&!speech.previousStandaloneDrafts[key])speech.previousStandaloneDrafts[key]=previouslySaved;
      speech.actionByAppeal[key]=speech.actionPlan;
      speech.finalByAppeal[key]=canonical;
      if(key===speech.appeal)speech.final=canonical;
    }
    return speech;
  });
  // The planned Security Council action is shared between persuasive routes.
  for(const speech of out.l2.speeches){if(!String(speech.actionPlan||'').trim()){const chosen=speech.appeal; speech.actionPlan=String(speech.actionByAppeal?.[chosen]||'');}}
  // Retain every independent Year 3 answer, retry, short speech and listening sheet.
  // Never map Year 3 answers into Year 10 questions.
  // Do not add a Sophia answer area to standard Year 10 students' saved work.
  // Older Sophia saves are still merged below, so existing progress is retained.
  if(isSophiaName(profile.name)){
  const sy=x.sophia&&typeof x.sophia==='object'?x.sophia:{};
  const syDefault=window.SophiaPath?.EMPTY?.()||{};
  out.sophia={...syDefault,...sy,quiz:{...syDefault.quiz,...(sy.quiz||{})},step:{...syDefault.step,...(sy.step||{})},l1:{...syDefault.l1,...(sy.l1||{}),speechParts:{...syDefault.l1?.speechParts,...(sy.l1?.speechParts||{})}},l2:{...syDefault.l2,...(sy.l2||{}),review:{...syDefault.l2?.review,...(sy.l2?.review||{})},speechParts:{...syDefault.l2?.speechParts,...(sy.l2?.speechParts||{})}},l3:{...syDefault.l3,...(sy.l3||{}),worksheets:Array.isArray(sy.l3?.worksheets)?sy.l3.worksheets.filter(v=>v&&typeof v==='object').map(v=>({speaker:String(v.speaker||''),country:String(v.country||''),opinion:String(v.opinion||''),want:String(v.want||''),why:String(v.why||''),saved:!!v.saved,completedAt:String(v.completedAt||'')})):[]}};
  }else{
    delete out.sophia;
  }
  out.l3={...d.l3,...(x.l3||{}),mode:['summary','choice','speaker','listener'].includes(x.l3?.mode)?x.l3.mode:'summary',presented:!!x.l3?.presented,activeListeningIndex:Number.isInteger(x.l3?.activeListeningIndex)?x.l3.activeListeningIndex:null,returnAfterSpeech:!!x.l3?.returnAfterSpeech,listening:Array.isArray(x.l3?.listening)?x.l3.listening.map(v=>{const speaker=String(v?.speaker||''),country=String(v?.country||''),appeal=String(v?.appeal||''),mainPosition=String(v?.mainPosition||''),priority=String(v?.priority||''),risk=String(v?.risk||''),action=String(v?.action||'');const legacyComplete=!!(country.trim()&&appeal.trim()&&mainPosition.trim()&&priority.trim()&&risk.trim()&&action.trim());return {speaker,country,appeal,mainPosition,priority,risk,action,evidence:String(v?.evidence||''),why:String(v?.why||''),saved:typeof v?.saved==='boolean'?v.saved:legacyComplete,completedAt:String(v?.completedAt||'')}}):[]};
  if(out.route==='l2-speech2'||out.route==='l2-proposals')out.route='l2-speech1';
  // The retired Triad practice is no longer part of Lesson 3. Keep historical answers, but resume at the UN quiz.
  const retiredL3Routes=['l3-practice','l3-triad'];
  if(retiredL3Routes.includes(out.route)){out.route='l3-un';out.completed.l3.intro=true;}
  if(retiredL3Routes.includes(out.ui.resumeRoute))out.ui.resumeRoute='l3-un';
  out.teacher.skippedRoutes=out.teacher.skippedRoutes.filter(r=>!retiredL3Routes.includes(r));
  for(const r of retiredL3Routes)delete out.timers[r];
  if(out.route==='l3-present')out.route='l3-download';
  if(out.ui.resumeRoute==='l3-present')out.ui.resumeRoute='l3-download';
  out.teacher.skippedRoutes=out.teacher.skippedRoutes.filter(r=>r!=='l3-present'&&r!=='l3-download');
  delete out.timers['l3-present'];out.l3.returnAfterSpeech=false;out.l3.activeListeningIndex=null;if(out.sophia?.l3)out.sophia.l3.returnToSpeech=false;
  out.l3.handoffEmail=!!out.l3.handoffEmail;out.l3.handoffPrint=!!out.l3.handoffPrint;
  if(['l3-challenge','l3-notebook','l3-agenda','l3-reflection'].includes(out.route))out.route='l3-intro';
  // Tidy up fields from a retired negotiation-simulation version of Lesson 3
  // and the old Proposal-planning step, in case this is loading a save from
  // an earlier version of the app. Nothing in the current app reads these.
  delete out.l2.proposals;delete out.l3.arguments;delete out.l3.questions;delete out.l3.agenda;delete out.l3.reflection;delete out.l3.negotiationNotes;delete out.l3.challengeIndex;delete out.l3.currentChallenge;delete out.l1.defence;delete out.l1.defenceChecks;delete out.l1.defenceIndex;
  return out;
}
function workKey(pid){return PREFIX+pid}
function load(profile){try{return normalize(JSON.parse(localStorage.getItem(workKey(profile.id))||'null'),profile)}catch{return defaultState(profile)}}
function save(profile,state){
  // The profile name, not a saved difficulty setting or a previous student's work,
  // determines which built-in learning activities apply to this learner.
  state.student=state.student||{};state.student.name=profile.name;
  if(!isSophiaName(profile.name))delete state.sophia;
  state.lastSavedAt=new Date().toISOString();
  localStorage.setItem(workKey(profile.id),JSON.stringify(state));return state.lastSavedAt;
}
function removeWork(profile){localStorage.removeItem(workKey(profile.id))}
function clearAllWork(){for(const p of getProfiles())localStorage.removeItem(workKey(p.id))}
function deleteProfile(profileId){const profiles=getProfiles(),target=profiles.find(p=>p.id===profileId);if(target)localStorage.removeItem(workKey(target.id));const next=profiles.filter(p=>p.id!==profileId);setProfiles(next);try{if(sessionStorage.getItem(SESSION)===profileId)sessionStorage.removeItem(SESSION)}catch{};return target||null}
function deleteAllProfiles(){clearAllWork();setProfiles([]);try{sessionStorage.removeItem(SESSION)}catch{}}
async function verifyTeacher(code){
  if(!globalThis.crypto?.subtle)throw Error('Teacher code verification is unavailable in this browser. Try an updated Chrome or Edge browser.');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('persuasion-lab-teacher-v2|'+String(code||'')));
  const digest=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  return digest===TEACHER_DIGEST;
}
function prefs(){const defaults={effects:true,textSize:'normal',projector:false,theme:'default',readingSpacing:'standard',textSpacing:'standard',contentWidth:'focused',guideSize:'standard',focusHighlights:true,fontStyle:'system',focusMode:false,readingRuler:false,supportPreset:'default',supportLevel:'standard'};try{return {...defaults,...(JSON.parse(localStorage.getItem(PREFS)||'{}')||{})}}catch{return {...defaults}}}
function savePrefs(p){localStorage.setItem(PREFS,JSON.stringify(p))}
// Classroom settings are device-wide (not per-learner): a teacher sets these once via Teacher
// controls and every local learner profile on this browser sees the blank-safe result.
function teacherSettings(){const defaults={teacherName:'',className:'',welcomeMessage:'',l2VideoNote:'',l3SpeechNote:''};try{return {...defaults,...(JSON.parse(localStorage.getItem(TEACHER_SETTINGS)||'{}')||{})}}catch{return {...defaults}}}
function saveTeacherSettings(v){const clean=s=>String(s||'').trim().slice(0,300);localStorage.setItem(TEACHER_SETTINGS,JSON.stringify({teacherName:clean(v?.teacherName),className:clean(v?.className),welcomeMessage:clean(v?.welcomeMessage),l2VideoNote:clean(v?.l2VideoNote),l3SpeechNote:clean(v?.l3SpeechNote)}))}
window.FPTAStore={INDEX,SESSION,PREFIX,PREFS,VERSION,fullName,isFullName,isSophiaName,learningPathForName,nameKey,session,signOut,enterByName,defaultState,normalize,load,save,removeWork,clearAllWork,deleteProfile,deleteAllProfiles,verifyTeacher,workKey,prefs,savePrefs,teacherSettings,saveTeacherSettings,getProfiles,localDate,id};
})();
