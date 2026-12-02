/* Year 3 pathway. Original Year 10 content remains in its original files. */
(() => {
'use strict';
const e = v => String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const value = v => String(v ?? '').trim();
const Y3_MAX_WRONG = 5;
const badAttempts = obj => Math.max(0, Number(obj?.wrongAttempts) || 0);
const remainingTries = obj => Math.max(0, Y3_MAX_WRONG - badAttempts(obj));
// Name-based routing comes from the application, not a pre-saved Sophia profile.
const isSophia = name => window.FPTALearningPath.isYear3Name(name);

// These short, attributed paraphrases are based on each positionSummary in
// js/content-modelun.js. They are NOT presented as quotations from a speech.
const COUNTRY = {
 'united-states': {wants:'people in Gulf countries to be safe',thinks:'The United States says Iran must stop attacks on its neighbours.',why:'It is worried about people and places such as ports.',action:'Ask Iran to stop attacks on nearby countries.',detail:'It also says its own actions were allowed by international law.',other:'It wants strong words about attacks on Gulf countries.'},
 france: {wants:'people to be safe and countries to talk',thinks:'France says Iran should stop attacking nearby countries.',why:'It also thinks talking together can help end the fighting.',action:'Ask Iran to stop attacks and ask countries to talk.',detail:'France wants a lasting agreement, not more fighting.',other:'It thinks both safety and peaceful talks matter.'},
 colombia: {wants:'all countries to be safe and respected',thinks:'Colombia says the fighting needs to stop on all sides.',why:'It worries about attacks by several countries, not just one.',action:'Ask all sides to stop fighting and talk.',detail:'Colombia believes countries must respect each other’s borders.',other:'It wants everyone’s actions to be looked at fairly.'},
 china: {wants:'all sides to stop fighting and talk',thinks:'China says the fighting should stop and countries should talk.',why:'It says people on several sides have been harmed by the conflict.',action:'Ask all sides to stop fighting and begin talks.',detail:'China criticises United States and Israeli actions and does not support attacks on Gulf states.',other:'It wants a plan that considers all sides.'},
 'dr-congo': {wants:'countries to talk and ships to be safe',thinks:'DR Congo supports peaceful talks and less fighting.',why:'It worries about people, ships and wider fighting.',action:'Ask for peaceful talks and safer sea routes.',detail:'It speaks as part of a group of three African Council members.',other:'It wants countries to follow international rules.'},
 'united-kingdom': {wants:'Gulf countries and people to be safe',thinks:'The United Kingdom says Iran must stop attacks on Gulf countries and Jordan.',why:'It worries about people and ships carrying goods.',action:'Ask Iran to stop attacks and help keep ships safe.',detail:'It supports defensive help for countries under threat.',other:'It wants safety and long-term peace.'},
 bahrain: {wants:'people, buildings and ships to be safe',thinks:'Bahrain says attacks on its region must stop.',why:'Bahrain is one of the countries affected by attacks.',action:'Ask for attacks to stop and for people to be kept safe.',detail:'It wants its borders respected and trade routes protected.',other:'It is especially worried about people and important buildings.'},
 russia: {wants:'all sides to stop fighting',thinks:'Russia says the UN should look at actions by all sides.',why:'It says a plan that blames only Iran is not fair.',action:'Ask all sides to stop attacks and return to talks.',detail:'Russia also criticises United States and Israeli actions.',other:'It wants a wider plan for peace.'},
 pakistan: {wants:'Gulf countries and Iran to be safe',thinks:'Pakistan says fighting must stop and talks must begin.',why:'It worries about the safety and rights of countries on more than one side.',action:'Ask everyone to stop fighting and begin talks.',detail:'It condemns attacks on Gulf countries and supports Iran’s right to safety.',other:'It wants a plan that protects both sides.'},
 panama: {wants:'neighbouring countries and ships to be safe',thinks:'Panama says attacks on Gulf countries must stop.',why:'It worries about ships carrying goods through busy seas.',action:'Ask for attacks to stop and trade routes to be safe.',detail:'Panama does not want countries pulled into more fighting.',other:'It wants to keep important sea routes open.'}
};
// Two plausible choices per country, with the answer position alternating.
// Incorrect choices reflect a real distinction in the supplied country positions,
// instead of being obviously silly options about unrelated school activities.
const COUNTRY_THINK_CARDS={
 'united-states':[
  ['A Gulf neighbour says its port is under attack. What would the United States focus on?','Ask Iran to stop attacking nearby countries','Ask every country to stop without naming these attacks'],
  ['Why are ports important in this viewpoint?','People and places near them might be harmed','The Council wants to choose a ship captain'],
  ['What result would best fit this country’s view?','Gulf neighbours can live and work more safely','Countries stop sharing any safety information'],
  ['Which first step fits its concern?','Call for attacks on Gulf neighbours to stop','Focus only on a plan about borders on every side']
 ],
 france:[
  ['If a meeting could help the conflict, what would France support?','Stopping attacks AND holding peaceful talks','Only asking who started the fighting'],
  ['Why does France also want talks?','Talking may help countries make a lasting peace plan','The Council needs to agree on who will speak first'],
  ['Which outcome sounds closest to France’s hope?','People are safer and countries keep working towards agreement','All countries refuse to meet again'],
  ['What should the Council suggest?','Ask for an end to attacks and a way to talk','Look only at sea routes, without asking for talks']
 ],
 colombia:[
  ['Several countries say they were attacked. How would Colombia want the Council to respond?','Look fairly at the actions of all sides','Listen to only one country'],
  ['Why might Colombia ask about more than one side?','It is concerned about attacks by several countries','It only cares about the routes ships take'],
  ['Which result would match its main idea?','Countries stop attacks and respect each other','Only one country must ever follow the rules'],
  ['Which plan sounds most like Colombia?','Ask all sides to stop fighting and talk','Ask only Iran to stop, without looking at any other actions']
 ],
 china:[
  ['A plan asks only one side to stop fighting. What would China most likely say?','The plan should consider actions by several sides','The Council must stop discussing the problem'],
  ['Why does China call for talks on several sides?','People have been harmed on more than one side','It believes only trade is affected by fighting'],
  ['Which goal matches China’s approach?','Stop the fighting and look for a plan together','Continue fighting until everyone agrees'],
  ['Which Council step is closer to China’s view?','Ask all sides to stop and begin talks','Ask only Iran to stop, without a wider peace plan']
 ],
 'dr-congo':[
  ['What would DR Congo say matters in a peace plan?','Talks and safety for ships using sea routes','Only a warning about one country'],
  ['Why might DR Congo be concerned about sea routes?','Fighting could hurt people and ships','It thinks the Council should ignore sea routes'],
  ['Which result fits its country summary?','Safer sea travel and fewer attacks','No countries are allowed to discuss peace'],
  ['Which request is closest to DR Congo’s view?','Work towards talks and safer sea routes','Focus only on one country and ignore ships']
 ],
 'united-kingdom':[
  ['Ships and Gulf neighbours face danger. Where would the UK put its attention?','Stop attacks on neighbours and help keep ships safe','Ask every country to stop using ships even when it could be safe'],
  ['Why would the UK mention ships?','Ships carry goods and people may be harmed','The Council can make decisions only while travelling on a ship'],
  ['Which goal fits the UK’s concerns?','Protect people in Gulf countries and nearby shipping','Give one side full control over all the other nearby countries'],
  ['Which plan fits the UK’s statement?','Ask Iran to stop attacks and protect ship routes','Look at every country’s border first, but leave the safety of ships until much later']
 ],
 bahrain:[
  ['A nearby building has been damaged. What would matter especially to Bahrain?','Keeping its people and places safe','Choosing a different Council meeting room'],
  ['Why does Bahrain speak strongly about attacks?','Countries in its region have been affected','It is worried only about events far away from its region'],
  ['What result would Bahrain be hoping for?','Safe people, buildings and trade routes','More danger near homes and ports'],
  ['Which plan fits Bahrain’s worries?','Ask for attacks to stop and protect nearby people','Talk only about distant countries, not Bahrain’s region']
 ],
 russia:[
  ['One draft blames only Iran. What might Russia ask the Council to change?','Consider the actions of all sides','Stop any discussion of the other countries'],
  ['Why does Russia want a wider discussion?','It believes other countries’ actions also need attention','It believes only shipping routes need attention'],
  ['Which goal sounds like Russia’s position?','Fighting stops across the sides involved','Only one side is ever allowed to be safe'],
  ['Which plan fits Russia’s view?','Ask all sides to stop attacks and talk','Talk only about Iran, without looking at other attacks']
 ],
 pakistan:[
  ['People in Gulf countries and Iran are worried. Whose safety would Pakistan want included?','Both Gulf neighbours and Iran','Only one country, not the other side'],
  ['Why does Pakistan speak about several countries?','It worries about safety and rights on more than one side','It thinks safety is a worry on only one side'],
  ['Which outcome fits Pakistan’s position?','Safety for people on different sides','Safety matters for only one group of people'],
  ['Which Council action fits this view?','Ask everyone to stop attacks and begin talks','Ask only Iran to stop, without any talks']
 ],
 panama:[
  ['Fighting spreads near a busy shipping lane. What would Panama bring up?','Keeping nearby countries and sea routes safe','Finding who controls the trade routes'],
  ['Why would Panama mention ships carrying goods?','Danger near sea routes could affect many people','Sea routes only matter to the country that owns each ship'],
  ['What result fits Panama’s worries?','Safe travel for ships and nearby families','No ships are allowed to carry food again'],
  ['Which Council step matches Panama’s view?','Ask for attacks to stop and safer trade routes','Talk about fighting but ignore ship routes']
 ]
};
function countryQuestions(id,M){
 const c=COUNTRY[id],scenarios=COUNTRY_THINK_CARDS[id];if(!c||!scenarios)return [];
 const ids=['country-thinks','country-why','country-wants','country-action'];
 return scenarios.map(([ask,right,other],i)=>{
  const correct=(Object.keys(COUNTRY).indexOf(id)+i)%2;
  const options=correct?[other,right]:[right,other];
  return {id:ids[i],icon:['🌍','🔎','🧩','🕊️'][i],teach:[c.thinks,c.why,c.other,c.detail][i],ask,options,correct,
   wrong:'Read the country card. Think about which plan matches its main concern.',
   explain:[`This fits the country’s view: ${c.thinks}`,`The country is concerned because ${c.why}`,`Its main hope is for ${c.wants}.`,`The Council action in the reading is: ${c.action}`][i]};
 });
}
const VOCAB = {
 persuasion:'Trying to help someone agree with your idea.',persuade:'To give someone a reason to agree with you.',
 trust:'Believing someone knows what they are talking about.',ethos:'Using trust to help someone agree with you.',
 pathos:'Using feelings to help someone agree with you.',logos:'Using facts or reasons to help someone agree with you.',
 feelings:'Emotions like happy, sad or worried.',fact:'Something we can check to see if it is true.',facts:'Things we can check to see if they are true.',
 opinion:'What somebody thinks or believes.',viewpoint:'What a person thinks about a problem.',perspective:'Another word for a viewpoint.',
 reason:'Why someone thinks an idea is good.',speech:'Words you plan to say to other people.',
 'united nations':'A group of countries that work together on world problems.',un:'A short name for the United Nations.',
 'security council':'A group of 15 countries in the UN that works on keeping peace.',
 country:'A place with its own government, such as New Zealand.',delegate:'A person who speaks for a country.',
 peace:'When people are not fighting.',ceasefire:'When people agree to stop fighting.',
 conflict:'A big disagreement. Sometimes countries fight because of it.',
 diplomacy:'Trying to solve problems by talking.',negotiation:'Talking to find a way everyone can accept.',
 iran:'A country in the Middle East.',gulf:'An area of sea near several countries in the Middle East.',
 resolution:'A decision made by a group, such as the UN Security Council.',
 proposal:'An idea about what should happen next.',
 'sea route':'A path ships use to carry things across the sea.',
 shipping:'Moving goods by ship.',trade:'Buying and selling things between people or countries.',
 sovereignty:'A country being able to make its own decisions.',
 'international law':'Rules countries have agreed to follow.',
 sanctions:'Limits countries can place to put pressure on someone to change what they do.',
 listen:'To pay attention to what someone is saying.'
};
function classroomNotice(which){
 const t=window.FPTAStore?.teacherSettings?.()||{};
 if(which==='home'){
  const classLabel=[value(t.className),t.teacherName?'Teacher: '+value(t.teacherName):''].filter(Boolean).join(' · ');
  if(!classLabel&&!value(t.welcomeMessage))return '';
  return `<div class="sophia-classroom">${classLabel?`<strong>${e(classLabel)}</strong>`:''}${t.welcomeMessage?`<p>${e(t.welcomeMessage)}</p>`:''}</div>`;
 }
 const text=which==='l2'?t.l2VideoNote:t.l3SpeechNote;
 return value(text)?`<div class="sophia-classroom"><strong>A note from your teacher</strong><p>${e(text)}</p></div>`:'';
}
const PERSPECTIVES={
 Stella:{side:'for',think:'Stella likes the phone rule.',why:'She says it helps students get on with school work.',easy:'putting phones away helps students focus on learning',picture:'📘',opinion:'students should put their phones away during lessons',example:'a learner can pay more attention when a phone is put away',request:'Please keep the phone rule so students can focus.',different:'Students should be able to keep their phones out in lessons.'},
 'Erica Stanford':{side:'for',think:'Erica Stanford supports the phone rule.',why:'She says more children are reading, playing and paying attention.',easy:'children have more time to read, play and concentrate',picture:'🌳',opinion:'the school phone rule helps children learn',example:'a child could choose a book or a game at break instead of a screen',request:'Please keep helping children to read, play and learn.',different:'The phone rule makes it harder for children to learn.'},
 Emily:{side:'against',think:'Emily does not like a complete phone ban.',why:'She thinks students need to learn when it is the right time to use phones.',easy:'students need to practise making wise phone choices',picture:'⌚',opinion:'students should learn how to use their phones wisely',example:'a student could learn to put a phone away when it is time to learn',request:'Please teach us how to make good phone choices.',different:'Students should never learn to make their own phone choices.'},
 Kirsty:{side:'against',think:'Kirsty does not like a complete phone ban.',why:'She wants children to be able to contact their families when needed.',easy:'families sometimes need to contact their children',picture:'🏡',opinion:'children should be able to contact family when needed',example:'a child might need a way to tell home about an important change',request:'Please make sure children can reach family when they need help.',different:'Children should never need to contact their families during school.'}
};
const Q = {
 'l1-video':[
  {id:'trust',icon:'🤝',teach:'Trust helps us believe someone knows about a topic. A vet cares for animals and has learned how to help them. Using someone’s knowledge to persuade is called ethos.',ask:'A vet says, “I care for animals every day.” What is the vet using?',options:['Trust','A joke','A guess'],correct:0,wrong:'The vet knows about animals because caring for them is their job.'},
  {id:'feel',icon:'🐶',teach:'Sometimes a message helps us imagine how someone feels. Words like lonely, excited and worried can make us care. Persuading with feelings is called pathos.',ask:'“This lost puppy is lonely.” What is being used?',options:['A rule','Feelings','A number'],correct:1,wrong:'“Lonely” helps us feel sad for the puppy.'},
  {id:'facts',icon:'🔢',teach:'A fact is something we can check. We can count swings in a park or books on a shelf. Using facts and sensible reasons to persuade is called logos.',ask:'“We have three swings at our park.” What is being used?',options:['Feelings','Trust','A fact'],correct:2,wrong:'We can count the swings to check the number.'},
  {id:'example',icon:'⚽',teach:'When we persuade someone, we give them a reason to agree with us. “Playing makes us happy” tells someone about a feeling. We should explain the reason, not just ask.',ask:'“Please give us extra playtime! Playing makes us happy.” Which one?',options:['Feelings','Facts','Trust'],correct:0,wrong:'“Happy” tells us how playing feels.'},
  {id:'practice',icon:'🗣️',teach:'A number is not always a good reason by itself, but a number we can check is a fact. If our class has a reading chart, we can count the books on it.',ask:'“Our class read ten books this week.” Which one?',options:['Trust','A fact','Feelings'],correct:1,wrong:'Ten books can be counted, so this is a fact.'},
  {id:'opinion',icon:'💡',teach:'An opinion tells us what a person thinks. A fact tells us something that can be checked. “Blue is the best colour” is a feeling or opinion, not a fact everyone must agree with.',ask:'Which sentence is an opinion?',options:['There are four classroom tables.','The library opens at nine.','Blue is the nicest colour.'],correct:2,wrong:'An opinion is what someone likes or believes, not something we can count.'},
  {id:'stronger',icon:'🌱',teach:'A strong persuasive idea includes a reason. Asking kindly is a good start, but a reason helps the listener understand why an idea matters.',ask:'Which request gives the clearest reason?',options:['Please plant a tree because it gives birds a home.','Plant a tree now!','Trees are things.'],correct:0,wrong:'The best answer tells us why planting a tree would help.'},
  {id:'mixed',icon:'🧩',teach:'We can use more than one way to persuade. For example, we might explain that an animal is lonely, then give a fact about how many animals need homes. One idea is a feeling and the other is a fact.',ask:'“Three puppies need a home.” What can we check?',options:['How happy they feel','The number of puppies','Whether puppies are cute'],correct:1,wrong:'We could count the puppies to check whether there are three.'}
 ],
 'l1-reading':[
  {id:'Stella',icon:'📘',teach:'Stella is a high-school student who likes the rule about putting phones away at school. She explains that when a phone is not nearby, it is easier for students to pay attention and finish their school work. She wants classrooms to be calm places for learning. This is Stella’s opinion and the reason she gives for it.',ask:'Does Stella like the rule?',options:['Yes, she likes it.','No, she does not.'],correct:0,wrong:'Stella says the rule helps with school work.'},
  {id:'Erica Stanford',icon:'🌳',teach:'In the original reading, Erica Stanford is the New Zealand Education Minister. She supports the school phone rule because she believes it gives children more chances to read, play and concentrate. She wants students to enjoy learning and spending time together. Not everyone agrees with her, but this is why she supports the rule.',ask:'What does she think the rule helps students do?',options:['Spend more time on phones','Focus on learning','Miss school'],correct:1,wrong:'She says phones can distract people from their learning.'},
  {id:'Emily',icon:'⌚',teach:'Emily is a high-school student who does not like a complete ban on phones. She agrees that students sometimes need to put phones away, especially when learning. However, she also thinks young people should practise deciding when it is a good time to use a phone. She wants schools to help students learn how to use phones responsibly.',ask:'What does Emily want students to learn?',options:['To always use phones','To skip class','To use phones wisely'],correct:2,wrong:'Emily thinks children need practice choosing when not to use a phone.'},
  {id:'Kirsty',icon:'🏠',teach:'Kirsty is a mum who worries about families getting in touch with children during the school day. She thinks students should be able to contact home when there is an important reason. She does not say children should use phones all lesson. Her concern is that a complete ban might make family messages harder.',ask:'Why does Kirsty disagree with the rule?',options:['Families might need to send a message.','She wants more homework.','She dislikes teachers.'],correct:0,wrong:'Kirsty worries about children needing to contact their families.'}
 ],
 'l1-compare':[
  {id:'sides',icon:'🔄',teach:'People can think differently about the same problem. Stella wants phones put away for learning. Emily wants students to practise choosing when to use them. Both are talking about school phones, but they have different ideas.',ask:'Stella likes the phone rule. Emily does not. What does this show?',options:['They think the same thing.','They have different opinions.'],correct:1,wrong:'One person likes the rule and the other does not.'},
  {id:'support',icon:'📚',teach:'Stella thinks putting phones away can make school work easier. We should look for what a person says and then find the reason, instead of just guessing.',ask:'Who supports the phone rule?',options:['Stella','Emily','Kirsty'],correct:0,wrong:'Stella says it helps her get school work done.'},
  {id:'oppose',icon:'📱',teach:'Emily worries that a complete phone ban takes away the chance to practise good phone choices. Learning to put a phone away without being told is a skill too.',ask:'What is Emily worried about?',options:['Not having enough books','Too much playtime','Not learning to manage phone use'],correct:2,wrong:'Emily wants students to learn when to put their phones away.'},
  {id:'respect',icon:'💬',teach:'You can disagree without being unkind. A good listener lets the other person finish and thinks about their reason. Listening does not mean you must agree.',ask:'A friend disagrees with you. What is a kind thing to do?',options:['Shout over them.','Listen to their reason.','Walk away every time.'],correct:1,wrong:'You can listen even when you think differently.'},
  {id:'which',icon:'🧠',teach:'The same opinion can have more than one reason. Erica Stanford wants more reading, playing and concentrating. Kirsty is more worried about family messages. Look for whose reason matches each person.',ask:'Who is most worried about contacting family?',options:['Kirsty','Stella','Erica Stanford'],correct:0,wrong:'Kirsty talks about children needing to reach their families.'},
  {id:'both',icon:'🤝',teach:'Stella and Emily do not agree on the best phone rule, but both want students to learn good habits at school. Sometimes people want the same good result and disagree about how to get there.',ask:'What do Stella and Emily both care about?',options:['Never learning anything','Getting a new phone','Helping students at school'],correct:2,wrong:'Both viewpoints are about what helps young people at school.'},
  {id:'challenge',icon:'🔍',teach:'When comparing views, ask “What does this person want?” and “Why?” Kirsty wants family contact when needed. Stella wants fewer distractions during learning. A fair answer should show both ideas.',ask:'Which sentence compares their views fairly?',options:['Both people hate phones.','Stella wants focus; Kirsty wants family contact.','Kirsty wants no school work.'],correct:1,wrong:'Look for a sentence that includes each person’s real reason.'}
 ],
 'l2-issue':[
  {id:'un',icon:'🌍',teach:'The United Nations, or UN, is a group of countries. Representatives meet and talk about big problems that affect people. They may disagree, but they can still look for ways to work together.',ask:'What is the United Nations?',options:['A single country making its own rules','Countries working together','One town making decisions'],correct:1,wrong:'The UN brings many countries together.'},
  {id:'problem',icon:'🕊️',teach:'In March 2026 there was fighting involving Iran and other countries in the Middle East. People, buildings, ports and ships were at risk. Countries disagreed about who was responsible, so they discussed what to do.',ask:'Why are countries worried?',options:['People and ships might be hurt.','The countries have different ideas about the rules.','The ships might use a longer sea route.'],correct:0,wrong:'The problem is about safety during fighting.'},
  {id:'different',icon:'💭',teach:'Different countries may hear the same news but think different actions are most important. Some focus on keeping Gulf neighbours safe. Others want fighting to stop on all sides. They can still listen respectfully.',ask:'Do all countries agree about the problem?',options:['Yes, always.','Yes, because they are friends.','No, they can disagree.'],correct:2,wrong:'Countries may see the same problem differently.'},
  {id:'council',icon:'🪑',teach:'The UN Security Council has 15 countries that meet about peace and security. Their job is to consider problems that could harm people in several countries. They discuss plans and may make decisions together.',ask:'What is the Security Council trying to help with?',options:['Keeping peace','Picking school lunches','Buying toys'],correct:0,wrong:'The Council works on peace and safety between countries.'},
  {id:'action',icon:'🤝',teach:'The Security Council can ask countries to stop fighting and hold talks. Countries might not agree straight away, so talking is a way to search for a plan. A plan should try to keep people safe.',ask:'Which action could the Security Council take?',options:['Choose a new king','Ask countries to hold peace talks','Close every school in the world'],correct:1,wrong:'Helping countries talk is one real way the Council can respond.'},
  {id:'limits',icon:'⚖️',teach:'Even the Council must follow rules. It cannot simply take over a country or become that country’s government. Countries need to make decisions using agreed international rules.',ask:'What can the Security Council NOT simply do?',options:['Ask countries to talk','Ask for an investigation','Become a country’s government'],correct:2,wrong:'The UN Council does not get to run another country.'},
  {id:'investigate',icon:'🔎',teach:'When countries disagree about what happened, the Security Council can call for an investigation. This means trying to find reliable information, instead of making a guess. An investigation cannot change what happened, but it can help people understand it.',ask:'Why might the Council ask for an investigation?',options:['To find out what happened','To choose a new school uniform','To hold a sports day'],correct:0,wrong:'An investigation helps people learn what actually happened.'},
  {id:'shipping',icon:'🚢',teach:'Ships carry food and other things between countries. Fighting near sea routes can make travel and trade dangerous. Some countries care strongly about keeping those routes safe.',ask:'Why might safe sea routes matter?',options:['Because ships are always empty','Because ships carry important things','Because ships never travel far'],correct:1,wrong:'Ships use sea routes to move goods between places.'},
  {id:'goodplan',icon:'🧩',teach:'A helpful idea for the Security Council should match the problem. Asking countries to stop fighting, to talk and to protect people are possible responses. A school rule for one classroom would not solve a problem between countries.',ask:'Which plan best matches the UN’s job?',options:['Pick the best school shoes','Build a new playground','Ask countries to work towards peace'],correct:2,wrong:'The Council focuses on peace and safety between countries.'}
 ],
 'l3-practice':[
  {id:'france-thinks',icon:'🕊️',teach:'This is a classroom practice speech based on the supplied summary of France, not a real quotation. France wants safety and peaceful talks. The speaker asks countries to stop attacks and talk about a peaceful plan.',ask:'In the practice speech, what does France want?',options:['People to be safe and countries to talk','Ships to stop carrying food','More fighting between countries'],correct:0,wrong:'Read the practice speech and look for what France wants.'},
  {id:'france-asks',icon:'💬',teach:'The practice speaker says: “Please stop the attacks and talk together.” This is a request for a peaceful action. It is not a promise that every country will agree.',ask:'What does the speaker ask the Council to do?',options:['Choose classroom rules','Ask for talks and fewer attacks','Give one country every decision'],correct:1,wrong:'The speaker asks countries to stop attacks and meet for talks.'},
  {id:'panama-wants',icon:'🚢',teach:'This is a classroom practice speech based on the supplied summary of Panama, not a quotation. Panama worries about attacks on Gulf countries and about ships moving safely through busy seas.',ask:'What is Panama worried about?',options:['A question about one classroom','The price of a bicycle','Safety near sea routes'],correct:2,wrong:'Panama says ships and nearby countries need to be safe.'},
  {id:'compare',icon:'🔄',teach:'France and Panama both want people to be safe. France especially mentions peaceful talks. Panama especially mentions ships and sea routes. You can compare them without saying one is bad.',ask:'What do both practice speakers care about?',options:['Keeping people safe','Choosing a school mascot','Stopping all ships forever'],correct:0,wrong:'Both want people to be safe, even though they give different reasons.'}
 ]
};
// THINK-FIRST QUESTIONS (Year 3). Readings provide evidence, not a labelled answer.
// These new situations ask Sophia to apply, compare and infer before checking.
const THINK_FIRST_QUESTIONS={
 'l1-video':{
  trust:{ask:'A kitten is unwell. Whose advice should you trust most?',options:['A singer who likes music','A vet who helps animals','A child making a guess'],correct:1},
  feel:{ask:'Which message tries to make us CARE about an animal?',options:['Our gate is made of wood.','The puppy misses its family.','There are six kennels at the animal shelter.'],correct:1},
  facts:{ask:'Which sentence could you check by COUNTING?',options:['The playground is exciting.','The slide looks lovely.','Our park has four swings.'],correct:2},
  example:{ask:'A child says, “Can we play longer? Playing makes us smile.” What kind of persuasion is this?',options:['A message about feelings','A claim from someone trusted','A reason supported by counting'],correct:0},
  practice:{ask:'Someone claims, “Our class read twelve books.” How could you find out?',options:['Count the books on the chart.','Ask which colour the class likes best.','Make up a bigger number.'],correct:0},
  opinion:{ask:'Which sentence is an OPINION rather than something to count or check?',options:['The library has two doors.','Rain is the best weather.','Our class has ten chairs.'],correct:1},
  stronger:{ask:'Which reason would best help convince someone to tidy the floor?',options:['Clear floors help us walk safely.','The floor looks a light shade of grey.','Tidy is a short word.'],correct:0},
  mixed:{ask:'“Two kittens are lonely.” Which part could you check?',options:['How lonely they feel','Whether everybody agrees that kittens are cute','How many kittens there are'],correct:2}
 },
 'l1-reading':{
  Stella:{ask:'The teacher asks everyone to put phones away before maths. How might Stella feel?',options:['Glad, because it could help people focus','Upset, because she wants phones out'],correct:0},
  'Erica Stanford':{ask:'A class chooses books and games during break instead of screens. What would Erica Stanford probably say?',options:['This stops children learning.','This could be good for students.','Break time is not important.'],correct:1},
  Emily:{ask:'A school teaches children WHEN to put a phone away. Would Emily probably support this?',options:['Yes, it teaches wise choices.','No, she wants phones on all day.'],correct:0},
  Kirsty:{ask:'A child needs to tell home about a changed pick-up time. Which school rule would Kirsty prefer?',options:['A rule with no way to call home','A way to contact family if needed'],correct:1}
 },
 'l1-compare':{
  sides:{ask:'Two friends disagree about a class rule but both want to learn. What could be true?',options:['Only one friend can care about learning if they suggest different school rules.','They can want the same goal but suggest different rules.'],correct:1},
  support:{ask:'A teacher wants fewer screen distractions during writing time. Whose idea is closest?',options:['Stella','Emily','Kirsty'],correct:0},
  oppose:{ask:'A student wants to learn when to put a phone away without reminders. Whose thinking is this most like?',options:['Stella','Kirsty','Emily'],correct:2},
  respect:{ask:'A friend gives a reason you do not agree with. What should you do FIRST?',options:['Interrupt with your idea.','Let them finish and listen.','Tell them their idea sounds silly before they explain it.'],correct:1},
  which:{ask:'A family has an important change of plans. Who would think contacting home matters most?',options:['Kirsty','Stella','Erica Stanford'],correct:0},
  both:{ask:'Stella wants fewer distractions. Emily wants wise phone choices. What might they both hope for?',options:['Students learn good habits.','Phones are never discussed.','Every lesson can be cancelled without any good reason.'],correct:0},
  challenge:{ask:'Which reply shows that you have understood BOTH people?',options:['Only Kirsty has a reason.','Stella thinks about focus; Kirsty thinks about family contact.','Both want every learner to use a phone all day during every lesson.'],correct:1}
 },
 'l2-issue':{
  un:{ask:'Two countries cannot agree about a problem. Where could their leaders meet to talk together?',options:['One school’s classroom','The United Nations','One country’s own government'],correct:1},
  problem:{ask:'A ship is going near fighting. What is the BIGGEST safety worry?',options:['It might be unsafe for people and cargo.','Ships might be asked to take another route.','The fighting might make travel slower.'],correct:0},
  different:{ask:'One country wants talks right away; another wants an investigation first. What does this tell us?',options:['Countries always make the same choice.','The UN tells every country what it must think about the problem.','Countries can suggest different solutions.'],correct:2},
  council:{ask:'A conflict could put families in several countries at risk. Which UN group would discuss peace and safety?',options:['The Security Council','A school sports team','The weather office'],correct:0},
  action:{ask:'Two countries are arguing and people are frightened. Which plan sounds like something the Council could suggest?',options:['Stop all school lessons in New Zealand while leaders meet.','Invite the countries to peace talks.','Choose a new royal family.'],correct:1},
  limits:{ask:'Which idea would go BEYOND what the Security Council can simply do?',options:['Ask leaders to talk','Ask people to collect information from different places','Take over and run a country'],correct:2},
  investigate:{ask:'Countries give different stories about what happened. What should happen BEFORE people decide who is right?',options:['Collect trustworthy information','Choose the best national flag design for the meeting','Have a race'],correct:0},
  shipping:{ask:'A ship carries food to families. What could happen if a sea route is unsafe?',options:['Food may not arrive safely.','Ships will stop needing fuel.','Goods can travel through danger without risk.'],correct:0},
  goodplan:{ask:'Which plan is about helping people in a conflict between countries?',options:['Build new desks for every classroom in a country','Pick a playground game','Help families stay safe while leaders talk'],correct:2}
 },
 'l3-practice':{
  'france-thinks':{ask:'If the Council offered two plans, which one would France most likely support?',options:['Make people safe and bring countries together to talk','Stop countries from speaking to one another','Let the attacks go on'],correct:0},
  'france-asks':{ask:'The France speaker has finished describing the danger. What kind of request would fit the end of their speech?',options:['Change a school timetable','Help stop attacks and begin talks','Let one country make every rule'],correct:1},
  'panama-wants':{ask:'A ship is carrying food through a dangerous sea route. Which practice speaker would pay special attention to this?',options:['A speaker about school uniforms','Neither of these countries','The speaker for Panama'],correct:2},
  compare:{ask:'France talks about peaceful meetings. Panama talks about safe sea routes. What larger hope connects them?',options:['Less danger for people','Winning a school prize','Closing every port forever'],correct:0}
 }
};
// Explanations appear only AFTER a correct check or the fifth incorrect check.
// They say why the choice fits the supplied reading, not merely "well done".
const Y3_QUESTION_EXPLANATIONS={
 'l1-video':{
  trust:'A vet looks after animals as their job. We trust their knowledge more than a guess about animal care.',
  feel:'The puppy missing its family makes us imagine a sad feeling. That is persuasion using feelings (pathos).',
  facts:'You can count the swings in the park. A number that you can check is a fact (logos).',
  example:'The child says playing makes us smile. The message appeals to how people feel (pathos).',
  practice:'The books can be counted on a reading chart. Counting helps us check a fact.',
  opinion:'People like different weather. Saying that rain is the best is a personal opinion, not a fact everybody must agree with.',
  stronger:'A clear floor makes it safer to walk. This is a reason that connects a tidy floor to helping people.',
  mixed:'You can count two kittens. You cannot count exactly how lonely they feel in the same way.'
 },
 'l1-reading':{
  Stella:'Stella thinks phones can distract students. Putting them away before maths could help people focus.',
  'Erica Stanford':'Erica Stanford supports the rule because it can leave more time to read, play and concentrate.',
  Emily:'Emily wants children to practise making wise decisions about phones. Learning when to put one away fits that idea.',
  Kirsty:'Kirsty is worried about family messages. She would want a way for a child to contact home when necessary.'
 },
 'l1-compare':{
  sides:'Two people can care about learning but suggest different ways to help. That is how opinions can differ.',
  support:'Stella supports putting phones away so children have fewer distractions while learning.',
  oppose:'Emily wants young people to learn to manage phone use and decide when to put phones away.',
  respect:'Listening without interrupting shows respect. You can still disagree after you hear the reason.',
  which:'Kirsty especially worries that children might need to contact their families during school.',
  both:'Stella and Emily have different phone-rule ideas, but both want young people to learn good habits.',
  challenge:'A fair comparison includes both reasons: Stella talks about focus and Kirsty talks about contacting family.'
 },
 'l2-issue':{
  un:'The United Nations gives countries a place to meet, listen and discuss problems between countries.',
  problem:'Fighting could hurt people or cargo near the ship. Safety matters more than how quickly the ship arrives.',
  different:'Countries may disagree about the best next step. Some want talks; others want facts collected first.',
  council:'The UN Security Council discusses threats to peace and safety between countries.',
  action:'Peace talks let countries discuss a problem and try to find a safer way forward.',
  limits:'The Security Council can discuss safety, but it cannot simply become the government of another country.',
  investigate:'When stories are different, collecting reliable information helps people make a fair decision.',
  shipping:'Danger on a sea route can stop food and other goods reaching families safely.',
  goodplan:'Helping families stay safe and encouraging leaders to talk are ways to respond to a conflict.'
 },
 'l3-practice':{
  'france-thinks':'In the practice speech, France asks for an end to attacks and peaceful talks so people are safer.',
  'france-asks':'France suggests two helpful steps: stop attacks and begin discussions together.',
  'panama-wants':'The practice speaker for Panama talks about keeping ships and busy sea routes safe.',
  compare:'Both speakers want less danger for people. France focuses on talks; Panama also focuses on safe sea travel.'
 }
};
for(const [route,items] of Object.entries(THINK_FIRST_QUESTIONS)){
 for(const question of Q[route]||[]){if(items[question.id])Object.assign(question,items[question.id],{
  wrong:'Look for a clue in the reading. Does your choice fit the whole idea?',
  explain:Y3_QUESTION_EXPLANATIONS[route]?.[question.id]||'Read the source once more to see why this option matches.'
 });}
}

const ROUTES={
 'l1-intro':{lesson:1,number:0,title:'How we persuade',next:'l1-video'},
 'l1-video':{lesson:1,number:1,title:'Trust, feelings and facts',next:'l1-reading'},
 'l1-reading':{lesson:1,number:2,title:'Four people, four views',next:'l1-compare'},
 'l1-compare':{lesson:1,number:3,title:'Different opinions',next:'l1-perspective'},
 'l1-perspective':{lesson:1,number:4,title:'Choose a viewpoint',next:'l1-defence'},
 'l1-defence':{lesson:1,number:5,title:'Build a little speech',next:'l1-complete'},
 'l1-complete':{lesson:1,number:0,title:'Lesson 1 finished',next:'l2-intro'},
 'l2-intro':{lesson:2,number:0,title:'Countries working together',next:'l2-issue'},
 'l2-issue':{lesson:2,number:1,title:'What is the UN?',next:'l2-country'},
 'l2-country':{lesson:2,number:3,title:'Choose your country',next:'l2-analysis'},
 'l2-analysis':{lesson:2,number:4,title:'What does your country think?',next:'l2-speech1'},
 'l2-speech1':{lesson:2,number:5,title:'Build your country speech',next:'l2-flow'},
 'l2-flow':{lesson:2,number:5,title:'Practise your speech',next:'l2-review'},
 'l2-review':{lesson:2,number:5,title:'Check your speech',next:'l2-complete'},
 'l2-complete':{lesson:2,number:0,title:'Lesson 2 finished',next:'l3-intro'},
 'l3-intro':{lesson:3,number:0,title:'Speak and listen',next:'l3-triad'},
 'l3-triad':{lesson:3,number:1,title:'Recognise persuasion',next:'l3-un'},'l3-un':{lesson:3,number:2,title:'UN video quiz',next:'l3-country'},'l3-country':{lesson:3,number:3,title:'Country statement',next:'l3-present'},'l3-present':{lesson:3,number:4,title:'Present and listen',next:'l3-complete'},
 'l3-practice':{lesson:3,number:1,title:'Practice listening to a speech',next:'l3-intro'},
 'l3-complete':{lesson:3,number:0,title:'Lesson 3 finished',next:'portfolio'},
 portfolio:{lesson:3,number:0,title:'My learning work',next:'home'}
};
const STAGES={
 l1:['l1-video','l1-reading','l1-compare','l1-perspective','l1-defence'],
 l2:['l2-issue','l2-country','l2-analysis','l2-speech1'],
 l3:['l3-intro']
};
const YEAR3_PERSON_REASON_LABELS={
 Stella:'Phones being out of sight could make it easier to finish work.',
 'Erica Stanford':'Children may spend more time reading and playing together.',
 Emily:'Students could practise deciding when to put phones away.',
 Kirsty:'A family could contact a child when plans suddenly change.'
};

const Y3_L1_SLOTS=[['greet','1 · Welcome everyone','Start politely and say who you speak for.'],['view','2 · Share your view','Tell everyone what your person thinks.'],['reason','3 · Give a reason','Choose a reason from the reading.'],['example','4 · Add an example','Explain the idea with a simple example.'],['request','5 · Make a request','Ask people kindly to do something.'],['close','6 · Finish politely','End with respectful words.']];
const Y3_L2_SLOTS=[['greet','1 · Welcome delegates','Tell the Council which country you represent.'],['view','2 · What matters to your country?','Say what your country wants.'],['reason','3 · Explain why','Use the country reading for your reason.'],['request','4 · What should the Council do?','Suggest an action that fits your country.'],['example','5 · Add another important idea','Share a second idea from the country reading.'],['close','6 · Thank the Council','End politely.']];
const EMPTY=()=>({quiz:{},step:{},sort:{},l1:{perspective:'',reason:'',appeal:'',practised:false,board:{placements:{},selected:'',checked:false,feedback:false},speechParts:{hello:'',reason:'',ask:''}},l2:{country:'',priority:'',selectedWhy:'',action:'',why:'',flowRead:false,board:{placements:{},selected:'',checked:false,feedback:false},review:{country:false,action:false,clear:false},speechParts:{important:'',because:''}},l3:{mode:'summary',speakingDone:false,returnToSpeech:false,current:null,worksheets:[],speechLine:0,showFull:false}});
const ensure = state => {if(!state.sophia||typeof state.sophia!=='object')state.sophia=EMPTY();const s=state.sophia;s.l1=s.l1||EMPTY().l1;s.l2=s.l2||EMPTY().l2;s.l3=s.l3||EMPTY().l3;s.sort=s.sort||{};for(const k of ['l1','l2']){if(!s[k].board||typeof s[k].board!=='object')s[k].board={placements:{},selected:'',checked:false,feedback:false};s[k].board.placements=s[k].board.placements||{};}return s;};
const countryName=(id,M)=>id==='not-sure'?'Not sure yet':(M.countries[id]?.name||'your country');
const cleanClause = v => value(v).replace(/[.!?]+\s*$/u,'');
const lowerAction = v => cleanClause(v).replace(/^\p{L}/u,c=>c.toLocaleLowerCase('en-NZ'));
function y3BoardCards(lesson,s,M){
 if(lesson===1){const p=PERSPECTIVES[s.l1.perspective];if(!p)return [];
  return [
   {id:'view',text:`I think ${p.opinion}.`},{id:'extra-opinion',text:p.different},
   {id:'close',text:'Thank you for listening to my idea.'},
   {id:'request',text:p.request},{id:'extra-rule',text:'Please let everyone use a phone in every lesson.'},
   {id:'reason',text:`My reason is that ${p.easy}.`},
   {id:'greet',text:`Kia ora. I am speaking for ${s.l1.perspective}.`},
   {id:'example',text:`For example, ${p.example}.`},
   {id:'extra-reason',text:'My reason is that phone rules never change how students learn or talk to their families.'}
  ];
 }
 const c=COUNTRY[s.l2.country];if(!c)return [];
 return [
  {id:'example',text:`Another important idea is this: ${c.detail}`},
  {id:'extra-view',text:'Our country wants the Council to choose which country should win the fighting.'},
  {id:'request',text:`Our suggested action is: ${s.l2.action||c.action}`},
  {id:'greet',text:`Kia ora. I speak for ${countryName(s.l2.country,M)}.`},
  {id:'reason',text:`Here is why: ${c.why}`},
  {id:'extra-action',text:'Our suggested action is to stop all meetings until every country agrees.'},
  {id:'close',text:'Thank you for listening to our country.'},
  {id:'view',text:`Our country wants ${c.wants}.`},
  {id:'extra-reason',text:'Here is why: the Council can decide what is fair without listening to different countries.'}
 ];
}
function y3BoardStatus(s,lesson,M){const x=lesson===1?s.l1:s.l2,b=x.board||{},slots=lesson===1?Y3_L1_SLOTS:Y3_L2_SLOTS,cards=y3BoardCards(lesson,s,M);const placements=b.placements||{};
 const filled=slots.filter(([k])=>!!placements[k]).length;
 const accurate=slots.every(([k])=>placements[k]===k&&cards.some(c=>c.id===k));
 return {filled,total:slots.length,accurate,complete:!!b.checked&&accurate};
}
function y3HasBoard(s,lesson){return Object.keys((lesson===1?s.l1:s.l2)?.board?.placements||{}).length>0;}
function y3LegacySpeech(s,lesson,M){if(lesson===1){const p=s.l1.speechParts||{};return [`Hello. I am speaking for ${s.l1.perspective||'my chosen person'}.`,`I think ${cleanClause(p.hello)}.`,`My reason is ${cleanClause(p.reason)}.`,`Please ${cleanClause(p.ask)}.`,'Thank you for listening.'].join('\n\n');}
 const p=s.l2.speechParts||{};return [`Hello. I speak for ${countryName(s.l2.country,M)}.`,`Our country wants ${cleanClause(p.important)}.`,`We want the UN Security Council to ${lowerAction(s.l2.action)}.`,`This matters because ${cleanClause(p.because)}.`,'Thank you for listening.'].join('\n\n');}
function y3BoardSpeech(s,lesson,M){const slots=lesson===1?Y3_L1_SLOTS:Y3_L2_SLOTS,placements=(lesson===1?s.l1:s.l2).board.placements,cards=y3BoardCards(lesson,s,M);
 return slots.map(([key])=>cards.find(c=>c.id===placements[key])?.text||'[Move a sentence card here]').join('\n\n');}
const speech1=s=>y3HasBoard(s,1)?y3BoardSpeech(s,1,window.ModelUNContent):y3LegacySpeech(s,1,window.ModelUNContent);
const speech2=(s,M)=>y3HasBoard(s,2)?y3BoardSpeech(s,2,M):y3LegacySpeech(s,2,M);
const l1Ready=s=>y3BoardStatus(s,1,window.ModelUNContent).complete||(!y3HasBoard(s,1)&&['hello','reason','ask'].every(k=>value(s.l1.speechParts?.[k]).length>=3));
const l2Ready=s=>!!s.l2.country&&(y3BoardStatus(s,2,window.ModelUNContent).complete||(!y3HasBoard(s,2)&&!!s.l2.action&&value(s.l2.speechParts?.important).length>=3&&value(s.l2.speechParts?.because).length>=3));
function boardSummary(s,lesson,M){const slots=lesson===1?Y3_L1_SLOTS:Y3_L2_SLOTS,cards=y3BoardCards(lesson,s,M),placements=(lesson===1?s.l1:s.l2).board.placements;return slots.map(([k,label])=>({label,text:cards.find(c=>c.id===placements[k])?.text||'Not placed'}));}

const stat=(state,lesson)=>{const c=state.completed?.['l'+lesson]||{},list=lesson===3?['l3-intro','l3-triad','l3-un','l3-country','l3-present']:STAGES['l'+lesson];let done=0;for(const r of list){const key=r.split('-')[1]==='speech1'?'speech1':r.split('-')[1];if(c[key]||(state.teacher?.skippedRoutes||[]).includes(r))done++;}return {done,total:list.length,pct:Math.round(done/list.length*100)}};
function button(text,action,extra='',secondary=false){return `<button type="button" class="button ${secondary?'secondary':'primary'} sophia-button" data-sophia-action="${e(action)}" ${extra}>${e(text)}</button>`}
function topBack(route){return `<div class="sophia-back">${button('← My lessons','go','data-route="home"',true)}<span class="sophia-level">MY LEARNING</span></div>`}
function page(meta,body,{shell,hero},state){const num=meta.number||0,lesson=meta.lesson,stats=stat(state,lesson);return shell(`${topBack(state.route)}<div class="sophia-page" data-sophia-page><header class="sophia-head"><div class="sophia-subtitle">LESSON ${lesson}${num?' · ACTIVITY '+num+' OF '+(lesson===1?5:lesson===2?5:1):''}</div><h1>${e(meta.title)}</h1><p class="sophia-encourage">One little step at a time. You can do this!</p><div class="sophia-bar" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.pct}"><span style="width:${stats.pct}%"></span></div><small>${stats.done} of ${stats.total} learning activities finished</small></header>${body}</div>`,{energy:'low'});}
const block=(title,content,emoji='💡')=>`<section class="sophia-block task-card"><div class="sophia-block-title"><span aria-hidden="true">${emoji}</span><h2>${e(title)}</h2></div>${content}</section>`;
const note=(body)=>`<div class="sophia-teach reading-panel source-text">${body}</div>`;
const paragraph=(text)=>`<p>${e(text)}</p>`;
const input=(title,field,val,placeholder='',rows=2)=>`<label class="sophia-field"><strong>${e(title)}</strong><textarea rows="${rows}" data-sophia-field="${e(field)}" placeholder="${e(placeholder)}">${e(val||'')}</textarea></label>`;
const thought=(text)=>`<p class="sophia-thought">${e(text)}</p>`;
// Year 3 uses the same scene windows, reading panels, source rails, quiz fields,
// country cards, speech workspaces and listening dialog as the original Year 10 unit.
// Only the reading level, questions and completion thresholds differ.
const y3Button=(label,action,extra='',kind='primary')=>`<button type="button" class="button ${kind}" data-sophia-action="${e(action)}" ${extra}>${e(label)}</button>`;
const y3Nav=(back,next,label='Continue',disabled=false,reason='')=>`<nav class="workspace-nav" aria-label="Activity navigation">${back?y3Button('← Back','go',`data-route="${e(back)}"`,'quiet'):'<span class="nav-lock-spacer" aria-hidden="true"></span>'}<div class="nav-next">${reason?`<span class="microcopy">${e(reason)}</span>`:''}${next?y3Button(`${label} →`,'go',`data-route="${e(next)}" ${disabled?'disabled':''}`):''}</div></nav>`;
const y3Goals=(ctx,goals,outcomes)=>ctx.lessonGoals(goals,outcomes);
const y3Pace=(lesson,parts)=>`<section class="task-card quiet y3-pace" aria-label="Lesson time guide"><p class="eyebrow">YOUR LEARNING PLAN · LESSON ${lesson}</p><h2>About 90 minutes of learning</h2><p>Take a break when you need one. Your work saves, so you can finish another day.</p><div class="framework-strip">${parts.map(([name,time],i)=>`${i?'<b>→</b>':''}<span><strong>${e(name)}</strong><small>${e(time)}</small></span>`).join('')}</div></section>`;
const y3Step=(ctx,i,total,label='Question')=>ctx.stepBar(i,total,label);
const y3NameImage=name=>`assets/people/${({'Stella':'stella','Erica Stanford':'erica-stanford','Emily':'emily','Kirsty':'kirsty'})[name]||'stella'}.svg`;

// Read-to-me can use bundled offline audio. Browser speech is a fallback for
// dynamically edited sentences; no web connection or third-party service is used.
let y3Audio = null;
let y3AudioToken = 0;
function y3StopAudio(){
 y3AudioToken++;
 try{ if(y3Audio){y3Audio.pause();y3Audio.currentTime=0;} }catch(_){}
 y3Audio=null;
 try{ if('speechSynthesis' in window)window.speechSynthesis.cancel(); }catch(_){}
 for(const b of document.querySelectorAll('button[data-sophia-action="read-aloud"]')){
  b.classList.remove('y3-reading-now');b.setAttribute('aria-pressed','false');
 }
}
function y3ReadButton(label,scope='source',audioKey=''){
 return `<button type="button" class="button quiet y3-read-button" data-sophia-action="read-aloud" data-read-scope="${e(scope)}" data-audio-key="${e(audioKey)}" aria-pressed="false" aria-label="${e(label)}">🔊 ${e(label)}</button>`;
}
function y3GetReadText(btn){
 const scope=btn.dataset.readScope;
 if(scope==='question')return btn.closest('.question-card')?.querySelector('legend')?.innerText||'';
 if(scope==='speech-line')return document.querySelector('.y3-speech-line-text')?.textContent||'';
 if(scope==='listener')return document.querySelector('.y3-listen-instructions')?.textContent||'';
 const rail=btn.closest('.reference-rail, .reading-panel, .y3-speech-reader');
 if(!rail)return btn.closest('section')?.innerText||'';
 const parts=[...rail.querySelectorAll('.reference-reading .source-text, .reference-reading p, .speaker-reading-head + p.source-text')];
 return (parts.length?parts.map(x=>x.textContent).join('. '):rail.innerText)||'';
}
function y3PlayReading(btn,services){
 const active=btn.classList.contains('y3-reading-now');
 y3StopAudio();if(active)return;
 const content=y3GetReadText(btn).trim();
 const key=(btn.dataset.audioKey||'').replace(/[^a-z0-9_-]/gi,'');
 if(!content&&!key){services.flash('There is no reading on this page yet.');return;}
 const token=++y3AudioToken;
 const done=()=>{if(token!==y3AudioToken)return;btn.classList.remove('y3-reading-now');btn.setAttribute('aria-pressed','false');};
 const speakBrowser=()=>{
  if(token!==y3AudioToken)return;
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){
   services.flash('Reading audio is not available on this device. You can still read the words or ask for help.');done();return;
  }
  try{
   const utterance=new SpeechSynthesisUtterance(content);
   utterance.lang='en-NZ';utterance.rate=.84;utterance.pitch=1;
   const voices=window.speechSynthesis.getVoices();
   utterance.voice=voices.find(v=>/^en-NZ$/i.test(v.lang))||voices.find(v=>/^en-AU$/i.test(v.lang))||voices.find(v=>/^en-GB$/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang))||null;
   utterance.onend=done;utterance.onerror=done;window.speechSynthesis.speak(utterance);
  }catch(_){services.flash('The voice reader could not start on this device.');done();}
 };
 btn.classList.add('y3-reading-now');btn.setAttribute('aria-pressed','true');
 if(key){
  const a=new Audio(`assets/audio/sophia/${key}.mp3`);y3Audio=a;
  a.addEventListener('ended',done,{once:true});
  a.addEventListener('error',()=>{if(token===y3AudioToken)speakBrowser();},{once:true});
  const result=a.play();if(result?.catch)result.catch(()=>{if(token===y3AudioToken)speakBrowser();});
 }else speakBrowser();
}

function y3Portrait(name){return `<span class="speaker-portrait"><img src="${e(y3NameImage(name))}" alt="Illustration of ${e(name)}" loading="lazy"></span>`;}
const y3Source=(title,content,audioKey='')=>`<aside class="reference-rail source-reference sectioned-reference persistent-reference"><div class="reference-window-title"><span>REFERENCE</span><strong>${e(title)}</strong></div><div class="y3-reading-tools">${y3ReadButton('Read this information','source',audioKey)}<small>Tap again to stop</small></div>${content}</aside>`;
const y3ReferenceSection=(caption,content)=>`<section class="reference-section reference-reading"><div class="reference-section-label">${e(caption)}</div>${content}</section>`;
function y3PersonSource(name,title='READING FOR THIS QUESTION'){
 const q=Q['l1-reading'].find(q=>q.id===name),p=PERSPECTIVES[name];
 return y3Source(title,`<section class="reference-section reference-identity"><div class="reference-section-label">WHO IS SPEAKING?</div><div class="speaker-reference-head">${y3Portrait(name)}<h2>${e(name)}</h2></div></section>${y3ReferenceSection('READING',`<p class="source-text compact-source">${e(q?.teach||'')}</p>`)}${y3ReferenceSection('WHAT MATTERS TO THEM',`<p class="source-text compact-source">${e(p?.why||'')}</p>`)}<section class="reference-section reference-source-note"><div class="reference-section-label">SOURCE NOTE</div><p>Short explanation based on the original perspective, not a direct quote.</p></section>`, `reading-l1-reading-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`);
}
function y3CompareSource(q){
 const people=q.id==='sides'?['Stella','Emily']:q.id==='support'?['Stella']:q.id==='oppose'?['Emily']:q.id==='which'?['Kirsty','Erica Stanford']:q.id==='challenge'?['Stella','Kirsty']:['Stella','Emily'];
 const body=people.map(name=>{const x=Q['l1-reading'].find(y=>y.id===name);return y3ReferenceSection(`${name.toUpperCase()} · SHORT READING`,`<div class="speaker-reference-head">${y3Portrait(name)}<h2>${e(name)}</h2></div><p class="source-text compact-source">${e(x.teach)}</p>`)}).join('');
 return y3Source('Phone rule · different views',`${body}${y3ReferenceSection('THINKING TIP',`<p class="source-text compact-source">People may share a goal but suggest different ways to reach it. Compare their reasons, not just their names.</p>`)}<details class="y3-all-readings"><summary>Read all four viewpoints again</summary>${Q['l1-reading'].map(x=>`<p><strong>${e(x.id)}:</strong> ${e(x.teach)}</p>`).join('')}</details>`, `reading-l1-compare-${q.id}`);
}
const Y3_ISSUE_SOURCE={
 world:[
  ['WHAT IS THE UN?','The United Nations (UN) brings many countries together. People from these countries talk about world problems and listen to different ideas. They try to make plans that will help keep people safe.'],
  ['WHAT HAPPENED?','In March 2026, the UN discussed fighting involving Iran and other countries in the Middle East. People, homes, ports and ships were at risk. Countries disagreed about who was responsible. Some were worried about nearby countries; others wanted the fighting to stop on every side.'],
  ['WHY TALK ABOUT IT?','Fighting may make places unsafe for families and may affect ships that carry food and other goods. Countries can have different opinions and still listen to one another. They can ask for safer choices and try to make a plan together.']
 ],
 council:[
  ['THE SECURITY COUNCIL','The UN Security Council is a group of 15 countries. It meets when peace and safety may be in danger. Members can disagree, then work together to decide what might help.'],
  ['WHAT CAN IT DO?','The Council can call for attacks to stop, ask people to meet for peaceful talks, or ask for an investigation to find facts. It can also discuss how to protect people and safe sea routes. Any decisions must follow UN rules.'],
  ['WHAT CAN IT NOT DO?','The Council cannot just take over a country and become its government. It cannot solve a world conflict by changing a single school’s lunch rules, either. Its job is to focus on peace and safety between countries.']
 ]
};
function y3IssueSource(routeIndex){const section=routeIndex>=3?'council':'world';
 return y3Source(section==='world'?'Reading: The world problem':'Reading: What the Council can do',Y3_ISSUE_SOURCE[section].map(([head,text])=>y3ReferenceSection(head,`<p class="source-text compact-source">${e(text)}</p>`)).join('')+`<section class="reference-section reference-source-note"><div class="reference-section-label">SOURCE NOTE</div><p>Short explanation adapted from the unit's United Nations and crisis materials. This is not a quotation.</p></section>`, `reading-l2-issue-${section}`);
}
function y3CountrySource(id,M,title='COUNTRY READING · KEEP THIS BESIDE YOUR WORK'){
 const c=COUNTRY[id],co=M.countries[id];if(!c||!co)return y3Source('Choose a country first','<p>Go back and choose the country given by your teacher.</p>');
 return `<aside class="reference-rail source-reference sectioned-reference persistent-reference y3-country-reference"><div class="reference-window-title"><span>DELEGATE FILE</span><strong>${e(title)}</strong></div><div class="y3-reading-tools">${y3ReadButton('Read my country','source',`reading-country-${id}`)}</div><section class="reference-section reference-identity"><div class="country-heading"><img src="${e(co.flag||`assets/flags/${id}.svg`)}" alt="Flag of ${e(co.name)}"><div><div class="reference-section-label">YOUR DELEGATION</div><h2>${e(co.name)}</h2></div></div></section>${[
 ['WHAT DOES THE COUNTRY THINK?',c.thinks],['WHY DOES IT THINK THAT?',c.why],['WHAT DOES IT WANT?',`It wants ${c.wants}.`],['WHAT DOES IT ASK THE COUNCIL TO DO?',c.action],['ANOTHER IMPORTANT IDEA',c.detail],['ONE MORE PART OF THEIR VIEW',c.other]
 ].map(([k,t])=>y3ReferenceSection(k,`<p class="source-text compact-source">${e(t)}</p>`)).join('')}<section class="reference-section reference-source-note"><div class="reference-section-label">SOURCE NOTE</div><p>Child-friendly summary of the supplied country position. These are not the delegate's exact words.</p></section></aside>`;
}
function y3ChoiceMarkup(route,q,attempt){
 const pick=Number.isInteger(attempt.pick)?attempt.pick:attempt.last;
 return `<div class="choice-list">${q.options.map((text,i)=>{
  const selected=pick===i,marked=attempt.last===i;
  const feedback=marked?(attempt.ok?'choice-correct':'choice-wrong'):'';
  const shown=!!attempt.revealed&&i===q.correct;
  const eliminated=Number(attempt.helpLevel)>=2&&i===q.options.findIndex((_,j)=>j!==q.correct&&j!==attempt.pick);
  return `<label class="choice ${selected?'selected':''} ${feedback} ${shown?'y3-correct-revealed':''} ${eliminated?'y3-option-eliminated':''}"><input type="radio" name="sophia-${e(route)}-${e(q.id)}" value="${i}" data-sophia-answer="${e(route)}" data-question-id="${e(q.id)}" ${selected?'checked':''} ${attempt.ok||eliminated?'disabled':''}><span><b>${'ABC'[i]}</b> ${e(text)}${shown?'<strong class="y3-correct-label"> · Correct answer</strong>':''}</span>${marked?`<span class="choice-verdict" aria-label="${shown?'Shown after five tries':attempt.ok?'Correct':'Review this choice'}">${attempt.ok?'✓':'×'}</span>`:''}</label>`;
 }).join('')}</div>`;
}
function y3ThoughtFeedback(record,q){
 if(record.last===undefined)return '';
 const wrong=badAttempts(record),shown=!!record.revealed;
 const explanation=value(q.explain||q.wrong||'Check how this choice matches the reading.');
 if(shown)return `<div class="answer-verdict y3-feedback-reveal" role="status" aria-live="polite"><span class="verdict-icon" aria-hidden="true">★</span><div><strong>Here is the correct answer after five tries.</strong><p><strong>Correct answer:</strong> ${e(q.options[q.correct])}</p><p><strong>Why?</strong> ${e(explanation)}</p><p>Read the reason once more, then choose <strong>Next question</strong>. It is OK to need help.</p></div></div>`;
 if(record.ok)return `<div class="answer-verdict pass" role="status" aria-live="polite"><span class="verdict-icon" aria-hidden="true">✓</span><div><strong>You worked it out!</strong><p>${e(explanation)}</p><p>When you are ready, choose <strong>Next question</strong>.</p></div></div>`;
 const message=wrong===1?'Good try! You can press Help me choose for a clue. Then pick again.':
 wrong===2?'Nice try. Check the words in the reading or press Help me choose.':
 wrong===3?'You are still trying. Look for one answer that does not fit, then choose again.':
 'One more go! Look at the highlighted clue. It is OK to need help.';
 return `<div class="answer-verdict fail" role="status" aria-live="polite"><span class="verdict-icon" aria-hidden="true">↻</span><div><strong>Have another think</strong><p>${e(message)}</p><p>If it is still tricky after five tries, I will help you with the answer.</p></div></div>`;
}
function y3QuestionCard(state,ctx,route,questions,opts={}){
 const s=ensure(state),total=questions.length,idx=Math.max(0,Math.min(total-1,Number(s.step[route])||0)),q=questions[idx];
 const saved=s.quiz[route]?.[q.id]||{};
 // Completed answers from earlier editions stay completed, without displaying a wrong
 // choice as correct when a question has been rewritten for deeper thinking.
 const record=saved.ok&&!([2,3].includes(saved.version))?{...saved,pick:q.correct,last:q.correct,version:2}:saved;
 const answered=!!record.ok,selected=Number.isInteger(record.pick)?record.pick:record.last;
 const source=opts.source?opts.source(q,idx):y3Source('Read this before answering',y3ReferenceSection('YOUR READING',`<p class="source-text compact-source">${e(q.teach)}</p>`),`reading-${route}-${q.id}`);
 const title=opts.title||ROUTES[route].title,kicker=opts.kicker||`ACTIVITY ${ROUTES[route].number} · READ AND THINK`;
 const stepInstruction=answered?'Well done. Press Next question to carry on.':record.last!==undefined?'You had a try. Use the hint and pick another answer.':Number.isInteger(selected)?'Now press Check my thinking.':'First read or listen, then choose one answer.';
 const intro=`<p class="microcopy y3-question-hint"><strong>Do this now:</strong> ${e(stepInstruction)}</p>`;
 const task=`<section class="task-card medium-energy sequential-assessment">${opts.strip?opts.strip(idx):''}${y3Step(ctx,idx,total)}<div class="question-section-pill"><strong>READ · THINK · CHOOSE · CHECK</strong></div><fieldset class="question-card single-question"><legend><span>Question ${idx+1} of ${total}</span>${e(q.ask)}</legend>${intro}<div class="y3-reading-tools">${y3ReadButton('Read this question','question',`question-${route}${route==='l2-analysis'?'-'+s.l2.country:''}-${q.id.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`)}</div>${y3ChoiceMarkup(route,q,record)}<div class="y3-check-answer">${y3Button(answered?(record.revealed?'✓ Answer explained':'✓ Answer checked'):'Check my thinking','check-answer',`data-question-route="${e(route)}" data-question-id="${e(q.id)}" ${answered||!Number.isInteger(selected)?'disabled':''}`)}<span class="microcopy">${record.revealed?'The answer and reason are shown below.':answered?'Now you can move on.':'Think first. You get five chances to work it out.'}</span></div>${y3ThoughtFeedback(record,q)}${record.last!==undefined&&!answered?`<div class="y3-help-box"><button type="button" class="button secondary" data-sophia-action="help-choice" data-question-route="${e(route)}" data-question-id="${e(q.id)}">💡 Help me choose</button>${record.helpLevel?`<p role="status" class="y3-help-result">${record.helpLevel===1?'Look back at the reading. Listen to it if you want. Say what it is mostly about.':`Read the choices again. If you see a crossed-out answer, you can leave it out.`}</p>`:''}</div>`:''}<details class="y3-thinking-clue"><summary>Need a thinking clue?</summary><p>What does the question ask? Find the person, problem or key idea in the reading. Which choice fits the whole idea best?</p><p>Try saying, “I chose this because the reading says…” before you press Check.</p></details></fieldset><div class="sequential-actions">${y3Button('← Previous','previous',`data-question-route="${e(route)}" ${idx===0?'disabled':''}`,'quiet')}<span class="check-zone">${questions.filter(x=>s.quiz[route]?.[x.id]?.ok).length} of ${total} finished</span>${y3Button(idx===total-1?'Finish this activity →':'Next question →','quiz-next',`data-question-route="${e(route)}" ${answered?'':'disabled'}`)}</div></section>`;
 let work;
 if(route==='l1-reading'){
  const tabs=questions.map((x,i)=>`<button type="button" class="source-tab ${idx===i?'selected':''}" data-sophia-action="reading-tab" data-reading-index="${i}"><span class="source-tab-person"><img src="${e(y3NameImage(x.id))}" alt="Illustration of ${e(x.id)}"><b>${i+1}. ${e(x.id)}</b></span><small>${s.quiz[route]?.[x.id]?.ok?'✓ Answered':'Read together'}</small></button>`).join('');
  work=`<div class="reading-layout"><aside class="source-tabs" aria-label="Choose a perspective">${tabs}</aside><div class="y3-reading-body"><article class="reading-panel"><p class="eyebrow">READING · ${idx+1} OF ${total}</p><div class="speaker-reading-head">${y3Portrait(q.id)}<div><h2>${e(q.id)}'s view</h2><p class="speaker-note">Read and find what matters to this person.</p></div></div><p class="source-text">${e(q.teach)}</p><div class="y3-reading-tools">${y3ReadButton('Read this story','source',`reading-l1-reading-${q.id.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`)}</div><p class="microcopy">You will need to use this idea in a new situation below.</p></article>${task}</div></div>`;
 }else{work=`<div class="analysis-layout">${source}${task}</div>`;}
 return ctx.shell(`${ctx.taskHead(kicker,title,opts.instructions||'Read the information beside the question. Then use it to make a choice.')}${work}${y3Nav(opts.back||'home',null)}`,{energy:'medium'});
}

// Tap-to-place also works with touch devices and keyboards; drag and drop is optional.
function y3BuildSpeech(state,ctx,lesson){
 const s=ensure(state),x=lesson===1?s.l1:s.l2,board=x.board,slots=lesson===1?Y3_L1_SLOTS:Y3_L2_SLOTS,cards=y3BoardCards(lesson,s,ctx.M),st=y3BoardStatus(s,lesson,ctx.M);
 const bank=`<div class="y3-build-instruction"><strong>Step 1: Choose one sentence</strong><p>Read the cards. Tap one sentence you want to use. Some cards do NOT belong in your speech.</p></div><div class="y3-card-bank" role="group" aria-label="Moveable sentence cards">${cards.map((card,i)=>{const used=Object.values(board.placements).includes(card.id);return `<button type="button" draggable="true" class="appeal-card y3-move-card ${board.selected===card.id?'selected':''} ${used?'y3-used':''}" data-sophia-action="select-card" data-sophia-card="${e(card.id)}" aria-pressed="${board.selected===card.id}" ${st.complete?'disabled':''}><span class="y3-card-letter">${i+1}</span><span>${e(card.text)}</span><small>${board.selected===card.id?'Picked up – choose a box':used?'Placed – tap to move again':'Tap or drag to move'}</small></button>`}).join('')}</div>`;
 const placed=`<div class="y3-build-instruction"><strong>Step 2: Put it in the right box</strong><p>Tap the box that matches your sentence. Repeat until all six boxes have a sentence. You can move cards again if you change your mind.</p></div><div class="y3-speech-order">${slots.map(([key,label,hint],i)=>{const selected=cards.find(c=>c.id===board.placements[key]);const showClues=board.feedback&&!board.checked&&(Number(board.attempts)||0)>=2;const invalid=showClues&&(!selected||selected.id!==key);const valid=!!board.checked&&selected?.id===key;return `<article class="acronym-part y3-drop-slot ${invalid?'y3-invalid':''} ${valid?'y3-valid':''}"><div class="part-title"><span>${i+1}</span><div><h3>${e(label)}</h3><p>${e(hint)}</p></div></div><button type="button" class="y3-slot-target ${selected?'y3-filled':''}" data-sophia-action="place-slot" data-speech-lesson="${lesson}" data-speech-slot="${e(key)}" aria-label="Place a sentence in ${e(label)}" ${st.complete?'disabled':''}>${selected?e(selected.text):'Move a sentence here'}${valid?'<strong> ✓</strong>':''}</button>${invalid?`<p class="y3-order-hint" role="status">${selected?'That sentence has a different job.':'This box needs a sentence.'} ${e(hint)}</p>`:''}</article>`}).join('')}</div>`;
 const feedback=board.feedback?`<div class="answer-verdict ${st.complete?'pass':'fail'} ${board.revealed?'y3-feedback-reveal':''}" role="status" aria-live="polite"><span class="verdict-icon">${board.revealed?'★':st.complete?'✓':'↻'}</span><div><strong>${board.revealed?'Here is the correct speech order after five tries.':st.complete?'Your speech is in a good order!':'Think about the order again'}</strong><p>${board.revealed?'Each card is now in its correct box. Read the boxes from top to bottom and notice how the speech begins, explains and finishes.':st.complete?'Your words match the reading. Read each sentence from top to bottom.':(Number(board.wrongAttempts)||0)<2?'Some sentences are not in the right place. Look at each box title and ask what job the sentence does.':'Some parts still need a change. Ask: does the card greet, give a reason, give an example, make a request or finish?'}</p>${!st.complete?`<p><strong>${remainingTries(board)} ${remainingTries(board)===1?'check':'checks'} left.</strong> After five incorrect checks, the correct cards will be shown in order.</p>`:''}</div></div>`:'';
 const preview=`<label class="final-speech"><strong>${st.complete?'My finished speech':'My speech draft · still thinking'}</strong><span>${st.complete?'You have checked the order. You can practise reading it now.':'This is only a draft. Some sentences may need moving. Check your thinking before reading it aloud.'}</span></label><div class="l2-review-preview sophia-speech-preview prewrap" aria-live="polite">${e(lesson===1?speech1(s):speech2(s,ctx.M))}</div>`;
 return `<section class="task-card quiet y3-card-builder"><p class="target-banner"><strong>Make a speech without writing.</strong> Think about what each part of a good speech does. There are ${cards.length} sentence cards and ${slots.length} places.</p><div class="y3-build-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${st.total}" aria-valuenow="${st.filled}"><span style="width:${Math.round(st.filled/st.total*100)}%"></span></div><p class="microcopy">${st.filled} of ${st.total} speech parts in place. <strong>Step 3:</strong> Check the order. If it is not right, move cards and check again.</p>${bank}${placed}<div class="y3-build-check">${y3Button(st.complete?'✓ Order checked':'Check my speech order','check-board',`data-speech-lesson="${lesson}" ${st.filled!==st.total||st.complete?'disabled':''}`)}${st.complete?'<span class="y3-success">✓ All six parts are in the right places.</span>':''}</div>${feedback}${preview}</section>`;
}
const Y3_COUNTRY_ACTION_CHOICES={
 'united-states':['Call for attacks against nearby Gulf countries to end','Call for a plan about every side without mentioning those attacks','Put peaceful talks first, but do not ask attacks to stop'],
 france:['Ask for an end to attacks and a chance for countries to meet','Investigate who started fighting, without starting talks','Discuss safe shipping only, with no plan for talks'],
 colombia:['Ask everyone involved to stop attacking and hold discussions','Focus only on one country’s actions','Focus only on keeping sea trade moving'],
 china:['Ask each side to stop fighting and begin talks','Mention only attacks on Gulf neighbours','Protect ship routes without discussing the fighting'],
 'dr-congo':['Support peaceful talks while protecting sea routes','Ask only one country to act and leave shipping aside','Talk about ship routes but do not suggest peace talks'],
 'united-kingdom':['Call for attacks on Gulf neighbours to end and protect ships','Call for every side to be blamed equally without mentioning shipping','Ask for talks but leave people and sea routes unprotected'],
 bahrain:['Ask for attacks in the region to end and protect people','Look only at shipping far from nearby homes','Ask the Council to focus only on meetings, not safety'],
 russia:['Ask all sides to end attacks and return to discussions','Ask only Iran to stop, without considering other attacks','Discuss trade routes without asking fighting to stop'],
 pakistan:['Call on everyone to stop attacks and find a way to talk','Protect Gulf neighbours but not people in Iran','Only ask for an investigation without any peace talks'],
 panama:['Ask for attacks to stop and sea routes to be safer','Talk about a conflict without considering ships','Ask for talks but do not mention attacks on Gulf neighbours']
};

const Y3_SORTS={
 'l1-video':{title:'Sort the persuasion messages',introduction:'Now look closely at six short messages. Sort each one by how it tries to persuade.',bins:[['trust','TRUST · ETHOS','Someone knows the topic'],['feelings','FEELINGS · PATHOS','Words help us feel something'],['facts','FACTS · LOGOS','Something we can check']],cards:[
 {id:'a',text:'“I am a vet. I care for sick animals.”',bin:'trust',why:'A vet has special experience caring for animals.'},
 {id:'b',text:'“That little kitten looks lonely.”',bin:'feelings',why:'Lonely is a feeling word.'},
 {id:'c',text:'“There are four dogs at the shelter.”',bin:'facts',why:'We could count the dogs.'},
 {id:'d',text:'“My swimming teacher taught me how to be safe.”',bin:'trust',why:'The teacher has knowledge about swimming.'},
 {id:'e',text:'“Imagine how happy the children will be!”',bin:'feelings',why:'Happy helps us imagine a feeling.'},
 {id:'f',text:'“Our class collected twelve cans.”',bin:'facts',why:'We can count the cans.'}
 ]},
 'l2-issue':{title:'Sort the Council’s jobs',introduction:'Different problems need different kinds of help. Put each action under the right job.',bins:[['safety','HELP KEEP PEOPLE SAFE','Try to stop danger or attacks'],['learn','FIND OUT AND TALK','Help countries learn and listen'],['not','NOT THE COUNCIL’S JOB','It would be taking over the wrong job']],cards:[
 {id:'a',text:'Ask countries to stop attacking.',bin:'safety',why:'Asking for attacks to stop could help people be safe.'},
 {id:'b',text:'Ask for an investigation into what happened.',bin:'learn',why:'Investigations try to find facts.'},
 {id:'c',text:'Become the government of another country.',bin:'not',why:'The Council cannot simply run another country.'},
 {id:'d',text:'Talk about keeping ships safe near the fighting.',bin:'safety',why:'Safer sea routes could protect people and important goods.'},
 {id:'e',text:'Ask representatives from countries to meet for talks.',bin:'learn',why:'Talking is a way to hear different ideas.'},
 {id:'f',text:'Choose the school lunch menu in New Zealand.',bin:'not',why:'The Council works on world peace, not one school’s lunch.'}
 ]}
};
function y3SortStatus(s,route){const cfg=Y3_SORTS[route],rec=s.sort?.[route]||{},placements=rec.placements||{},filled=cfg.cards.filter(c=>!!placements[c.id]).length,accurate=cfg.cards.every(c=>placements[c.id]===c.bin);return {filled,total:cfg.cards.length,accurate,complete:!!rec.checked&&accurate};}
function y3SortingTask(state,ctx,route){const s=ensure(state),cfg=Y3_SORTS[route],rec=s.sort[route]||(s.sort[route]={placements:{},selected:'',checked:false,feedback:false}),st=y3SortStatus(s,route);
 const cards=`<div class="y3-card-bank" role="group" aria-label="Cards to sort">${cfg.cards.map((c,i)=>`<button type="button" draggable="true" class="appeal-card y3-move-card ${rec.selected===c.id?'selected':''} ${rec.placements[c.id]?'y3-used':''}" data-sophia-action="sort-card" data-sophia-card="${e(c.id)}" aria-pressed="${rec.selected===c.id}" ${st.complete?'disabled':''}><span class="y3-card-letter">${i+1}</span><span>${e(c.text)}</span><small>${rec.selected===c.id?'Picked up – choose a group':rec.placements[c.id]?'Placed – tap to change':'Choose this card'}</small></button>`).join('')}</div>`;
 const bins=cfg.bins.map(([key,label,help])=>{const members=cfg.cards.filter(c=>rec.placements[c.id]===key);return `<button type="button" class="y3-sort-bin" data-sophia-action="sort-bin" data-bin="${key}" data-sort-route="${route}" ${st.complete?'disabled':''}><strong>${e(label)}</strong><span>${e(help)}</span><div class="y3-bin-items">${members.length?members.map(c=>`<span class="y3-bin-piece ${rec.feedback&&!rec.checked&&(Number(rec.attempts)||0)>=2&&c.bin!==key?'y3-bin-wrong':''}">${e(c.text)}${rec.checked&&c.bin===key?' ✓':''}</span>`).join(''):'Tap a card, then this group'}</div></button>`}).join('');
 const feedback=rec.feedback?`<div class="answer-verdict ${st.complete?'pass':'fail'} ${rec.revealed?'y3-feedback-reveal':''}" role="status" aria-live="polite"><div><strong>${rec.revealed?'Here are the correct groups after five tries.':st.complete?'You worked out the groups!':'Think and try another arrangement'}</strong><p>${rec.revealed?'The cards are now in the correct groups. Read why each card belongs there.':st.complete?'You matched the messages to ideas from the reading.':(Number(rec.wrongAttempts)||0)<2?'Some cards need more thought. Read each group heading and think about why your cards belong there.':'Look at the outlined cards, find a clue in the reading and decide which group fits better.'}</p>${!st.complete?`<p><strong>${remainingTries(rec)} ${remainingTries(rec)===1?'check':'checks'} left.</strong> After five incorrect checks, the correct groups will be shown.</p>`:''}${st.complete?`<details class="y3-thinking-clue" ${rec.revealed?'open':''}><summary>Read why the cards fit</summary>${cfg.cards.map(c=>`<p>• ${e(c.text)} — ${e(c.why)}</p>`).join('')}</details>`:''}</div></div>`:'';
 const source=route==='l1-video'?y3Source('Reading: three ways to persuade',y3ReferenceSection('TRUST · ETHOS','<p>A person who knows about a topic may be someone we trust. For example, a vet knows about caring for pets.</p>')+y3ReferenceSection('FEELINGS · PATHOS','<p>Feeling words help us imagine how another person or animal feels. Examples include happy and lonely.</p>')+y3ReferenceSection('FACTS · LOGOS','<p>Facts can be checked. We can count books, cans or people, or check other information.</p>')):y3IssueSource(3);
 return ctx.shell(`${ctx.taskHead('SORT AND THINK · AFTER THE QUESTIONS',cfg.title,cfg.introduction)}<div class="analysis-layout">${source}<section class="task-card sequential-assessment y3-sort-work"><div class="y3-build-instruction"><strong>Step 1: Read and pick a card</strong><p>Tap one card below. Then tap the group you think it belongs in. Repeat until all six cards have a group.</p></div><p class="microcopy">${st.filled} of ${st.total} cards sorted</p>${cards}<div class="y3-sort-bins">${bins}</div><div class="inline-actions"><p class="microcopy"><strong>Step 2:</strong> Press <strong>Check my groups</strong>. If a card needs to move, try again. You have five chances before the correct groups are shown.</p>${y3Button(st.complete?'✓ Groups checked':'Check my groups','sort-check',`data-sort-route="${route}" ${st.filled!==st.total||st.complete?'disabled':''}`)}</div>${feedback}${st.complete?y3Button('Continue to the next activity →','sort-finish',`data-sort-route="${route}"`):''}</section></div>${y3Nav(route==='l1-video'?'l1-intro':'l2-intro',null)}`,{energy:'medium'});
}
// The same drag handlers work on either speech-building slots or sorting bins.
let y3DragCard='';
document.addEventListener('dragstart',ev=>{const card=ev.target.closest?.('[data-sophia-card][draggable="true"]');if(!card||!document.body?.dataset?.sophia)return;y3DragCard=card.dataset.sophiaCard;ev.dataTransfer?.setData('text/plain',y3DragCard);if(ev.dataTransfer)ev.dataTransfer.effectAllowed='move';});
document.addEventListener('dragover',ev=>{if(ev.target.closest?.('[data-sophia-action="place-slot"],[data-sophia-action="sort-bin"]'))ev.preventDefault();});
document.addEventListener('drop',ev=>{const slot=ev.target.closest?.('[data-sophia-action="place-slot"],[data-sophia-action="sort-bin"]');if(!slot)return;ev.preventDefault();const card=ev.dataTransfer?.getData('text/plain')||y3DragCard;if(!card)return;slot.dataset.sophiaDraggedCard=card;slot.click();y3DragCard='';});

function y3PracticeSource(index){
 const france=`<p class="source-text compact-source">Hello. I am speaking for France in a <strong>made-up classroom practice speech</strong>. France thinks people need to be safe. It wants attacks to stop, and it wants countries to talk so they can work towards peace. Its request is: please stop attacks and begin peaceful talks. Thank you for listening.</p>`;
 const panama=`<p class="source-text compact-source">Hello. I am speaking for Panama in a <strong>made-up classroom practice speech</strong>. Panama is worried about attacks on Gulf countries and about ships carrying goods through busy seas. It wants people and sea routes to be safe. Its request is: please help stop attacks and keep the sea routes safe. Thank you for listening.</p>`;
 return y3Source('Practice speech · read this for your answers',y3ReferenceSection(index<2?'MODEL SPEECH 1 · FRANCE':'MODEL SPEECH 2 · PANAMA',index<2?france:panama)+y3ReferenceSection('IMPORTANT','<p>These are classroom examples based on the supplied country summaries, not real quotations by delegates.</p>'),`reading-l3-practice-${index<2?'france':'panama'}`);
}
function y3L1Intro(state,ctx){return ctx.shell(`${ctx.hero({eyebrow:'LESSON 1 · NOTICE',title:'The Persuasion Lab',lead:'Learn how people use trust, feelings and facts to persuade.',character:'notebook'})}${y3Goals(ctx,['We are learning how people use trust, feelings and facts.','We are learning that people can disagree about a school rule.'],['I can spot ways to persuade and explain my choice.','I can move sentence cards to build and read a short speech.'])}${y3Pace(1,[['Read & notice','20 min'],['Sort & compare','25 min'],['Choose a viewpoint','15 min'],['Build & practise','30 min']])}<div class="framework-strip"><span>Who is speaking?</span><b>→</b><span>What do they think?</span><b>→</b><span>Why?</span><b>→</b><span>How can we persuade?</span></div>${y3Nav('home','l1-video','Start Activity 1')}`,{energy:'high'});}
function y3L1Perspective(state,ctx){
 const s=ensure(state),name=s.l1.perspective,p=PERSPECTIVES[name],names=Object.keys(PERSPECTIVES);
 const select=`<label class="y3-role-field"><strong>Choose your person</strong><select data-sophia-field="l1.perspective"><option value="">Choose a person...</option>${names.map(n=>`<option value="${e(n)}" ${n===name?'selected':''}>${e(n)}</option>`).join('')}</select></label>`;
 const choices=p?[name,...names.filter(n=>n!==name).slice(0,2)].map(n=>({value:PERSPECTIVES[n].easy,label:YEAR3_PERSON_REASON_LABELS[n]})):[];
 const pos=Math.max(0,names.indexOf(name))%3;
 const rotated=p?[...choices.slice(pos),...choices.slice(0,pos)]:[];
 const selected=s.l1.reasonPick||s.l1.reason;
 const correct=p&&s.l1.reason===p.easy;
 const right=p?`<section class="task-card sequential-assessment"><article class="question-card single-question"><p class="eyebrow">READ · THINK · CHOOSE · CHECK</p><h2>Which example would fit ${e(name)}’s idea?</h2><p class="microcopy"><strong>First</strong> read this person’s story. <strong>Next</strong> choose an example that fits the story. <strong>Then</strong> press Check my idea. You can try five times before the answer is shown.</p><div class="choice-list">${rotated.map((reason,i)=>`<button type="button" class="choice y3-reason-choice ${selected===reason.value?'selected':''}" data-sophia-action="reason-choice" data-choice-text="${e(reason.value)}" ${correct?'disabled':''}><span><b>${'ABC'[i]}</b> ${e(reason.label)}</span></button>`).join('')}</div><div class="y3-check-answer">${y3Button(correct?'✓ Idea checked':'Check my idea','reason-check',correct||!s.l1.reasonPick?'disabled':'')}</div>${s.l1.reasonFeedback?`<div class="y3-inline-feedback ${correct?'y3-success':'y3-order-hint'} ${s.l1.reasonRevealed?'y3-feedback-reveal':''}" role="status" aria-live="polite">${s.l1.reasonRevealed?`<strong>Correct answer after five tries:</strong> ${e(YEAR3_PERSON_REASON_LABELS[name])}. <span>${e(p.why)}</span>`:correct?'You worked out which example fits this person. Well done!':`Not quite. Read the person’s story again and look for their reason. <strong>${remainingTries({wrongAttempts:s.l1.reasonWrongAttempts})} tries left.</strong> The answer is shown after five incorrect checks.`}</div>`:''}<details class="y3-thinking-clue"><summary>Thinking clue</summary><p>Think about what the person is trying to protect or improve. Which example shows that idea?</p></details></article></section>`:'';
 return ctx.shell(`${ctx.taskHead('ACTIVITY 4 · ASSIGNED PERSPECTIVE','Understand your person’s view','Choose one person. Work out which new example matches their reason.')}<section class="role-selector">${select}<div>${p?`<div class="role-summary"><strong>${e(name)}</strong><span>Find this person’s reason in the reading.</span></div>`:''}</div></section>${p?`<div class="analysis-layout">${y3PersonSource(name,'READING FOR YOUR ANSWER')}${right}</div>`:`<section class="empty-state"><img src="assets/support-characters/paige-pointer.png" alt="Paige Pointer"><h2>Choose a person to read about</h2><p>Their short reading will appear beside your question.</p></section>`}${y3Nav('l1-compare','l1-defence','Build my speech',!name||!correct,'Choose, check and explain the reason that matches your person.')}`,{energy:'low'});
}
function y3L1Defence(state,ctx){const s=ensure(state),p=PERSPECTIVES[s.l1.perspective];
 if(!p)return ctx.shell(`${ctx.taskHead('ACTIVITY 5 · BUILD A SPEECH','Build my short speech','First choose a person to speak for.')}${y3Nav('l1-perspective',null)}`);
 const appeals=[['ethos','TRUST','A person who knows'],['pathos','FEELINGS','Words that make us feel'],['logos','FACTS','Something we can check']];
 const chooser=`<section class="appeal-chooser"><h2>Remember three ways to persuade</h2><p class="microcopy">Choose the kind of message you might use. Then make a speech using the sentence cards.</p>${appeals.map(([key,word,desc])=>`<button type="button" class="appeal-card ${s.l1.appeal===key?'selected':''}" data-sophia-action="l1-appeal" data-appeal="${key}"><strong>${word}</strong><span>${key.toUpperCase()}</span><small>${e(desc)}</small></button>`).join('')}</section>`;
 const ready=l1Ready(s),practice=`<section class="task-card quiet y3-practise"><h2>3 · Practise speaking</h2><p>When your speech is in the right order, read it aloud once. Pause after each sentence. You can ask someone to listen.</p>${ready?y3Button(s.l1.practised?'✓ I read it aloud':'I practised reading my speech','practise-l1',s.l1.practised?'disabled':''): '<p class="microcopy">Check your sentence order before practising.</p>'}</section>`;
 return ctx.shell(`${ctx.taskHead('ACTIVITY 5 · SPEECH WORKSPACE','Build your perspective speech','No typing. Pick up sentence cards and put them in the right places. Check your order and read it aloud.')}<section class="context-pin"><div><p class="eyebrow">YOUR ASSIGNED VOICE</p><strong>${e(s.l1.perspective)}</strong></div></section>${chooser}<div class="speech-workspace">${y3BuildSpeech(state,ctx,1)}${y3PersonSource(s.l1.perspective,'YOUR PERSON · READING AND IDEAS')}</div>${practice}${y3Nav('l1-perspective','l1-complete','Finish Lesson 1',!ready||(!s.l1.practised&&y3HasBoard(s,1)),'Arrange all six cards, check them and practise aloud.').replace('data-sophia-action="go" data-route="l1-complete"','data-sophia-action="complete-l1"')}`,{energy:'low'});
}
function y3L1Complete(state,ctx){const s=ensure(state);return ctx.shell(`${ctx.hero({eyebrow:'LESSON 1 HAND-FORWARD',title:'You have learned how to persuade!',lead:'Next, you will use your ideas to speak for a country.',character:'compass',bubble:'Same idea. A new speaker.'})}<section class="transfer-board"><div><strong>Person</strong><span>→</span><strong>Country</strong></div><div><span>Reasons</span><b>→</b><span>Country ideas</span></div><div><span>Short speech</span><b>→</b><span>Country speech</span></div></section><section class="lesson-submit-panel"><div class="submit-step"><span>1</span><div><h2>Read my speech</h2><p class="source-text compact-source prewrap">${e(speech1(s))}</p></div></div><div class="submit-step"><span>2</span><div><h2>Save my work</h2>${y3Button('Download Lesson 1 worksheet PDF','lesson-pdf','data-lesson="1"','secondary')}</div></div><div class="submit-step"><span>3</span><div><h2>Continue to Lesson 2</h2><p>We will learn how countries work together.</p>${y3Button('Continue to Lesson 2 →','go','data-route="l2-intro"')}</div></div></section>${y3Nav('l1-defence',null)}`,{energy:'high'});}
function y3L2Intro(state,ctx){return ctx.shell(`${ctx.hero({eyebrow:'LESSON 2 · APPLY',title:'From problem to country speech',lead:'Find out what the UN does, then learn what your country thinks.',character:'compass'})}${y3Goals(ctx,['We are learning why countries work together.','We are learning how to speak for a country.'],['I can choose realistic Security Council actions.','I can arrange a country speech without writing.'])}${y3Pace(2,[['Read the world problem','20 min'],['Sort Council jobs','15 min'],['Explore a country','20 min'],['Build & practise','35 min']])}${classroomNotice('l2')}<section class="transfer-board compact"><div><strong>1</strong><span>Read about the problem</span></div><div><strong>2</strong><span>Sort Security Council jobs</span></div><div><strong>3</strong><span>Get my country</span></div><div><strong>4</strong><span>Read my country</span></div><div><strong>5</strong><span>Move cards to build a speech</span></div></section>${y3Nav('home','l2-issue','Start Activity 1')}`,{energy:'high'});}

function y3L2Country(state,ctx){const s=ensure(state),selected=s.l2.country;
 const cards=Object.entries(ctx.M.countries).map(([id,co])=>`<button type="button" class="country-card ${selected===id?'selected':''}" data-sophia-action="country" data-country-id="${e(id)}"><img src="${e(co.flag||`assets/flags/${id}.svg`)}" alt="Flag of ${e(co.name)}"><span><strong>${e(co.name)}</strong><small>Country delegate</small></span>${selected===id?'<b>Selected</b>':''}</button>`).join('');
 return ctx.shell(`${ctx.hero({eyebrow:'ACTIVITY 3 OF 5 · ASSIGNED DELEGATION',title:'Which country are you representing?',lead:'Choose the country your teacher gave you.',character:'compass'})}<section class="country-grid">${cards}</section>${selected?`<section class="selection-confirm"><strong>${e(countryName(selected,ctx.M))} selected.</strong><span>You will speak for this country.</span></section>`:''}${y3Nav('l2-issue','l2-analysis','Open my country statement',!selected,'Choose your teacher-assigned country.')}`,{energy:'high'});
}
function y3L2Analysis(state,ctx){
 const s=ensure(state),id=s.l2.country,c=COUNTRY[id];
 if(!c)return ctx.shell(`${ctx.taskHead('ACTIVITY 4 · LEARN YOUR COUNTRY','Choose a country first','Go back and choose a country.')}${y3Nav('l2-country',null)}`);
 const questions=countryQuestions(id,ctx.M),step=Number(s.step['l2-analysis'])||0;
 if(step<questions.length)return y3QuestionCard(state,ctx,'l2-analysis',questions,{title:`${countryName(id,ctx.M)}: read and think`,kicker:'ACTIVITY 4 OF 5 · LEARN YOUR COUNTRY',instructions:'Read your country’s position and work out which plan fits each new situation.',source:()=>y3CountrySource(id,ctx.M),hideTeach:true,back:'l2-country'});
 const scenarios=COUNTRY_THINK_CARDS[id],draft=s.l2.noteDraft||{};
 const complete=s.l2.priority===c.wants&&s.l2.selectedWhy===c.why;
 const options={
  priority:[{label:scenarios[2][1],value:c.wants},{label:scenarios[2][2],value:`other-want-${id}`}],
  selectedWhy:[{label:scenarios[1][1],value:c.why},{label:scenarios[1][2],value:`other-reason-${id}`}]
 };
 // Vary the correct answer location by question and country.
 const index=Object.keys(COUNTRY).indexOf(id);
 if(index%2===0)options.priority.reverse();
 if(index%2===1)options.selectedWhy.reverse();
 const choose=(title,key)=>`<article class="question-card single-question"><h3>${e(title)}</h3><p class="microcopy">Choose a clue that fits your country. Do not check until you can explain why.</p><div class="choice-list">${options[key].map((opt,i)=>`<button type="button" class="choice y3-reason-choice ${(draft[key]||s.l2[key])===opt.value?'selected':''}" data-sophia-action="country-note" data-note-key="${e(key)}" data-note-value="${e(opt.value)}" ${complete?'disabled':''}><span><b>${'ABC'[i]}</b> ${e(opt.label)}</span></button>`).join('')}</div></article>`;
 const bothPicked=!!((draft.priority||s.l2.priority)&&(draft.selectedWhy||s.l2.selectedWhy));
 const feedback=s.l2.noteFeedback?`<div class="y3-inline-feedback ${complete?'y3-success':'y3-order-hint'} ${s.l2.noteRevealed?'y3-feedback-reveal':''}" role="status" aria-live="polite">${s.l2.noteRevealed?`<strong>Correct answers after five tries:</strong><p><strong>What your country wants:</strong> ${e(c.wants)}</p><p><strong>Why it matters:</strong> ${e(c.why)}</p><p>Look back at your country reading and see how these ideas match.</p>`:complete?'Your two ideas fit the country reading. Good thinking!':`Some ideas still need thinking about. Read what the country is worried about, then compare both choices. <strong>${remainingTries({wrongAttempts:s.l2.noteWrongAttempts})} tries left.</strong> After five incorrect checks, you will see the two answers.`}</div>`:'';
 return ctx.shell(`${ctx.taskHead('ACTIVITY 4 OF 5 · LEARN YOUR COUNTRY',`${countryName(id,ctx.M)}: find the important ideas`,'First read your country’s position. Then choose one idea in each box. Press Check my two ideas. You have five chances before the correct ideas appear.')}<div class="activity4-workspace">${y3CountrySource(id,ctx.M)}<section class="task-card quiet form-stack country-notes activity4-question-panel"><div class="activity4-question-head"><p class="eyebrow">READ · THINK · CHOOSE · CHECK</p><h2>My country notes</h2></div>${choose('Which result is your country hoping for?', 'priority')}${choose('Why does this matter to your country?', 'selectedWhy')}<div class="y3-check-answer">${y3Button(complete?'✓ Both ideas checked':'Check my two ideas','check-country-notes',!bothPicked||complete?'disabled':'')}</div>${feedback}<details class="y3-thinking-clue"><summary>Thinking clue</summary><p>Look for your country’s main worry. Which choice helps with that worry, and which choice is about something different?</p></details></section>${y3IssueSource(3).replace('source-reference','source-reference activity4-unsc-reference')}</div>${y3Nav('l2-country','l2-speech1','Build my country speech',!complete,'Choose and check both ideas to continue.')}`,{energy:'low'});
}
function y3L2Speech(state,ctx){const s=ensure(state),id=s.l2.country,c=COUNTRY[id];if(!c)return ctx.shell(`${ctx.taskHead('ACTIVITY 5 · COUNTRY SPEECH','Choose a country','Go back and choose your country.')}${y3Nav('l2-country',null)}`);
 const optionSet=Y3_COUNTRY_ACTION_CHOICES[id]||[];
 const options=optionSet.map((label,i)=>({label,value:i===0?c.action:`not-${i}-${id}`}));
 // Rotate the correct choice so it does not always appear first.
 const correctPos=Object.keys(COUNTRY).indexOf(id)%3;
 const rotated=options.slice(1);rotated.splice(correctPos,0,options[0]);
 const chosen=s.l2.actionDraft||s.l2.action||'';
 const plan=`<section class="context-pin"><img src="assets/flags/${e(id)}.svg" alt="Flag of ${e(countryName(id,ctx.M))}"><div><strong>${e(countryName(id,ctx.M))}</strong><span>Think about what this country wants to protect.</span></div></section><section class="appeal-chooser modelun"><h2>1 · Choose a Council plan</h2><p class="microcopy"><strong>Step 1:</strong> Read your country’s position beside this activity. <strong>Step 2:</strong> Choose a Council plan. <strong>Step 3:</strong> Press Check my plan. You have five chances before the correct plan appears.</p>${rotated.map((option,i)=>`<button type="button" class="appeal-card ${chosen===option.value?'selected':''}" data-sophia-action="action" data-action-value="${e(option.value)}" ${s.l2.action===c.action?'disabled':''}><strong>${e(option.label)}</strong><small>${chosen===option.value?'My possible plan':`Choice ${i+1}`}</small></button>`).join('')}<div class="y3-check-answer">${y3Button(s.l2.action===c.action?'✓ Plan checked':'Check my plan','check-action',s.l2.action===c.action||!s.l2.actionDraft?'disabled':'')}</div>${s.l2.actionFeedback?`<div class="y3-inline-feedback ${s.l2.action===c.action?'y3-success':'y3-order-hint'} ${s.l2.actionRevealed?'y3-feedback-reveal':''}" role="status" aria-live="polite">${s.l2.actionRevealed?`<strong>Correct plan after five tries:</strong> ${e(optionSet[0])}. <span>${e(c.why)}</span>`:s.l2.action===c.action?'Your plan matches your country’s view. Now build your speech.':`Try again. Which plan would protect what your country cares about? <strong>${remainingTries({wrongAttempts:s.l2.actionWrongAttempts})} tries left.</strong> The correct plan appears after five incorrect checks.`}</div>`:''}</section>`;
 const backBanner=s.l3.returnToSpeech?'<section class="l3-return-to-speech-banner"><div><p class="eyebrow">LESSON 3 · SPEAKING TURN</p><strong>Make your speech here first</strong><p>When you finish the card speech, we will return to your speaking turn.</p></div></section>':'';
 return ctx.shell(`${backBanner}${ctx.taskHead('ACTIVITY 5 OF 5 · COUNTRY SPEECH','Build your country speech','No writing. First choose a Council action, then move the sentence cards into the six speech parts.')}<div class="speech-workspace l2-speech-workspace"><div class="y3-speech-main">${plan}${s.l2.action===c.action?y3BuildSpeech(state,ctx,2):`<section class="task-card quiet y3-wait-for-plan"><h2>2 · Build your speech with cards</h2><p>First choose a plan and press <strong>Check my plan</strong>. Then your sentence cards will appear.</p></section>`}</div>${y3CountrySource(id,ctx.M,'COUNTRY READING · USE THIS FOR YOUR SPEECH')}</div><nav class="workspace-nav">${y3Button('← Back','go','data-route="l2-analysis"','quiet')}<div class="nav-next">${!l2Ready(s)?'<span class="microcopy">Choose your country’s action, then move and check six cards.</span>':''}${y3Button('Save my speech →','save-country-speech',l2Ready(s)?'':'disabled')}</div></nav>`,{energy:'low'});
}
function y3L2Flow(state,ctx){const s=ensure(state);return ctx.shell(`${ctx.taskHead('ACTIVITY 5 · SPEECH FLOW','Practise reading my speech','Read your speech aloud slowly. Stop after each sentence.') }<div class="speech-workspace"><section class="task-card quiet"><p class="eyebrow">MY COUNTRY SPEECH</p><div class="l2-review-preview source-text prewrap">${e(speech2(s,ctx.M))}</div><div class="l2-flow-prep"><strong>Read it once aloud</strong><p>Speak slowly enough for other people to understand.</p></div>${y3Button(s.l2.flowRead?'✓ I practised my speech':'I read it out loud','flow-done',s.l2.flowRead?'disabled':'')}</section>${y3CountrySource(s.l2.country,ctx.M)}</div>${y3Nav('l2-speech1','l2-review','Check my speech',!s.l2.flowRead,'Read your speech aloud first.')}`,{energy:'low'});}
function y3L2Review(state,ctx){const s=ensure(state),checks=[['country','I said which country I speak for.'],['action','I asked for an action the Security Council can take.'],['clear','I arranged my speech so someone can follow it.']],i=Math.max(0,Math.min(checks.length-1,Number(s.step['l2-review'])||0)),[key,description]=checks[i],done=checks.filter(([k])=>s.l2.review[k]).length,checked=!!s.l2.review[key];
 return ctx.shell(`${ctx.taskHead('ACTIVITY 5 · DRAFT REVIEW','Review my speech draft','Read your speech, then tick each check one at a time.') }<div class="l2-review-layout"><section class="l2-review-copy task-card"><div class="l2-review-copy-heading"><div><p class="eyebrow">FULL SPEECH · ${e(countryName(s.l2.country,ctx.M))}</p><h2>My combined speech</h2><p>Read this and see if it makes sense.</p></div></div><div class="l2-review-preview" role="region" tabindex="0">${e(speech2(s,ctx.M))}</div><p>${y3Button('Edit my speech','go','data-route="l2-speech1"','secondary')}</p></section><aside class="l2-review-step task-card"><p class="eyebrow">ONE CHECK AT A TIME</p><div class="l2-review-progress"><strong>Check ${i+1} of ${checks.length}</strong><span>${done} checked</span></div><div class="l2-review-meter"><span style="width:${Math.round(done/checks.length*100)}%"></span></div><div class="l2-review-prompt"><span class="l2-review-letter">${i+1}</span><h2>Read and check</h2><p>${e(description)}</p></div><label class="l2-review-tick"><input type="checkbox" data-sophia-field="l2.review.${e(key)}" ${checked?'checked':''}><span>Yes, I checked this.</span></label><div class="l2-review-actions">${y3Button('← Previous check','review-prev',i===0?'disabled':'','quiet')}${y3Button(i===checks.length-1?'Finish reviewing →':'Next check →','review-next',checked?'':'disabled')}</div></aside></div>`,{energy:'medium'});
}
function y3L2Complete(state,ctx){const s=ensure(state);return ctx.shell(`${ctx.hero({eyebrow:'LESSON 2 COMPLETE',title:'Your country speech is ready!',lead:'Now you can speak for your country in Lesson 3.',character:'compass',bubble:'Next: present and listen.'})}<section class="handoff-folder"><div class="folder-tab">COUNTRY SPEECH FOLDER</div><div class="folder-body"><h2>${e(countryName(s.l2.country,ctx.M))}</h2><div class="handoff"><span>✓ I learned about the UN</span><span>✓ I read my country</span><span>✓ I chose a helpful action</span><span>✓ I built my speech with sentence cards</span></div><details open><summary>Read my speech</summary><p class="source-text compact-source prewrap">${e(speech2(s,ctx.M))}</p></details></div></section><section class="completion-panel"><div><h2>Keep your work</h2><p>Download your PDF or go to speaking and listening.</p></div><div class="inline-actions">${y3Button('Download Lesson 2 PDF','lesson-pdf','data-lesson="2"')}${y3Button('Printable speech PDF','speech-pdf','','secondary')}${y3Button('Go to Lesson 3 →','go','data-route="l3-intro"')}</div></section>${y3Nav('l2-review',null)}`,{energy:'high'});}
const Y3_LISTEN_CHOICES={
 opinion:[['🕊️','Countries need to stop fighting'],['🗣️','Countries need to talk to each other'],['🚢','Ships need to be safe'],['🤔','I am not sure yet']],
 want:[['🛑','Ask countries to stop attacks'],['🤝','Help countries meet for talks'],['🚢','Help keep sea routes safe'],['🔎','Find out what happened'],['🤔','I am not sure yet']],
 why:[['🧑‍🤝‍🧑','To keep people safe'],['📦','To help food and goods arrive safely'],['🕊️','To help countries make peace'],['⚖️','To treat countries fairly'],['🤔','I am not sure yet']]
};
function y3ListenerReady(w){return !!w&&[w.country,w.opinion,w.want,w.why].every(x=>value(x).length>0);}
function y3ListenerProgress(w){return [w.country,w.opinion,w.want,w.why].filter(x=>value(x)).length;}
function y3ListenerSync(w){
 const root=document.querySelector('.l3-listener-dialog');if(!root||!w)return;
 const ready=y3ListenerReady(w),save=root.querySelector('[data-sophia-action="save-listener"]');
 if(save)save.disabled=!ready;
 const note=root.querySelector('.l3-required-note');
 if(note){note.classList.toggle('ready',ready);note.textContent=ready?'Your choices are ready. Press Save this worksheet.':`${y3ListenerProgress(w)} of 4 choices made. Choose a country and one answer for each question.`;}
 const progress=root.querySelector('.y3-listen-progress');if(progress)progress.textContent=`${y3ListenerProgress(w)} of 4 choices made`;
}
function y3ListenerChoiceSet(title,key,work){
 const items=Y3_LISTEN_CHOICES[key],stored=work[key]||'',old=stored&&!items.some(item=>item[1]===stored);
 return `<section class="y3-listen-question" role="group" aria-label="${e(title)}"><h3>${e(title)}</h3><div class="y3-listen-options">${items.map(([icon,label])=>`<button type="button" data-sophia-action="listener-choice" data-listen-key="${e(key)}" data-listen-value="${e(label)}" class="y3-listen-card ${stored===label?'selected':''}" aria-pressed="${stored===label}"><span aria-hidden="true">${icon}</span><strong>${e(label)}</strong></button>`).join('')}${old?`<button type="button" data-sophia-action="listener-choice" data-listen-key="${e(key)}" data-listen-value="${e(stored)}" class="y3-listen-card selected" aria-pressed="true"><span aria-hidden="true">✓</span><strong>${e(stored)}</strong></button>`:''}</div></section>`;
}
function y3ListeningDialog(state,ctx,work){
 const ready=y3ListenerReady(work),count=y3ListenerProgress(work);
 const countryOptions=`<select data-sophia-field="l3.country" aria-label="Choose the speaker's country"><option value="">Choose a country...</option><option value="not-sure" ${work.country==='not-sure'?'selected':''}>I am not sure yet</option>${Object.entries(ctx.M.countries).map(([id,c])=>`<option value="${e(id)}" ${work.country===id?'selected':''}>${e(c.name)}</option>`).join('')}</select>`;
 return `<div class="l3-listener-overlay" role="presentation"><section class="l3-listener-dialog y3-listening-dialog" role="dialog" aria-modal="true" aria-labelledby="l3ListenTitle" aria-describedby="y3ListenHelp"><header class="l3-dialog-head"><div><p class="eyebrow">FOLLOW-ALONG WORKSHEET</p><h2 id="l3ListenTitle">Listen to this speaker</h2><p id="y3ListenHelp" class="y3-listen-instructions">Listen to the speech. Choose a country, then tap one answer for each question. You do not have to write anything.</p><div class="y3-reading-tools">${y3ReadButton('Read my instructions','listener','instructions-listening')}</div></div>${y3Button('Show me how','paige-listener','aria-label="Ask Paige how to complete this worksheet"','quiet')}${y3Button('×','cancel-listener','aria-label="Close worksheet"','quiet')}</header><div class="l3-speed-note"><span aria-hidden="true">◷</span><div><strong>Listen while the speaker is talking.</strong><small>If you are unsure, you can choose “I am not sure yet”.</small></div></div><div class="l3-listener-meta y3-listen-country-row"><label><strong>Step 1 · Which country are they speaking for?</strong>${countryOptions}</label><div class="y3-listen-name"><strong>Speaker: ${e(work.speaker||'Someone in my class')}</strong><details><summary>Know their name? Add it here (optional)</summary><input type="text" data-sophia-field="l3.speaker" value="${e(work.speaker)}" placeholder="Speaker name (optional)" maxlength="200"></details></div></div><div class="y3-listen-questions"><div class="y3-listen-heading"><h2>Step 2 · Tap one answer in each group</h2><span class="y3-listen-progress" aria-live="polite">${count} of 4 choices made</span></div>${y3ListenerChoiceSet('What do they think?', 'opinion',work)}${y3ListenerChoiceSet('What do they want the UN to do?', 'want',work)}${y3ListenerChoiceSet('Why do they want that?', 'why',work)}</div><footer class="l3-dialog-actions">${y3Button(work.saved?'Close':'Go back','cancel-listener','','secondary')}${y3Button(work.saved?'Save my changes':'Save this worksheet','save-listener',ready?'':'disabled')}</footer><p class="l3-required-note ${ready?'ready':''}" role="status">${ready?'Your choices are ready. Press Save this worksheet.':`${count} of 4 choices made. Choose a country and one answer for each question.`}</p></section></div>`;
}

function renderLesson3(state,ctx){const s=ensure(state),l=s.l3,saved=l.worksheets.map((w,i)=>({w,i})).filter(({w})=>w.saved);
 if(l.mode==='summary')return ctx.shell(`${ctx.hero({eyebrow:'LESSON 3 · PRESENT & LISTEN',title:'Speak and listen',lead:'Say your ideas and listen kindly to other people.',character:'notebook'})}${y3Goals(ctx,['We are learning to speak so other people can hear.','We are learning to find out what others think.'],['I can read my short country speech.','I can save a listening sheet for each speaker.'])}${y3Pace(3,[['Read & rehearse','15 min'],['Model listening','15 min'],['Speaking & listening','45 min'],['Review & save','15 min']])}${classroomNotice('l3')}<section class="l3-summary-card"><div class="l3-summary-heading"><p class="eyebrow">HOW THIS LESSON WORKS</p><h2>One choice for every speech</h2></div><div class="l3-summary-steps"><article><span>1</span><div><strong>Begin Lesson</strong><p>Open your speaking and listening work.</p></div></article><article><span>2</span><div><strong>Choose your job</strong><p>Choose <b>I am speaking</b> or <b>I am not speaking</b>.</p></div></article><article><span>3</span><div><strong>Repeat for every speaker</strong><p>Save a fresh sheet for each person you hear.</p></div></article></div><div class="l3-summary-actions">${y3Button('Begin Lesson →','begin-l3','','primary large')}</div></section>${y3Nav('home',null)}`,{energy:'high'});
 if(l.mode==='speaker'){
  const lines=speech2(s,ctx.M).split(/\n\s*\n/).map(v=>value(v)).filter(Boolean);
  const index=Math.max(0,Math.min(lines.length-1,Number(l.speechLine)||0));
  return ctx.shell(`${ctx.hero({eyebrow:'LESSON 3 · I AM SPEAKING',title:'Give your country speech',lead:'Read one part at a time. Press Next line when you are ready.',character:'notebook'})}<section class="l3-speaker-screen"><div class="l3-speaker-status"><span class="l3-minute-badge">MY TURN</span><div><p class="eyebrow">YOUR SPEAKING TURN</p><h2>${e(state.student.name)} · ${e(countryName(s.l2.country,ctx.M))}</h2><p>You can read, listen, or ask someone to read with you.</p></div></div>${l2Ready(s)?`<div class="l3-speaking-copy y3-speech-reader"><p class="eyebrow">YOUR SPEAKING COPY</p><div class="y3-speech-presenter" aria-label="Your speech, one sentence at a time"><p class="y3-speech-count">Line ${index+1} of ${lines.length}</p><div class="y3-speech-line-text" role="status" aria-live="polite" tabindex="-1">${e(lines[index])}</div><div class="y3-reading-tools">${y3ReadButton('Read this line to me','speech-line',`speaking-country-${s.l2.country}-${index}`)}</div><nav class="y3-speech-line-actions" aria-label="Speech line controls">${y3Button('← Previous line','speech-line-prev',index===0?'disabled':'','secondary')}${y3Button(index===lines.length-1?'Last line ✓':'Next line →','speech-line-next',index===lines.length-1?'disabled':'')}</nav></div><details class="y3-speech-full" ${l.showFull?'open':''}><summary>See my whole speech</summary><p class="source-text prewrap">${e(speech2(s,ctx.M))}</p></details></div><div class="inline-actions l3-speaker-actions">${y3Button('← Back to role choice','role-choice','','secondary')}${y3Button('Download speaking copy','speech-pdf','','secondary')}${y3Button('I finished my speech ✓','speaker-done')}</div>`:`<div class="l3-speaking-copy"><p>You have not finished arranging your country speech yet. You can build it with cards now.</p>${y3Button('Build my speech in Lesson 2 →','write-country-speech')}</div><div class="inline-actions">${y3Button('← Back to role choice','role-choice','','secondary')}</div>`}</section>`,{energy:'high'});
 }

 const count=saved.length;const cards=count?`<section class="l3-saved-analyses"><div class="l3-section-heading"><div><p class="eyebrow">COMPLETED FOLLOW-ALONG WORKSHEETS</p><h2>${count} saved</h2></div><span class="l3-progress-pill complete">${count} complete</span></div><div class="l3-analysis-list">${saved.map(({w,i},n)=>`<article class="l3-analysis-summary"><div><span>${n+1}</span><div><strong>${e(w.speaker)} · ${e(countryName(w.country,ctx.M))}</strong><small>${e(w.opinion)}</small></div></div>${y3Button('Open','edit-listener',`data-sheet="${i}"`,'quiet small')}</article>`).join('')}</div></section>`:'';
 const choice=`<section class="l3-role-card l3-role-first" aria-labelledby="y3RoleTitle"><div class="l3-role-intro"><p class="eyebrow">CHOOSE FIRST</p><h1 id="y3RoleTitle">What are you doing for this speech?</h1></div><div class="l3-role-grid"><button type="button" class="l3-role-option speaker" data-sophia-action="role-speaker"><span class="l3-role-icon" aria-hidden="true">🎙</span><strong>I am speaking</strong><small>${l2Ready(s)?'Open my speaking copy.':'I need to build my country speech first.'}</small>${l.speakingDone?'<em>My speaking turn is complete ✓</em>':''}</button><button type="button" class="l3-role-option listener" data-sophia-action="role-listener"><span class="l3-role-icon" aria-hidden="true">✎</span><strong>I am not speaking</strong><small>Open a new, blank listening worksheet.</small></button></div></section>`;
 const footer=`<section class="completion-panel l3-completion"><div><h2>When all the speeches are done</h2><p>You can listen to as many speakers as your teacher asks you to.</p></div>${y3Button('Finish Lesson 3 ✓','complete-l3')}</section>${y3Nav('home',null)}`;
 const current=l.mode==='listener'?l.worksheets[l.current]:null;
 return ctx.shell(`${choice}<section class="task-card quiet y3-practice-panel"><h2>Try two practice speakers</h2><p>Read two short sample speeches. Find out what each country thinks, asks for and why. These are practice examples, not real quotations.</p>${y3Button('Open practice speeches →','go','data-route="l3-practice"','secondary')}</section>${cards}${footer}${current?y3ListeningDialog(state,ctx,current):''}`,{energy:'high'});
}
function render(state,ctx){const s=ensure(state),r=state.route||'home';
 if(r==='home'){
  const start=['l1-intro','l2-intro','l3-intro'],titles=['The Persuasion Lab','Model UN','Present & Listen'];
  const nodes=[1,2,3].map(n=>{const st=stat(state,n),rte=state.completed?.['l'+n]?.complete?`l${n}-complete`:(n===3&&/^l3-(triad|un|country|present)$/.test(state.ui?.resumeRoute||'')?state.ui.resumeRoute:start[n-1]);return `<button class="journey-node node-${n} ${state.completed?.['l'+n]?.complete?'complete':''}" type="button" data-sophia-action="go" data-route="${rte}"><span class="node-number">${n}</span><span class="node-card"><small>${['NOTICE','APPLY','PRESENT'][n-1]}</small><strong>${titles[n-1]}</strong><em>${st.done} of ${st.total} done · ${n===1?'Persuasion':n===2?'Countries':'Speaking'}</em></span></button>`}).join('');
  return ctx.shell(`<section class="journey-map-screen"><div class="journey-message"><p class="eyebrow">${e(state.student.name)}'S LEARNING JOURNEY</p><h1>From Persuasion to Action</h1><p>Choose a lesson to start or continue.</p>${classroomNotice('home')}<div class="journey-launcher">${y3Button('Start Lesson 1 →','go','data-route="l1-intro"')}<small>Your work saves as you go.</small></div></div><svg class="journey-path" viewBox="0 0 1200 650" preserveAspectRatio="none" aria-hidden="true"><path class="journey-path-shadow" d="M120 425 C220 560, 340 520, 380 370 S510 110, 650 210 S790 530, 910 410 S1050 250, 1120 320"/><path d="M120 425 C220 560, 340 520, 380 370 S510 110, 650 210 S790 530, 910 410 S1050 250, 1120 320"/></svg>${nodes}</section>`,{energy:'high'});
 }
 if(r==='l1-intro')return y3L1Intro(state,ctx);
 if(r==='l1-video'&&(Number(s.step[r])||0)>=Q[r].length)return y3SortingTask(state,ctx,r);
 if(r==='l1-video')return y3QuestionCard(state,ctx,r,Q[r],{title:'Ethos, pathos and logos',kicker:'ACTIVITY 1 · TRUST, FEELINGS AND FACTS',instructions:'Read the source, use it to think through a new situation, then check your choice.',back:'l1-intro',pill:'TRUST · FEELINGS · FACTS'});
 if(r==='l1-reading')return y3QuestionCard(state,ctx,r,Q[r],{title:"Let's read it together",kicker:'ACTIVITY 2 · READ TOGETHER',instructions:'Read each viewpoint, think about the new situation and check your idea.',back:'l1-video',hideTeach:true});
 if(r==='l1-compare')return y3QuestionCard(state,ctx,r,Q[r],{title:'Understand different opinions',kicker:'ACTIVITY 3 · INDIVIDUAL READ & REFLECT',instructions:'Compare the viewpoints, choose a reasoned answer and check your thinking.',back:'l1-reading',source:q=>y3CompareSource(q),hideTeach:true});
 if(r==='l1-perspective')return y3L1Perspective(state,ctx);
 if(r==='l1-defence')return y3L1Defence(state,ctx);
 if(r==='l1-complete')return y3L1Complete(state,ctx);
 if(r==='l2-intro')return y3L2Intro(state,ctx);
 if(r==='l2-issue'&&(Number(s.step[r])||0)>=Q[r].length)return y3SortingTask(state,ctx,r);
 if(r==='l2-issue')return y3QuestionCard(state,ctx,r,Q[r],{title:'The problem and the United Nations',kicker:'ACTIVITY 1 & 2 · WORLD PROBLEM AND SECURITY COUNCIL',instructions:'Read the UN information, decide what fits the new problem and check your thinking.',back:'l2-intro',source:(q,i)=>y3IssueSource(i),hideTeach:true,strip:i=>`<div class="lesson2-stage-strip"><div class="lesson2-stage ${i<3?'active':'complete'}"><span>PART 1</span><strong>World problem</strong><small>Questions 1–3</small></div><div class="stage-arrow">→</div><div class="lesson2-stage ${i>=3?'active':''}"><span>PART 2</span><strong>Security Council</strong><small>Questions 4–6</small></div></div>`});
 if(r==='l2-country')return y3L2Country(state,ctx);
 if(r==='l2-analysis')return y3L2Analysis(state,ctx);
 if(r==='l2-speech1')return y3L2Speech(state,ctx);
 if(r==='l2-flow')return y3L2Flow(state,ctx);
 if(r==='l2-review')return y3L2Review(state,ctx);
 if(r==='l2-complete')return y3L2Complete(state,ctx);
 if(r==='l3-intro')return renderLesson3(state,ctx);
 if(r==='l3-practice')return y3QuestionCard(state,ctx,r,Q[r],{title:'Listen to two practice speeches',kicker:'MODEL SPEECH PRACTICE · READ & LISTEN',instructions:'Read the full practice speech, think about the speaker’s goal, then check your answer.',back:'l3-intro',source:(q,i)=>y3PracticeSource(i),hideTeach:true});
 if(r==='l3-complete')return ctx.shell(`${ctx.hero({eyebrow:'UNIT COMPLETE',title:'From persuasion to presentation',lead:'You have finished all three lessons.',character:'notebook',bubble:'Great speaking and listening!'})}<section class="completion-journey"><div><strong>1 NOTICE</strong><span>Persuasion</span></div><b>→</b><div><strong>2 APPLY</strong><span>Country speech</span></div><b>→</b><div><strong>3 PRESENT & LISTEN</strong><span>${s.l3.worksheets.filter(w=>w.saved).length} listening sheets</span></div></section><section class="completion-panel"><div><h2>Keep your work</h2><p>Download your speaking and listening work.</p></div><div class="inline-actions">${y3Button('Download Lesson 3 PDF','lesson-pdf','data-lesson="3"')}${y3Button('Download all my work','unit-pdf','','secondary')}${y3Button('Print / Save as PDF','print','','secondary')}</div></section>${y3Nav('l3-intro','home','Return to unit map')}`,{energy:'high'});
 if(r==='portfolio')return ctx.shell(`${ctx.taskHead('UNIT PORTFOLIO','Review and export your work','Save your work from all three lessons.') }<section class="portfolio-preview"><div><h2>Lesson 1 - Notice</h2><p><strong>Person:</strong> ${e(s.l1.perspective||'Not chosen')}</p><p class="prewrap">${l1Ready(s)?e(speech1(s)):'No speech draft yet.'}</p></div><div><h2>Lesson 2 - Apply</h2><p><strong>Country:</strong> ${e(countryName(s.l2.country,ctx.M))}</p><p class="prewrap">${l2Ready(s)?e(speech2(s,ctx.M)):'No speech draft yet.'}</p></div><div><h2>Lesson 3 - Present & Listen</h2><p><strong>Listening sheets:</strong> ${s.l3.worksheets.filter(w=>w.saved).length}</p></div></section><div class="download-panel">${y3Button('Download all my work as PDF','unit-pdf')}${y3Button('Print / Save as PDF','print','','secondary')}${y3Button('Download Lesson 3 PDF','lesson-pdf','data-lesson="3"','secondary')}</div>${y3Nav('home',null)}`,{energy:'low'});
 return ctx.shell(`${ctx.taskHead('MY LESSONS','Find my lessons','Use the home button to choose a lesson.')}${y3Nav('home',null)}`);
}
// One help question at a time, reflecting the ACTUAL Year 3 task on the screen.
function help(state,M){
 const s=ensure(state),r=state.route,answers=Q[r];
 const qs=r==='l2-analysis'&&s.l2.country?countryQuestions(s.l2.country,M||window.ModelUNContent):answers;
 if(qs&&(Number(s.step[r])||0)<qs.length){
  const q=qs[Math.max(0,Math.min((Number(s.step[r])||0),qs.length-1))];
  const tried=Number(s.quiz[r]?.[q.id]?.tries)||0;
  const hints=['Tell me what the question is asking in your own words.',
   'Look at the reading. Find ONE piece of information that fits the question.',
   tried?'Which choice matches your clue? If not, cross out one that does not fit.':'Think about why your choice fits before you check.'];
  return {id:q.id,label:'Your thinking question',original:q.ask,simple:q.ask,
   whatToDo:'Read the source beside this question. Choose a possible answer, explain your reason aloud, then press Check my thinking.',hints};
 }
 const byRoute={
 'l1-perspective':['Whose idea will I share?','Read your person’s story, try an example, then check why it matches.'],
 'l1-defence':['What should I say?','Move sentence cards into the six speech parts, check the order and read them aloud.'],
 'l2-country':['Which country do I represent?','Choose the country your teacher gave you.'],
 'l2-analysis':['What does my country think?','Use the country reading to work through new situations. Check only after choosing your reason.'],
 'l2-speech1':['What should the UN do?','Choose an action that matches your country, then arrange six speech cards.'],
 'l2-flow':['How should I practise?','Read your speech slowly out loud, then press the practice button.'],
 'l2-review':['How do I check my speech?','Read each line, and tick it when your speech does that thing.'],
 'l3-practice':['What did the practice speaker say?','Read the whole model speech beside the question, then choose the idea that matches.'],
 'l3-intro':['Am I speaking or listening?','Choose the speaking button if it is your turn. Choose listening for a new blank sheet.']
 };
 const p=byRoute[r]||['What do I do next?','Read this page, then press the next button when you are ready.'];
 return {label:'My question',original:p[0],simple:p[0],whatToDo:p[1],hints:[p[1]]};
}
function paige(state){return `<p>I am Paige Pointer. I will help you!</p><p>${e(help(state).whatToDo)}</p><p>Look for the big coloured button when you are ready for the next step.</p>`;}
function lexicon(term){const q=value(term).toLocaleLowerCase('en-NZ').replace(/[?.!,;:]/g,'');if(!q)return '<p>Type a tricky word, such as <strong>peace</strong> or <strong>persuade</strong>.</p>';if(VOCAB[q])return `<article class="dictionary-definition"><strong>${e(term)}</strong><p>${e(VOCAB[q])}</p></article>`;const match=Object.keys(VOCAB).find(k=>k.startsWith(q)||q.startsWith(k+' '));if(match)return `<article class="dictionary-definition"><strong>${e(match)}</strong><p>${e(VOCAB[match])}</p></article>`;return `<p>I do not know that word yet. Try a shorter word or ask your teacher.</p>`;}
const update=(state,fn)=>{const s=ensure(state);fn(s);return s;};
function handleClick(b,state,services){
 const s=ensure(state),act=b.dataset.sophiaAction;if(!act)return false;
 const {go,render,save,flash,downloadLesson,downloadSpeech,downloadUnit,print}=services;
 const refresh=()=>{y3StopAudio();save();render();};
 switch(act){
 case 'read-aloud':{y3PlayReading(b,{flash});return true;}
 case 'help-choice':{
  const route=b.dataset.questionRoute,id=b.dataset.questionId,r=s.quiz[route]?.[id];
  if(r&&!r.ok&&r.last!==undefined){r.helpLevel=Math.min(2,(Number(r.helpLevel)||0)+1);refresh();}return true;
 }
 case 'go':{y3StopAudio();
  const target=b.dataset.route||'home',mappings={'l1-video':['l1','intro'],'l2-issue':['l2','intro']};
  if(mappings[target])state.completed[mappings[target][0]][mappings[target][1]]=true;
  if(target==='l1-defence'&&s.l1.perspective&&s.l1.reason===PERSPECTIVES[s.l1.perspective]?.easy)state.completed.l1.perspective=true;
  if(target==='l2-speech1'&&s.l2.country&&countryQuestions(s.l2.country,window.ModelUNContent).every(q=>s.quiz['l2-analysis']?.[q.id]?.ok)&&s.l2.priority===COUNTRY[s.l2.country]?.wants)state.completed.l2.analysis=true;
  if(target==='l2-analysis'&&!s.l2.country){flash('Choose your country first.');return true;}
  if(target==='l2-speech1'&&!s.l2.country){flash('Choose your country first.');return true;}
  save();go(target);return true;
 }
 case 'reading-tab':{
  const i=Number(b.dataset.readingIndex);if(Number.isInteger(i)&&i>=0&&i<Q['l1-reading'].length){s.step['l1-reading']=i;refresh();}return true;
 }
 case 'l1-appeal':{const a=b.dataset.appeal;if(['ethos','pathos','logos'].includes(a)){s.l1.appeal=a;refresh();}return true;}
 case 'reason-choice':{
  if(s.l1.reason===PERSPECTIVES[s.l1.perspective]?.easy)return true;
  s.l1.reasonPick=b.dataset.choiceText||'';s.l1.reason='';s.l1.reasonFeedback=false;
  s.l1.board={placements:{},selected:'',checked:false,feedback:false};s.l1.practised=false;
  state.completed.l1.defence=false;refresh();return true;
 }
 case 'reason-check':{
  if(!s.l1.reasonPick||!PERSPECTIVES[s.l1.perspective])return true;
  const correct=PERSPECTIVES[s.l1.perspective].easy,matched=s.l1.reasonPick===correct;
  s.l1.reasonTries=(Number(s.l1.reasonTries)||0)+1;
  if(!matched)s.l1.reasonWrongAttempts=badAttempts({wrongAttempts:s.l1.reasonWrongAttempts})+1;
  s.l1.reasonRevealed=!matched&&s.l1.reasonWrongAttempts>=Y3_MAX_WRONG;
  s.l1.reason=matched||s.l1.reasonRevealed?correct:'';
  if(s.l1.reasonRevealed)s.l1.reasonPick=correct;
  s.l1.reasonFeedback=true;refresh();return true;
 }
 case 'country-note':{
  const key=b.dataset.noteKey;if(!['priority','selectedWhy'].includes(key))return true;
  if(!s.l2.noteDraft)s.l2.noteDraft={};
  if(s.l2.priority===COUNTRY[s.l2.country]?.wants&&s.l2.selectedWhy===COUNTRY[s.l2.country]?.why)return true;
  s.l2.noteDraft[key]=b.dataset.noteValue||'';s.l2[key]='';s.l2.noteFeedback=false;
  s.l2.board={placements:{},selected:'',checked:false,feedback:false};
  state.completed.l2.analysis=false;state.completed.l2.speech1=false;refresh();return true;
 }
 case 'check-country-notes':{
  const country=COUNTRY[s.l2.country],d=s.l2.noteDraft||{};
  if(!country||!(d.priority||s.l2.priority)||!(d.selectedWhy||s.l2.selectedWhy))return true;
  s.l2.noteTries=(Number(s.l2.noteTries)||0)+1;
  const wanted=(d.priority||s.l2.priority)===country.wants,why=(d.selectedWhy||s.l2.selectedWhy)===country.why;
  if(!wanted||!why)s.l2.noteWrongAttempts=badAttempts({wrongAttempts:s.l2.noteWrongAttempts})+1;
  s.l2.noteRevealed=(!wanted||!why)&&s.l2.noteWrongAttempts>=Y3_MAX_WRONG;
  s.l2.priority=wanted||s.l2.noteRevealed?country.wants:'';
  s.l2.selectedWhy=why||s.l2.noteRevealed?country.why:'';
  if(s.l2.noteRevealed)s.l2.noteDraft={priority:country.wants,selectedWhy:country.why};
  s.l2.noteFeedback=true;refresh();return true;
 }
 case 'select-card':{
  const level=state.route==='l1-defence'?1:2,x=level===1?s.l1:s.l2,card=b.dataset.sophiaCard,all=y3BoardCards(level,s,window.ModelUNContent);
  if(!all.some(c=>c.id===card)||y3BoardStatus(s,level,window.ModelUNContent).complete)return true;x.board.selected=x.board.selected===card?'':card;refresh();return true;
 }
 case 'place-slot':{
  const level=Number(b.dataset.speechLesson),x=level===1?s.l1:s.l2,slot=b.dataset.speechSlot,slots=level===1?Y3_L1_SLOTS:Y3_L2_SLOTS;
  if(!x||!slots.some(([key])=>key===slot)||y3BoardStatus(s,level,window.ModelUNContent).complete)return true;
  const card=b.dataset.sophiaDraggedCard||x.board.selected;
  if(!card){if(x.board.placements[slot]){x.board.selected=x.board.placements[slot];refresh();}return true;}
  if(!y3BoardCards(level,s,window.ModelUNContent).some(c=>c.id===card))return true;
  for(const key of Object.keys(x.board.placements)){if(x.board.placements[key]===card)delete x.board.placements[key];}
  x.board.placements[slot]=card;x.board.selected='';x.board.checked=false;x.board.feedback=false;
  if(level===1){x.practised=false;state.completed.l1.defence=false;}else{state.completed.l2.speech1=false;x.flowRead=false;x.review={country:false,action:false,clear:false};}
  refresh();return true;
 }
 case 'check-board':{
  const level=Number(b.dataset.speechLesson),x=level===1?s.l1:s.l2;if(!x)return true;
  const status=y3BoardStatus(s,level,window.ModelUNContent);if(status.complete)return true;if(status.filled!==status.total){flash('Move one card into every box first.');return true;}
  x.board.feedback=true;x.board.attempts=(Number(x.board.attempts)||0)+1;
  const good=status.accurate&&(level===1||x.action===COUNTRY[x.country]?.action);
  if(!good)x.board.wrongAttempts=badAttempts(x.board)+1;
  x.board.revealed=!good&&x.board.wrongAttempts>=Y3_MAX_WRONG;
  if(x.board.revealed){x.board.placements=Object.fromEntries((level===1?Y3_L1_SLOTS:Y3_L2_SLOTS).map(([key])=>[key,key]));x.board.selected='';}
  x.board.checked=good||x.board.revealed;
  if(level===2&&!x.board.checked&&x.action!==COUNTRY[x.country]?.action)flash('Choose the action that matches your country’s reading.');
  refresh();return true;
 }
 case 'practise-l1':{if(l1Ready(s)){s.l1.practised=true;refresh();}return true;}
 case 'sort-card':{
  const r=state.route,rec=s.sort[r]||(s.sort[r]={placements:{},selected:'',checked:false,feedback:false}),card=b.dataset.sophiaCard;
  if(!Y3_SORTS[r]?.cards.some(c=>c.id===card)||y3SortStatus(s,r).complete)return true;rec.selected=rec.selected===card?'':card;refresh();return true;
 }
 case 'sort-bin':{
  const r=b.dataset.sortRoute,rec=s.sort[r]||(s.sort[r]={placements:{},selected:'',checked:false,feedback:false}),card=b.dataset.sophiaDraggedCard||rec.selected,bin=b.dataset.bin;
  if(!Y3_SORTS[r]?.cards.some(c=>c.id===card)||!Y3_SORTS[r]?.bins.some(c=>c[0]===bin))return true;
  if(y3SortStatus(s,r).complete)return true;
  rec.placements[card]=bin;rec.selected='';rec.checked=false;rec.feedback=false;refresh();return true;
 }
 case 'sort-check':{
  const r=b.dataset.sortRoute,rec=s.sort[r],status=y3SortStatus(s,r);if(!rec||status.complete||status.filled!==status.total)return true;
  rec.feedback=true;rec.attempts=(Number(rec.attempts)||0)+1;
  if(!status.accurate)rec.wrongAttempts=badAttempts(rec)+1;
  rec.revealed=!status.accurate&&rec.wrongAttempts>=Y3_MAX_WRONG;
  if(rec.revealed){rec.placements=Object.fromEntries(Y3_SORTS[r].cards.map(c=>[c.id,c.bin]));rec.selected='';}
  rec.checked=status.accurate||rec.revealed;refresh();return true;
 }
 case 'sort-finish':{
  const r=b.dataset.sortRoute;if(!y3SortStatus(s,r).complete)return true;
  const map={'l1-video':['l1','video'],'l2-issue':['l2','issue']};if(map[r])state.completed[map[r][0]][map[r][1]]=true;
  save();go(ROUTES[r].next);return true;
 }
 case 'review-prev':{s.step['l2-review']=Math.max(0,(Number(s.step['l2-review'])||0)-1);refresh();return true;}
 case 'review-next':{
  const checks=['country','action','clear'],i=Math.max(0,Math.min(2,Number(s.step['l2-review'])||0));if(!s.l2.review[checks[i]])return true;
  if(i<2){s.step['l2-review']=i+1;refresh();}else if(checks.every(k=>s.l2.review[k])){state.completed.l2.complete=true;state.completed.l2.speech1=true;save();go('l2-complete');}return true;
 }
 case 'check-answer':{
  const route=b.dataset.questionRoute,id=b.dataset.questionId;
  const questions=route==='l2-analysis'?countryQuestions(s.l2.country,window.ModelUNContent):(Q[route]||[]);
  const q=questions.find(x=>x.id===id),prev=s.quiz[route]?.[id]||{};
  if(!q||prev.ok||!Number.isInteger(prev.pick))return true;
  const correct=prev.pick===q.correct,wrong=badAttempts(prev)+(correct?0:1);
  const revealed=!correct&&wrong>=Y3_MAX_WRONG;
  s.quiz[route][id]={...prev,last:revealed?q.correct:prev.pick,pick:revealed?q.correct:prev.pick,lastWrong:revealed?prev.pick:prev.lastWrong,ok:correct||revealed,revealed,wrongAttempts:wrong,tries:(Number(prev.tries)||0)+1,version:3};
  refresh();return true;
 }
 case 'choose':{
  const r=b.dataset.questionRoute,qs=r==='l2-analysis'?countryQuestions(s.l2.country,window.ModelUNContent):Q[r]||[];
  const q=qs.find(q=>q.id===b.dataset.questionId),idx=Number(b.dataset.option);if(!q||!Number.isInteger(idx)||idx<0||idx>=q.options.length)return true;
  if(!s.quiz[r])s.quiz[r]={};s.quiz[r][q.id]={last:idx,ok:idx===q.correct};refresh();return true;
 }
 case 'previous':{const r=b.dataset.questionRoute;s.step[r]=Math.max(0,(s.step[r]||0)-1);refresh();return true;}
 case 'quiz-next':{
  const r=b.dataset.questionRoute,qs=r==='l2-analysis'?countryQuestions(s.l2.country,window.ModelUNContent):Q[r]||[],i=Math.min(qs.length-1,s.step[r]||0);
  if(!s.quiz[r]?.[qs[i].id]?.ok)return true;
  if(i===qs.length-1&&!qs.every(q=>s.quiz[r]?.[q.id]?.ok)){s.step[r]=qs.findIndex(q=>!s.quiz[r]?.[q.id]?.ok);refresh();flash('Please finish the other questions too.');return true;}
  if(i<qs.length-1){s.step[r]=i+1;refresh();return true;}
  if(r==='l2-analysis'||r==='l1-video'||r==='l2-issue'){s.step[r]=qs.length;refresh();return true;}
  if(r==='l3-practice'){state.completed.l3.practice=true;s.l3.mode='choice';save();go('l3-intro');return true;}
  const map={'l1-reading':['l1','reading'],'l1-compare':['l1','compare']};if(map[r])state.completed[map[r][0]][map[r][1]]=true;
  save();go(ROUTES[r].next);return true;
 }
 case 'country':{
  const id=b.dataset.countryId;if(!COUNTRY[id])return true;
  if(s.l2.country&&id!==s.l2.country&&(s.l2.action||s.l2.priority||s.l3.worksheets.length)){
   if(!window.confirm('Change country? Your old country speech and listening sheets will be cleared.'))return true;
   s.l2={...EMPTY().l2,country:id};s.l3=EMPTY().l3;s.step['l2-analysis']=0;s.quiz['l2-analysis']={};state.completed.l2.analysis=false;state.completed.l2.speech1=false;state.completed.l2.complete=false;state.completed.l3.intro=false;state.completed.l3.complete=false;
  }
  s.l2.country=id;state.l2.country=id;state.completed.l2.country=true;refresh();return true;
 }
 case 'complete-l1':{
  if(!l1Ready(s)||y3HasBoard(s,1)&&!s.l1.practised){flash('Check the cards and practise saying the speech first.');return true;}
  state.completed.l1.perspective=true;state.completed.l1.defence=true;state.completed.l1.complete=true;save();go('l1-complete');return true;
 }
 case 'action':{
  if(s.l2.action===COUNTRY[s.l2.country]?.action)return true;
  s.l2.actionDraft=b.dataset.actionValue||'';
  s.l2.action='';s.l2.actionFeedback=false;
  s.l2.board.checked=false;s.l2.board.feedback=false;
  s.l2.review={country:false,action:false,clear:false};s.l2.flowRead=false;
  refresh();return true;
 }
 case 'check-action':{
  if(!s.l2.actionDraft)return true;
  s.l2.actionTries=(Number(s.l2.actionTries)||0)+1;
  const target=COUNTRY[s.l2.country]?.action,matched=s.l2.actionDraft===target;
  if(!matched)s.l2.actionWrongAttempts=badAttempts({wrongAttempts:s.l2.actionWrongAttempts})+1;
  s.l2.actionRevealed=!matched&&s.l2.actionWrongAttempts>=Y3_MAX_WRONG;
  s.l2.action=matched||s.l2.actionRevealed?target:'';
  if(s.l2.actionRevealed)s.l2.actionDraft=target;
  s.l2.actionFeedback=true;refresh();return true;
 }
 case 'save-country-speech':{
  if(!l2Ready(s)){flash('Choose a matching action and check all six cards first.');return true;}
  state.completed.l2.analysis=true;state.completed.l2.speech1=true;save();
  if(s.l3.returnToSpeech){s.l3.returnToSpeech=false;s.l3.mode='speaker';go('l3-intro');}else go('l2-flow');return true;
 }
 case 'flow-done':{s.l2.flowRead=true;refresh();return true;}
 case 'complete-l2':{if(!l2Ready(s)||!Object.values(s.l2.review).every(Boolean)){flash('Finish your speech and checks.');return true;}state.completed.l2.complete=true;state.completed.l2.speech1=true;save();go('l2-complete');return true;}
 case 'begin-l3':{y3StopAudio();state.completed.l3.intro=true;s.l3.mode='choice';refresh();return true;}
 case 'role-speaker':{y3StopAudio();s.l3.mode='speaker';refresh();return true;}
 case 'role-listener':{s.l3.worksheets.push({speaker:`Speaker ${s.l3.worksheets.filter(w=>w.saved).length+1}`,country:'',opinion:'',want:'',why:'',saved:false,completedAt:''});s.l3.current=s.l3.worksheets.length-1;s.l3.mode='listener';refresh();return true;}
 case 'role-choice':{y3StopAudio();s.l3.mode='choice';s.l3.current=null;refresh();return true;}
 case 'l3-summary':{s.l3.mode='summary';refresh();return true;}
 case 'write-country-speech':{s.l3.returnToSpeech=true;save();go('l2-speech1');return true;}
 case 'speech-line-next':{s.l3.speechLine=Math.min((speech2(s,window.ModelUNContent).split(/\n\s*\n/).filter(Boolean).length)-1,(Number(s.l3.speechLine)||0)+1);y3StopAudio();refresh();return true;}
 case 'speech-line-prev':{s.l3.speechLine=Math.max(0,(Number(s.l3.speechLine)||0)-1);y3StopAudio();refresh();return true;}
 case 'speech-show-all':{s.l3.showFull=!s.l3.showFull;refresh();return true;}
 case 'speaker-done':{y3StopAudio();s.l3.speakingDone=true;s.l3.mode='choice';refresh();flash('Well done! Your speaking turn is saved.');return true;}
 case 'listener-choice':{
  const w=s.l3.worksheets[s.l3.current],key=b.dataset.listenKey,v=b.dataset.listenValue;
  if(!w||!Y3_LISTEN_CHOICES[key]||!value(v))return true;
  w[key]=v;
  const group=b.closest('.y3-listen-question');for(const option of group.querySelectorAll('.y3-listen-card')){const selected=option.dataset.listenValue===v;option.classList.toggle('selected',selected);option.setAttribute('aria-pressed',String(selected));}
  save();y3ListenerSync(w);return true;
 }
 case 'cancel-listener':{y3StopAudio();const i=s.l3.current;if(Number.isInteger(i)&&!s.l3.worksheets[i]?.saved)s.l3.worksheets.splice(i,1);s.l3.current=null;s.l3.mode='choice';refresh();return true;}
 case 'save-listener':{const w=s.l3.worksheets[s.l3.current];if(!y3ListenerReady(w)){flash('Choose a country and tap one answer in each group.');return true;}w.speaker=value(w.speaker)||`Speaker ${s.l3.current+1}`;w.saved=true;w.completedAt=w.completedAt||new Date().toISOString();s.l3.current=null;s.l3.mode='choice';refresh();flash('Listening sheet saved. Start a new blank sheet for the next speaker.');return true;}
 case 'edit-listener':{const i=Number(b.dataset.sheet);if(!s.l3.worksheets[i]?.saved)return true;s.l3.current=i;s.l3.mode='listener';refresh();return true;}
 case 'complete-l3':{state.completed.l3.intro=true;state.completed.l3.complete=true;save();go('l3-complete');return true;}
 case 'lesson-pdf':{downloadLesson(Number(b.dataset.lesson));return true;}
 case 'speech-pdf':{downloadSpeech();return true;}
 case 'unit-pdf':{downloadUnit();return true;}
 case 'print':{print();return true;}
 case 'analysis-back':{s.step['l2-analysis']=0;refresh();return true;}
 default:return false;
 }
}
function handleInput(t,state,services){
 const field=t.dataset.sophiaField;if(!field)return false;
 const s=ensure(state),v=t.type==='checkbox'?!!t.checked:t.value;
 if(field.startsWith('l3.')){
  const w=s.l3.worksheets[s.l3.current];if(w)w[field.slice(3)]=v;
  // No typing is required. Keep choice and Save status live without rebuilding the dialog.
  y3ListenerSync(w);
 }else{
  const keys=field.split('.');let obj=s;for(const k of keys.slice(0,-1)){if(!obj[k]||typeof obj[k]!=='object')obj[k]={};obj=obj[k]}
  obj[keys.at(-1)]=v;if(field.startsWith('l2.speechParts.'))s.l2.review={country:false,action:false,clear:false};
 }
 services.save();return true;
}
function handleChange(t,state,services){
 if(t.dataset.sophiaAnswer!==undefined){
  const route=t.dataset.sophiaAnswer,questionId=t.dataset.questionId,s=ensure(state);
  const qs=route==='l2-analysis'?countryQuestions(s.l2.country,window.ModelUNContent):(Q[route]||[]);
  const q=qs.find(x=>x.id===questionId),n=Number(t.value);
  if(!q||!Number.isInteger(n)||n<0||n>=q.options.length)return false;
  if(!s.quiz[route])s.quiz[route]={};
  const prev=s.quiz[route][questionId]||{};
  if(prev.ok)return true;
  // Selection is NOT graded. Sophia must decide to check her idea.
  s.quiz[route][questionId]={...prev,pick:n,last:undefined,ok:false,version:2};
  services.save();services.render();return true;
 }
 if(t.dataset.sophiaField===undefined)return false;
 const field=t.dataset.sophiaField;
 if(field==='l1.perspective'&&t.value!==ensure(state).l1.perspective){const s=ensure(state);s.l1.reason='';s.l1.reasonPick='';s.l1.reasonFeedback=false;s.l1.reasonWrongAttempts=0;s.l1.reasonRevealed=false;s.l1.speechParts={hello:'',reason:'',ask:''};s.l1.board={placements:{},selected:'',checked:false,feedback:false};s.l1.practised=false;state.completed.l1.perspective=false;state.completed.l1.defence=false;}
 // Do not replace the active listening worksheet when a text field loses focus.
 // Its input event already saves each change and enables Save live; rebuilding
 // this dialog on blur can discard the next field's focus and typed answer.
 const handled=handleInput(t,state,services);
 if(!field.startsWith('l3.'))services.render();
 return handled;
}
window.SophiaPath={isSophia,COUNTRY,countryQuestions,PERSPECTIVES,VOCAB,Q,ROUTES,EMPTY,ensure,render,handleClick,handleInput,handleChange,help,paige,lexicon,speech1,speech2,l1Ready,l2Ready,boardSummary,y3BoardStatus,y3SortStatus,stat};
})();
