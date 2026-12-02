/* Additional support interactions, deliberately separate from lesson answers.
   Word lookups never transmit student text. Clarence changes presentation only;
   it does not edit the saved question, choice or completion state. */
(() => {
 'use strict';
 let dixieEnabled = false;
 let clarification = null;
 const main = () => document.getElementById('mainContent');
 const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
 const norm = value => clean(value).toLocaleLowerCase('en-NZ').replace(/[\u2018\u2019]/g,"'").replace(/[^a-z0-9\u0101\u0113\u012b\u014d\u016b ]/g,' ').replace(/\s+/g,' ').trim();
 const stopNode = el => el?.closest?.('button,a,input,textarea,select,label,summary,[contenteditable],.guide-job-panel,.tour-layer,.speech-proof-sentences,[role="button"]');
 function wordAtPoint(x,y) {
  let node=null, offset=0;
  if (document.caretPositionFromPoint) {
   const caret=document.caretPositionFromPoint(x,y); node=caret?.offsetNode;offset=caret?.offset||0;
  } else if(document.caretRangeFromPoint) {
   const range=document.caretRangeFromPoint(x,y);node=range?.startContainer;offset=range?.startOffset||0;
  }
  if(!node||node.nodeType!==Node.TEXT_NODE) return '';
  const parent=node.parentElement;
  if(!parent?.closest('#mainContent')||stopNode(parent)) return '';
  const text=node.textContent || '';
  const letter=/[\p{L}\p{M}\p{N}'\u2019-]/u;
  let start=Math.max(0,Math.min(offset,text.length)),end=start;
  if(!letter.test(text[start]||'')&&start>0)start--;
  if(!letter.test(text[start]||''))return '';
  while(start>0&&letter.test(text[start-1]))start--;
  end=start;
  while(end<text.length&&letter.test(text[end]))end++;
  let term=text.slice(start,end).replace(/^[\u2019'\-]+|[\u2019'\-]+$/g,'');
  if(!term)return '';
  // Preserve familiar two-word names where the text uses them together.
  if(/^[A-Z][\p{L}\p{M}\-]*$/u.test(term)) {
   const after=text.slice(end).match(/^\s+([A-Z][\p{L}\p{M}\-]+)/u);
   const before=text.slice(0,start).match(/([A-Z][\p{L}\p{M}\-]+)\s+$/u);
   if(after && /^(Stanford|States|Kingdom|Congo|Abu|Zealand|Council|Nations|Gulf|Security)$/u.test(after[1]))term+=' '+after[1];
   else if(before && /^(Erica|United|DR|New|Abu|Security)$/u.test(before[1]))term=before[1]+' '+term;
  }
  return term.slice(0,75);
 }
 document.addEventListener('click',ev=>{
  if(!dixieEnabled||ev.button!==0||ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
  if(!main()?.contains(ev.target)||stopNode(ev.target))return;
  if(clean(window.getSelection?.()?.toString()))return;
  const term=wordAtPoint(ev.clientX,ev.clientY);
  if(term)document.dispatchEvent(new CustomEvent('fpta-dixie-lookup',{detail:{term}}));
 },true);
 function enableDixie(enabled){dixieEnabled=!!enabled;document.body.classList.toggle('dixie-word-picking',dixieEnabled)}
 function rangeForText(target,original) {
  const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())){
   const text=node.textContent||'';
   const at=original?text.toLocaleLowerCase('en-NZ').indexOf(original.toLocaleLowerCase('en-NZ')):-1;
   if(at>=0){const range=document.createRange();range.setStart(node,at);range.setEnd(node,at+original.length);return range;}
  }
  // A question may be a single text node after a numbered badge.
  const walker2=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
  while((node=walker2.nextNode())){
   const t=clean(node.textContent);
   if(t.length>12 && (t.includes('?')||target.matches('.speech-review-question-text'))){
    const range=document.createRange();range.selectNodeContents(node);return range;
   }
  }
  return null;
 }
 function questionCandidates(q) {
  const root=main(); if(!root)return [];
  const selector='legend,.speech-review-question-text,.acronym-part .part-title p,.question-card h3,.question-card p,.sophia-field strong,.task-card h2,.task-card h3,.part-title p,.task-head h2,.task-head p,.scene-hero h1,.question-card strong,.country-notes label,.source-question,.guide-prompt,h2,h3';
  const elements=[...root.querySelectorAll(selector)].filter(el=>{
   if(el.closest('[hidden],.guide-job-panel,.tour-root,.guide-dock'))return false;
   const r=el.getBoundingClientRect();return r.width>0&&r.height>0;
  });
  const desired=norm(q?.original||'');
  const ranked=elements.map(el=>{
   const text=norm(el.textContent);
   const r=el.getBoundingClientRect();
   const distance=Math.abs((r.top+r.bottom)/2-window.innerHeight*0.45);
   let score=desired&&text===desired?150:desired&&text.includes(desired)?125:0;
   if(!score&&desired&&desired.length>14){const common=desired.split(' ').filter(w=>w.length>3&&text.includes(w)).length;score=common>=3?Math.min(45,common*5):0;}
   if(el.matches('.speech-review-question-text,.single-question legend,.question-card legend'))score+=30;
   if(!text||text.length>600)score-=100;
   return {el,score,distance};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.distance-b.distance);
  return ranked.map(x=>x.el);
 }
 function findTarget(questions) {
  const root=main();if(!root)return null;
  // On the two long video follow-along pages, ALWAYS start with the first
  // unanswered question in page order. The saved answer is reflected in the
  // radio's checked state, so this also works after a refresh or a resume.
  const videoCards=[...root.querySelectorAll('.video-follow-page .video-follow-question[data-follow-question]')];
  if(videoCards.length>1){
   const card=videoCards.find(el=>!el.querySelector('input[type="radio"]:checked'));
   if(!card)return {allAnswered:true,submit:root.querySelector('[data-video-submit]')};
   const id=card.getAttribute('data-follow-question');
   const legend=card.querySelector('legend');
   const q=(questions||[]).find(item=>String(item.id)===String(id));
   const original=clean(legend?.textContent||'').replace(/^Question\s*\d+\s*/i,'');
   return {el:legend||card,question:q||{id,original,simple:original}};
  }
  // Other pages may also contain several independent radio questions.
  // Only use this rule when each question has its own fieldset and choices;
  // never confuse a group of speech-writing fields with unanswered questions.
  const multiCards=[...root.querySelectorAll('fieldset.question-card')].filter(el=>el.querySelector('legend')&&el.querySelectorAll('input[type="radio"]').length>1);
  if(multiCards.length>1){
   const card=multiCards.find(el=>!el.querySelector('input[type="radio"]:checked'));
   if(!card)return {allAnswered:true,submit:root.querySelector('[data-video-submit]')};
   const legend=card.querySelector('legend');
   const original=clean(legend.textContent).replace(/^Question\s*\d+(?:\s+of\s+\d+)?\s*/i,'');
   const question=(questions||[]).find(q=>norm(q.original)===norm(original)||norm(legend.textContent).includes(norm(q.original)))||{original,simple:original};
   return {el:legend,question};
  }
  // On a speech-review page, the current review prompt is the actual question.
  const current=root.querySelector('.speech-review-question-text');
  if(current){return {el:current,question:{original:clean(current.textContent),simple:clean(current.textContent).replace(/^Choose a sentence (?:that|from) /i,'Find the sentence that '),whatToDo:'Find one sentence in your speech that answers this review question. Read it, then choose whether it works or needs editing.'}};}
  let best=null;
  for(const q of questions||[]){const el=questionCandidates(q)[0];if(!el)continue;const r=el.getBoundingClientRect(),distance=Math.abs(r.top-window.innerHeight*0.38);
   if(!best||distance<best.distance)best={el,question:q,distance};
  }
  if(best)return best;
  const fallback=root.querySelector('.single-question legend,.question-card legend,.task-head h2,.scene-hero h1,.l3-role-intro h1,.task-card h2');
  return fallback?{el:fallback,question:(questions||[])[0]||{original:clean(fallback.textContent),simple:clean(fallback.textContent)}}:null;
 }
 const simpleSubstitutions=[
  [/\bidentify\b/gi,'find'],[/\bdemonstrate\b/gi,'show'],[/\bdescribe\b/gi,'tell'],[/\breconstruct\b/gi,'put together'],[/\binterpret\b/gi,'work out the meaning of'],[/\bpersuasive appeal\b/gi,'way of persuading'],[/\bSecurity Council\b/gi,'UN Security Council'],[/\bpriorities\b/gi,'most important goals'],[/\bdelegation\b/gi,'country team'],[/\bevidence\b/gi,'proof or facts'],[/\bposition\b/gi,'opinion or plan'],[/\bproposed\b/gi,'suggested'],[/\bmost convincing\b/gi,'best at persuading'],[/\bsupporting\b/gi,'helping'],[/\baccording to\b/gi,'from'],[/\bconsequences\b/gi,'results'],[/\bcredible\b/gi,'easy to trust']
 ];
 function reshape(text){let out=clean(text);for(const [a,b] of simpleSubstitutions)out=out.replace(a,b);return out;}
 function simpler(q,isSophia,stage,route){
  const authored=window.FPTAClarenceWordings?.[isSophia?'year3':'standard']?.[`${route||''}/${q.id||''}`];
  if(authored?.[stage-1])return authored[stage-1];
  const original=clean(q.original);
  const primary=clean(q.simple);
  if(stage===1){
   const words=primary&&norm(primary)!==norm(original)?primary:reshape(original);
   if(norm(words)===norm(original))return reshape(original).replace(/\bwhich of the following\b/gi,'Which').replace(/\baccording to the (text|source)\b/gi,'in the reading');
   return words;
  }
  // Never supply an answer; further help narrows the work to one clear action.
  const text=primary&&norm(primary)!==norm(original)?primary:original;
  const simplified=reshape(text).replace(/^In (?:your|one) (?:own )?words,?\s*/i,'').replace(/\bwhat is the most important\b/gi,'what is the main');
  if(isSophia){
   if(/^Why\b/i.test(simplified))return simplified.replace(/^Why\b/i,'What is the reason').replace(/\?$/,'?');
   if(/^Which\b/i.test(simplified))return simplified.replace(/^Which\b/i,'Pick which').replace(/\?$/,'?');
   if(/^How\b/i.test(simplified))return simplified.replace(/^How\b/i,'What can you do to').replace(/\?$/,'?');
   return simplified.replace(/\bthink\b/gi,'say').replace(/\bcompare\b/gi,'look at');
  }
  if(norm(simplified)===norm(primary))return simplified.replace(/\bwhat kind of\b/gi,'what').replace(/\bwhich option best\b/gi,'which').replace(/\bthe most important\b/gi,'the main');
  return simplified;
 }
 function removeBubble(){document.getElementById('clarenceQuestionBubble')?.remove();}
 function restore(){if(!clarification)return;const {span,original}=clarification;if(span?.isConnected){const parent=span.parentNode;span.replaceWith(document.createTextNode(original));parent?.normalize();}removeBubble();clarification=null;}
 function placeBubble(bubble,span){
  const rect=span.getBoundingClientRect(),w=Math.min(330,window.innerWidth-20);
  bubble.style.width=w+'px';bubble.style.left=Math.max(10,Math.min(window.innerWidth-w-10,rect.left))+'px';
  const height=bubble.offsetHeight||160;
  let top=rect.bottom+13;if(top+height>window.innerHeight-8)top=Math.max(10,rect.top-height-13);
  bubble.style.top=Math.max(8,top)+'px';
 }
 function animateText(next,callback){
  const state=clarification;if(!state||!state.span.isConnected)return;
  const span=state.span,reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  span.classList.remove('clarence-reform');
  if(reduce){span.textContent=next;callback?.();return;}
  span.classList.add('clarence-dissolve');
  setTimeout(()=>{
   if(clarification!==state)return;
   span.textContent=next;span.classList.remove('clarence-dissolve');span.classList.add('clarence-reform');
   setTimeout(()=>{if(clarification!==state)return;span.classList.remove('clarence-reform');callback?.();},680);
  },510);
 }
 function showBubble(){
  if(!clarification)return;
  removeBubble();const state=clarification;
  const bubble=document.createElement('aside');bubble.id='clarenceQuestionBubble';bubble.className='clarence-feedback-bubble';bubble.setAttribute('role','group');bubble.setAttribute('aria-label','Clarence Fies question check');
  const label=state.stage===1?'Is that clearer?':'Does this version make sense?';
  bubble.innerHTML=`<div class="clarence-bubble-head"><img src="assets/support-characters/clarence-fies.png" alt=""><div><strong>Clarence Fies</strong><p>${label}</p></div></div><div class="clarence-bubble-actions"><button type="button" data-clarence-response="yes">Yes, thanks</button><button type="button" data-clarence-response="no">No, simpler please</button></div><button type="button" class="clarence-original" data-clarence-response="original">Show original question</button>`;
  document.body.appendChild(bubble);placeBubble(bubble,state.span);
  bubble.querySelector('button[data-clarence-response="yes"]')?.focus({preventScroll:true});
 }
 function run(questions,isSophia=false,route='') {
  restore();removeBubble();const target=findTarget(questions);
  if(!target)return false;
  if(target.allAnswered){
   // There is no unfinished question to reword. Take the student to the
   // existing submission control rather than silently reworking an answer.
   const button=target.submit;
   if(button){
    button.scrollIntoView({block:'center',inline:'nearest',behavior:'smooth'});
    const status=document.createElement('p');status.id='clarenceQuestionBubble';
    status.className='clarence-all-answered';status.setAttribute('role','status');
    status.textContent='You have chosen an answer for every question. Press Check My Answers when you are ready.';
    button.parentNode.insertBefore(status,button);
    button.focus({preventScroll:true});
   }
   return true;
  }
  const {el,question}=target;
  const range=rangeForText(el,clean(question.original));
  if(!range){const bubble=document.createElement('div');bubble.id='clarenceQuestionBubble';bubble.className='clarence-feedback-bubble';bubble.textContent='Select a question on this screen and ask Clarence again.';document.body.appendChild(bubble);bubble.style.top='110px';bubble.style.left='20px';return false;}
  const original=range.toString().trim();if(!original)return false;
  const span=document.createElement('span');span.className='clarence-question-wording';span.setAttribute('aria-live','polite');
  try{range.surroundContents(span)}catch(_){const fragment=range.extractContents();span.append(fragment);range.insertNode(span);}
  const q={...question,original};
  clarification={span,original,question:q,isSophia,route,stage:1};
  // Jump to the active question BEFORE the dissolve: students must actually see it.
  span.setAttribute('tabindex','-1');
  span.scrollIntoView?.({block:'center',inline:'nearest',behavior:'instant'});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!clarification||clarification.span!==span||!span.isConnected)return;
   const barBottom=Math.max(0,document.querySelector('.topbar')?.getBoundingClientRect().bottom||0);
   const rect=span.getBoundingClientRect();
   if(rect.top<barBottom+14)window.scrollBy({top:rect.top-barBottom-42,behavior:'instant'});
   span.focus({preventScroll:true});
   animateText(simpler(q,isSophia,1,route),showBubble);
  }));
  return true;
 }
 document.addEventListener('click',evt=>{
  const button=evt.target.closest('[data-clarence-response]');if(!button)return;
  evt.preventDefault();const action=button.dataset.clarenceResponse;
  if(action==='original'){restore();return;}
  if(!clarification)return;
  if(action==='yes'){removeBubble();clarification.span?.classList.add('clarence-done');return;}
  if(action==='no'){
   if(clarification.stage>=2){removeBubble();const b=document.createElement('aside');b.id='clarenceQuestionBubble';b.className='clarence-feedback-bubble';b.setAttribute('role','status');b.innerHTML='<strong>Try this next</strong><p>Read the source beside the task, or ask Paige to show you the next step.</p><button type="button" data-clarence-response="original">Show original question</button>';document.body.appendChild(b);placeBubble(b,clarification.span);return;}
   clarification.stage=2;removeBubble();animateText(simpler(clarification.question,clarification.isSophia,2,clarification.route),showBubble);
  }
 });
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&clarification){restore();}});
 window.addEventListener('resize',()=>{const b=document.getElementById('clarenceQuestionBubble');if(b&&clarification)placeBubble(b,clarification.span)});
 window.FPTASupportUX={enableDixie,openClarence:run,restoreClarence:restore,isDixieEnabled:()=>dixieEnabled};
})();
