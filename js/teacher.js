(() => {
'use strict';
const S=window.FPTAStore,X=window.FPTAExport,P=window.LAB_CONTENT,M=window.ModelUNContent;
let unlocked=false,selectedId='';
const TASKS=[
  {lesson:'Lesson 1 - Notice',route:'l1-intro',section:'l1',key:'intro',label:'Lesson 1 introduction'},
  {lesson:'Lesson 1 - Notice',route:'l1-video',section:'l1',key:'video',label:'Ethos, Pathos and Logos video notes'},
  {lesson:'Lesson 1 - Notice',route:'l1-reading',section:'l1',key:'reading',label:"Let's read it together"},
  {lesson:'Lesson 1 - Notice',route:'l1-compare',section:'l1',key:'compare',label:'Understand different perspectives'},
  {lesson:'Lesson 1 - Notice',route:'l1-perspective',section:'l1',key:'perspective',label:'Assigned perspective'},
  {lesson:'Lesson 1 - Notice',route:'l1-defence',section:'l1',key:'defence',label:'Draft perspective speech'},
  {lesson:'Lesson 2 - Apply',route:'l2-intro',section:'l2',key:'intro',label:'Lesson 2 introduction'},
  {lesson:'Lesson 2 - Apply',route:'l2-issue',section:'l2',key:'issue',label:'Video check + Security Council learning'},
  {lesson:'Lesson 2 - Apply',route:'l2-country',section:'l2',key:'country',label:'Choose delegation'},
  {lesson:'Lesson 2 - Apply',route:'l2-analysis',section:'l2',key:'analysis',label:'Learn country position'},
  {lesson:'Lesson 2 - Apply',route:'l2-speech1',section:'l2',key:'speech1',label:'Draft Aristotle’s triad country speech'},
  {lesson:'Lesson 3 - Write & Submit',route:'l3-intro',section:'l3',key:'intro',label:'Lesson 3 introduction'},
  ...[['un','UN video test'],['country','Country stance'],['speech','Draft country speech'],['download','Download, email and print']].map(([key,label])=>({lesson:'Lesson 3 - Write & Submit',route:'l3-'+key,section:'l3',key,label}))
];
const YEAR3_TASK_LABELS={
 'l1-intro':'Meet Lesson 1 goals',
 'l1-video':'Trust, feelings and facts (five easy questions)',
 'l1-reading':'Four short phone-rule readings',
 'l1-compare':'Understanding different opinions',
 'l1-perspective':'Choose a person and explain their viewpoint',
 'l1-defence':'Arrange a six-part speech using sentence cards',
 'l2-intro':'Meet Lesson 2 goals',
 'l2-issue':'Understanding the United Nations and peace',
 'l2-country':'Select the real country',
 'l2-analysis':'Read and answer questions about that country',
 'l2-speech1':'Arrange and practise a six-part country speech',
 'l3-intro':'Prepare, write and submit a country speech'
};
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=v=>String(v??'').trim();
function dialog(){return document.getElementById('teacherDialog')}
function feedback(message,kind='error'){
  const el=document.getElementById('teacherFeedback');
  if(!el)return;
  el.hidden=false;el.textContent=message;el.dataset.kind=kind;
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
function safeName(name){return String(name||'Student').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,64)||'Student'}
function selectedProfile(){const profiles=S.getProfiles();return profiles.find(p=>p.id===selectedId)||profiles[0]||null}
function open(){
  unlocked=false;
  const d=dialog();
  d.innerHTML=`<form id="teacherUnlockForm" class="teacher-content"><div class="teacher-title"><span class="teacher-lock" aria-hidden="true">🔒</span><div><p class="eyebrow">STAFF ACCESS ONLY</p><h2>Teacher controls</h2></div></div><p>Enter the classroom teacher code. This is a local-device safeguard only, not secure authentication.</p><label class="teacher-field">Teacher code<input type="password" name="teacherCode" autocomplete="off" required placeholder="Enter teacher code"></label><div id="teacherFeedback" class="teacher-feedback" role="alert" hidden></div><div class="teacher-actions"><button class="button primary" type="submit">Unlock teacher controls</button><button class="button quiet" type="button" data-teacher-action="close">Cancel</button></div></form>`;
  d.showModal();
  d.querySelector('input')?.focus();
}
function groupTasks(st,lesson){
  const skipped=new Set(st.teacher?.skippedRoutes||[]);
  return TASKS.filter(t=>t.lesson===lesson).map(t=>{
    const done=Boolean(st.completed?.[t.section]?.[t.key]);
    const required=t.route==='l3-download',isSkipped=!required&&skipped.has(t.route);
    const countryBlocked=t.route==='l2-country'&&!st.l2.country;
    const label=S.isSophiaName?.(st.student.name)?YEAR3_TASK_LABELS[t.route]||t.label:t.label;const status=isSkipped?'Teacher-skipped':done?'Completed':'Not complete';
    const statusClass=isSkipped?'skipped':done?'complete':'pending';
    return `<label class="teacher-task-row ${isSkipped?'is-skipped':''}"><input type="checkbox" data-teacher-skip="${e(t.route)}" ${isSkipped?'checked':''} ${required||countryBlocked&&!isSkipped?'disabled':''}><span><strong>${e(label)}</strong><small class="teacher-status ${statusClass}">${e(status)}</small>${required?'<small>Required hand-in step.</small>':countryBlocked&&!isSkipped?'<small>Choose a delegation in the student workspace before skipping this setup step.</small>':''}</span></label>`;
  }).join('');
}
function panel(message=''){
  const d=dialog(),profiles=S.getProfiles();
  if(!profiles.length){
    d.innerHTML=`<div class="teacher-content"><div class="teacher-title"><span class="teacher-lock" aria-hidden="true">✓</span><div><p class="eyebrow">TEACHER MODE</p><h2>Teacher controls</h2></div></div><p>No local learner profiles exist on this browser yet.</p><div class="teacher-actions"><button class="button primary" type="button" data-teacher-action="close">Done</button></div></div>`;
    return;
  }
  if(!profiles.some(p=>p.id===selectedId))selectedId=profiles[0].id;
  const p=selectedProfile(),st=S.load(p),isYear3Selected=!!S.isSophiaName?.(st.student.name),skipped=(st.teacher?.skippedRoutes||[]).length;
  const completed=TASKS.filter(t=>st.completed?.[t.section]?.[t.key]).length;
  const groups=[...new Set(TASKS.map(t=>t.lesson))];
  const cs=S.teacherSettings();
  const assessmentActions=isYear3Selected?'<div class="teacher-actions"><button class="button primary" type="button" data-teacher-action="download-pdf">Download Year 3 written speech and answers</button></div>':'<div class="teacher-actions"><a class="button primary" href="teacher_assessment.html" target="_blank" rel="noopener">Open teacher marking sheet</a><a class="button secondary" href="TEACHER_SPEECH_ASSESSMENT_MATRIX.md" target="_blank" rel="noopener">Open editable matrix</a></div>';
  d.innerHTML=`<div class="teacher-content teacher-panel"><div class="teacher-title"><span class="teacher-lock" aria-hidden="true">✓</span><div><p class="eyebrow">TEACHER MODE - UNLOCKED</p><h2>Local learner management</h2></div></div><p class="teacher-security-note">These controls affect only this browser. The teacher code is a convenience safeguard, not genuine access control on a shared or hosted system.</p>
  <section class="teacher-section"><div class="teacher-section-head"><div><h3>Classroom settings shown to students</h3><p>Optional and blank by default. Shown on the unit map and before the lessons named below, on this browser only.</p></div></div><form id="classroomSettingsForm" class="teacher-classroom-form"><div class="teacher-field-grid"><label class="teacher-field">Teacher name<input type="text" name="teacherName" maxlength="80" value="${e(cs.teacherName)}" placeholder="e.g. Mr Smith"></label><label class="teacher-field">Class name<input type="text" name="className" maxlength="80" value="${e(cs.className)}" placeholder="e.g. 10ENG"></label></div><label class="teacher-field">Welcome message <span class="muted">(shown on the unit map)</span><input type="text" name="welcomeMessage" maxlength="200" value="${e(cs.welcomeMessage)}" placeholder="e.g. Great focus last lesson - keep it up!"></label><label class="teacher-field">Note before Lesson 2 <span class="muted">(e.g. a reminder about the video)</span><input type="text" name="l2VideoNote" maxlength="200" value="${e(cs.l2VideoNote)}" placeholder="e.g. Watch today's news video together before Activity 1."></label><label class="teacher-field">Note before Lesson 3 <span class="muted">(e.g. hand-in instructions)</span><input type="text" name="l3SpeechNote" maxlength="200" value="${e(cs.l3SpeechNote)}" placeholder="e.g. Email your completed PDF and print a copy."></label><div class="teacher-actions"><button class="button secondary" type="submit">Save classroom settings</button></div></form></section>
  <section class="teacher-section"><h3>Choose learner</h3><label class="teacher-field">Local learner<select id="teacherLearnerSelect">${profiles.map(x=>`<option value="${e(x.id)}" ${x.id===p.id?'selected':''}>${e(x.name)}${x.classInfo?' - '+e(x.classInfo):''}</option>`).join('')}</select></label><div class="teacher-summary"><span><strong>${completed}</strong> completed</span><span><strong>${skipped}</strong> teacher-skipped</span><span><strong>${e(st.l2.country?M.countries[st.l2.country]?.name||st.l2.country:'No country')}</strong> delegation</span></div></section>
  <section class="teacher-section"><div class="teacher-section-head"><div><h3>${isYear3Selected?'Year 3 written work':'Final speech assessment'}</h3><p>${isYear3Selected?'Assess Sophia’s written country speech using Year 3 expectations. Her answers PDF contains the questions she actually completed.':'Assess the written country speech from the submitted worksheet.'}</p></div></div>${assessmentActions}</section>
  <section class="teacher-section"><div class="teacher-section-head"><div><h3>Download this learner's answers</h3><p>Exports student-created work only. Hidden answer keys are not included.</p></div></div><div class="teacher-actions"><button class="button primary" type="button" data-teacher-action="download-pdf">Download answers PDF</button><button class="button secondary" type="button" data-teacher-action="download-json">Download answers JSON</button><button class="button quiet" type="button" data-teacher-action="download-all-json">Download all learners JSON</button></div></section>
  <section class="teacher-section"><div class="teacher-section-head"><div><h3>Skip selected activities</h3><p>Ticking a task skips it immediately for <strong>${e(p.name)}</strong>. The learner is moved past a skipped current task, and future navigation automatically jumps over skipped tasks.</p></div></div><div class="teacher-task-groups">${groups.map(g=>`<fieldset class="teacher-task-group"><legend>${e(g)}</legend>${groupTasks(st,g)}</fieldset>`).join('')}</div><p class="teacher-help">Skipping a prerequisite can leave later work without useful preparation. The delegation-selection step can only be skipped after a country has already been selected.</p></section>
  <section class="teacher-section teacher-danger teacher-management"><div class="teacher-section-head"><div><h3>Reset or delete learners</h3><p>Each action is separate. Reset keeps learner names; delete removes the learner profile as well as its progress.</p></div></div><div class="teacher-management-grid">
    <article><span class="management-icon" aria-hidden="true">↺</span><h4>Reset selected progress</h4><p>Clear all answers, completion and teacher skips for <strong>${e(p.name)}</strong>, but keep their learner name.</p><button class="button danger" type="button" data-teacher-action="reset-one">Reset this learner</button></article>
    <article><span class="management-icon" aria-hidden="true">↺↺</span><h4>Reset all progress</h4><p>Clear work for every learner on this browser, but keep all learner names ready to reuse.</p><button class="button danger" type="button" data-teacher-action="reset-all">Reset all progress</button></article>
    <article><span class="management-icon" aria-hidden="true">−</span><h4>Delete selected learner</h4><p>Remove <strong>${e(p.name)}</strong> and all of their saved unit work from this browser.</p><button class="button danger" type="button" data-teacher-action="delete-one">Delete this learner</button></article>
    <article class="strong-danger"><span class="management-icon" aria-hidden="true">×</span><h4>Delete all learners</h4><p>Remove every learner profile and every piece of saved unit progress from this browser.</p><button class="button danger" type="button" data-teacher-action="delete-all-students">Delete all learners</button></article>
  </div></section>
  <div id="teacherFeedback" class="teacher-feedback" role="alert" ${message?'':'hidden'} data-kind="success">${e(message)}</div><div class="teacher-actions"><button class="button primary" type="button" data-teacher-action="close">Done - lock teacher controls</button></div></div>`;
}
function close(){const d=dialog();if(d?.open)d.close();if(d)d.innerHTML='';unlocked=false}
async function unlock(form){const button=form.querySelector('[type="submit"]');button.disabled=true;try{const ok=await S.verifyTeacher(form.querySelector('[name="teacherCode"]').value);if(!ok){feedback('That teacher code is not correct.');return}unlocked=true;const session=S.session();selectedId=session?.id||S.getProfiles()[0]?.id||'';panel()}catch(err){feedback(err.message||'Teacher controls could not be unlocked.')}finally{button.disabled=false}}
function learnerAnswersRecord(p,st){return {student:{name:st.student.name,classInfo:st.student.classInfo||'',date:st.student.date||''},exportedAt:new Date().toISOString(),completed:st.completed,teacherSkippedRoutes:st.teacher?.skippedRoutes||[],answers:X.items(st,P,M)} }
function notify(profileId,all=false,extra={}){window.dispatchEvent(new CustomEvent('fpta-teacher-updated',{detail:{profileId,all,...extra}}))}
function saveSkips(){const p=selectedProfile();if(!p)return;const st=S.load(p),checked=[...dialog().querySelectorAll('[data-teacher-skip]:checked')].map(x=>x.dataset.teacherSkip).filter(r=>r!=='l3-download');if(checked.includes('l2-country')&&!st.l2.country){feedback('Choose a delegation for this learner before skipping the delegation-selection step.');return}st.teacher=st.teacher||{};st.teacher.skippedRoutes=[...new Set(checked)];S.save(p,st);notify(p.id);panel('Task-skip settings saved.')}
function downloadPdf(){const p=selectedProfile();if(!p)return;try{const st=S.load(p),blob=X.generate(st,P,M);downloadBlob(blob,`From_Persuasion_to_Action_${safeName(p.name)}_Answers.pdf`);feedback('Learner answers PDF downloaded.','success')}catch(err){console.error(err);feedback('Could not create this learner PDF. Try the JSON export instead.')}}
function downloadJson(){const p=selectedProfile();if(!p)return;const st=S.load(p),record=learnerAnswersRecord(p,st);downloadBlob(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}),`From_Persuasion_to_Action_${safeName(p.name)}_Answers.json`);feedback('Learner answers JSON downloaded.','success')}
function downloadAllJson(){const profiles=S.getProfiles(),records=profiles.map(p=>learnerAnswersRecord(p,S.load(p)));downloadBlob(new Blob([JSON.stringify({kind:'from-persuasion-to-action-teacher-export',exportedAt:new Date().toISOString(),learners:records},null,2)],{type:'application/json'}),'From_Persuasion_to_Action_All_Learner_Answers.json');feedback('All learner answers JSON downloaded.','success')}
function resetOne(){const p=selectedProfile();if(!p)return;if(!window.confirm(`Reset all saved unit work for ${p.name}? Their learner name will stay available.`))return;S.removeWork(p);notify(p.id);panel(`${p.name}'s progress was reset. Their learner profile was kept.`)}
function resetAll(){const profiles=S.getProfiles();if(!profiles.length)return;if(!window.confirm(`Reset progress for all ${profiles.length} learner profile${profiles.length===1?'':'s'}? Learner names will be kept.`))return;S.clearAllWork();notify('',true);panel('All learner progress was reset. Learner profiles were kept.')}
function deleteOne(){const p=selectedProfile();if(!p)return;if(!window.confirm(`Delete ${p.name} AND all of their saved progress from this browser? This cannot be undone.`))return;const id=p.id,name=p.name;S.deleteProfile(id);const next=S.getProfiles()[0];selectedId=next?.id||'';notify(id,false,{deleted:true});panel(`${name} and all of their saved progress were deleted.`)}
function deleteAllStudents(){const profiles=S.getProfiles();if(!profiles.length)return;if(!window.confirm(`Delete all ${profiles.length} learner profile${profiles.length===1?'':'s'} AND all saved progress from this browser? This cannot be undone.`))return;S.deleteAllProfiles();selectedId='';notify('',true,{deletedAll:true});panel('All learner profiles and all saved progress were deleted from this browser.')}
function saveClassroomSettings(form){const f=new FormData(form);S.saveTeacherSettings({teacherName:f.get('teacherName'),className:f.get('className'),welcomeMessage:f.get('welcomeMessage'),l2VideoNote:f.get('l2VideoNote'),l3SpeechNote:f.get('l3SpeechNote')});window.dispatchEvent(new CustomEvent('fpta-classroom-settings-updated'));panel('Classroom settings saved. Students will see the update next time their screen refreshes.')}
function handleAction(action){if(action==='close'){close();return}if(!unlocked)return;if(action==='save-skips'){saveSkips();return}if(action==='download-pdf'){downloadPdf();return}if(action==='download-json'){downloadJson();return}if(action==='download-all-json'){downloadAllJson();return}if(action==='reset-one'){resetOne();return}if(action==='reset-all'){resetAll();return}if(action==='delete-one'){deleteOne();return}if(action==='delete-all-students'){deleteAllStudents();return}}
function init(){const d=dialog();if(!d)return;d.addEventListener('submit',evt=>{if(evt.target.id==='teacherUnlockForm'){evt.preventDefault();void unlock(evt.target);return}if(evt.target.id==='classroomSettingsForm'){evt.preventDefault();if(unlocked)saveClassroomSettings(evt.target)}});d.addEventListener('click',evt=>{const b=evt.target.closest('[data-teacher-action]');if(b)handleAction(b.dataset.teacherAction)});d.addEventListener('change',evt=>{if(evt.target.id==='teacherLearnerSelect'){selectedId=evt.target.value;panel();return}if(evt.target.matches('[data-teacher-skip]')){saveSkips()}});d.addEventListener('close',()=>{unlocked=false;d.innerHTML=''})}
window.FPTATeacher={open,close,TASKS};
init();
})();
