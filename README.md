# MEDPATH.AI

MEDPATH.AI is a medical-learning platform foundation for students. Its intended learning loop is **assess → identify → explain → connect → prioritize → learn → reassess**. It is an educational product, not a patient diagnosis or treatment tool.

## Phase 1 prototype

This dependency-free foundation includes a responsive landing page, registration and login interfaces, a three-step student onboarding flow, a dashboard shell, module entry points, and local profile persistence. Learning modules that need later phases are labeled as planned; the app does not generate AI recommendations or fabricated analytics.

The registration flow creates a **local prototype profile only**. Profile data is stored in this browser's `localStorage` and the signed-in state uses `sessionStorage`. No password is collected, and this is not secure authentication; do not use it for real credentials or sensitive data.

## Run locally

Node.js 18 or newer is required. No package install is needed.

```sh
node server.js
```

Open <http://127.0.0.1:4173>. The server serves the static app on localhost only.

## Phase 2: knowledge-gap engine

The current formative assessment contains 11 curated questions across resting membrane potential, ion channel function, cardiac action potentials, the cardiac conduction system, and ECG fundamentals. Each question includes its answer rationale and an educational reference. Attempts and the latest result are saved in this browser.

Scoring tracks correct, incorrect, and unanswered answers separately for every topic. Topic accuracy is correct divided by attempted questions; unanswered items are shown separately. Topics below 70% accuracy among attempted questions are flagged for review. A strength requires every question in that topic to be answered correctly.

The prerequisite sequence is an explicit teaching rule: resting membrane potential → ion channel function → cardiac action potentials → cardiac conduction system → ECG fundamentals. Recommendations rank only topics with observed weak performance, use missed-answer counts and weak downstream dependencies, show the prerequisite sequence, and suggest review and reassessment steps. This rule-based prototype is not a validated adaptive model or examination.

Run the pure scoring and dependency tests with Node's built-in runner:

```sh
node --test
```

## Remaining scope

A larger specialty-specific concept network, educational case simulations, specialty exploration, and learning analytics remain future phases. Authentication remains a local prototype only.

## Phase 3: adaptive learning intelligence

The roadmap is generated from the latest saved Phase 2 assessment result and the student's saved subjects, goals, and interest. It includes only observed weak topics and unresolved prerequisites on the declared dependency path. It does not create scores for unassessed concepts. Topics are ordered by prerequisite depth, with deterministic priority ranking based on measured weakness, weak downstream topics, declared dependencies, and small profile matches.

Roadmap topics open short educational learning units with an objective, explanation, prerequisites, estimated study time, and source. Starting, completing, and reopening a topic updates local browser progress. A completed topic leaves active recommendations until a newer assessment identifies it as weak again. Earlier assessment results are preserved in local browser history when a newer result is saved.

The Concept Connector uses a curated graph linking anatomy, physiology, biochemistry, pathology, pharmacology, and clinical reasoning. Every edge describes the relationship, why it matters, required prior concepts, and the way one concept influences another. It is an educational map, not a clinical tool or validated curriculum.

The Phase 3 adaptive engine and Phase 2 scoring tests run with:

```sh
node --test
```

## Phase 4: integrated student workflow

The assessment completion view now links directly to knowledge-gap results and the adaptive roadmap. Gap reports and learning topics also offer clear next-step navigation. Topic completion remains visible in both the dashboard and the roadmap empty state, and saved assessment attempts and learning activity survive page reloads in the current browser. Earlier Phase 2 assessment results are archived when a new result replaces them.

The end-to-end workflow integration is covered by the dependency-free Node test runner:

```sh
node --test
```
