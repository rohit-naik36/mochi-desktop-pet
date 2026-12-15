// First-run tour panel: a few short steps, skippable at any point.
const $ = (id) => document.getElementById(id);
let steps = [];
let at = 0;

function render() {
  const s = steps[at];
  if (!s) return;
  $('dots').replaceChildren(...steps.map((_, i) => {
    const d = document.createElement('i');
    if (i === at) d.className = 'on'; else if (i < at) d.className = 'done';
    return d;
  }));
  $('count').textContent = `Step ${at + 1} of ${steps.length}`;
  $('title').textContent = s.title;
  $('text').textContent = s.text;
  $('next').textContent = at === steps.length - 1 ? 'Done' : 'Next';
  $('skip').hidden = at === steps.length - 1;
}

$('next').addEventListener('click', () => {
  if (at >= steps.length - 1) window.tour.done(); else { at += 1; render(); }
});
$('skip').addEventListener('click', () => window.tour.done());

window.tour.steps().then((s) => { steps = s; render(); });
