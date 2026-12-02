/* The regular students' speech review follows the exact drafting prompts they used.
   It checks sentences students identify, rather than automatically grading their writing. */
(() => {
'use strict';

const reviewVersion = 'speech-sections-v2';

function item(key, title, prompt, question, help, example = '', exampleLabel = 'See a sentence starter if you need help') {
 return {key:`${reviewVersion}-${key}`, title, prompt, find:prompt, question, help, example, exampleLabel};
}

function appealSource(scope, appeal) {
 const collection = scope === 'l1' ? window.LAB_CONTENT?.appeals : window.ModelUNContent?.appeals;
 if (!collection) return null;
 const name = Object.keys(collection).find(key => key.toLowerCase() === String(appeal || '').toLowerCase());
 return name ? collection[name] : null;
}

function sectionTitle(part, index) {
 const heading = String(part?.name || part?.instruction || '').split(/\s+-\s+/)[0].trim();
 return `${part?.letter || index + 1} · ${heading || 'Speech part ' + (index + 1)}`;
}

function sectionCheck(part, index) {
 const title = sectionTitle(part, index);
 const goal = String(part?.question || '').replace(/^\s*QUESTION:\s*/i, '').trim();
 const guidance = String(part?.instruction || '').replace(/^\s*[A-Z ]+\s+-\s+/, '').trim();
 const starter = String((part?.starters || [])[0] || 'Use the guiding question from your draft.');
 return item(
  `part-${index + 1}`,
  `Review ${title}`,
  `Choose a sentence from your ${title} section.`,
  goal || 'Does this sentence do what you were asked to write in this section?',
  guidance || 'Return to this section of your draft and use its guiding question.',
  starter
 );
}

function items(scope, appeal) {
 const lesson = scope === 'l1' ? 'l1' : 'l2';
 const source = appealSource(lesson, appeal);
 const sections = (lesson === 'l1' ? source?.sections : source?.parts) || [];
 const sectionChecks = sections.slice(0, 4).map(sectionCheck);
 if (lesson === 'l1') {
  return [
   item('position', 'State your position on the phone ban',
    'Choose the sentence that tells your audience whether your assigned person wants to keep the phone ban.',
    'Is your speaker clearly supporting or opposing keeping the ban?',
    'Make your assigned person’s position clear: should the ban stay or go?',
    'As the person I represent, I believe the phone ban should ...'),
   ...sectionChecks,
   item('reading', 'Use your perspective reading',
    'Choose a sentence that uses a fact, quotation or example from your assigned person’s reading.',
    'Does this detail support the point your speaker is making?',
    'Check the original reading and use an accurate, relevant detail to support your position.',
    'The reading explains that ...'),
   item('speaker', 'Represent your assigned person',
    'Choose a sentence that shows your assigned person’s viewpoint on the phone ban.',
    'Could the person you were assigned realistically express this viewpoint?',
    'Use the perspective shown in the reading rather than switching to your own opinion.',
    'From this person’s point of view, ...'),
   item('connections', 'Check the connections between parts',
    'Choose a sentence that starts a new part of your speech after an earlier part.',
    'When you read both parts aloud, does this sentence connect naturally to the idea before it?',
    'Read the two parts together. Only add or change linking words if the ideas sound disconnected.',
    'For this reason, ...')
  ];
 }
 return [
  item('council-action', 'Name your Security Council action',
   'Choose the sentence that says what your country wants the Security Council to do.',
   'Does your sentence recommend a specific action the Council could take?',
   'Return to your two-sentence Council action paragraph. Name one realistic action.',
   'Our delegation asks the Security Council to ...'),
  item('action-reason', 'Explain why your country supports the action',
   'Choose the sentence that explains why your country recommends that action.',
   'Does your reason explain why your country supports the Council action you proposed?',
   'Use your country’s stated position or priorities to explain your reason.',
   'Our country supports this because ...'),
  ...sectionChecks,
  item('country-source', 'Use your country’s statement',
   'Choose a sentence that uses a relevant detail or quotation from your country’s statement.',
   'Does this information accurately support your country’s argument?',
   'Return to your country statement and use a detail that supports the action or reason you gave.',
   'Our country’s statement explains that ...'),
  item('delegate-voice', 'Speak for your country',
   'Choose a sentence that shows you are representing your country at the Security Council.',
   'Does it reflect your country’s position and sound appropriate for a delegate?',
   'Speak as your country’s representative, using the position in your country statement.',
   'Our delegation believes ...')
 ];
}

function sentences(chunks) {
 const out = [];
 for (const part of chunks) {
  const text = String(part.text || '').trim();
  if (!text) continue;
  const bits = text.split(/(?<=[.!?])\s+(?=["'A-Z0-9(])|\n+/u).map(s => s.trim()).filter(Boolean);
  for (const s of bits) out.push({kind:part.kind, index:part.index, label:part.label, text:s});
 }
 return out;
}
function different(before,after) {return String(before||'').trim().replace(/\s+/g,' ')!==String(after||'').trim().replace(/\s+/g,' ');}
function addedWords(before,after,escape) {
 const seen=new Map();
 for (const w of String(before||'').split(/\s+/).filter(Boolean)) {const k=w.toLocaleLowerCase();seen.set(k,(seen.get(k)||0)+1);}
 return String(after||'').split(/(\s+)/).map(token => {
  if (/^\s+$/.test(token)) return escape(token);
  const k=token.toLocaleLowerCase();
  if (seen.get(k)>0) {seen.set(k,seen.get(k)-1);return escape(token);}
  return `<mark class="speech-review-added">${escape(token)}</mark>`;
 }).join('');
}
window.FPTASpeechReview={items,sentences,different,addedWords};
})();
