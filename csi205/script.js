'use strict';

const themeRoot = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
const darkPreference = window.matchMedia('(prefers-color-scheme: dark)');

try {
  const savedTheme = localStorage.getItem('color-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') themeRoot.dataset.theme = savedTheme;
} catch {
  // The selector can still apply a theme for this page when storage is unavailable.
}

function currentTheme() {
  return themeRoot.dataset.theme || (darkPreference.matches ? 'dark' : 'light');
}

function updateThemeControl() {
  const theme = currentTheme();
  themeToggle.dataset.currentTheme = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Use light theme' : 'Use dark theme');
  themeColor.setAttribute('content', theme === 'dark' ? '#0a0a0c' : '#fafafa');
}

themeToggle.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  themeRoot.dataset.theme = next;
  try {
    localStorage.setItem('color-theme', next);
  } catch {
    // The current page still uses the theme just selected.
  }
  updateThemeControl();
});
darkPreference.addEventListener('change', updateThemeControl);
updateThemeControl();
themeToggle.hidden = false;

const header = document.querySelector('.site-header');
const nav = document.querySelector('#site-nav');
const navToggle = document.querySelector('.nav-toggle');
const mobile = window.matchMedia('(max-width: 760px)');
const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
const sections = navLinks.map(link => document.querySelector(link.hash));

function menuIsOpen() {
  return navToggle.getAttribute('aria-expanded') === 'true';
}

function setMenu(open) {
  navToggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
}

header.classList.add('has-menu');
navToggle.hidden = false;

navToggle.addEventListener('click', () => setMenu(!menuIsOpen()));
mobile.addEventListener('change', () => {
  const focusInNav = nav.contains(document.activeElement);
  setMenu(false);
  if (mobile.matches && focusInNav) navToggle.focus();
});

nav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !menuIsOpen()) return;

  setMenu(false);
  if (link.hash) document.querySelector(link.hash).focus({ preventScroll: true });
});

document.addEventListener('click', event => {
  if (menuIsOpen() && !nav.contains(event.target) && !navToggle.contains(event.target)) {
    const focusInNav = nav.contains(document.activeElement);
    setMenu(false);
    if (focusInNav) navToggle.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuIsOpen()) {
    setMenu(false);
    navToggle.focus({ preventScroll: true });
  }
});

const footer = document.querySelector('.site-footer');
let activationLine;
let sectionObserver;

function updateScrollSpy() {
  let active = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= activationLine) active = section;
  }
  if (footer.getBoundingClientRect().bottom <= window.innerHeight + 1) {
    // Several fragment links can share the same scroll position on tall screens.
    const target = sections.find(section => '#' + section.id === location.hash);
    if (target && target.getBoundingClientRect().top >= header.offsetHeight) active = target;
    else if (window.scrollY > 0) active = sections[sections.length - 1];
  }

  navLinks.forEach((link, index) => {
    const isActive = sections[index] === active;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function trackSections() {
  activationLine = Math.min(window.innerHeight - 1, header.offsetHeight + 28);
  if ('IntersectionObserver' in window) {
    sectionObserver?.disconnect();
    const bottomInset = window.innerHeight - activationLine - 1;
    sectionObserver = new IntersectionObserver(updateScrollSpy, {
      rootMargin: `-${activationLine}px 0px -${bottomInset}px 0px`
    });
    sections.forEach(section => sectionObserver.observe(section));
  }
  updateScrollSpy();
}

if ('IntersectionObserver' in window) {
  new IntersectionObserver(updateScrollSpy, { rootMargin: "0px 0px 1px", threshold: 1 }).observe(footer);
} else {
  window.addEventListener('scroll', updateScrollSpy, { passive: true });
}
window.addEventListener('resize', trackSections);
window.addEventListener('hashchange', updateScrollSpy);
trackSections();

const tabList = document.querySelector('.dossier-tabs');
const tabs = [...tabList.querySelectorAll('[role="tab"]')];

function selectTab(selected) {
  tabs.forEach(tab => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  });
}

tabList.hidden = false;
tabList.addEventListener('click', event => {
  const tab = event.target.closest('[role="tab"]');
  if (tab) selectTab(tab);
});
tabList.addEventListener('keydown', event => {
  const index = tabs.indexOf(event.target);
  if (index === -1) return;

  let next;
  switch (event.key) {
    case 'ArrowLeft':
      next = (index - 1 + tabs.length) % tabs.length;
      break;
    case 'ArrowRight':
      next = (index + 1) % tabs.length;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = tabs.length - 1;
      break;
    default:
      return;
  }
  event.preventDefault();
  selectTab(tabs[next]);
  tabs[next].focus();
});

const workControls = document.querySelector('.work-controls');
const filters = [...workControls.querySelectorAll('[data-filter]')];
const projects = [...document.querySelectorAll('.project')];
const projectCount = document.querySelector('#project-count');

function matchesFilter(project, category) {
  return category === 'all' || project.dataset.category === category;
}

function filterProjects(selected) {
  const visible = projects.filter(project => matchesFilter(project, selected.dataset.filter));
  projects.forEach(project => { project.hidden = !visible.includes(project); });
  filters.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
  projectCount.textContent = `Showing ${visible.length} of ${projects.length} documented implementations`;
  updateScrollSpy();
}

filters.forEach(button => {
  const count = projects.filter(project => matchesFilter(project, button.dataset.filter)).length;
  const label = button.textContent.trim();
  button.querySelector('.filter-count').textContent = count;
  button.setAttribute('aria-label', `${label} (${count})`);
  button.addEventListener('click', () => filterProjects(button));
});
filterProjects(filters[0]);
workControls.hidden = false;
