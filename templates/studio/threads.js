// Threads: where one piece of the practice meets another. Purpose says "each register keeps the others honest";
// a thread shows where that happens. Each thread is a claim, so each is Chief's: he confirmed these six on 2026-12-02
// ("Perfect. Yes, do it"), from candidates grounded in the site's own words. Add one only with his word; a stale
// thread is worse than none.
//
// An end is 'work:<id>', 'research:<paper name>', 'notes:<slug>' or 'archive'. A thread is undirected (the site does
// not claim which came first) and shows on both ends, except the Archive's: the field carries no words.
export const THREADS = Object.freeze([
  { ends: ['work:wuweism', 'research:MASA — Methods of Automated Scientific Analysis'],
    basis: 'The same name; About lists "MASA / Wu-Weism — Causal AI workbench".' },
  { ends: ['work:relics', 'work:twin-sparrow'],
    basis: 'Relics: "A developing reference for Twin-Sparrow\'s TUI and 2041".' },
  { ends: ['work:relics', 'work:2041'],
    basis: 'Relics: "A developing reference for Twin-Sparrow\'s TUI and 2041".' },
  { ends: ['work:odysxi', 'archive'],
    basis: 'The Archive is Odysxi\'s twenty-five templates.' },
  { ends: ['notes:what-my-hands-knew-first', 'work:thesislens'],
    basis: 'The essay names ThesisLens as the first of the guardrails it describes.' },
  { ends: ['work:twin-sparrow', 'research:Continuous Valence-Corrected Intelligence'],
    basis: 'Claude\'s inference (affective feedback; the essay\'s Damasio paper), confirmed by Chief.' },
]);
