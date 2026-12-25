const root = document.documentElement;

export const isNight = () =>
  root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;

document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  root.dataset.theme = isNight() ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // The choice lasts for this page only.
  }
  dispatchEvent(new Event('themechange'));
});

// The menu is always open on wide screens, and closed by default on small ones.
const menu = document.querySelector<HTMLDetailsElement>('[data-menu]');
const wide = matchMedia('(min-width: 60rem)');
const fitMenu = () => {
  if (menu) menu.open = wide.matches;
};
fitMenu();
wide.addEventListener('change', fitMenu);

const stage = document.querySelector<HTMLElement>('[data-island]');
if (stage) {
  import('./island/index.ts')
    .then(({ startIsland }) => startIsland(stage, isNight))
    .catch((error) => {
      // Without 3D, the places stay a plain list of links.
      console.warn('The island could not start', error);
    });
}
