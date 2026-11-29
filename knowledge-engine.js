(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MedpathKnowledge = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const PASS_THRESHOLD = 0.7;
  const TOPICS = {
    membrane: { id: 'membrane', label: 'Resting membrane potential', subject: 'Cell physiology' },
    channels: { id: 'channels', label: 'Ion channel function', subject: 'Cell physiology' },
    action: { id: 'action', label: 'Cardiac action potentials', subject: 'Cardiovascular physiology' },
    conduction: { id: 'conduction', label: 'Cardiac conduction system', subject: 'Cardiovascular physiology' },
    ecg: { id: 'ecg', label: 'ECG fundamentals', subject: 'Electrocardiography' }
  };

  // This is a declared teaching sequence, not a validated adaptive model.
  const DEPENDENCIES = {
    membrane: { prerequisites: [], why: 'Ion gradients and resting voltage provide the electrical starting point for excitable cells.' },
    channels: { prerequisites: ['membrane'], why: 'Channel opening changes membrane permeability and therefore changes the membrane voltage.' },
    action: { prerequisites: ['channels'], why: 'Cardiac action-potential phases depend on the timing and direction of specific ion currents.' },
    conduction: { prerequisites: ['action'], why: 'Conduction tissue propagates electrical impulses; its nodal and myocardial cells have distinct action potentials.' },
    ecg: { prerequisites: ['conduction'], why: 'ECG waves are surface recordings of the sequence of atrial and ventricular electrical activation.' }
  };

  const SOURCES = {
    membrane: { title: 'NCBI Bookshelf: Physiology, Resting Potential', url: 'https://www.ncbi.nlm.nih.gov/books/NBK538338/' },
    cardiac: { title: 'NCBI Bookshelf: Physiology, Cardiac Muscle', url: 'https://www.ncbi.nlm.nih.gov/books/NBK572070/' },
    conduction: { title: 'NCBI Bookshelf: Physiology, Cardiac', url: 'https://www.ncbi.nlm.nih.gov/books/NBK526089/' },
    sa: { title: 'NCBI Bookshelf: Physiology, Sinoatrial Node', url: 'https://www.ncbi.nlm.nih.gov/books/NBK459238/' },
    av: { title: 'NCBI Bookshelf: Physiology, AV Junction', url: 'https://www.ncbi.nlm.nih.gov/books/NBK546663/' },
    ecg: { title: 'NCBI Bookshelf: Electrocardiogram', url: 'https://www.ncbi.nlm.nih.gov/books/NBK549803/' }
  };

  const QUESTIONS = [
    {
      id: 'mp-01', subject: TOPICS.membrane.subject, topicId: 'membrane',
      stem: 'In a typical resting excitable cell, which ion permeability contributes most strongly to setting the resting membrane potential?',
      options: ['Calcium, through continuously open voltage-gated channels', 'Potassium, through leak channels', 'Sodium, through open fast voltage-gated channels', 'Chloride, through the sodium-potassium pump'],
      answer: 1,
      explanation: 'At rest, many potassium leak channels are open, so potassium conductance strongly influences the membrane voltage. The resting potential reflects more than one ion, but is generally closer to the potassium equilibrium potential.',
      source: SOURCES.membrane
    },
    {
      id: 'mp-02', subject: TOPICS.membrane.subject, topicId: 'membrane',
      stem: 'What is the primary role of the Na⁺/K⁺-ATPase in maintaining excitable-cell ion gradients?',
      options: ['Move 3 K⁺ out and 2 Na⁺ in per ATP', 'Move 3 Na⁺ out and 2 K⁺ in per ATP', 'Move equal numbers of Na⁺ and K⁺ in the same direction', 'Open voltage-gated Na⁺ channels during depolarization'],
      answer: 1,
      explanation: 'The Na⁺/K⁺-ATPase uses ATP to move three Na⁺ out of the cell and two K⁺ into it. This maintains the concentration gradients that support membrane potentials; it is distinct from the rapid ion flow through channels during an action potential.',
      source: SOURCES.membrane
    },
    {
      id: 'ch-01', subject: TOPICS.channels.subject, topicId: 'channels',
      stem: 'A voltage-gated fast Na⁺ channel opens in a working ventricular myocyte. What immediate current does this create?',
      options: ['Na⁺ enters, driving rapid depolarization', 'Na⁺ leaves, driving repolarization', 'K⁺ enters, producing the plateau', 'Ca²⁺ leaves, restoring resting voltage'],
      answer: 0,
      explanation: 'Opening fast voltage-gated Na⁺ channels permits inward Na⁺ current down its electrochemical gradient. In working ventricular muscle, this produces the steep phase 0 upstroke.',
      source: SOURCES.cardiac
    },
    {
      id: 'ap-01', subject: TOPICS.action.subject, topicId: 'action',
      stem: 'Which current is chiefly responsible for the rapid phase 0 upstroke of a working ventricular myocyte action potential?',
      options: ['Inward current through fast voltage-gated Na⁺ channels', 'Inward current through funny current channels', 'Outward current through delayed rectifier K⁺ channels', 'Inward current through L-type Ca²⁺ channels alone'],
      answer: 0,
      explanation: 'Working ventricular myocytes have a rapid phase 0 depolarization caused mainly by Na⁺ influx through fast voltage-gated Na⁺ channels. Nodal pacemaker cells differ: their phase 0 upstroke depends mainly on Ca²⁺ current.',
      source: SOURCES.cardiac
    },
    {
      id: 'ap-02', subject: TOPICS.action.subject, topicId: 'action',
      stem: 'What ionic currents help sustain the plateau (phase 2) of a working ventricular myocyte action potential?',
      options: ['Only Na⁺ influx through fast channels', 'L-type Ca²⁺ influx balanced in part by K⁺ efflux', 'Only K⁺ influx through leak channels', 'Cl⁻ influx balanced by Na⁺/K⁺-ATPase activity'],
      answer: 1,
      explanation: 'During phase 2, inward Ca²⁺ current through L-type channels is balanced in part by outward K⁺ current. This sustains the plateau and contributes to the long refractory period of working cardiac muscle.',
      source: SOURCES.cardiac
    },
    {
      id: 'ap-03', subject: TOPICS.action.subject, topicId: 'action',
      stem: 'In a working ventricular myocyte, which change is most associated with phase 3 repolarization?',
      options: ['Sustained opening of fast Na⁺ channels', 'Net outward K⁺ current as Ca²⁺ channels close', 'Continued Ca²⁺ influx exceeding all outward current', 'Spontaneous phase 4 depolarization from funny current'],
      answer: 1,
      explanation: 'As Ca²⁺ channels close and outward K⁺ currents predominate, the working ventricular myocyte repolarizes during phase 3. Spontaneous phase 4 depolarization is characteristic of pacemaker cells, not a stable resting phase in an ordinary ventricular myocyte.',
      source: SOURCES.cardiac
    },
    {
      id: 'co-01', subject: TOPICS.conduction.subject, topicId: 'conduction',
      stem: 'Which structure normally initiates each heartbeat because it has the fastest spontaneous pacemaker activity?',
      options: ['Atrioventricular node', 'Sinoatrial node', 'Bundle of His', 'Purkinje network'],
      answer: 1,
      explanation: 'The sinoatrial (SA) node is the normal cardiac pacemaker. Its cells spontaneously depolarize, and under normal conditions its rate sets the rhythm for the rest of the conduction system.',
      source: SOURCES.sa
    },
    {
      id: 'co-02', subject: TOPICS.conduction.subject, topicId: 'conduction',
      stem: 'What is an important normal effect of the AV nodal delay?',
      options: ['It allows ventricular activation to begin before atrial activation', 'It gives atrial activation time to precede ventricular activation', 'It prevents impulses from ever reaching the ventricles', 'It creates the ventricular plateau phase'],
      answer: 1,
      explanation: 'Conduction slows through the AV node, creating a delay between atrial and ventricular activation. This timing allows atrial systole to precede ventricular systole and supports ventricular filling before ejection.',
      source: SOURCES.av
    },
    {
      id: 'co-03', subject: TOPICS.conduction.subject, topicId: 'conduction',
      stem: 'Which sequence correctly describes normal impulse propagation from the primary pacemaker toward the ventricular myocardium?',
      options: ['AV node → SA node → Purkinje fibers → bundle branches', 'SA node → AV node → His bundle → bundle branches → Purkinje fibers', 'SA node → Purkinje fibers → AV node → His bundle', 'His bundle → SA node → AV node → ventricular myocardium'],
      answer: 1,
      explanation: 'The impulse normally begins in the SA node, spreads through the atria to the AV node, and then travels through the His bundle, bundle branches, and Purkinje network to activate the ventricles.',
      source: SOURCES.conduction
    },
    {
      id: 'ecg-01', subject: TOPICS.ecg.subject, topicId: 'ecg',
      stem: 'What electrical interval does the PR interval represent on a standard ECG?',
      options: ['Ventricular depolarization only', 'The start of atrial depolarization to the start of ventricular depolarization, including AV nodal delay', 'Ventricular repolarization only', 'The time from the end of the QRS complex to the end of the T wave'],
      answer: 1,
      explanation: 'The PR interval extends from the beginning of the P wave (atrial depolarization) to the start of the QRS complex (ventricular depolarization). It includes conduction time through the AV node.',
      source: SOURCES.ecg
    },
    {
      id: 'ecg-02', subject: TOPICS.ecg.subject, topicId: 'ecg',
      stem: 'The QRS complex on a surface ECG primarily represents which electrical event?',
      options: ['Atrial depolarization', 'Ventricular depolarization', 'Ventricular repolarization', 'SA-node pacemaker depolarization alone'],
      answer: 1,
      explanation: 'The QRS complex primarily represents ventricular depolarization. Atrial repolarization occurs around the same time but is usually obscured by the larger QRS signal.',
      source: SOURCES.ecg
    }
  ];

  function score(responses) {
    const byTopic = Object.fromEntries(Object.keys(TOPICS).map(id => [id, {
      ...TOPICS[id], total: 0, answered: 0, correct: 0, incorrect: 0, unanswered: 0, accuracy: null, status: 'unassessed'
    }]));
    let totalCorrect = 0, totalIncorrect = 0, totalUnanswered = 0;
    for (const question of QUESTIONS) {
      const topic = byTopic[question.topicId];
      topic.total += 1;
      const choice = responses && Object.prototype.hasOwnProperty.call(responses, question.id) ? responses[question.id] : null;
      if (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length) {
        topic.unanswered += 1; totalUnanswered += 1; continue;
      }
      topic.answered += 1;
      if (choice === question.answer) { topic.correct += 1; totalCorrect += 1; }
      else { topic.incorrect += 1; totalIncorrect += 1; }
    }
    for (const topic of Object.values(byTopic)) {
      topic.accuracy = topic.answered ? topic.correct / topic.answered : null;
      if (topic.answered === 0) topic.status = 'unassessed';
      else if (topic.accuracy < PASS_THRESHOLD) topic.status = 'needs-review';
      else if (topic.accuracy === 1 && topic.unanswered === 0) topic.status = 'strength';
      else topic.status = 'developing';
      topic.accuracyPercent = topic.accuracy === null ? null : Math.round(topic.accuracy * 100);
    }
    return {
      total: QUESTIONS.length, answered: totalCorrect + totalIncorrect, correct: totalCorrect,
      incorrect: totalIncorrect, unanswered: totalUnanswered,
      accuracy: totalCorrect + totalIncorrect ? totalCorrect / (totalCorrect + totalIncorrect) : null,
      topics: byTopic, weakTopics: Object.values(byTopic).filter(t => t.status === 'needs-review'),
      strengths: Object.values(byTopic).filter(t => t.status === 'strength')
    };
  }

  function prerequisiteChain(topicId, seen = new Set()) {
    if (!DEPENDENCIES[topicId]) return [];
    const chain = [];
    for (const prerequisiteId of DEPENDENCIES[topicId].prerequisites) {
      if (seen.has(prerequisiteId)) continue;
      seen.add(prerequisiteId);
      chain.push(...prerequisiteChain(prerequisiteId, seen), prerequisiteId);
    }
    return [...new Set(chain)];
  }

  function recommendations(analysis, limit = 3) {
    const weakIds = new Set(analysis.weakTopics.map(topic => topic.id));
    const candidates = analysis.weakTopics.map(topic => {
      const downstreamWeak = Object.keys(DEPENDENCIES).filter(id => weakIds.has(id) && prerequisiteChain(id).includes(topic.id));
      const scoreValue = topic.incorrect * 2 + (1 - topic.accuracy) + downstreamWeak.length * 0.5;
      const chain = prerequisiteChain(topic.id).map(id => ({
        ...TOPICS[id], status: analysis.topics[id].status, accuracyPercent: analysis.topics[id].accuracyPercent,
        why: DEPENDENCIES[id].why
      }));
      const needsReview = chain.filter(item => item.status !== 'strength');
      const sequence = [...needsReview, { ...topic, why: DEPENDENCIES[topic.id].why }];
      let reason = `You answered ${topic.correct} of ${topic.answered} attempted ${topic.label.toLowerCase()} questions correctly; ${topic.incorrect} response${topic.incorrect === 1 ? '' : 's'} showed a gap.`;
      if (downstreamWeak.length) {
        const names = downstreamWeak.map(id => TOPICS[id].label).join(' and ');
        reason += ` This is an upstream prerequisite for ${names}, which also need review.`;
      }
      return {
        topicId: topic.id, topic: topic.label, priorityScore: scoreValue, reason,
        prerequisites: chain, sequence,
        nextStep: sequence.length > 1
          ? `Review ${sequence[0].label} first, then revisit ${topic.label.toLowerCase()}.`
          : `Review ${topic.label.toLowerCase()} and explain the key ion movement or electrical event in your own words.`,
        reassessment: 'After review, retake this assessment and compare topic accuracy. This formative check is not a validated examination.'
      };
    });
    return candidates.sort((a, b) => b.priorityScore - a.priorityScore || a.topic.localeCompare(b.topic)).slice(0, limit);
  }

  function analyze(responses) {
    const result = score(responses);
    result.recommendations = recommendations(result);
    return result;
  }

  function createAttempt() { return { responses: {}, currentIndex: 0, startedAt: new Date().toISOString() }; }
  function recordAnswer(attempt, questionId, choice) {
    return { ...attempt, responses: { ...(attempt.responses || {}), [questionId]: choice } };
  }
  function navigateAttempt(attempt, action) {
    const index = Math.max(0, Math.min(QUESTIONS.length - 1, attempt.currentIndex || 0));
    const responses = { ...(attempt.responses || {}) };
    if (action === 'previous') return { attempt: { ...attempt, responses, currentIndex: Math.max(0, index - 1) }, finished: false };
    if (action === 'skip') delete responses[QUESTIONS[index].id];
    if (index === QUESTIONS.length - 1) return { attempt: { ...attempt, responses, currentIndex: index }, finished: true };
    return { attempt: { ...attempt, responses, currentIndex: index + 1 }, finished: false };
  }

  return { PASS_THRESHOLD, TOPICS, DEPENDENCIES, QUESTIONS, score, analyze, prerequisiteChain, recommendations, createAttempt, recordAnswer, navigateAttempt };
});
