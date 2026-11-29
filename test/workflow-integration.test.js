const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const knowledge = require('../knowledge-engine.js');
const adaptive = require('../adaptive-learning.js');

const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    snapshot() { return Object.fromEntries(values); }
  };
}

function mountApp({ localStorage = createStorage(), sessionStorage = createStorage(), hash = '#/dashboard' } = {}) {
  const listeners = {};
  let currentHash = hash;
  let formValues = {};
  const controls = new Map();
  const appRoot = { innerHTML: '' };
  const control = selector => {
    if (!controls.has(selector)) controls.set(selector, {
      value: '', textContent: '', innerHTML: '', hidden: false, style: {},
      classList: { add() {}, remove() {}, toggle() {} }
    });
    return controls.get(selector);
  };
  const document = {
    title: '',
    querySelector(selector) { return selector === '#app' ? appRoot : control(selector); },
    querySelectorAll() { return []; },
    addEventListener(type, listener) { (listeners[type] ||= []).push(listener); }
  };
  const window = {
    MedpathKnowledge: knowledge,
    MedpathAdaptive: adaptive,
    addEventListener(type, listener) { (listeners[type] ||= []).push(listener); }
  };
  const location = {};
  Object.defineProperty(location, 'hash', {
    get() { return currentHash; },
    set(value) {
      const nextHash = value.startsWith('#') ? value : `#${value}`;
      if (nextHash === currentHash) return;
      currentHash = nextHash;
      for (const listener of listeners.hashchange || []) listener();
    }
  });
  class TestFormData { get(name) { return formValues[name] ?? null; } }
  const context = { window, document, location, localStorage, sessionStorage, console, Date, FormData: TestFormData };
  vm.runInNewContext(appSource, context, { filename: 'app.js' });

  function eventTarget({ action, route, concept, topicId, targetSelector, name, value }) {
    const button = action ? { dataset: { action, topicId } } : route ? { dataset: { route } } : concept ? { dataset: { concept } } : null;
    return {
      name,
      value,
      dataset: button?.dataset || {},
      closest(selector) {
        if (selector === targetSelector) return {};
        if (selector === '[data-concept]' && concept) return { dataset: { concept } };
        if (selector === '[data-route]' && route) return { dataset: { route } };
        if (selector === '[data-action]' && action) return { dataset: { action, topicId } };
        return null;
      },
      matches() { return false; }
    };
  }

  function fire(type, detail) {
    for (const listener of listeners[type] || []) listener({ target: eventTarget(detail) });
  }

  return {
    appRoot,
    localStorage,
    sessionStorage,
    location,
    clickAction(action, topicId) { fire('click', { action, topicId }); },
    clickRoute(route) { fire('click', { route }); },
    clickSelector(selector) { fire('click', { targetSelector: selector }); },
    answer(value) { fire('change', { name: 'answer', value: String(value) }); },
    setInput(selector, value) { control(selector).value = value; },
    control(selector) { return control(selector); },
    submit(kind, values) {
      formValues = values;
      const event = { target: { id: 'auth-form', dataset: { kind }, reportValidity() { return true; } }, preventDefault() {} };
      for (const listener of listeners.submit || []) listener(event);
    },
    refresh() { for (const listener of listeners.hashchange || []) listener(); }
  };
}

function seedProfile() {
  return { 'medpath.profile.v1': JSON.stringify({ name: 'Test Student', email: 'phase4@example.invalid', subjects: ['Physiology'], goal: 'Build strong foundations' }) };
}

function seedSession() {
  return { 'medpath.session.v1': JSON.stringify({ email: 'phase4@example.invalid' }) };
}

test('assessment results flow through gaps, roadmap, learning completion, dashboard, and refresh', () => {
  const localStorage = createStorage(seedProfile());
  const sessionStorage = createStorage(seedSession());
  const app = mountApp({ localStorage, sessionStorage });

  app.clickAction('start-assessment');
  assert.match(app.appRoot.innerHTML, /Question 1 of 11/);
  for (const question of knowledge.QUESTIONS) {
    const attempt = JSON.parse(localStorage.getItem('medpath.assessment.attempt.v1'));
    assert.equal(attempt.currentIndex, knowledge.QUESTIONS.indexOf(question));
    const answer = question.topicId === 'ecg' ? (question.answer + 1) % question.options.length : question.answer;
    app.answer(answer);
    app.clickAction('next-question');
  }

  const result = JSON.parse(localStorage.getItem('medpath.assessment.result.v1'));
  assert.ok(result.analysis.weakTopics.some(topic => topic.id === 'ecg'));
  assert.equal(localStorage.getItem('medpath.assessment.attempt.v1'), null);
  assert.match(app.appRoot.innerHTML, /Assessment complete/);
  assert.match(app.appRoot.innerHTML, /Open learning roadmap/);

  app.clickRoute('gaps');
  assert.match(app.appRoot.innerHTML, /Knowledge gaps/);
  assert.match(app.appRoot.innerHTML, /Topics needing review/);
  assert.match(app.appRoot.innerHTML, /Open learning roadmap/);
  app.clickRoute('roadmap');
  assert.match(app.appRoot.innerHTML, /My Learning Roadmap/);

  const firstTopic = adaptive.buildRoadmap(result).items[0];
  assert.ok(firstTopic, 'actual weak-topic results should produce a learning sequence');
  app.clickRoute(`topic/${firstTopic.id}`);
  assert.match(app.appRoot.innerHTML, /Learning objective/);
  app.clickAction('start-topic', firstTopic.id);
  app.clickAction('complete-topic', firstTopic.id);
  assert.equal(adaptive.loadProgress(localStorage, 'medpath.learning.progress.v1')[firstTopic.id].status, 'completed');
  assert.match(app.appRoot.innerHTML, /Continue to learning roadmap/);

  app.clickRoute('dashboard');
  assert.match(app.appRoot.innerHTML, /1 topics/);
  app.clickRoute('roadmap');
  assert.match(app.appRoot.innerHTML, /Topics completed/);
  assert.match(app.appRoot.innerHTML, /<strong>1<\/strong>/);
  const restored = mountApp({ localStorage, sessionStorage, hash: '#/roadmap' });
  assert.match(restored.appRoot.innerHTML, /My Learning Roadmap/);
  assert.match(restored.appRoot.innerHTML, /Topics completed/);
  assert.match(restored.appRoot.innerHTML, /<strong>1<\/strong>/);

  restored.clickAction('restart-assessment');
  for (const question of knowledge.QUESTIONS) {
    restored.answer(question.answer);
    restored.clickAction('next-question');
  }
  const reassessed = JSON.parse(localStorage.getItem('medpath.assessment.result.v1'));
  const history = JSON.parse(localStorage.getItem('medpath.assessment.history.v1'));
  assert.equal(reassessed.analysis.weakTopics.length, 0);
  assert.equal(history.length, 1);
  assert.ok(history[0].analysis.weakTopics.some(topic => topic.id === 'ecg'));
});

test('unfinished assessment answers resume after app reload without becoming a completed result', () => {
  const localStorage = createStorage(seedProfile());
  const sessionStorage = createStorage(seedSession());
  let app = mountApp({ localStorage, sessionStorage });
  app.clickAction('start-assessment');
  app.answer(knowledge.QUESTIONS[0].answer);
  app.clickAction('next-question');

  const savedAttempt = JSON.parse(localStorage.getItem('medpath.assessment.attempt.v1'));
  assert.equal(savedAttempt.currentIndex, 1);
  assert.equal(savedAttempt.responses[knowledge.QUESTIONS[0].id], knowledge.QUESTIONS[0].answer);
  assert.equal(localStorage.getItem('medpath.assessment.result.v1'), null);

  app.clickRoute('progress');
  assert.match(app.appRoot.innerHTML, /Learning Progress/);
  app.clickAction('restart-assessment');
  const stillSaved = JSON.parse(localStorage.getItem('medpath.assessment.attempt.v1'));
  assert.equal(stillSaved.currentIndex, 1, 'reassessment should resume an unfinished attempt instead of overwriting it');
  assert.equal(stillSaved.responses[knowledge.QUESTIONS[0].id], knowledge.QUESTIONS[0].answer);

  app = mountApp({ localStorage, sessionStorage, hash: '#/assessment' });
  assert.match(app.appRoot.innerHTML, /Question 2 of 11/);
  assert.match(app.appRoot.innerHTML, /Responses save automatically in this browser/);
});

test('local profile pages never request or imply secure password authentication', () => {
  const app = mountApp({ hash: '#/signup' });
  assert.match(app.appRoot.innerHTML, /local profile only/i);
  assert.doesNotMatch(app.appRoot.innerHTML, /type="password"|name="password"/i);
});

test('fresh student signup, onboarding, dashboard, and local return flow work without collecting a password', () => {
  const localStorage = createStorage();
  const sessionStorage = createStorage();
  const app = mountApp({ localStorage, sessionStorage, hash: '#/signup' });
  app.submit('signup', { name: 'Demo Student', email: 'demo@example.invalid' });
  assert.equal(app.location.hash, '#/onboarding');
  assert.match(app.appRoot.innerHTML, /Academic context/);
  app.setInput('#course', 'MD');
  app.setInput('#year', '1st year');
  app.clickSelector('#onboard-next');
  assert.match(app.control('#onboard-subtitle').textContent, /Step 2 of 3/);
  app.setInput('#goal', 'Build strong foundations');
  app.clickSelector('#onboard-next');
  assert.match(app.control('#onboard-subtitle').textContent, /Step 3 of 3/);
  app.setInput('#preference', 'Step-by-step reasoning');
  app.setInput('#interest', 'cardiology');
  app.clickSelector('#onboard-next');
  assert.equal(app.location.hash, '#/dashboard');
  assert.match(app.appRoot.innerHTML, /Welcome, Demo/);
  assert.match(app.appRoot.innerHTML, /Start with an assessment/);
  assert.doesNotMatch(localStorage.getItem('medpath.profile.v1'), /password/i);

  app.clickAction('logout');
  app.submit('login', { email: 'demo@example.invalid' });
  assert.equal(app.location.hash, '#/dashboard');
  assert.match(app.appRoot.innerHTML, /Welcome, Demo/);
});

test('user-provided profile names are escaped before rendering in navigation', () => {
  const localStorage = createStorage({ 'medpath.profile.v1': JSON.stringify({ name: '<script>alert(1)</script>', email: 'safe@example.invalid' }) });
  const sessionStorage = createStorage({ 'medpath.session.v1': JSON.stringify({ email: 'safe@example.invalid' }) });
  const app = mountApp({ localStorage, sessionStorage });
  assert.doesNotMatch(app.appRoot.innerHTML, /<script>alert\(1\)<\/script>/);
  assert.match(app.appRoot.innerHTML, /class="avatar">&lt;/);
});

test('saved result summaries are recalculated from the persisted answers before display', () => {
  const responses = { 'ecg-01': 0, 'ecg-02': 0 };
  const allCorrectSummary = knowledge.analyze(Object.fromEntries(knowledge.QUESTIONS.map(question => [question.id, question.answer])));
  const localStorage = createStorage({
    ...seedProfile(),
    'medpath.assessment.result.v1': JSON.stringify({ responses, analysis: allCorrectSummary, completedAt: '2026-11-29T10:00:00.000Z' })
  });
  const sessionStorage = createStorage(seedSession());
  const app = mountApp({ localStorage, sessionStorage, hash: '#/gaps' });
  assert.match(app.appRoot.innerHTML, /ECG fundamentals[\s\S]*?You answered 0 of 2 attempted questions correctly/);
  assert.doesNotMatch(app.appRoot.innerHTML, /11 \/ 11 correct/);
});

test('malformed saved attempts show a recovery message and remain untouched until restart', () => {
  const invalidAttempt = JSON.stringify({ currentIndex: 400, responses: {} });
  const localStorage = createStorage({ ...seedProfile(), 'medpath.assessment.attempt.v1': invalidAttempt });
  const sessionStorage = createStorage(seedSession());
  const app = mountApp({ localStorage, sessionStorage, hash: '#/assessment' });
  assert.match(app.appRoot.innerHTML, /A saved assessment could not be read/);
  assert.equal(localStorage.getItem('medpath.assessment.attempt.v1'), invalidAttempt);
});

test('unknown routes recover to a valid dashboard route for returning students', () => {
  const app = mountApp({
    localStorage: createStorage(seedProfile()),
    sessionStorage: createStorage(seedSession()),
    hash: '#/unknown-route'
  });
  assert.equal(app.location.hash, '#/dashboard');
  assert.match(app.appRoot.innerHTML, /Welcome, Test/);
});
