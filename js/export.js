(() => {
'use strict';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=v=>String(v??'').trim();
const dateDisplay=iso=>/^\d{4}-\d{2}-\d{2}$/.test(iso||'')?iso.split('-').reverse().join('/'):(iso||'');
function country(state,c){return c.countries[state.l2.country]||null}
function speechLabel(s,c){const a=c.appeals[s.appeal];return a?`${a.name} - ${a.acronym}`:'Not selected'}
const NOTE_LABELS={home:'Unit map', 'l1-intro':'Lesson 1 introduction','l1-video':'Ethos, Pathos and Logos','l1-reading':"Let's read it together",'l1-compare':'Compare viewpoints','l1-perspective':'Assigned perspective','l1-defence':'Perspective speech draft','l1-flow':'Perspective speech connections','l1-review':'Perspective speech self-review','l1-complete':'Lesson 1 hand-forward','l2-intro':'Lesson 2 introduction','l2-issue':'Video check + Security Council learning','l2-country':'Delegation selection','l2-analysis':'Learn country position','l2-speech1':'Aristotle’s triad country speech','l2-flow':'Speech-flow editing','l2-review':'Country speech self-review','l2-complete':'Draft ready','l3-intro':'Present or follow along with a speech','l3-complete':'Presentation and listening complete',portfolio:'Portfolio review'};
function addGuideNotes(out,state,prefix,title){const notes=state.ui?.guideNotes||{},entries=Object.entries(notes).filter(([route,text])=>route.startsWith(prefix)&&clean(text));if(!entries.length)return;out.push({type:'subhead',text:title});for(const [route,text] of entries)out.push({type:'pair',label:NOTE_LABELS[route]||route,text});}

// Sophia-only exports use her actual Year 3 activities and question wording.
// The original Year 10 report and PDF functions remain unchanged below.
const isYear3=state=>window.FPTALearningPath.forName(state?.student?.name)==='year3';
function l3Draft(state){const d=state.l3?.learning||{},id=(isYear3(state)?state.sophia?.l2?.country:state.l2?.country)||d.country;return d.speechDrafts?.[id]||{text:'',appeal:''}}
function l3Records(state,m){const data=window.FPTALesson3Content;if(!data)return [];const d=state.l3?.learning||{},year3=isYear3(state),out=[];const id=(year3?state.sophia?.l2?.country:state.l2?.country)||d.country;out.push(['Country',m.countries[id]?.name||'Not selected']);for(const [route,qs] of Object.entries(data.quizzes)){const z=d.quizzes?.[route]||{},title=route==='l3-triad'?'Triad practice':'UN video check';const first=qs.filter(q=>String(z.first?.[q.id])===String(q.answer)).length;out.push([title+' first-attempt score',Object.keys(z.first||{}).length?`${first} / ${qs.length}`:'Not checked']);for(const q of qs){const answer=z.answers?.[q.id],initial=z.first?.[q.id];out.push([year3?q.simple:q.question,`First answer: ${q.options[initial]||'Not checked'}\nLatest answer: ${q.options[answer]||'Not answered'}\nStatus: ${z.revealed?.[q.id]?'Answer shown after five incorrect checks':z.checks?.[q.id]===true?'Correct':z.checks?.[q.id]===false?'Needs correction':'Not checked'}`]);}}data.prompts.forEach((q,i)=>out.push([q[year3?1:0],[d.countryAnswers?.[i],(i===2||i===4)?d.countrySentences?.[i]:null].filter(clean).join('\n')||'Not recorded']));out.push(['Lesson 3 chosen appeal',l3Draft(state).appeal||'Not selected']);out.push(['Lesson 3 written speech',l3Draft(state).text||'Not recorded']);out.push(['Presentation completed',state.l3?.presented?'Yes':'Not recorded']);for(const [i,x] of (state.l3?.listening||[]).entries()){out.push([`Listening sheet ${i+1} (${x.saved?'saved':'draft'})`,`${x.speaker||''} ${m.countries[x.country]?.name||x.country||''}\nAppeal: ${x.appeal||'Not recorded'}\nEvidence: ${x.evidence||'Not recorded'}\nReason: ${x.why||'Not recorded'}`]);}return out}
function addL3Pairs(out,state,m){out.push({type:'subhead',text:'Revised Lesson 3 activities'});for(const [label,text] of l3Records(state,m))out.push({type:'pair',label,text});}
function addL3Worksheet(out,state,m){out.push({type:'section',text:'Lesson 3: practice, country, speech and listening'});for(const [label,text] of l3Records(state,m))out.push(responseBlock(label,text,{teacher:false}));}
function sophiaCheckedAnswer(q,record){
 if(!record?.ok)return 'Not completed';
 // A previously saved quiz may have different option ordering. Keep completion,
 // but never label an older option index as a new answer in the PDF.
 if(![2,3].includes(record.version))return 'Completed in the earlier version of this activity';
 const choice=q.options[record.last]||'Checked answer not available';
 return record.revealed?`Answer shown after five incorrect checks: ${choice}`:choice;
}
function sophiaQuizResponses(state,route){
 const Y=window.SophiaPath,s=Y.ensure(state),questions=Y.Q[route]||[],out=[];
 for(let i=0;i<questions.length;i++){
  const q=questions[i],check=s.quiz[route]?.[q.id]||{};
  out.push({question:q.ask,answer:sophiaCheckedAnswer(q,check),status:check.ok?(check.revealed?'Answer shown after five incorrect checks':([2,3].includes(check.version)?'Correct after checking and any retries':'Completed in an earlier edition')):'Not completed'});
 }
 return out;
}
function sophiaCountryResponses(state,m){
 const Y=window.SophiaPath,s=Y.ensure(state),id=s.l2.country,c=Y.COUNTRY[id];if(!c)return [];
 const checks=s.quiz['l2-analysis']||{};
 const out=Y.countryQuestions(id,m).map(q=>({question:q.ask,answer:sophiaCheckedAnswer(q,checks[q.id])}));
 out.push({question:'What does your country want to protect?',answer:s.l2.priority||'Not chosen'});
 out.push({question:'Why does this country care?',answer:s.l2.selectedWhy||'Not chosen'});
 if(s.l2.noteRevealed)out.push({question:'Help with my two country notes',answer:'Both answers shown after five incorrect checks'});
 return out;
}
function sophiaWorksheets(state,m){
 const s=window.SophiaPath.ensure(state);return (s.l3.worksheets||[]).filter(w=>w.saved).map((w,i)=>({i:i+1,
  fields:[
   ['1. Who is speaking?',w.speaker],
   ['2. Which country do they represent?',m.countries[w.country]?.name||(w.country==='not-sure'?'Not sure yet':w.country)],
   ['3. What do they think?',w.opinion],
   ['4. What do they want the UN to do?',w.want],
   ['5. Why do they want that?',w.why]
  ]
 }));
}
function sophiaOlderSpeechParts(x,lesson){
 // A saved learner from an earlier edition may have typed speech parts.
 // Describe them as readable sentences, never as JSON or application internals.
 const labels=lesson===1?{hello:'What I think',reason:'My reason',ask:'What I want to happen'}:{important:'What matters to my country',because:'Why it matters'};
 return Object.entries(labels).map(([key,label])=>({label,text:clean(x.speechParts?.[key])})).filter(part=>part.text);
}
function sophiaItems(state,p,m){
 const Y=window.SophiaPath,s=Y.ensure(state),out=[
  {type:'cover',title:'FROM PERSUASION TO ACTION - YEAR 3',subtitle:'Differentiated learning: Sophia'},
  {type:'heading',text:'DIFFERENTIATED YEAR 3 VERSION - SOPHIA'},
  {type:'pair',label:'Learning pathway',text:'Year 3 New Zealand - expanded readings, sorting and card-built speeches'},
  {type:'heading',text:'LESSON 1 - UNDERSTANDING PERSUASION'}
 ];
 const addAnswers=(route,label)=>{out.push({type:'subhead',text:label});for(const [i,q] of sophiaQuizResponses(state,route).entries())out.push({type:'pair',label:`${i+1}. ${q.question}`,text:q.answer});};
 const addSort=(route)=>{const config=route==='l1-video'?{heading:'Persuasion sorting',names:{trust:'TRUST / ETHOS',feelings:'FEELINGS / PATHOS',facts:'FACTS / LOGOS'}}:{heading:'Security Council action sorting',names:{safety:'KEEP PEOPLE SAFE',learn:'FIND OUT AND TALK',not:'NOT THE COUNCIL JOB'}};const status=Y.y3SortStatus(s,route);out.push({type:'subhead',text:config.heading});out.push({type:'pair',label:'My sorting check',text:status.complete?(s.sort?.[route]?.revealed?'Correct groups shown after five incorrect checks':'All six cards in the correct groups'):`${status.filled} cards placed; sorting not checked yet`});const cards=route==='l1-video'?[['a','I am a vet. I care for sick animals.'],['b','That little kitten looks lonely.'],['c','There are four dogs at the shelter.'],['d','My swimming teacher taught me how to be safe.'],['e','Imagine how happy the children will be!'],['f','Our class collected twelve cans.']]:[['a','Ask countries to stop attacking.'],['b','Ask for an investigation into what happened.'],['c','Become the government of another country.'],['d','Talk about keeping ships safe near the fighting.'],['e','Ask representatives from countries to meet for talks.'],['f','Choose the school lunch menu in New Zealand.']];for(const [id,text] of cards){const place=s.sort?.[route]?.placements?.[id];out.push({type:'pair',label:text,text:config.names[place]||'Not placed'});}};
 const addBoard=(lesson)=>{const x=lesson===1?s.l1:s.l2,placements=Object.keys(x.board?.placements||{});if(placements.length){out.push({type:'subhead',text:'My speech - arranged sentence cards'});for(const item of Y.boardSummary(s,lesson,m))out.push({type:'pair',label:item.label,text:item.text});out.push({type:'pair',label:'Card order checked',text:Y.y3BoardStatus(s,lesson,m).complete?(x.board?.revealed?'Correct arrangement shown after five incorrect checks':'Yes - six correctly arranged parts'):'Still working on my arrangement'});}else{const older=sophiaOlderSpeechParts(x,lesson);if(older.length){out.push({type:'subhead',text:'My earlier saved speech parts'});for(const part of older)out.push({type:'pair',label:part.label,text:part.text});}else out.push({type:'pair',label:'My speech card order',text:'Not started yet'});}};
 addAnswers('l1-video','Trust, feelings and facts');addSort('l1-video');addAnswers('l1-reading','Reading about phone rules');addAnswers('l1-compare','Different opinions');
 out.push({type:'subhead',text:'My chosen viewpoint'});out.push({type:'pair',label:'Who will you speak for?',text:s.l1.perspective||'Not chosen'});out.push({type:'pair',label:'Reason I selected from the reading',text:s.l1.reasonRevealed?`Answer shown after five tries: ${s.l1.reason}`:(s.l1.reason||'Not chosen')});addBoard(1);
 out.push({type:'pair',label:'My finished Lesson 1 speech',text:Y.l1Ready(s)?Y.speech1(s):'Not finished'});
 out.push({type:'pair',label:'I practised reading it aloud',text:s.l1.practised?'Yes':'Not marked'});
 addGuideNotes(out,state,'l1','Nate Taker notes - Lesson 1');
 out.push({type:'heading',text:'LESSON 2 - UNITED NATIONS AND MY COUNTRY'});addAnswers('l2-issue','What is the UN and Security Council?');addSort('l2-issue');
 out.push({type:'pair',label:'My country',text:m.countries[s.l2.country]?.name||'Not selected'});if(s.l2.country){out.push({type:'subhead',text:'My country notes'});for(const q of sophiaCountryResponses(state,m))out.push({type:'pair',label:q.question,text:q.answer});}
 out.push({type:'pair',label:'My proposed Security Council action',text:s.l2.actionRevealed?`Answer shown after five tries: ${s.l2.action}`:(s.l2.action||'Not chosen')});addBoard(2);out.push({type:'speech',text:Y.l2Ready(s)?Y.speech2(s,m):'Country speech not completed',label:'My Year 3 country speech'});
 addGuideNotes(out,state,'l2','Nate Taker notes - Lesson 2');
 out.push({type:'heading',text:'LESSON 3 - SPEAKING AND LISTENING'});addAnswers('l3-practice','Practice listening to two model speeches');out.push({type:'pair',label:'My speaking turn',text:s.l3.speakingDone?'Completed':'Not recorded'});
 const worksheets=sophiaWorksheets(state,m);if(!worksheets.length)out.push({type:'pair',label:'Saved listening sheets',text:'None saved yet'});for(const w of worksheets){out.push({type:'subhead',text:`Listening worksheet ${w.i}`});w.fields.forEach(([label,text])=>out.push({type:'pair',label,text:text||'Not recorded'}));}
 addL3Pairs(out,state,m);addGuideNotes(out,state,'l3','Nate Taker notes - Lesson 3');return out;
}
function sophiaLessonItems(lesson,state,m){
 const Y=window.SophiaPath,s=Y.ensure(state),out=[],addSection=text=>out.push({type:'section',text}),addInfo=(label,text)=>out.push({type:'info',label,text:String(text||'Not recorded')});
 const showAnswers=(route,title)=>{addSection(title);for(const q of sophiaQuizResponses(state,route))out.push(responseBlock(q.question,q.answer,{auto:q.status}));};
 const showSorting=(route)=>{const status=Y.y3SortStatus(s,route);out.push(responseBlock(route==='l1-video'?'Sort six persuasion messages':'Sort six Council actions',status.complete?(s.sort?.[route]?.revealed?'Correct groups shown after five incorrect checks':'All six cards correctly sorted'):`${status.filled} of six placed`));};
 const showBoard=lessonNo=>{const x=lessonNo===1?s.l1:s.l2;if(Object.keys(x.board?.placements||{}).length){addSection('My six arranged sentence cards');for(const item of Y.boardSummary(s,lessonNo,m))out.push(responseBlock(item.label,item.text));addInfo('Card order checked',Y.y3BoardStatus(s,lessonNo,m).complete?(x.board?.revealed?'Correct arrangement shown after five incorrect checks':'Yes, independently checked'):'Not yet');}else {const older=sophiaOlderSpeechParts(x,lessonNo);if(older.length){addSection('My earlier saved speech parts');for(const part of older)addInfo(part.label,part.text);}else addInfo('My speech card order','Not started yet');}};
 addSection('DIFFERENTIATED YEAR 3 LEARNING - SOPHIA');addInfo('Learning expectation','Expanded child-friendly readings, active sorting and no-writing speech card builder');
 if(lesson===1){showAnswers('l1-video','1. Trust, feelings and facts');showSorting('l1-video');showAnswers('l1-reading','2. Read four viewpoints');showAnswers('l1-compare','3. Different opinions');addSection('4. My chosen viewpoint');out.push(responseBlock('Who will you speak for?',s.l1.perspective));out.push(responseBlock('Why does this person think that?',s.l1.reason));if(s.l1.reasonRevealed)addInfo('Help with viewpoint reason','Correct answer shown after five incorrect checks');showBoard(1);out.push(responseBlock('My finished Lesson 1 speech',Y.l1Ready(s)?Y.speech1(s):'Not finished',{teacher:true}));}
 else if(lesson===2){showAnswers('l2-issue','1. The UN and Security Council');showSorting('l2-issue');addSection('2. My real country');addInfo('Country',m.countries[s.l2.country]?.name||'Not selected');if(s.l2.country){addSection('3. What my country thinks');for(const q of sophiaCountryResponses(state,m))out.push(responseBlock(q.question,q.answer));}out.push(responseBlock('Which real Council action matches my country?',s.l2.action));if(s.l2.actionRevealed)addInfo('Help with Council action','Correct answer shown after five incorrect checks');showBoard(2);out.push(responseBlock('My finished Year 3 country speech',Y.l2Ready(s)?Y.speech2(s,m):'Country speech not completed'));out.push(teacherBlock('Teacher feedback - Year 3 country speech'));}
 else if(lesson===3){addSection('1. My speaking turn');addInfo('I finished speaking',s.l3.speakingDone?'Yes':'Not recorded');addInfo('My country',m.countries[s.l2.country]?.name||'Not selected');out.push(responseBlock('My finished Year 3 country speech',Y.l2Ready(s)?Y.speech2(s,m):'Country speech not completed'));showAnswers('l3-practice','2. Model listening practice');addSection('3. My completed listening worksheets');const worksheets=sophiaWorksheets(state,m);if(!worksheets.length)addInfo('Listening sheets','None saved yet');for(const w of worksheets){out.push({type:'subsection',text:`Listening worksheet ${w.i}`});for(const [q,a] of w.fields)out.push(responseBlock(q,a));}out.push(teacherBlock('Teacher feedback - speaking and listening'));}
 return out;
}
function items(state,p,m){
  if(isYear3(state))return sophiaItems(state,p,m);
  const co=country(state,m),out=[];
  out.push({type:'cover',title:'FROM PERSUASION TO ACTION',subtitle:'Persuasion - Perspective - Diplomacy - Presentation'});
  out.push({type:'heading',text:'LESSON 1 - NOTICE: THE PERSUASION LAB'});
  const orderedVideo=['Ethos','Pathos','Logos'].flatMap(section=>p.video.questions.filter(q=>q.section===section&&!q.recap).concat(p.video.questions.filter(q=>q.section===section&&q.recap)));
  const answeredVideo=orderedVideo.filter(q=>clean(state.l1.videoAnswers?.[q.id]));
  if(answeredVideo.length){
    out.push({type:'subhead',text:'Video notes'});
    if(state.l1.videoSubmitted){
      const total=orderedVideo.length,score=Number(state.l1.videoScore)||0,pct=total?Math.round(score/total*100):0;
      out.push({type:'pair',label:'First-attempt video grade',text:`${score} / ${total} (${pct}%)`});
    }
    answeredVideo.forEach((q,i)=>{const letter=state.l1.videoAnswers[q.id],answer=q.options?.[letter]||letter;out.push({type:'pair',label:`Question ${i+1}: ${q.question}`,text:answer})});
    const corrected=(state.l1.videoWrongIds||[]).filter(id=>state.l1.videoCorrectionChecks?.[id]?.ok);
    if(corrected.length){out.push({type:'pair',label:'Corrections completed',text:`${corrected.length} missed question${corrected.length===1?'':'s'} corrected after the first-attempt grade.`});}
  }
  const c=state.l1.comp||{};
  if(clean(c.supporter)||clean(c.opponent)||clean(c.supporterReason)||clean(c.opponentReason)||c.submitted){
    out.push({type:'subhead',text:'Understanding different perspectives'});
    if(c.submitted){
      const total=6,score=Number(c.score)||0,pct=Math.round(score/total*100);
      out.push({type:'pair',label:'First-attempt perspective knowledge grade',text:`${score} / ${total} (${pct}%)`});
      const corrected=(c.wrongIds||[]).filter(id=>c.correctionChecks?.[id]?.ok);
      if(corrected.length)out.push({type:'pair',label:'Corrections completed',text:`${corrected.length} missed question${corrected.length===1?'':'s'} corrected after the first-attempt grade.`});
    }
    if(clean(c.supporter))out.push({type:'pair',label:'Supporter chosen',text:c.supporter});
    if(clean(c.supporterReason))out.push({type:'pair',label:'What main reason does the supporter give?',text:c.supporterReason});
    if(clean(c.opponent))out.push({type:'pair',label:'Opponent chosen',text:c.opponent});
    if(clean(c.opponentReason))out.push({type:'pair',label:'What main reason does the opponent give?',text:c.opponentReason});
  }
  out.push({type:'pair',label:'Lesson 1 speech question',text:'Should we keep the phone ban?'});
  out.push({type:'pair',label:'Assigned perspective',text:state.l1.assigned||'Not recorded'});
  const n=state.l1.notes;
  [['Persuasive opening',n.claim],['Impact on high school students',n.affected],['Main problem, risk or benefit',n.reason1],['What they think will happen if the ban stays',n.reason2],['Supporting quotation',n.example],['Best persuasive appeal',n.weakSpot],['Strongest challenge from the other side',n.opposition],['Response to that challenge',n.rebuttal],['Closing message',n.message]].forEach(([label,text])=>{if(clean(text))out.push({type:'pair',label,text})});
  const os=state.l1.optionalSpeech,a1=p.appeals[os.appeal];
  if(a1){
    out.push({type:'subhead',text:`Finished perspective speech - ${a1.name} ${a1.acronym}`});
    out.push({type:'pair',label:'Complete Lesson 1 speech draft',text:os.final||'Not recorded'});
    out.push({type:'pair',label:'My own-sentence speech review',text:speechReviewSummary(os,'l1')});
    out.push({type:'pair',label:'Speech writing stage time',text:speechPaceSummary(state,'l1')});
  }
  addGuideNotes(out,state,'l1','Lesson 1 guide scratchpad notes');
  out.push({type:'heading',text:'LESSON 2 - APPLY: MODEL UN ACTION LAB'});
  if(state.l2.issueQuiz?.submitted){
    const lesson2Questions=worksheetModel().l2IssueQuiz||[],videoIds=lesson2Questions.filter(q=>q.section==='Video follow-along').map(q=>q.id),councilIds=lesson2Questions.filter(q=>q.section==='Security Council reading').map(q=>q.id),quizChecks=state.l2.issueQuiz.checks||{};
    const videoScore=videoIds.filter(id=>quizChecks[id]?.ok).length,councilScore=councilIds.filter(id=>quizChecks[id]?.ok).length;
    out.push({type:'pair',label:'First-attempt video multiple-choice grade',text:`${videoScore} / ${videoIds.length||8}`});
    out.push({type:'pair',label:'First-attempt Security Council learning grade',text:`${councilScore} / ${councilIds.length||6}`});
    const corrected=(state.l2.issueQuiz.wrongIds||[]).filter(id=>state.l2.issueQuiz.correctionChecks?.[id]?.ok);
    if(corrected.length)out.push({type:'pair',label:'Lesson 2 corrections completed',text:`${corrected.length} missed question${corrected.length===1?'':'s'} corrected after the separate first-attempt grades.`});
  }
  out.push({type:'pair',label:'Lesson 2 speech question',text:"What should the UNSC do about Iran's attacks on the Gulf states?"});
  out.push({type:'pair',label:'Delegation',text:co?.name||'Not selected'});
  const cn=state.l2.countryNotes;
  [['Country main position',cn.bottomLine],['What the country wants to protect or achieve',cn.priorities],['Useful evidence from the country statement',cn.usefulEvidence],['Security Council action the country would support',cn.councilAction],['Action or outcome the country wants to avoid',cn.disagreement]].forEach(([label,text])=>out.push({type:'pair',label,text:text||'Not recorded'}));
  out.push({type:'subhead',text:`Final speech draft - ${speechLabel(state.l2.speeches[0],m)}`});out.push({type:'speech',text:state.l2.speeches[0].final||'Not recorded',label:'Final country speech'});
  out.push({type:'pair',label:'My own-sentence country speech review',text:speechReviewSummary(state.l2.speeches[0],'l2')});
  out.push({type:'pair',label:'Country speech writing stage time',text:speechPaceSummary(state,'l2')});
  addGuideNotes(out,state,'l2','Lesson 2 guide scratchpad notes');
  out.push({type:'heading',text:'LESSON 3 - PRESENT & LISTEN'});
  out.push({type:'pair',label:'Presentation assessment',text:'Teacher marked separately'});
  out.push({type:'pair',label:'Presentation completed',text:state.l3.presented?'Yes':'Not recorded'});
  const listening=(state.l3.listening||[]).filter(x=>x?.saved);
  listening.forEach((x,i)=>{const c=m.countries?.[x.country];out.push({type:'subhead',text:`Follow-along worksheet ${i+1}`});out.push({type:'pair',label:'Name of person speaking',text:x.speaker||'Not recorded'});out.push({type:'pair',label:'Country they represent',text:c?.name||x.country||'Not recorded'});out.push({type:'pair',label:'Main appeal identified',text:(x.appeal||'Not recorded').toUpperCase()});out.push({type:'pair',label:'Main position',text:x.mainPosition||'Not recorded'});out.push({type:'pair',label:'What they want to protect or achieve',text:x.priority||'Not recorded'});out.push({type:'pair',label:'Problem, risk or benefit they want noticed',text:x.risk||'Not recorded'});out.push({type:'pair',label:'Security Council action they want',text:x.action||'Not recorded'});});
  addL3Pairs(out,state,m);addGuideNotes(out,state,'l3','Lesson 3 guide scratchpad notes');
  return out;
}
function fillPrint(el,state,p,m){
  const report=items(state,p,m);const co=country(state,m);
  el.innerHTML=`<header class="print-cover"><h1>FROM PERSUASION TO ACTION</h1><p>${isYear3(state)?'DIFFERENTIATED NEW ZEALAND YEAR 3 VERSION - SOPHIA':'Persuasion - Perspective - Diplomacy - Presentation'}</p><p><strong>Student:</strong> ${esc(state.student.name)} &nbsp; <strong>Class / teacher:</strong> ${esc(state.student.classInfo||'')} &nbsp; <strong>Date:</strong> ${esc(dateDisplay(state.student.date))}</p>${co?`<p><strong>Delegation:</strong> ${esc(co.name)}</p>`:''}</header>`+report.filter(x=>x.type!=='cover').map(x=>{
    if(x.type==='heading')return `<h2>${esc(x.text)}</h2>`;
    if(x.type==='subhead')return `<h3>${esc(x.text)}</h3>`;
    if(x.type==='para')return `<p class="print-text">${esc(x.text).replaceAll('\n','<br>')}</p>`;
    if(x.type==='speech')return `<section class="print-full-speech"><h3>MY COUNTRY SPEECH · PRINT COPY</h3><div class="print-full-speech-body">${esc(x.text)}</div></section>`;
    return `<section class="print-pair"><h4>${esc(x.label)}</h4><p>${esc(x.text).replaceAll('\n','<br>')}</p></section>`;
  }).join('');
}
function concat(chunks){const size=chunks.reduce((t,a)=>t+a.length,0),out=new Uint8Array(size);let pos=0;for(const part of chunks){out.set(part,pos);pos+=part.length}return out}
function jpegFromCanvas(canvas){const data=atob(canvas.toDataURL('image/jpeg',.92).split(',')[1]);const out=new Uint8Array(data.length);for(let i=0;i<data.length;i++)out[i]=data.charCodeAt(i);return {data:out,width:canvas.width,height:canvas.height}}
function createPDF(pages){const enc=new TextEncoder(),objects=[];objects[1]=enc.encode('<< /Type /Catalog /Pages 2 0 R >>');objects[2]=enc.encode(`<< /Type /Pages /Kids [${pages.map((_,i)=>`${5+i*3} 0 R`).join(' ')}] /Count ${pages.length} >>`);pages.forEach((p,i)=>{const imageId=3+i*3,contentId=4+i*3,pageId=5+i*3;objects[imageId]=concat([enc.encode(`<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.data.length} >>\nstream\n`),p.data,enc.encode('\nendstream')]);const cm=enc.encode('q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n');objects[contentId]=concat([enc.encode(`<< /Length ${cm.length} >>\nstream\n`),cm,enc.encode('endstream')]);objects[pageId]=enc.encode(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`)});const pieces=[new Uint8Array([37,80,68,70,45,49,46,52,10,37,255,255,255,255,10])],offsets=[0];let position=pieces[0].length;for(let i=1;i<objects.length;i++){offsets[i]=position;const chunk=concat([enc.encode(`${i} 0 obj\n`),objects[i],enc.encode('\nendobj\n')]);pieces.push(chunk);position+=chunk.length}const xrefStart=position;pieces.push(enc.encode(`xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`));return new Blob(pieces,{type:'application/pdf'})}

function worksheetModel(){return globalThis.FPTAWorksheetModel||{perspectiveSteps:[],l2IssueQuiz:[],compareQuestions:()=>[],videoQuestionsOrdered:()=>[],sentenceLikeCount:()=>0}}
function answerText(options,value){return options?.[value]||value||'No answer recorded'}
function markText(firstCheck,correctionCheck){if(firstCheck?.ok)return 'AUTO MARK: Correct on first attempt';if(firstCheck&&!firstCheck.ok&&correctionCheck?.ok)return 'AUTO MARK: Incorrect on first attempt - corrected successfully';if(firstCheck&&!firstCheck.ok)return 'AUTO MARK: Incorrect on first attempt';return 'AUTO MARK: Not checked'}
function teacherBlock(label='Teacher mark / feedback'){return {type:'teacher',label}}
function speechReviewEvidence(sp,scope){
 const route=sp?.appeal||'',items=window.FPTASpeechReview?.items?.(scope,route)||[],proofs=sp?.reviewProof||{};
 const original=clean(sp?.originalDraftByAppeal?.[route]||''),now=clean(sp?.final||'');
 const list=items.map(item=>({name:item.title,proof:proofs[`${route}:${item.key}`]}));
 return {original,changed:!!(original&&now&&original.replace(/\s+/g,' ')!==now.replace(/\s+/g,' ')),count:list.filter(x=>x.proof).length,total:list.length,list};
}
function speechReviewSummary(sp,scope){
 const summary=speechReviewEvidence(sp,scope),lines=[`${summary.count} of ${summary.total} own-sentence checks completed.`,summary.changed?'The current speech includes a wording change since the first draft.':'No wording change recorded since the first draft.'];
 for(const item of summary.list){const x=item.proof;
  if(x){lines.push(`${item.name}: ${x.outcome==='revised'?'Revised this part':'Student selected a sentence'} - ${String(x.selectedSentence||'').slice(0,165)}`);}
 }
 lines.push('Selections record what the student identified, not an automated judgement of writing quality.');
 return lines.join('\n');
}
function speechPaceSummary(state,scope){
 const timer=state.timers?.[scope==='l1'?'l1-defence':'l2-speech1'];if(!timer?.speechPacing)return 'Not recorded';
 const p=timer.speechPacing,format=n=>{const s=Math.round(Number(n)||0);return `${Math.floor(s/60)} minutes ${s%60} seconds`;};
 return `Time spent drafting: ${format(p.draftSeconds)}; time spent connecting, reviewing and finalising: ${format(p.finalSeconds)}. Classroom countdown: ${timer.baseMinutes||0} minutes, plus teacher adjustments.`;
}
function responseBlock(question,answer,opts={}){return {type:'response',question,answer:clean(answer)||'No answer recorded',auto:opts.auto||'',note:opts.note||'',teacher:!!opts.teacher,teacherLabel:opts.teacherLabel||'Teacher mark / feedback'}}
function lessonItems(lesson,state,p,m){
 if(isYear3(state)){if(Number(lesson)===3&&state.l3?.learning){const out=[];addL3Worksheet(out,state,m);if(l3Draft(state).text)out.push({type:'speech',text:l3Draft(state).text,label:'Lesson 3 speaking copy'});return out;}return sophiaLessonItems(Number(lesson),state,m);}
 const model=worksheetModel(),out=[],co=country(state,m);
 const addSection=text=>out.push({type:'section',text});
 const addInfo=(label,text)=>out.push({type:'info',label,text:clean(text)||'Not recorded'});
 if(Number(lesson)===1){
  addSection('1. Video follow-along - Ethos, Pathos and Logos');
  const qs=model.videoQuestionsOrdered?.()||[];
  qs.forEach((q,i)=>{const first=state.l1.videoFirstAttempt?.[q.id]||state.l1.videoAnswers?.[q.id]||'',check=state.l1.videoChecks?.[q.id],corr=state.l1.videoCorrections?.[q.id]||'',corrCheck=state.l1.videoCorrectionChecks?.[q.id];let ans=`First answer: ${answerText(q.options,first)}`;if(corr)ans+=`\nCorrection: ${answerText(q.options,corr)}`;out.push(responseBlock(`Question ${i+1}. ${q.question}`,ans,{auto:markText(check,corrCheck),note:`Correct answer: ${answerText(q.options,q.correct)}`}))});
  addSection('2. Compare the perspectives');
  const c=state.l1.comp||{},compQs=model.compareQuestions?.()||[];
  compQs.filter(q=>q.kind!=='written').forEach((q,i)=>{const first=q.kind==='stance'?(c.firstAttempt?.stance?.[q.name]??c.stance?.[q.name]):(c.firstAttempt?.reasons?.[q.name]??c.reasons?.[q.name]);const check=c.checks?.[q.id],corr=c.corrections?.[q.id]||'',corrCheck=c.correctionChecks?.[q.id];let firstText=q.kind==='stance'?(first==='supports'?'Supports the ban':first==='opposes'?'Opposes the ban':'No answer recorded'):answerText(p.comprehension.reasons.options,first);let ans=`First answer: ${firstText}`;if(corr){const corrText=q.kind==='stance'?(corr==='supports'?'Supports the ban':'Opposes the ban'):answerText(p.comprehension.reasons.options,corr);ans+=`\nCorrection: ${corrText}`;}out.push(responseBlock(`${q.label}: ${q.question}`,ans,{auto:markText(check,corrCheck)}))});
  const written=compQs.find(q=>q.kind==='written');
  if(written){const w=c.firstAttempt?.written||c;out.push(responseBlock(written.question,`Supporter: ${w.supporter||c.supporter||'Not recorded'}\nSupporter's main argument: ${w.supporterReason||c.supporterReason||'Not recorded'}\nOpponent: ${w.opponent||c.opponent||'Not recorded'}\nOpponent's main argument: ${w.opponentReason||c.opponentReason||'Not recorded'}`,{teacher:true,teacherLabel:'Teacher mark / feedback for comparison'}))}
  addSection('3. Assigned perspective');
  addInfo('Assigned perspective',state.l1.assigned||'Not recorded');
  (model.perspectiveSteps||[]).forEach((q,i)=>out.push(responseBlock(`${q.label}. ${q.question}`,state.l1.notes?.[q.key],{teacher:true,teacherLabel:`Teacher mark / feedback - Question ${i+1}`})));
  addSection('4. Finished perspective speech');
  addInfo('Speech question','Should we keep the phone ban?');
  const sp=state.l1.optionalSpeech||{},a1=p.appeals?.[sp.appeal];
  addInfo('Persuasive route used',a1?`${a1.name} - ${a1.acronym}`:'Not selected');
  out.push(responseBlock('Finished Lesson 1 speech',sp.final||'',{teacher:true,teacherLabel:'Teacher mark / feedback - finished speech'}));
  addSection('5. Read, find and improve my own speech');
  out.push(responseBlock('Own-sentence review evidence',speechReviewSummary(sp,'l1')));
  out.push(responseBlock('My writing time',speechPaceSummary(state,'l1')));
  const review=speechReviewEvidence(sp,'l1');if(review.original)out.push(responseBlock('My first draft before the review',review.original));
 }
 if(Number(lesson)===2){
  const qz=state.l2.issueQuiz||{},all=model.l2IssueQuiz||[],videoQs=all.filter(q=>q.section==='Video follow-along'),councilQs=all.filter(q=>q.section==='Security Council reading');
  const quizSection=(title,qs,startNumber)=>{addSection(title);const score=qs.filter(q=>qz.checks?.[q.id]?.ok).length;addInfo('First-attempt score',`${score} / ${qs.length}`);qs.forEach((q,i)=>{const first=qz.checks?.[q.id]?.answer||qz.answers?.[q.id]||'',check=qz.checks?.[q.id],corr=qz.corrections?.[q.id]||'',corrCheck=qz.correctionChecks?.[q.id];let ans=`First answer: ${answerText(q.options,first)}`;if(corr)ans+=`\nCorrection: ${answerText(q.options,corr)}`;out.push(responseBlock(`Question ${startNumber+i}. ${q.question}`,ans,{auto:markText(check,corrCheck),note:`Correct answer: ${answerText(q.options,q.answer)}`}))})};
  quizSection('1. Video multiple-choice check - what is happening in the Gulf?',videoQs,1);
  quizSection('2. Security Council learning check - what can the UNSC do?',councilQs,videoQs.length+1);
  addSection('3. Learn your country');
  addInfo('Delegation',co?.name||'Not selected');
  const n=state.l2.countryNotes||{};
  const countryQs=[
   ['What is your country’s main position on this crisis?',n.bottomLine,n.noteQuotes?.bottomLine],
   ['What does your country most want to protect or achieve?',n.priorities,n.noteQuotes?.priorities],
   ['What Security Council action would your country support?',n.councilAction,n.noteQuotes?.councilAction]
  ];
  countryQs.forEach(([q,answer,quotes],i)=>{const qLines=(quotes||[]).map((v,j)=>String(v||'').trim()?`Source quote ${j+1}: ${String(v).trim()}`:'').filter(Boolean).join('\n\n');out.push(responseBlock(`${i+1}. ${q}`,[answer||'Not recorded',qLines].filter(Boolean).join('\n\nSupporting quotation(s) from the country brief:\n'),{teacher:true,teacherLabel:`Teacher mark / feedback - country question ${i+1}`}))});
  if(String(n.disagreement||'').trim())out.push(responseBlock('Additional note: What outcome would your delegation want to avoid?',n.disagreement,{teacher:false}));
  addSection('4. Finished Aristotle’s triad country speech');
  addInfo('Speech question',"What should the UNSC do about Iran's attacks on the Gulf states?");
  const sp=state.l2.speeches?.[0]||{},a2=m.appeals?.[sp.appeal];
  addInfo('Persuasive route used',a2?`${a2.name} - ${a2.acronym}`:'Not selected');
  out.push(teacherBlock('Teacher mark / feedback - finished country speech'));
  out.push({type:'speech',text:sp.final||'No speech draft recorded.',label:'Final country speech'});
  addSection('5. Read, find and improve my own speech');
  out.push(responseBlock('Own-sentence review evidence',speechReviewSummary(sp,'l2')));
  out.push(responseBlock('My writing time',speechPaceSummary(state,'l2')));
  const review=speechReviewEvidence(sp,'l2');if(review.original)out.push(responseBlock('My first draft before the review',review.original));
 }
 if(Number(lesson)===3){
  if(state.l3?.learning){addL3Worksheet(out,state,m);out.push({type:'speech',text:l3Draft(state).text||'Use your prepared paper or digital speech.',label:'Lesson 3 speaking copy'});out.push(teacherBlock('Teacher oral-delivery mark / feedback'));return out;}
  addSection('1. My presentation');
  addInfo('Student',state.student?.name||'Not recorded');
  addInfo('Delegation',co?.name||'Not selected');
  addInfo('Presentation completed',state.l3.presented?'Yes':'Not recorded');
  const draft=state.l2.speeches?.[0]?.final||'';
  out.push({type:'speech',text:draft||'No speech draft recorded.',label:'Speaking copy'});
  out.push(teacherBlock('Teacher presentation mark / feedback'));
  addSection('2. Quick listening reconstructions');
  const listening=(state.l3.listening||[]).filter(x=>x?.saved);
  if(!listening.length)addInfo('Completed follow-along worksheets','None saved');
  for(let i=0;i<listening.length;i++){const x=listening[i]||{},c=m.countries?.[x.country];out.push({type:'subsection',text:`Follow-along worksheet ${i+1}`});out.push(responseBlock('Name of person speaking',x.speaker||'',{teacher:false}));out.push(responseBlock('Country they represent',c?.name||x.country||'',{teacher:false}));out.push(responseBlock('Which appeal did they mainly use?',(x.appeal||'').toUpperCase(),{teacher:false}));out.push(responseBlock('What is their main position?',x.mainPosition||'',{teacher:true,teacherLabel:`Teacher mark / feedback - Worksheet ${i+1}`}));out.push(responseBlock('What do they most want to protect or achieve?',x.priority||'',{teacher:false}));out.push(responseBlock('What problem, risk or benefit do they want the audience to notice?',x.risk||'',{teacher:false}));out.push(responseBlock('What Security Council action do they want?',x.action||'',{teacher:false}));}
 }
 return out;
}
/** Print-friendly full-page speaking copy, shared by the separate download,
 * the Lesson 2 / Lesson 3 worksheets, and the unit portfolio.
 * It is readable without a coloured background and breaks cleanly across pages.
 */
function speechPageImages(state,m,lesson){
 const W=595,H=842,S=2.1,L=55,R=W-55,student=state.student||{},co=m.countries?.[(isYear3(state)?state.sophia?.l2?.country:state.l2?.country)||state.l3?.learning?.country],sp=state.l2?.speeches?.[0]||{},body=String(Number(lesson)===3?(l3Draft(state).text||'No Lesson 3 speech recorded.'):isYear3(state)?(window.SophiaPath.l2Ready(window.SophiaPath.ensure(state))?window.SophiaPath.speech2(state.sophia,m):'Country speech not completed.'):sp.final||'No speech draft recorded.').replace(/\r/g,''),words=body.trim().split(/\s+/).filter(Boolean).length,fs=words>450?12.5:words>300?14:16,leading=fs*1.5,images=[];
 let page=0,canvas=null,ctx=null,y=0;
 const text=(t,x,yy,size=10,weight='400',colour='#1b2c30')=>{ctx.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;ctx.fillStyle=colour;ctx.fillText(String(t||''),x,yy)};
 const finish=()=>{if(!canvas)return;ctx.strokeStyle='#cdd5d7';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(L,783);ctx.lineTo(R,783);ctx.stroke();text(isYear3(state)?'FROM PERSUASION TO ACTION · YEAR 3 SPEECH':'FROM PERSUASION TO ACTION · COUNTRY SPEECH',L,800,8,'700','#546369');text(`Speaking copy · Page ${page}`,R-122,800,8,'400','#546369');images.push(jpegFromCanvas(canvas));canvas.width=0;canvas=null};
 const start=()=>{page++;canvas=document.createElement('canvas');canvas.width=Math.round(W*S);canvas.height=Math.round(H*S);ctx=canvas.getContext('2d',{alpha:false});ctx.scale(S,S);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
  text(isYear3(state)?'YEAR 3 · COUNTRY SPEECH':'COUNTRY SPEECH',L,48,18,'700','#16363d');text('PRINT COPY',R-86,48,8.8,'700','#3e6265');
  ctx.strokeStyle='#849d9e';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(L,61);ctx.lineTo(R,61);ctx.stroke();
  text(`Student: ${student.name||'____________________'}`,L,83,10.5,'700');text(`Country: ${co?.name||'Not selected'}`,L,102,10.5,'700');
  text(`Class: ${student.classInfo||''}`,L,121,9.2,'400','#4b5f61');text(`Date: ${dateDisplay(student.date)}`,R-117,121,9.2,'400','#4b5f61');
  text(page===1?'My completed speech':'Speech continued',L,152,12.5,'700','#243f49');y=181;};
 start();
 const lineWrap=raw=>{ctx.font=`400 ${fs}px Arial, Helvetica, sans-serif`;const out=[];let cur='';for(let word of String(raw).split(/\s+/).filter(Boolean)){let candidate=cur?cur+' '+word:word;if(ctx.measureText(candidate).width<R-L){cur=candidate;continue}if(cur){out.push(cur);cur=''}while(word&&ctx.measureText(word).width>R-L){let segment='';for(const char of word){if(segment&&ctx.measureText(segment+char).width>R-L)break;segment+=char}if(!segment)break;out.push(segment);word=word.slice(segment.length)}cur=word;}if(cur)out.push(cur);return out;};
 for(const paragraph of body.split('\n')){if(!paragraph.trim()){if(y+11>756){finish();start()}else y+=12;continue}
  for(const line of lineWrap(paragraph)){if(y+leading>758){finish();start()}text(line,L,y,fs,'400','#17282c');y+=leading;}
  if(y+6<756)y+=6;
 }
 finish();return images;
}
function generateSpeech(state,m,lesson){return createPDF(speechPageImages(state,m,lesson))}
// A print-first A4 worksheet, independent of the on-screen interface and later listening tasks.
function generateCompletedWork(data){
 const W=595,H=842,S=3,L=48,R=W-L,B=780,pages=[];let canvas,ctx,y=0,page=0,freshY=0;
 const font=(size,weight='400')=>ctx.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;
 const text=(v,x,baseline,size=11,weight='400',colour='#202020')=>{font(size,weight);ctx.fillStyle=colour;ctx.fillText(String(v),x,baseline)};
 const rule=(yy)=>{ctx.strokeStyle='#b8b8b8';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(R,yy);ctx.stroke()};
 function wrap(value,width,size,weight='400'){font(size,weight);const lines=[];for(const para of String(value??'').replace(/\r/g,'').split('\n')){if(!para.trim()){lines.push('');continue}let current='';for(let word of para.trim().split(/\s+/)){let candidate=current?current+' '+word:word;if(ctx.measureText(candidate).width<=width){current=candidate;continue}if(current){lines.push(current);current=''}while(word&&ctx.measureText(word).width>width){let piece='';for(const char of word){if(piece&&ctx.measureText(piece+char).width>width)break;piece+=char}if(!piece)break;lines.push(piece);word=word.slice(piece.length)}current=word}if(current)lines.push(current)}return lines}
 function finish(){if(!canvas)return;rule(801);text('From persuasion to action  |  Lesson 3',L,817,8,'400','#555555');font(8);const number='Page '+page;text(number,R-ctx.measureText(number).width,817,8,'400','#555555');pages.push(jpegFromCanvas(canvas));canvas.width=0;canvas=null}
 function begin(type='worksheet',continued=false){finish();page++;canvas=document.createElement('canvas');canvas.width=W*S;canvas.height=H*S;ctx=canvas.getContext('2d',{alpha:false});ctx.scale(S,S);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);text(type==='speech'?(continued?'Completed draft speech — continued':'Completed draft speech'):'Lesson 3 — Completed work',L,46,19,'700');y=68;
  for(const line of wrap('Student: '+(data.student||'Not recorded')+'   |   Country: '+(data.country||'Not selected'),R-L,10)){text(line,L,y,10);y+=14}
  const detail=[data.classInfo?'Class / teacher: '+data.classInfo:'',data.date?'Date: '+dateDisplay(data.date):'',type==='speech'?'Appeal: '+data.appeal:''].filter(Boolean).join('   |   ');if(detail)for(const line of wrap(detail,R-L,10)){text(line,L,y,10);y+=14}rule(y+1);y+=22;freshY=y;
 }
 function section(title){text(title,L,y,14,'700');y+=23;}
 function continueSection(title){begin();section(title+' (continued)')}
 const qSize=10.8,aSize=11.1,qLead=14.8,aLead=15.4,indent=14;
 function rowHeight(row){return wrap(row.question,R-L,qSize,'700').length*qLead+wrap(row.answer,R-L-indent,aSize).length*aLead+17}
 begin();
 for(const group of data.groups||[]){const rows=group.rows||[];if(!rows.length)continue;const total=23+rows.reduce((sum,row)=>sum+rowHeight(row),0)+13;if(y>freshY&&(y+26+Math.min(rowHeight(rows[0]),100)>B||(total<=B-freshY&&y+total>B)))begin();section(group.title);
  for(const row of rows){const qs=wrap(row.question,R-L,qSize,'700'),as=wrap(row.answer||'Not answered',R-L-indent,aSize);const h=qs.length*qLead+as.length*aLead+17;
   if(y+Math.min(h,B-160)>B&&y>170)continueSection(group.title);
   for(const line of qs){if(y+qLead>B)continueSection(group.title);if(line)text(line,L,y,qSize,'700');y+=qLead}
   y+=4;
   for(const line of as){if(y+aLead>B){continueSection(group.title);text('Answer continued',L,y,9,'700','#555555');y+=16}if(line)text(line,L+indent,y,aSize);y+=aLead}
   y+=13;
  }
  y+=13;
 }
 // Start the complete speech on its own page; long speeches continue instead of being cut off.
 begin('speech');
 const speech=String(data.speech||'No speech recorded.');
 for(const line of wrap(data.question||'',R-L,11,'700')){if(y+15>B)begin('speech',true);text(line,L,y,11,'700');y+=15}y+=18;
 const speechSize=15,lead=23;
 for(const line of wrap(speech,R-L,speechSize)){if(y+lead>B)begin('speech',true);if(line)text(line,L,y,speechSize);y+=line?lead:lead*.6}
 finish();return createPDF(pages)
}
function generateLesson(lesson,state,p,m){
 const report=lessonItems(lesson,state,p,m),W=595,H=842,S=2.1,LEFT=42,RIGHT=W-42,BOTTOM=786,pages=[];let canvas,ctx,y=0,page=0;
 const lessonTitle=isYear3(state)?`LESSON ${lesson} - SOPHIA · DIFFERENTIATED YEAR 3`:{1:'LESSON 1 - NOTICE: THE PERSUASION LAB',2:'LESSON 2 - APPLY: MODEL UN',3:'LESSON 3 - PRESENT & LISTEN'}[Number(lesson)]||`LESSON ${lesson}`;
 const font=(weight,size)=>ctx.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;
 const line=(text,x,y0,size=10,colour='#243940',weight='400')=>{font(weight,size);ctx.fillStyle=colour;ctx.fillText(text,x,y0)};
 const wrap=(text,maxW,size=10,weight='400')=>{font(weight,size);const out=[];for(const para of String(text??'').replace(/\r/g,'').split('\n')){if(!para.trim()){out.push('');continue}let cur='';for(let word of para.split(/\s+/)){let test=cur?cur+' '+word:word;if(ctx.measureText(test).width<=maxW){cur=test;continue}if(cur){out.push(cur);cur=''}while(word&&ctx.measureText(word).width>maxW){let part='';for(const ch of word){if(part&&ctx.measureText(part+ch).width>maxW)break;part+=ch}if(!part)break;out.push(part);word=word.slice(part.length)}cur=word}if(cur)out.push(cur)}return out};
 const blockHeight=(text,width,size=10,lh=14)=>Math.max(lh,wrap(text,width,size).length*lh);
 function footer(){ctx.strokeStyle='#d5dde7';ctx.beginPath();ctx.moveTo(LEFT,805);ctx.lineTo(RIGHT,805);ctx.stroke();line(`FROM PERSUASION TO ACTION - LESSON ${lesson} WORKSHEET`,LEFT,822,7.2,'#5d7085','700');line(`Page ${page}`,RIGHT-32,822,7.2,'#5d7085','700')}
 function newPage(){if(canvas){footer();pages.push(jpegFromCanvas(canvas));canvas.width=0}page++;canvas=document.createElement('canvas');canvas.width=Math.round(W*S);canvas.height=Math.round(H*S);ctx=canvas.getContext('2d',{alpha:false});ctx.scale(S,S);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#315f91';ctx.fillRect(0,0,W,8);line(lessonTitle,LEFT,38,15.5,'#1e3856','700');line(isYear3(state)?'New Zealand Year 3 - child-friendly tasks and short answers':'Student marking worksheet',LEFT,56,9,'#5d7085','700');line(`Student: ${state.student?.name||''}`,LEFT,78,9,'#243940','600');line(`Class / teacher: ${state.student?.classInfo||''}`,LEFT,94,8.6);line(`Date: ${dateDisplay(state.student?.date||'')}`,LEFT,110,8.6);ctx.strokeStyle='#d5dde7';ctx.beginPath();ctx.moveTo(LEFT,122);ctx.lineTo(RIGHT,122);ctx.stroke();y=145}
 function ensure(h){if(y+h>BOTTOM)newPage()}
 function drawWrapped(text,x,width,{size=9.8,lh=14,colour='#263d54',weight='400'}={}){for(const l of wrap(text,width,size,weight)){if(l)line(l,x,y,size,colour,weight);y+=l?lh:lh*.65}}
 function section(text){ensure(48);y+=7;ctx.fillStyle='#e4edf7';ctx.fillRect(LEFT,y-14,RIGHT-LEFT,31);line(text,LEFT+12,y+6,11.7,'#244a70','700');y+=29}
 function subsection(text){ensure(34);y+=5;line(text,LEFT,y,10.8,'#315f91','700');y+=17}
 function info(label,text){const w=RIGHT-LEFT-20,h=blockHeight(text,w,9.5,13)+31;ensure(h+8);line(label,LEFT,y,8.4,'#456b91','700');y+=14;ctx.fillStyle='#f3f7fb';ctx.strokeStyle='#d0dbe8';const top=y-5;ctx.fillRect(LEFT,top,RIGHT-LEFT,Math.max(29,h-19));ctx.strokeRect(LEFT,top,RIGHT-LEFT,Math.max(29,h-19));y+=10;drawWrapped(text,LEFT+10,w,{size:9.5,lh:13});y+=12}
 function teacher(label){ensure(79);line(label,LEFT,y,8.5,'#5a6675','700');y+=11;ctx.strokeStyle='#9aa9b8';ctx.lineWidth=1;ctx.strokeRect(LEFT,y,RIGHT-LEFT,54);for(let j=1;j<=2;j++){ctx.strokeStyle='#e0e5ea';ctx.beginPath();ctx.moveTo(LEFT+10,y+j*18);ctx.lineTo(RIGHT-10,y+j*18);ctx.stroke()}y+=66}
 function response(b){const qW=RIGHT-LEFT,answerW=qW-22,qH=blockHeight(b.question,qW,9.7,13),aH=blockHeight(b.answer,answerW,9.6,13),autoH=b.auto?20:0,noteH=b.note?blockHeight(b.note,answerW,8.2,11)+5:0,teacherH=b.teacher?79:0,total=qH+aH+autoH+noteH+teacherH+48;ensure(Math.min(total,230));line('QUESTION',LEFT,y,7.7,'#6a7a8b','700');y+=12;drawWrapped(b.question,LEFT,qW,{size:9.7,lh:13,colour:'#1f344b',weight:'700'});y+=5;line('STUDENT ANSWER',LEFT,y,7.7,'#6a7a8b','700');y+=10;const answerLines=wrap(b.answer,answerW,9.6);let boxHeight=Math.max(31,answerLines.reduce((h,l)=>h+(l?13:8.5),0)+16);if(y+boxHeight>BOTTOM){newPage();line('STUDENT ANSWER (continued)',LEFT,y,7.7,'#6a7a8b','700');y+=10;boxHeight=Math.max(31,answerLines.reduce((h,l)=>h+(l?13:8.5),0)+16)}ctx.fillStyle='#f7f9fc';ctx.strokeStyle='#c7d3df';ctx.fillRect(LEFT,y,RIGHT-LEFT,boxHeight);ctx.strokeRect(LEFT,y,RIGHT-LEFT,boxHeight);y+=11;drawWrapped(b.answer,LEFT+11,answerW,{size:9.6,lh:13});y+=8;if(b.auto){ensure(22);ctx.fillStyle='#edf6f0';ctx.strokeStyle='#a7cbb2';ctx.fillRect(LEFT,y,RIGHT-LEFT,18);ctx.strokeRect(LEFT,y,RIGHT-LEFT,18);line(b.auto,LEFT+8,y+12,8.4,'#2f6240','700');y+=25}if(b.note){ensure(noteH+4);drawWrapped(b.note,LEFT+4,answerW,{size:8.2,lh:11,colour:'#647487',weight:'400'});y+=5}if(b.teacher)teacher(b.teacherLabel);y+=9}
 newPage();
 for(let i=0;i<report.length;i++){const b=report[i];if(b.type==='speech'){if(canvas){footer();pages.push(jpegFromCanvas(canvas));canvas.width=0;canvas=null;}const speechPages=speechPageImages(state,m,lesson);pages.push(...speechPages);page+=speechPages.length;if(i<report.length-1)newPage();}else if(b.type==='section')section(b.text);else if(b.type==='subsection')subsection(b.text);else if(b.type==='info')info(b.label,b.text);else if(b.type==='teacher')teacher(b.label);else if(b.type==='response')response(b)}
 if(canvas){footer();pages.push(jpegFromCanvas(canvas));canvas.width=0}return createPDF(pages)
}
function generate(state,p,m){
 const report=items(state,p,m),W=595,H=842,S=2.1,M=45,R=W-M,B=790,pages=[];let canvas,ctx,y=0,page=0;
 const font=(weight,size)=>ctx.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;
 const line=(text,x,y0,size=10.4,colour='#243940',weight='400')=>{font(weight,size);ctx.fillStyle=colour;ctx.fillText(text,x,y0)};
 const wrap=(text,maxW,size=10.3,weight='400')=>{font(weight,size);const out=[];for(const para of String(text||'').replace(/\r/g,'').split('\n')){if(!para.trim()){out.push('');continue}let cur='';for(let word of para.split(/\s+/)){let test=cur?cur+' '+word:word;if(ctx.measureText(test).width<=maxW){cur=test;continue}if(cur){out.push(cur);cur=''}while(word&&ctx.measureText(word).width>maxW){let part='';for(const ch of word){if(part&&ctx.measureText(part+ch).width>maxW)break;part+=ch}out.push(part);word=word.slice(part.length)}cur=word}if(cur)out.push(cur)}return out};
 function footer(){ctx.strokeStyle='#d7e0df';ctx.beginPath();ctx.moveTo(M,807);ctx.lineTo(R,807);ctx.stroke();line(isYear3(state)?'FROM PERSUASION TO ACTION - YEAR 3 PORTFOLIO':'FROM PERSUASION TO ACTION - STUDENT PORTFOLIO',M,823,7.4,'#607278','700');line(`Page ${page}`,R-30,823,7.4,'#607278','700')}
 function newPage(){if(canvas){footer();pages.push(jpegFromCanvas(canvas));canvas.width=0}page++;canvas=document.createElement('canvas');canvas.width=Math.round(W*S);canvas.height=Math.round(H*S);ctx=canvas.getContext('2d',{alpha:false});ctx.scale(S,S);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#136d74';ctx.fillRect(0,0,W,7);line('FROM PERSUASION TO ACTION',M,39,17,'#18323d','700');line(isYear3(state)?'DIFFERENTIATED YEAR 3 VERSION - SOPHIA':'Persuasion - Perspective - Diplomacy - Presentation',M,57,8.5,'#5b7075','600');line(`Student: ${state.student.name||''}`,M,77,9,'#243940','600');line(`Class / teacher: ${state.student.classInfo||''}`,M,92,8.7);line(`Date: ${dateDisplay(state.student.date)}`,M,107,8.7);ctx.strokeStyle='#d8e3e1';ctx.beginPath();ctx.moveTo(M,119);ctx.lineTo(R,119);ctx.stroke();y=143}
 function ensure(h){if(y+h>B)newPage()}
 function para(text,{size=10.3,lh=15,indent=0,colour='#243940',weight='400',gap=8}={}){const ls=wrap(text,R-M-indent,size,weight);for(const l of ls){ensure(lh+3);if(l)line(l,M+indent,y,size,colour,weight);y+=l?lh:lh*.65}ensure(gap);y+=gap}
 function heading(text){ensure(55);y+=5;ctx.fillStyle='#dff1ed';ctx.fillRect(M,y-15,5,25);para(text,{size:13.4,lh:18,indent:13,colour:'#18323d',weight:'700',gap:8})}
 function sub(text){ensure(34);para(text,{size:11.3,lh:16,colour:'#136d74',weight:'700',gap:5})}
 function pair(label,text){ensure(55);para(label,{size:8.8,lh:12,colour:'#136d74',weight:'700',gap:2});ctx.fillStyle='#edf5f3';ctx.fillRect(M,y-8,3,14);para(text,{indent:12,size:10.2,lh:15,gap:10})}
 newPage();
 for(let i=0;i<report.length;i++){const b=report[i];if(b.type==='cover')continue;if(b.type==='speech'){if(canvas){footer();pages.push(jpegFromCanvas(canvas));canvas.width=0;canvas=null;}const speechPages=speechPageImages(state,m);pages.push(...speechPages);page+=speechPages.length;if(i<report.length-1)newPage();}else if(b.type==='heading')heading(b.text);else if(b.type==='subhead')sub(b.text);else if(b.type==='para')para(b.text);else pair(b.label,b.text)}
 if(canvas){footer();pages.push(jpegFromCanvas(canvas));canvas.width=0}return createPDF(pages);
}
window.FPTAExport={items,fillPrint,generate,lessonItems,generateLesson,generateSpeech,generateCompletedWork,dateDisplay};
})();
