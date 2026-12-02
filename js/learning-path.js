/*
 * Built-in curriculum selection - not a learner profile or a saved activity.
 * All lesson content lives in the app's JavaScript files. A student supplies
 * their own name on sign-in; only the first name determines their curriculum.
 * No Sophia student is pre-created or supplied with an answer/progress record.
 */
(() => {
  'use strict';
  const normalizeName = value => String(value ?? '').normalize('NFC').trim().replace(/\s+/gu, ' ');
  const firstName = value => normalizeName(value).split(' ')[0] || '';
  const isYear3Name = value => firstName(value).toLocaleLowerCase('en-NZ') === 'sophia';
  const forName = value => isYear3Name(value) ? 'year3' : 'year10';
  window.FPTALearningPath = Object.freeze({normalizeName, firstName, isYear3Name, forName});
})();
