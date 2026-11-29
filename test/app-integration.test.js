const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

test('browser loads Phase 2 and Phase 3 engines before the existing app', () => {
  const phase2 = html.indexOf('src="/knowledge-engine.js"');
  const phase3 = html.indexOf('src="/adaptive-learning.js"');
  const application = html.indexOf('src="/app.js"');
  assert.ok(phase2 >= 0 && phase2 < phase3 && phase3 < application);
});

test('existing dashboard dispatcher includes all Phase 3 destinations', () => {
  for (const route of ["r==='roadmap'?roadmapPage()", "r==='priority'?priorityPage()", "r==='concepts'?conceptConnectorPage()", "r==='progress'?learningProgressPage()", "r==='topic'?learningTopicPage(routeParam())"]) {
    assert.ok(app.includes(route), `Missing dashboard route integration: ${route}`);
  }
});

test('dashboard exposes roadmap, priority, connector, and progress entry points', () => {
  for (const label of ['My Learning Roadmap','Priority Topics','Concept Connector','Learning Progress']) {
    assert.ok(app.includes(label), `Missing dashboard navigation entry: ${label}`);
  }
});

test('topic actions and reassessment preserve the existing Phase 2 analysis call', () => {
  for (const action of ["action==='start-topic'", "action==='complete-topic'", "action==='reopen-topic'", "action==='restart-assessment'"]) {
    assert.ok(app.includes(action), `Missing learning action: ${action}`);
  }
  assert.match(app, /window\.MedpathKnowledge\.analyze\(attempt\.responses\|\|\{\}\)/);
  assert.match(app, /archiveAssessmentResult\(localStorage,previous,STORE\.history\)/);
});

test('assessment progress is accessible and reduced-motion preferences are honored', () => {
  assert.match(app, /role="progressbar" aria-label="Assessment progress"/);
  assert.match(app, /role="progressbar" aria-label="Roadmap completion"/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /@media\s*\(max-width:\s*720px\)/);
});
