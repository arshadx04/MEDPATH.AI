const test = require('node:test');
const assert = require('node:assert/strict');
const phase2 = require('../knowledge-engine.js');
const adaptive = require('../adaptive-learning.js');

function resultFrom(responses, completedAt = '2026-11-29T10:00:00.000Z') {
  return { responses, analysis: phase2.analyze(responses), completedAt };
}

function weakCardiacResults() {
  return resultFrom({ 'mp-01': 0, 'mp-02': 0, 'ch-01': 1, 'ap-01': 1, 'ap-02': 0, 'ap-03': 0, 'co-01': 0, 'co-02': 0, 'co-03': 1, 'ecg-01': 0, 'ecg-02': 0 });
}

test('roadmap is empty without real Phase 2 results and uses actual result metrics when available', () => {
  assert.deepEqual(adaptive.buildRoadmap(null).items, []);
  const result = weakCardiacResults();
  const roadmap = adaptive.buildRoadmap(result);
  assert.ok(roadmap.items.length > 0);
  const membrane = roadmap.items.find(item => item.id === 'membrane');
  assert.equal(membrane.correct, result.analysis.topics.membrane.correct);
  assert.equal(membrane.incorrect, result.analysis.topics.membrane.incorrect);
  assert.match(membrane.reason, /latest assessment shows/);
});

test('roadmap recalculates analysis from submitted answers instead of trusting stored score summaries', () => {
  const result = weakCardiacResults();
  const forgedSummary = { ...result, analysis: phase2.analyze(Object.fromEntries(phase2.QUESTIONS.map(question => [question.id, question.answer]))) };
  const roadmap = adaptive.buildRoadmap(forgedSummary);
  const ecg = roadmap.items.find(item => item.id === 'ecg');
  assert.ok(ecg);
  assert.equal(ecg.correct, result.analysis.topics.ecg.correct);
  assert.equal(ecg.incorrect, result.analysis.topics.ecg.incorrect);
});

test('priority score increases for measured weakness and weak downstream dependencies', () => {
  const result = weakCardiacResults();
  const weakIds = new Set(result.analysis.weakTopics.map(topic => topic.id));
  const membrane = adaptive.priorityFor('membrane', result.analysis, weakIds);
  const ecg = adaptive.priorityFor('ecg', result.analysis, weakIds);
  assert.ok(membrane.score > ecg.score);
  assert.equal(membrane.priority, 'High');
  assert.equal(membrane.weakDependents.length > 0, true);
});

test('roadmap sequence respects prerequisite order and exposes objectives and study times', () => {
  const roadmap = adaptive.buildRoadmap(weakCardiacResults());
  const indexes = Object.fromEntries(roadmap.items.map((item, index) => [item.id, index]));
  for (const item of roadmap.items) {
    for (const prerequisiteId of item.prerequisites) {
      if (indexes[prerequisiteId] !== undefined) assert.ok(indexes[prerequisiteId] < indexes[item.id]);
    }
    assert.ok(item.objectives.length > 0);
    assert.ok(item.minutes > 0);
    assert.ok(['High','Medium','Low'].includes(item.priority));
  }
});

test('topic completion hides a resolved recommendation until a newer reassessment finds the gap again', () => {
  const result = resultFrom({ 'ecg-01': 0, 'ecg-02': 0 });
  let progress = adaptive.updateTopicProgress({}, 'ecg', 'start', '2026-11-29T10:10:00.000Z');
  progress = adaptive.updateTopicProgress(progress, 'ecg', 'complete', '2026-11-29T10:30:00.000Z');
  const afterCompletion = adaptive.buildRoadmap(result, {}, progress);
  assert.equal(afterCompletion.items.some(item => item.id === 'ecg'), false);
  const reassessed = resultFrom({ 'ecg-01': 0, 'ecg-02': 0 }, '2026-11-29T11:00:00.000Z');
  const reopened = adaptive.buildRoadmap(reassessed, {}, progress);
  assert.equal(reopened.items.find(item => item.id === 'ecg').status, 'revisit');
});

test('topic progress supports start, completion, and reopening', () => {
  let state = adaptive.updateTopicProgress({}, 'action', 'start', '2026-11-29T10:00:00.000Z');
  assert.equal(state.action.status, 'in-progress');
  state = adaptive.updateTopicProgress(state, 'action', 'complete', '2026-11-29T10:20:00.000Z');
  assert.equal(state.action.status, 'completed');
  assert.equal(state.action.completedAt, '2026-11-29T10:20:00.000Z');
  state = adaptive.updateTopicProgress(state, 'action', 'reopen', '2026-11-29T10:30:00.000Z');
  assert.equal(state.action.status, 'in-progress');
  assert.equal(state.action.completedAt, null);
});

test('learning progress persists through the supplied storage adapter', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const progress = adaptive.updateTopicProgress({}, 'membrane', 'complete', '2026-11-29T10:00:00.000Z');
  adaptive.saveProgress(storage, progress);
  assert.deepEqual(adaptive.loadProgress(storage), progress);
});

test('malformed progress storage returns an empty safe shape and ignores invalid topic records', () => {
  const storage = { getItem: () => '{bad json', setItem() {} };
  assert.deepEqual(adaptive.loadProgress(storage), {});
  const shaped = { getItem: () => JSON.stringify(['not', 'a', 'progress', 'object']), setItem() {} };
  assert.deepEqual(adaptive.loadProgress(shaped), {});
  const invalidRecord = { getItem: () => JSON.stringify({ ecg: null, membrane: { status: 'invented' }, action: { status: 'completed', completedAt: '2026-11-29T10:00:00.000Z' } }), setItem() {} };
  assert.deepEqual(adaptive.loadProgress(invalidRecord), { action: { status: 'completed', completedAt: '2026-11-29T10:00:00.000Z' } });
});

test('reassessment archives the previous Phase 2 result without duplicating it', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const previous = weakCardiacResults();
  const history = adaptive.archiveAssessmentResult(storage, previous);
  assert.deepEqual(history, [previous]);
  assert.deepEqual(adaptive.archiveAssessmentResult(storage, previous), [previous]);
  assert.equal(JSON.parse(values.get('medpath.assessment.history.v1')).length, 1);
});

test('concept connector contains the six required subject links with explanatory relationships', () => {
  assert.deepEqual(adaptive.CONCEPTS.map(concept => concept.subject), ['Anatomy','Physiology','Biochemistry','Pathology','Pharmacology','Clinical reasoning']);
  for (const edge of adaptive.CONCEPT_CONNECTIONS) {
    assert.ok(edge.relationship);
    assert.ok(edge.whyItMatters);
    assert.ok(edge.prerequisites.length);
    assert.ok(edge.influence);
  }
  const detail = adaptive.getConceptDetail('pharmacology');
  assert.ok(detail.connections.some(connection => connection.relatedId === 'pathology'));
  assert.ok(detail.connections.some(connection => connection.relatedId === 'clinical-reasoning'));
});

test('profile goals and chosen subjects transparently adjust tie-breaking priority', () => {
  const result = weakCardiacResults();
  const weakIds = new Set(result.analysis.weakTopics.map(topic => topic.id));
  const neutral = adaptive.priorityFor('ecg', result.analysis, weakIds, {});
  const personalized = adaptive.priorityFor('ecg', result.analysis, weakIds, { subjects: ['Clinical reasoning'], goal: 'Improve clinical reasoning', interest: 'cardiology' });
  assert.ok(personalized.score > neutral.score);
  assert.equal(personalized.matches.match, true);
  assert.equal(personalized.matches.goalMatch, true);
  assert.equal(personalized.matches.interestMatch, true);
});
