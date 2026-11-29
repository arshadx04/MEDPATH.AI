(function (root, factory) {
  const phase2 = typeof module !== 'undefined' && module.exports
    ? require('./knowledge-engine.js')
    : root.MedpathKnowledge;
  const api = factory(phase2);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MedpathAdaptive = api;
})(typeof window !== 'undefined' ? window : globalThis, function (phase2) {
  const LEARNING_CONTENT = {
    membrane: {
      objective: 'Explain how ion gradients and relative membrane permeability shape a resting membrane potential.',
      lesson: 'A cell’s resting membrane voltage reflects ion concentration gradients and which ions can cross the membrane. Potassium permeability is often a major influence at rest; the Na⁺/K⁺-ATPase maintains the gradients over time.',
      minutes: 15, foundationWeight: 1,
      source: { title: 'NCBI Bookshelf: Physiology, Resting Potential', url: 'https://www.ncbi.nlm.nih.gov/books/NBK538338/' }
    },
    channels: {
      objective: 'Relate channel opening, ion direction, and membrane-voltage change.',
      lesson: 'Ion channels permit selective ion movement when open. The resulting current depends on the ion’s electrochemical gradient; changing channel permeability changes the balance that determines membrane voltage.',
      minutes: 18, foundationWeight: 0.75,
      source: { title: 'NCBI Bookshelf: Physiology, Cardiac Muscle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK572070/' }
    },
    action: {
      objective: 'Distinguish the main ionic currents in the working ventricular action-potential phases.',
      lesson: 'In working ventricular myocytes, fast Na⁺ influx drives the phase 0 upstroke, L-type Ca²⁺ influx balanced in part by K⁺ efflux supports the phase 2 plateau, and net outward K⁺ current contributes to phase 3 repolarization. Pacemaker cells have different phase behavior.',
      minutes: 25, foundationWeight: 0.5,
      source: { title: 'NCBI Bookshelf: Physiology, Cardiac Muscle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK572070/' }
    },
    conduction: {
      objective: 'Trace the normal impulse path and explain how nodal delay fits the sequence.',
      lesson: 'The impulse normally begins in the sinoatrial node, reaches the atrioventricular node, then passes through the His bundle, bundle branches, and Purkinje network. The AV nodal delay allows atrial activation to precede ventricular activation.',
      minutes: 20, foundationWeight: 0.25,
      source: { title: 'NCBI Bookshelf: Physiology, Cardiac', url: 'https://www.ncbi.nlm.nih.gov/books/NBK526089/' }
    },
    ecg: {
      objective: 'Map P wave, PR interval, and QRS to the underlying sequence of cardiac electrical activation.',
      lesson: 'The P wave reflects atrial depolarization; the PR interval runs from the start of atrial depolarization to the start of ventricular depolarization and includes AV nodal delay; the QRS primarily represents ventricular depolarization.',
      minutes: 20, foundationWeight: 0,
      source: { title: 'NCBI Bookshelf: Electrocardiogram', url: 'https://www.ncbi.nlm.nih.gov/books/NBK549803/' }
    }
  };

  const CONCEPTS = [
    {
      id: 'anatomy', name: 'Cardiac anatomy', subject: 'Anatomy',
      description: 'Chambers, valves, myocardium, and the location of specialized conduction tissue.',
      whyItMatters: 'The location and connections of the conduction structures help explain how an impulse is routed through the heart.',
      relatedConcepts: ['physiology'], prerequisites: [],
      source: { title: 'NCBI Bookshelf: Anatomy, Thorax, Heart', url: 'https://www.ncbi.nlm.nih.gov/books/NBK470256/' }
    },
    {
      id: 'physiology', name: 'Electrical activation and contraction', subject: 'Physiology',
      description: 'How cardiac impulses propagate and how electrical activation coordinates myocardial contraction.',
      whyItMatters: 'It connects the structures of the conduction system to the action potentials assessed in the knowledge check.',
      relatedConcepts: ['anatomy', 'biochemistry', 'pharmacology', 'clinical-reasoning'], prerequisites: ['anatomy'],
      source: { title: 'NCBI Bookshelf: Physiology, Cardiac Muscle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK572070/' }
    },
    {
      id: 'biochemistry', name: 'ATP and myocardial energy', subject: 'Biochemistry',
      description: 'ATP supports contraction and energy-dependent processes that maintain cellular ion gradients.',
      whyItMatters: 'Electrical activity and mechanical work depend on energy; this provides a biochemical link to cardiac function.',
      relatedConcepts: ['physiology', 'pathology'], prerequisites: ['physiology'],
      source: { title: 'NCBI Bookshelf: Physiology, Cardiac Muscle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK572070/' }
    },
    {
      id: 'pathology', name: 'Ischemia and cellular energy stress', subject: 'Pathology',
      description: 'Reduced oxygen availability can limit mitochondrial ATP production and disturb cellular energy balance.',
      whyItMatters: 'The mechanism links tissue-level oxygen supply to the cell processes that support ion homeostasis and contraction.',
      relatedConcepts: ['biochemistry', 'pharmacology'], prerequisites: ['biochemistry'],
      source: { title: 'NCBI/PMC review: Myocardial cell death during ischaemia and reperfusion injury', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7171390/' }
    },
    {
      id: 'pharmacology', name: 'Ion-channel pharmacology', subject: 'Pharmacology',
      description: 'Some cardiovascular medicines modify ion-channel currents and can therefore alter action-potential or conduction properties.',
      whyItMatters: 'Understanding the underlying channel and tissue physiology helps explain pharmacologic mechanisms; this is not medication-selection guidance.',
      relatedConcepts: ['pathology', 'physiology', 'clinical-reasoning'], prerequisites: ['physiology', 'pathology'],
      source: { title: 'NCBI Bookshelf: Antiarrhythmic Medications', url: 'https://www.ncbi.nlm.nih.gov/books/NBK482322/' }
    },
    {
      id: 'clinical-reasoning', name: 'ECG concept interpretation', subject: 'Clinical reasoning',
      description: 'Relate ECG waves and intervals to atrial and ventricular electrical activation in an educational context.',
      whyItMatters: 'It integrates anatomy, electrophysiology, energy context, and drug mechanisms while keeping an ECG as one educational data source rather than a patient diagnosis.',
      relatedConcepts: ['anatomy', 'physiology', 'pharmacology'], prerequisites: ['anatomy', 'physiology', 'pharmacology'],
      source: { title: 'NCBI Bookshelf: Electrocardiogram', url: 'https://www.ncbi.nlm.nih.gov/books/NBK549803/' }
    }
  ];

  const CONCEPT_CONNECTIONS = [
    { from: 'anatomy', to: 'physiology', relationship: 'Anatomical routing supports electrical activation.', whyItMatters: 'The positions and continuity of the SA node, AV node, His bundle, bundle branches, and Purkinje network explain the normal route of activation.', prerequisites: ['Cardiac chambers and myocardium', 'Basic membrane excitability'], influence: 'Anatomical location constrains where the impulse travels and where conduction is delayed or accelerated.' },
    { from: 'physiology', to: 'biochemistry', relationship: 'Electrical activation couples to energy-dependent contraction.', whyItMatters: 'Cardiac contraction and restoration of ion gradients require ATP, connecting membrane events with cellular energy metabolism.', prerequisites: ['Cardiac action-potential phases', 'Ion gradients'], influence: 'ATP availability supports contractile cycling and energy-dependent ion handling.' },
    { from: 'biochemistry', to: 'pathology', relationship: 'Energy limitation can disturb cellular homeostasis.', whyItMatters: 'When oxygen-dependent ATP production is limited, energy-dependent cellular processes may be impaired; this is a mechanism-level link, not an individual diagnosis.', prerequisites: ['ATP production', 'Mitochondrial oxidative metabolism'], influence: 'Energy stress can affect ion-pump function and cellular integrity.' },
    { from: 'pathology', to: 'pharmacology', relationship: 'Pathophysiology provides context for studying drug targets.', whyItMatters: 'Understanding altered tissue and cellular physiology helps explain why channel currents are studied as pharmacologic targets.', prerequisites: ['Cellular energy stress', 'Ion-channel physiology'], influence: 'Disease mechanisms frame the study of how channel-modifying agents can alter electrical properties; no treatment choice is implied.' },
    { from: 'pharmacology', to: 'clinical-reasoning', relationship: 'Channel modulation can change the electrical events represented on an ECG.', whyItMatters: 'The ECG records cardiac electrical activity, so learning how channel currents affect activation helps students reason about mechanisms without making a patient-specific interpretation.', prerequisites: ['Action potentials', 'Conduction sequence', 'Basic ECG waves and intervals'], influence: 'Drug-related channel effects may alter propagation or repolarization patterns; clinical interpretation requires context beyond this learning map.' },
    { from: 'anatomy', to: 'clinical-reasoning', relationship: 'Structure provides a framework for interpreting activation sequence.', whyItMatters: 'Understanding where activation originates and propagates makes the basic P-wave and QRS sequence more meaningful.', prerequisites: ['Conduction-system anatomy', 'Atrial and ventricular depolarization'], influence: 'Anatomical sequence provides the structural model used to explain normal ECG components.' }
  ];

  function assessmentParts(result) {
    if (!result || !result.responses || typeof result.responses !== 'object' || Array.isArray(result.responses)) return null;
    const analysis = phase2.analyze(result.responses);
    return { result: { ...result, analysis }, analysis };
  }

  function descendants(topicId) {
    return Object.keys(phase2.DEPENDENCIES).filter(id => phase2.prerequisiteChain(id).includes(topicId));
  }

  function profileMatch(topicId, profile = {}) {
    const topic = phase2.TOPICS[topicId];
    const selected = (profile.subjects || []).map(value => String(value).toLowerCase());
    const matchesPhysiology = selected.some(value => value === 'physiology' || value === 'cardiovascular physiology' || value === 'cell physiology');
    const matchesClinical = selected.some(value => value === 'clinical reasoning' || value === 'electrocardiography');
    const match = (topic.subject.includes('physiology') && matchesPhysiology) || (topicId === 'ecg' && matchesClinical);
    const goal = String(profile.goal || '').toLowerCase();
    const goalMatch = (goal.includes('foundation') && descendants(topicId).length >= 2)
      || (goal.includes('clinical reasoning') && (topicId === 'conduction' || topicId === 'ecg'))
      || (goal.includes('exam') && analysisTopicIsWeak(topicId, profile.__analysis));
    const interest = String(profile.specialty || profile.interest || '').toLowerCase();
    const interestMatch = /cardio|heart|electrocard|arrhythm/.test(interest)
      && (topicId === 'action' || topicId === 'conduction' || topicId === 'ecg');
    return { match, goalMatch, interestMatch };
  }

  function analysisTopicIsWeak(topicId, analysis) {
    return Boolean(analysis?.topics?.[topicId]?.status === 'needs-review');
  }

  function priorityFor(topicId, analysis, weakIds, profile = {}) {
    const topicResult = analysis.topics[topicId];
    const directGap = topicResult.status === 'needs-review';
    const weakDependents = descendants(topicId).filter(id => weakIds.has(id));
    const allDependents = descendants(topicId).length;
    const severity = directGap
      ? 2.5 + (topicResult.accuracy < 0.5 ? 1 : 0) + Math.min(2, Math.max(0, topicResult.incorrect - 1) * 0.5)
      : 0;
    const dependencyWeight = weakDependents.length * 1.25;
    const foundationWeight = allDependents * 0.25;
    const matches = profileMatch(topicId, { ...profile, __analysis: analysis });
    const personalizationWeight = (matches.match ? 0.25 : 0) + (matches.goalMatch ? 0.25 : 0) + (matches.interestMatch ? 0.25 : 0);
    const score = severity + dependencyWeight + foundationWeight + personalizationWeight;
    const priority = score >= 5 ? 'High' : score >= 2 ? 'Medium' : 'Low';
    return { score: Number(score.toFixed(2)), priority, severity, dependencyWeight, foundationWeight, personalizationWeight, weakDependents, matches };
  }

  function buildRoadmap(assessmentResult, profile = {}, progress = {}) {
    const parts = assessmentParts(assessmentResult);
    if (!parts) return { items: [], priorities: [], nextStep: null, progress: { completed: 0, total: 0, percent: 0 }, assessmentId: null };
    const { result, analysis } = parts;
    const weakIds = new Set(analysis.weakTopics.map(topic => topic.id));
    const activeWeak = new Set([...weakIds].filter(id => {
      const record = progress[id];
      return !(record?.status === 'completed' && Date.parse(record.completedAt || 0) >= Date.parse(result.completedAt || 0));
    }));
    if (!activeWeak.size) return { items: [], priorities: [], nextStep: null, progress: { completed: 0, total: 0, percent: 0 }, assessmentId: result.completedAt || null };

    const included = new Set();
    for (const targetId of activeWeak) {
      included.add(targetId);
      for (const prerequisiteId of phase2.prerequisiteChain(targetId)) {
        if (analysis.topics[prerequisiteId].status === 'strength') continue;
        const record = progress[prerequisiteId];
        if (record?.status === 'completed' && Date.parse(record.completedAt || 0) >= Date.parse(result.completedAt || 0)
          && !activeWeak.has(prerequisiteId)) continue;
        included.add(prerequisiteId);
      }
    }

    const items = [...included].map(id => {
      const topic = phase2.TOPICS[id], measurement = analysis.topics[id], content = LEARNING_CONTENT[id];
      const prerequisiteIds = phase2.DEPENDENCIES[id].prerequisites;
      const weakDependents = descendants(id).filter(child => activeWeak.has(child));
      const directGap = activeWeak.has(id);
      const stored = progress[id] || { status: 'not-started' };
      const reopenedByNewEvidence = directGap && stored.status === 'completed'
        && Date.parse(result.completedAt || 0) > Date.parse(stored.completedAt || 0);
      const status = reopenedByNewEvidence ? 'revisit' : stored.status;
      const priority = priorityFor(id, analysis, activeWeak, profile);
      const reason = directGap
        ? `Your latest assessment shows ${measurement.correct}/${measurement.answered} attempted answers correct and ${measurement.incorrect} incorrect in this topic.${weakDependents.length ? ` It is also a prerequisite for ${weakDependents.map(child => phase2.TOPICS[child].label).join(', ')}, which also needs review.` : ''}${priority.matches.match ? ' It matches a subject you selected in your learning profile.' : ''}${priority.matches.goalMatch ? ' It aligns with your stated learning goal.' : ''}${priority.matches.interestMatch ? ' It matches your stated area of interest.' : ''}`
        : `${topic.label} was not classified as a direct weakness. It is included because it is an upstream prerequisite for ${weakDependents.map(child => phase2.TOPICS[child].label).join(', ')} based on your latest assessment.${measurement.status === 'unassessed' ? ' This prerequisite was not directly assessed.' : ` Your attempted accuracy here is ${measurement.accuracyPercent}%.`}`;
      return {
        id, name: topic.label, subject: topic.subject, priority: priority.priority, priorityScore: priority.score,
        reason, objectives: [content.objective], minutes: content.minutes, prerequisites: prerequisiteIds,
        prerequisiteNames: prerequisiteIds.map(value => phase2.TOPICS[value].label),
        weakDependents, status, directGap, order: phase2.prerequisiteChain(id).length,
        accuracyPercent: measurement.accuracyPercent, correct: measurement.correct, incorrect: measurement.incorrect,
        unanswered: measurement.unanswered, assessmentId: result.completedAt || null, source: content.source
      };
    });
    items.sort((a, b) => a.order - b.order || b.priorityScore - a.priorityScore || a.name.localeCompare(b.name));
    const priorities = [...items].sort((a, b) => b.priorityScore - a.priorityScore || a.order - b.order).slice(0, 3);
    const completed = items.filter(item => item.status === 'completed').length;
    const nextStep = items.find(item => item.status !== 'completed') || null;
    return {
      items, priorities, nextStep,
      progress: { completed, total: items.length, percent: items.length ? Math.round(completed / items.length * 100) : 0 },
      assessmentId: result.completedAt || null,
      emptyReason: items.length ? null : 'No unresolved knowledge gap is present in this assessment result.'
    };
  }

  function updateTopicProgress(progress = {}, topicId, action, now = new Date().toISOString()) {
    if (!LEARNING_CONTENT[topicId]) throw new Error(`Unknown learning topic: ${topicId}`);
    const previous = progress[topicId] || { status: 'not-started' };
    let next;
    if (action === 'start') next = { ...previous, status: 'in-progress', startedAt: previous.startedAt || now, completedAt: null, updatedAt: now };
    else if (action === 'complete') next = { ...previous, status: 'completed', startedAt: previous.startedAt || now, completedAt: now, updatedAt: now };
    else if (action === 'reopen') next = { ...previous, status: 'in-progress', startedAt: previous.startedAt || now, completedAt: null, updatedAt: now };
    else throw new Error(`Unknown progress action: ${action}`);
    return { ...progress, [topicId]: next };
  }

  function loadProgress(storage, key = 'medpath.learning.progress.v1') {
    try {
      const stored = JSON.parse(storage.getItem(key) || '{}');
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
      return Object.fromEntries(Object.entries(stored).filter(([, record]) =>
        record && typeof record === 'object' && !Array.isArray(record)
        && ['not-started', 'in-progress', 'completed'].includes(record.status)
      ));
    }
    catch { return {}; }
  }

  function saveProgress(storage, progress, key = 'medpath.learning.progress.v1') {
    storage.setItem(key, JSON.stringify(progress));
    return progress;
  }

  function archiveAssessmentResult(storage, previous, key = 'medpath.assessment.history.v1') {
    let history;
    try { history = JSON.parse(storage.getItem(key) || '[]'); }
    catch { history = []; }
    if (!Array.isArray(history)) history = [];
    if (!previous?.completedAt) return history;
    if (!history.some(item => item?.completedAt === previous.completedAt)) {
      history = [previous, ...history];
      storage.setItem(key, JSON.stringify(history));
    }
    return history;
  }

  function getConcept(id) { return CONCEPTS.find(concept => concept.id === id) || null; }
  function getConceptDetail(id) {
    const concept = getConcept(id);
    if (!concept) return null;
    return {
      ...concept,
      connections: CONCEPT_CONNECTIONS.filter(edge => edge.from === id || edge.to === id).map(edge => ({
        ...edge, relatedId: edge.from === id ? edge.to : edge.from, related: getConcept(edge.from === id ? edge.to : edge.from)
      }))
    };
  }

  return { LEARNING_CONTENT, CONCEPTS, CONCEPT_CONNECTIONS, priorityFor, buildRoadmap, updateTopicProgress, loadProgress, saveProgress, archiveAssessmentResult, getConcept, getConceptDetail };
});
