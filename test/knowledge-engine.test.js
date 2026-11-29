const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../knowledge-engine.js');

test('scores correct, incorrect, and unanswered answers separately', () => {
  const result = engine.score({ 'mp-01': 1, 'mp-02': 0, 'ch-01': 0 });
  assert.equal(result.correct, 2);
  assert.equal(result.incorrect, 1);
  assert.equal(result.unanswered, engine.QUESTIONS.length - 3);
  assert.equal(result.topics.membrane.correct, 1);
  assert.equal(result.topics.membrane.incorrect, 1);
  assert.equal(result.topics.membrane.unanswered, 0);
  assert.equal(result.topics.channels.accuracyPercent, 100);
});

test('unanswered items do not become incorrect answers or weak-topic evidence', () => {
  const result = engine.analyze({});
  assert.equal(result.answered, 0);
  assert.equal(result.incorrect, 0);
  assert.equal(result.unanswered, engine.QUESTIONS.length);
  assert.equal(result.topics.membrane.status, 'unassessed');
  assert.equal(result.weakTopics.length, 0);
  assert.equal(result.recommendations.length, 0);
});

test('identifies a weak topic from actual misses and returns a transparent prerequisite sequence', () => {
  const result = engine.analyze({ 'ecg-01': 0, 'ecg-02': 0, 'co-01': 1, 'co-02': 1, 'co-03': 1 });
  assert.equal(result.topics.ecg.status, 'needs-review');
  assert.equal(result.topics.ecg.accuracyPercent, 0);
  assert.equal(result.topics.conduction.status, 'strength');
  const recommendation = result.recommendations.find(item => item.topicId === 'ecg');
  assert.ok(recommendation);
  assert.deepEqual(recommendation.prerequisites.map(item => item.id), ['membrane', 'channels', 'action', 'conduction']);
  assert.equal(recommendation.sequence.some(item => item.id === 'ecg'), true);
  assert.match(recommendation.reason, /0 of 2 attempted/);
});

test('uses the declared dependency order from foundational voltage to ECG', () => {
  assert.deepEqual(engine.prerequisiteChain('ecg'), ['membrane', 'channels', 'action', 'conduction']);
  const result = engine.analyze({ 'ecg-01': 0, 'ecg-02': 1, 'mp-01': 0, 'mp-02': 1 });
  assert.ok(result.recommendations.some(item => item.topicId === 'membrane'));
  assert.ok(result.recommendations.some(item => item.topicId === 'ecg'));
});

test('classifies a fully correct topic as a strength only when all its items were answered', () => {
  const result = engine.score({ 'mp-01': 1, 'mp-02': 1 });
  assert.equal(result.topics.membrane.status, 'strength');
  const incomplete = engine.score({ 'mp-01': 1 });
  assert.equal(incomplete.topics.membrane.status, 'developing');
  assert.equal(incomplete.topics.membrane.unanswered, 1);
});

test('assessment navigation preserves selected answers and keeps skips unanswered', () => {
  let attempt = engine.createAttempt();
  attempt = engine.recordAnswer(attempt, 'mp-01', 1);
  let moved = engine.navigateAttempt(attempt, 'next');
  attempt = moved.attempt;
  assert.equal(attempt.currentIndex, 1);
  assert.equal(attempt.responses['mp-01'], 1);
  moved = engine.navigateAttempt(attempt, 'skip');
  attempt = moved.attempt;
  assert.equal(attempt.currentIndex, 2);
  assert.equal(Object.hasOwn(attempt.responses, 'mp-02'), false);
  assert.equal(moved.finished, false);
});

test('finishing on the final question is explicit and a retake starts clean', () => {
  let attempt = engine.createAttempt();
  attempt = { ...attempt, currentIndex: engine.QUESTIONS.length - 1 };
  const finished = engine.navigateAttempt(attempt, 'next');
  assert.equal(finished.finished, true);
  const retake = engine.createAttempt();
  assert.equal(retake.currentIndex, 0);
  assert.deepEqual(retake.responses, {});
});
