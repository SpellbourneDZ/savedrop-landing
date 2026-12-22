const steps = document.querySelectorAll('.steps button');
const screenImage = document.querySelector('#screen');
const viewer = document.querySelector('dialog');
const enlarged = viewer.querySelector('img');

for (const step of steps) {
  step.addEventListener('click', () => {
    for (const item of steps) {
      item.setAttribute('aria-pressed', String(item === step));
    }
    screenImage.src = 'assets/' + step.dataset.image + '.webp';
    screenImage.alt = step.dataset.title;
  });
}

document.querySelector('.preview').addEventListener('click', () => {
  enlarged.src = screenImage.src;
  enlarged.alt = screenImage.alt;
  viewer.showModal();
});

viewer.addEventListener('click', event => {
  if (event.target === viewer || event.target.closest('.close')) viewer.close();
});

function openPolicy() {
  const section = document.getElementById(location.hash.slice(1));
  if (section instanceof HTMLDetailsElement) section.open = true;
}

window.addEventListener('hashchange', openPolicy);
document.querySelectorAll('a[href="#privacy"], a[href="#signing"]').forEach(link => {
  link.addEventListener('click', () => { document.getElementById(link.hash.slice(1)).open = true; });
});
openPolicy();
