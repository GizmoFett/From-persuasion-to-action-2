/* From Persuasion to Action - contextual Paige Pointer page tour.
 * Reworked from the original Persuasion Lab floating guide so it can orient
 * learners across the unified three-lesson application without changing answers.
 */
(() => {
'use strict';
const root=document.getElementById('tourLayer');
if(!root)return;
const flyer=root.querySelector('.tour-flyer');
const card=root.querySelector('.tour-card');
const highlight=root.querySelector('.tour-highlight');
const title=root.querySelector('#tourTitle');
const description=root.querySelector('#tourDescription');
const count=root.querySelector('#tourStepCount');
const previous=root.querySelector('[data-tour-control="back"]');
const next=root.querySelector('[data-tour-control="next"]');
let active=false,route='',steps=[],index=0,renderContext=null,placementFrame=0;
const item=(selector,title,body,opts={})=>({selector,title,body,...opts});
const generic=[
 item('.task-head','Start with the learning job','The heading names the one immediate task. Read this first so you know what thinking this screen is asking for.'),
 item('.reference-rail, .reading-panel, .context-pin','Keep the evidence close','When a task depends on a source, use the nearby reference panel or reference button instead of trying to remember the text.'),
 item('textarea, .question-card, .proposal-card, .agenda-card','Do the thinking here','This is the active work area. Your choices and writing save locally as you work.'),
 item('.workspace-nav','Move when the work is ready','Back stays on the left. The main Continue action stays on the right and only unlocks when the required work is complete.')
];
// Sophia uses the same animated Paige tour, with short steps for the
// controls that are actually present in her current activity.
function sophiaSteps(r){
 const task=renderContext?.instruction||'Read the instruction, choose an answer, and check your work.';
 const start=[item('.task-head,.scene-hero,.journey-message,.l3-listener-dialog','Your job right now',task)];
 const questions=[
  item('.y3-source,.source-reference,.y3-source-box,.reading-panel,.reference-rail,.y3-country-reading,.l2-review-copy','Read first','Read the information in this panel. The information you need is here.'),
  item('.single-question legend,.question-card h3,.y3-listen-question h3','Look at this question','Read just this question. You can ask Clarence to make the words easier.'),
  item('.choice-list,.choice-options,.y3-listen-options,.y3-choice-grid','Choose one answer','Tap the answer that you think fits the reading or speech.'),
  item('.y3-check-answer,.y3-check-button','Check your choice','Press Check my thinking, then read the feedback. You can try again.'),
  item('.sequential-actions,.workspace-nav,.l3-dialog-actions','Continue when ready','Use Next or Save once your work here is finished.')
 ];
 const cards=[
  item('.y3-card-bank','Pick up a sentence card','Choose one sentence. Not every card will belong in your speech.'),
  item('.y3-speech-order,.y3-drop-slot','Place your sentence','Put the sentence in the speech box that has the right job.'),
  item('.y3-sort-bin,.y3-sort-bins','Sort into groups','Choose one card, then choose the group it belongs to.'),
  item('.y3-order-check,.y3-board-check,.y3-check-answer','Check your arrangement','Check only when your cards are in place. Use the feedback to try again.'),
  item('.workspace-nav','Keep moving','When the cards are checked, move on to the next part.')
 ];
 const lesson3=[
  item('.l3-summary-card,.l3-role-card','Choose what you are doing','When you begin, choose whether you are speaking or listening.'),
  item('.l3-role-option','Speaking or listening','Speaking opens your speech. Listening opens a fresh worksheet.'),
  item('.l3-listener-meta','First choose a country','Choose the country your classmate represents. Their name is optional.'),
  item('.y3-listen-question','Listen and choose','Tap an answer in each group while the speaker talks.'),
  item('.l3-dialog-actions','Save this listening sheet','Press Save when your choices are ready. The next speech starts with a blank sheet.'),
  item('.y3-speech-presenter','Read one line at a time','Use Next line when you are ready.'),
  item('.l3-speaker-actions','Finish speaking','When you are done speaking, use the Finish button or return to the role choice.')
 ];
 if(r==='home')return [
  item('.journey-map-screen','Your three lessons','Choose a lesson from the map.'),
  item('.journey-node.node-1','Start with persuasion','Lesson 1 is about trust, feelings and facts.'),
  item('.journey-node.node-2','Learn about countries','Lesson 2 helps you make a short country speech.'),
  item('.journey-node.node-3','Write and submit','Lesson 3 is about writing your new speech and handing in the worksheet.')
 ];
 if(['l1-intro','l2-intro'].includes(r))return [...start,
  item('.lesson-goals','What we are learning','These are the ideas you will practise in this lesson.'),
  item('.framework-strip,.transfer-board,.sophia-pacing','See the lesson plan','Look at the activities in the order they appear.'),
  item('.workspace-nav','Begin the first activity','Choose Start when you are ready.')];
 if(['l1-video','l1-reading','l1-compare','l2-issue','l2-analysis','l3-practice'].includes(r))return [...start,...questions,...cards];
 if(['l1-defence','l2-speech1'].includes(r))return [...start,...cards,
  item('.y3-speech-preview,.sophia-speech-preview','See your finished speech','The speech appears when you put the correct cards into place.')];
 if(['l1-perspective','l2-country'].includes(r))return [...start,
  item('.role-selector,.country-grid','Choose your person or country','Pick the person or country your teacher has given you.'),
  item('.analysis-layout,.role-summary,.context-pin','Read about your choice','Use the short reading to work out what they want.'),
  ...questions,
  item('.workspace-nav','Go on when finished','Press Next when your choice is checked.')];
 if(['l2-flow','l2-review'].includes(r))return [...start,
  item('.l2-review-preview,.l2-review-copy,.task-card','Read your speech again','Read it slowly. Check one part at a time.'),
  item('.l2-review-layout,.l2-flow-prep','Check your speech','Choose the check that tells you what to look for.'),
  item('.workspace-nav','Continue','Move on after you have practised or reviewed.')];
 if(r==='l3-intro')return [...start,...lesson3];
 if(['l1-complete','l2-complete','l3-complete','portfolio'].includes(r))return [...start,
  item('.completion-panel,.lesson-submit-panel,.download-panel,.portfolio-preview','Save your work','Download or keep your work when your teacher asks.'),
  item('.workspace-nav,.completion-panel','Move to the next lesson','Use the next button when you are ready.')];
 return [...start,...questions,...cards,...lesson3];
}
function getSteps(r){
 if(r?.startsWith('l3-')){
  if(document.querySelector('.activity-start-slide'))return [item('.activity-start-slide','Get ready','Read the activity name and time.'),item('.l3-start-question','Read and type the question','Type the original speech question yourself. Clarence can explain it without changing the wording you need to type.'),item('.start-slide-button','Start','Press Start activity when you are ready. The timer starts here.')];
  if(r==='l3-intro')return [item('.scene-hero','Your lesson','Learn about the UN and write your own country speech.'),item('.transfer-board','Four activities','Complete the video test, country notes, speech and hand-in.'),item('.workspace-nav','Start','Open the first activity.')];
  if(r==='l3-un')return document.querySelector('.section-score')?[item('.section-score','Your score','Your test has been submitted. Read your feedback.'),item('.workspace-nav','Continue','Move on to your country notes.')]:[item('.task-head','Video test','Watch the teacher’s video.'),item('.video-follow-question','Choose your answer','Choose one answer per question. Clarence can explain the wording but will not tell you the answer.'),item('.video-follow-submit','Submit once','Submit after all six questions are answered.'),item('.workspace-nav','Continue','After submitting, continue even if you missed an answer.')];
  if(r==='l3-country')return [item('[data-l3-country-select]','Choose your country','Pick the country assigned by your teacher.'),item('.activity4-country-reading','Read the country statement','Scroll this panel. Ask Dixie about a word you do not know.'),item('.activity4-question-panel','Answer in your own time','Words, phrases or copied text are allowed. Choose an action and an appeal and give a short reason. Red boxes need an answer; green boxes are ready.'),item('.workspace-nav','Continue','Move to the speech activity when all five answers are ready.')];
  if(r==='l3-speech'){
   if(document.querySelector('.l3-review-stage'))return [item('.l3-draft-head','Your speech question','Keep your country’s position and request in mind.'),item('#l3FinalSpeech','Edit your whole speech','Join your ideas, remove repetition and add useful details. The colours show your original sections.'),item('.l3-speech-reference','Find more evidence','Switch tabs or use Nate’s saved notes if you need them.'),item('[data-l3-finalise]','Finalise','When your speech is ready, open the worksheet hand-in.')];
   if(!document.querySelector('.l3-structured-part'))return [item('.l3-draft-head','Your speech question','Write as your country’s delegate.'),item('.l3-appeal-chooser','Choose an appeal','Choose trust, feelings or facts to begin writing.')];
   return [item('.l3-current-letter','Your current letter','Work on the letter highlighted here.'),item('.l3-structured-part h3','Read the question','Read this letter’s task. Add a new idea to your speech rather than repeating the previous section.'),item('[data-l3-speech-part]','Write here','Write two sentences, or one reason in the final section after selecting an action.'),item('.l3-writing-help','Optional help','Open the example or starters only when you need them. Do not copy model sentences.'),item('.l3-speech-reference','Find evidence','Use the suggested source, other evidence tabs or Nate’s notes.'),item('.l3-step-track','Move between letters','Use the letter buttons. After all sections are ready, edit the complete speech.')];
  }
  if(r==='l3-download')return [item('#l3HandDownload','Download your worksheet','Save the PDF with your completed answers and edited speech.'),item('#l3HandEmail','Email your teacher','Open school email, attach the downloaded PDF and send it. Tick the box after sending.'),item('#l3HandPrint','Print your work','Open the same PDF and print it. Tick the box after printing.'),item('[data-action="l3-finish-handoff"]','Finish','Finish Lesson 3 after downloading, emailing and printing.')];
  if(r==='l3-complete')return [item('.completion-panel','Your work is finished','Keep the printed copy. Download another worksheet if needed.'),item('.workspace-nav','Return','Go back to the unit map.')];
 }
 if(renderContext?.isSophia)return sophiaSteps(r);
 if(document.querySelector('.activity-start-slide'))return [item('.activity-start-slide','Know your next activity','Read the activity name and time.'),item('.start-slide-time','Check your time','Ask your teacher if you need support.'),item('.start-slide-button','Begin the task','Start the activity and countdown.')];
 const map={
  home:[item('.journey-map-screen','See the whole learning journey','The unit map shows the three connected lessons: Notice, Apply and Write & Submit.'),item('.journey-node.node-1','Begin with persuasion','Lesson 1 teaches the framework you will reuse later.'),item('.journey-node.node-2','Carry the framework into Model UN','Lesson 2 changes the speaker from a person to a country but keeps the same reasoning process.'),item('.journey-node.node-3','Finish with the assessed speech','In Lesson 3, write and polish a new country speech, then download, email and print your work.'),item('.journey-launcher','Resume saved work','Use this button to return to the most relevant saved point in your unit.')],
  'l1-intro':[item('.scene-hero','Meet the Persuasion Lab mission','This introduction explains why you are analysing arguments before writing your own.'),item('.framework-strip','Learn this reusable framework','These questions become the thinking routine for both people and countries.'),item('.lesson-goals','Notice what carries forward','These are the capabilities you need before moving into Model UN.')],
  'l1-video':[item('.task-head','Follow the video in order','All 12 questions are on this page, grouped by ethos, pathos, logos and the recap.'),item('.video-follow-section','Scroll through the video sections','The questions follow the order of the video. You can scroll up to change an earlier choice.'),item('.video-follow-question','Read each short question','Listen for the answer, then choose the option that matches the words in the video. You can change your choice.'),item('.video-follow-submit','Check everything at the bottom','After all 12 questions have answers, choose Check My Answers once to see your score and corrections.')],
  'l1-reading':[item('.source-tabs','Read the four perspectives together','Start with Stella for the teacher model, then open Erica Stanford, Emily and Kirsty.'),item('.reading-panel','Keep the text visible','Follow the source while your teacher reads and models the first example.')],
  'l1-compare':[item('.task-head','Now work independently','Stella was the teacher model, and she stays in the independent questions alongside Erica Stanford, Emily and Kirsty.'),item('.reference-rail','Keep the source beside the question','The source follows the task so you can check the text while you answer.'),item('.question-card','Answer first, check at the end','Move through all questions before the app marks the closed answers.'),item('.sequential-actions','Finish by comparing two people','The supporter/opponent selectors appear only in the final comparison question.')],
  'l1-perspective':[item('.role-selector','Choose the role your teacher assigned','You are representing this person accurately, not necessarily giving your own opinion.'),item('.sticky-ref','Keep the assigned reading visible','The original source remains beside your planning so quotations and claims can be checked.'),item('.country-notes, .form-stack','Build the perspective step by step','Complete each prompt, including the strongest opposing point and your weak spot.'),item('.workspace-nav','Continue when the whole perspective is built','The next step unlocks once the required planning fields are complete.')],
  'l1-defence':[item('.appeal-chooser','Choose how to persuade','Pick C.R.E.D., F.E.E.L. or F.A.C.T. for this draft.'),item('.acronym-part','Draft all four parts','Use each guiding question and optional sentence starters to build the speech.'),item('.reference-rail','Keep the source and earlier ideas beside you','Use the original reading and your saved assigned-voice answers while drafting.'),item('.speech-pacing','Divide the speech time','Keep some of your teacher-set time for checking connections and improving your own draft.'),item('.speech-review-journey','Three stages, the same in both lessons','Draft, check how the sections connect, then find real sentences and improve the writing.')],
  'l1-flow':[item('.speech-pacing','Keep time for finishing','The final-writing clock helps you leave enough time to check and improve the speech.'),item('.l2-flow-comparison','Read neighbouring sections together','Check whether each idea leads naturally to the next.'),item('.l2-flow-connector','Link ideas only when useful','Write a short connector when the speech sounds jumpy; otherwise leave the space blank.')],
  'l1-review':[item('.speech-review-question','Read one review question','This is the specific feature you are checking in your speech.'),item('.speech-proof-draft','Choose a sentence from your own work','Select your actual sentence or choose I cannot find a sentence.'),item('.speech-review-action-panel','Check it or improve it','Read the selected sentence. Then decide whether it answers the question or needs changing.')],
  'l1-complete':[item('.transfer-board','See how the thinking transfers','This board makes the Person → Country shift explicit before Lesson 2.'),item('.completion-panel','Carry your evidence forward','Your saved Lesson 1 work remains in the unit; you do not need to re-enter it.')],
  'l2-intro':[item('.scene-hero','Meet the Action Lab mission','Paige Pointer can show you where each part of the country task sits on the page.'),item('.framework-strip','Reuse the Lesson 1 framework','The questions stay the same even though the speaker is now a country.'),item('.transfer-board','Translate each idea','Speaker priorities become national interests; weak spots become constraints or objections.')],
  'l2-issue':document.querySelector('.video-follow-page')?[item('.lesson2-stage-strip','Watch the video first','The first check uses the news report. The Security Council reading comes after the video check.'),item('.video-follow-question','Listen and choose an answer','Read the short question, then select the answer you hear in the report. Scroll down to see all eight questions.'),item('.video-follow-submit','Submit your video answers together','Choose Check My Answers after all eight are answered, then review any missed questions.')]:[item('.lesson2-stage-strip','Two separate checks','The video and Security Council reading have separate questions and feedback.'),item('.reference-rail','Use the supplied issue briefing','Keep the Security Council reading beside the question.'),item('.question-card','Work through the Council questions','Choose an answer, then continue to the next Council question.')],
  'l2-country':[item('.country-grid','Choose the country your teacher assigned','These ten delegations are the only country set used in Lessons 2 and 3.'),item('.country-card.selected','Check your selected delegation','Your chosen country automatically carries into your final speech draft and assessment.'),item('.workspace-nav','Open the statement next','Once selected, continue to the quoted Security Council statement.')],
  'l2-analysis':[item('.activity4-question-head','Write three source-backed notes','Answer each question in your own words, then paste a short exact quote underneath.'),item('.activity4-country-reading','Read your country’s own words','Keep the delegate statement beside your writing. You can highlight passages and look up unfamiliar words.'),item('.activity4-quote-pair','Build three source-backed notes','Each question has a separate answer and quotation box. An extra quotation is available only if it helps.'),item('.activity4-unsc-reference','Check realistic Council action','Use this reference before choosing a response the Council could take.'),item('.workspace-nav','Move on with your three notes','Each of the three answers needs its own supporting quotation.')],
  'l2-speech1':[item('.l2-speech-first-question','Set your proposed UN action','Your speech begins with the action you want the Security Council to take.'),item('.appeal-chooser','Choose how to persuade','Pick one of the supplied C.R.E.D., F.E.E.L. or F.A.C.T. routes.'),item('.acronym-part','Write every component','Each letter prompts two or more complete sentences.'),item('.reference-rail','Use country notes and quotations','Your three source-backed country notes stay available in the right-hand panel.'),item('.l2-flow-prep','Next: check how ideas connect','The next separate screen lets you compare neighbouring answers and optionally add linking sentences.')],
  'l2-flow':[item('.l2-flow-comparison','Read two sections together','Check if the end of part A leads naturally into part B. Both answers are editable.'),item('.l2-flow-connector','Add one sentence only if needed','A connector is optional. If the words already flow, keep the box blank.'),item('.l2-flow-controls','Review all four connections','Advance through the four adjoining pairs, then read your full speech.')],
  'l2-review':[item('.speech-review-question','Read one review question','Check one part of your country speech at a time.'),item('.speech-proof-draft','Choose a sentence from your speech','Select your own words or choose I cannot find a sentence.'),item('.speech-review-action-panel','Check it or improve it','Decide whether the chosen sentence meets the question or needs revision.')],
  'l2-complete':[item('.handoff-folder','Check your country speech','Your country notes, evidence, supported Security Council action and final speech draft are ready for Lesson 3.'),item('.completion-panel','Move to the presentation lesson','Your final speech draft carries directly into Lesson 3.')],
  'l3-intro':[item('.l3-summary-card','Start with the Lesson 3 overview','Read the learning intentions and the three-step lesson flow, then choose Begin Lesson.'),item('.l3-summary-actions','Begin the live lesson','The speaking/listening choice appears only after you begin.'),item('.lesson-goals','Know what you are practising','You will present your own country speech and reconstruct the persuasive plans used by other speakers.')],
  'l3-complete':[item('.completion-journey','See the full learning journey','Your final screen connects persuasion, country preparation, presentation and listening analysis.'),item('.completion-panel','Take your work with you','Download a portfolio or backup without exposing hidden answer keys.')],
  portfolio:[item('.portfolio-preview','Review the evidence included','The portfolio preview summarises student-created work from all three lessons.'),item('.download-panel','Choose an export','Download the direct PDF, use browser Print / Save as PDF, or save a complete JSON backup.')]
 };
 return map[r]||generic;
}
function targetFor(step){if(!step)return null;const nodes=[...document.querySelectorAll(step.selector)].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&!el.closest('[hidden]')});return nodes[step.index||0]||null}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function ensureVisible(target){if(!target)return;let r=target.getBoundingClientRect();const h=window.innerHeight,head=Math.max(0,document.querySelector('.topbar')?.getBoundingClientRect().bottom||0),aim=clamp(h*.22,head+20,Math.max(head+20,h-180));if(route.startsWith('l3-')){const scroll=target.closest('.l3-writing-scroll,.speech-source-scroll,.activity4-country-reading,.activity4-question-panel');if(scroll&&scroll!==target){const bounds=scroll.getBoundingClientRect();if(r.top<bounds.top+8||r.bottom>bounds.bottom-8){scroll.scrollTop+=r.top-bounds.top-12;r=target.getBoundingClientRect();}}}if(r.top<head+10||r.top>h-135||r.bottom<head+20)window.scrollTo({top:Math.max(0,window.scrollY+r.top-aim),behavior:'auto'})}
function place(){if(!active)return;const w=window.innerWidth,h=window.innerHeight,target=targetFor(steps[index]),width=Math.min(470,w-18);flyer.style.width=width+'px';const unitH=flyer.offsetHeight,unitW=flyer.offsetWidth;let x=clamp((w-unitW)/2,9,Math.max(9,w-unitW-9)),y=clamp((h-unitH)/2,9,Math.max(9,h-unitH-9));if(target){const r=target.getBoundingClientRect(),head=Math.max(0,document.querySelector('.topbar')?.getBoundingClientRect().bottom||0),boxLeft=clamp(r.left-7,7,Math.max(7,w-45)),boxTop=clamp(r.top-7,Math.min(h-45,head+6),Math.max(head+6,h-45)),boxWidth=clamp(r.width+14,35,Math.max(35,w-boxLeft-8)),boxHeight=clamp(r.height+14,36,Math.max(36,Math.min(240,h-boxTop-9)));Object.assign(highlight.style,{left:boxLeft+'px',top:boxTop+'px',width:boxWidth+'px',height:boxHeight+'px'});highlight.hidden=false;if(w>820&&r.right+unitW+24<w-12){x=r.right+24;y=clamp(r.top-12,Math.max(9,head+7),Math.max(9,h-unitH-9))}else if(w>820&&r.left-unitW-24>12){x=r.left-unitW-24;y=clamp(r.top-12,Math.max(9,head+7),Math.max(9,h-unitH-9))}else{x=clamp(r.left+r.width/2-unitW/2,9,Math.max(9,w-unitW-9));const below=h-r.bottom-14,above=r.top-head-10;if(below>=unitH+12)y=r.bottom+12;else if(above>=unitH+12)y=r.top-unitH-12;else y=clamp(h-unitH-9,9,Math.max(9,h-unitH-9))}}else highlight.hidden=true;flyer.style.left=x+'px';flyer.style.top=y+'px'}
function schedule(){if(!active||placementFrame)return;placementFrame=requestAnimationFrame(()=>{placementFrame=0;place()})}
function setStep(to){if(!active)return;index=clamp(to,0,steps.length-1);const step=steps[index];title.textContent=step.title;description.textContent=step.body;count.textContent=`STEP ${index+1} OF ${steps.length}`;previous.disabled=index===0;next.textContent=index===steps.length-1?'Finish tour ✓':'Next →';const target=targetFor(step);ensureVisible(target);requestAnimationFrame(()=>{place();next.focus({preventScroll:true})})}
function open(r){
 if(active)close();route=r||renderContext?.route||'';
 const suggested=getSteps(route);
 steps=suggested.filter(step=>Boolean(targetFor(step)));
 if(!renderContext?.isSophia&&route==='l1-perspective')steps.unshift(
  item('#mainContent','Choose your assigned person','Find the person your teacher has assigned to you, then use that person’s reading to build the speech planning notes.')
 );
 if(!renderContext?.isSophia&&route==='l2-country')steps.unshift(
  item('#mainContent','Choose your assigned country','Select the country your teacher assigned. This country’s source statement and priorities will be used in your speech.')
 );
 if(!steps.length){
  // A few tasks hide their work area until a country is selected or a timer
  // begins. Paige should still explain what that activity is for.
  const fallback=suggested[0]||generic[0];
  const fallbackSelector=document.querySelector('#mainContent')?'#mainContent':'.topbar';
  steps=[item(fallbackSelector,fallback.title,fallback.body)];
 }
 active=true;index=0;root.hidden=false;document.body.classList.add('tour-active');setStep(0);
} 
function close(){if(!active)return;active=false;root.hidden=true;highlight.hidden=true;document.body.classList.remove('tour-active');document.querySelector('[data-guide="compass"]')?.focus({preventScroll:true})}
function onRender(ctx){renderContext=ctx||null;if(active)close()}
root.addEventListener('click',ev=>{const control=ev.target.closest('[data-tour-control]');if(!control)return;ev.preventDefault();if(control.dataset.tourControl==='close')close();else if(control.dataset.tourControl==='back')setStep(index-1);else if(control.dataset.tourControl==='next')index>=steps.length-1?close():setStep(index+1)});
document.addEventListener('keydown',ev=>{if(!active)return;if(ev.key==='Escape'){ev.preventDefault();close()}else if(ev.key==='ArrowRight'){ev.preventDefault();index>=steps.length-1?close():setStep(index+1)}else if(ev.key==='ArrowLeft'){ev.preventDefault();setStep(index-1)}else if(ev.key==='Tab'){const buttons=[...card.querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus()}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}}});
window.addEventListener('scroll',schedule,{passive:true});document.addEventListener('scroll',()=>{if(route.startsWith('l3-'))schedule()},{capture:true,passive:true});window.addEventListener('resize',schedule);
window.FPTATour={open,close,onRender,isActive:()=>active,currentStep:()=>index+1};
})();
