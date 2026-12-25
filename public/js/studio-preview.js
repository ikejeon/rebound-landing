/** Shows the page that the builder in the parent window is working on, in a phone-sized frame. */
import { textOn } from './studio-config.js';
import { startStudio } from './studio-client.js';
import { studioPage } from './studio-page.js';

let typed = false;

addEventListener('message', ({ origin, data }) => {
  if (origin !== location.origin || !data.config) return;
  const { config, label } = data;
  const before = document.getElementById('label')?.value ?? '';
  const chosen = document.querySelector('[name=list]:checked')?.value;
  const { scrollY } = window;
  document.body.innerHTML = studioPage(config);
  document.body.className = 'studio-body';
  document.documentElement.style.setProperty('--accent', config.accent);
  document.documentElement.style.setProperty('--on-accent', textOn(config.accent));
  startStudio({ slug: '', ...config }, false);
  const box = document.getElementById('label');
  box.value = typed ? before : label;
  box.addEventListener('input', () => (typed = box.value !== ''));
  const choice = document.querySelector(`[name=list][value="${chosen}"]`);
  if (choice) choice.checked = true;
  scrollTo(0, scrollY);
});
parent.postMessage('preview ready', location.origin);
