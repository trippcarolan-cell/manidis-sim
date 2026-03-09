import './style.css';
import { terrainTiles } from './game/assets/terrainTiles';
import { createGame } from './game/createGame';
import {
  firstPondMapDescription,
  firstPondMapHeight,
  firstPondMapMissingRequirements,
  firstPondMapName,
  firstPondMapTileCount,
  firstPondMapWaterCoreHeight,
  firstPondMapWaterCoreWidth,
  firstPondMapWidth,
} from './game/maps/firstPondMap';
import { setSelectedTile, subscribeToSelectedTile } from './game/terrainSelection';
import controllerIconUrl from './assets/ui/controller.png';
import journalIconUrl from './assets/ui/journal.png';

type AppView = 'home' | 'play' | 'notebook' | 'lab';
type AppMode = AppView | 'mapOnly';
type GameInstance = ReturnType<typeof createGame>;
type NotebookArticle = {
  title: string;
  body: string;
};

const appRoot = document.querySelector<HTMLDivElement>('#app');
if (!appRoot) {
  throw new Error('App root was not found.');
}
const app = appRoot;
const developerRoutesEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV_ROUTES === '1';

let activeGame: GameInstance | undefined;
let activeSelectionSubscription: (() => void) | undefined;
let activeNotebookArticleIndex = 0;

const notebookArticles: NotebookArticle[] = [
  {
    title: 'Liquids and Alternative Liquidity',
    body:
      'It is 1989. The Soviet Union, desperate for sugary carbonated beverages but entirely lacking in hard international currency, has just traded 17 submarines, a cruiser, a frigate, and a destroyer to the Pepsi-Cola corporation in exchange for soda syrup. For a brief, shining moment, a mid-tier American snack brand possesses the sixth-largest naval fleet on the planet. Founders today will complain endlessly about illiquid markets, unfavorable term sheets, and the difficulty of raising a bridge round. Meanwhile, an executive in the late 80s successfully structured an international commodity swap that gave him first-strike maritime capabilities. Your excuse is invalid.',
  },
  {
    title: 'On Founder Psychology (The Glass Delusion)',
    body:
      'Extreme delusion is a well-documented prerequisite for successful leadership, not a bug, but the pathology used to be significantly more interesting. In the late 14th century, King Charles VI of France developed an acute psychiatric condition where he was absolutely convinced his body was made entirely of glass. Instead of pivoting to a B2B SaaS model to hide his insecurities, he had his tailors sew iron ribs into his clothing to prevent shattering during high-stakes diplomatic meetings. He ruled a global superpower for decades while actively terrified of being bumped into by his own courtiers. Honestly, navigating the geopolitical landscape while believing you are a literal, fragile goblet is still significantly less detached from reality than the ego of your average seed-stage CEO who just finished reading a Paul Graham essay.',
  },
  {
    title: "Don't Die",
    body:
      'The modern tech obsession with continuous glucose monitors, hyper-optimized sleep hygiene, nightime erection monitoring and wearable data is a completely exhausting misallocation of human energy. We desperately need to return to the raw, unadulterated structural chaos of the 1904 Olympic marathon in St. Louis. Thomas Hicks, the eventual gold medalist, was hallucinating wildly and had to be physically carried across the finish line by his handlers after they systematically fed him a performance-enhancing cocktail of raw egg whites, brandy, and literal rat poison (strychnine) mid-race. Meanwhile, another competitor stopped to eat rotten apples and took a nap in the dirt. Elite performance has never been about extracting marginal gains from a Whoop strap; it has always been about who can survive the most catastrophic, system-level poisoning and still refuse to quit.',
  },
  {
    title: 'On State Capacity and Hubris (The Great Emu War)',
    body:
      'State capacity is largely a shared hallucination, mostly propped up by legacy PR and the sheer institutional momentum of a system that has not fully collapsed yet. If you want empirical proof of the limits of a centralized leviathan, look no further than 1932, when the Australian government formally deployed the military, armed with Lewis machine guns and 10,000 rounds of ammunition, to eradicate a flock of grazing emus. Within weeks, the birds adopted a highly decentralized, node-based guerrilla command structure. They scattered out of effective range, routed the mechanized human forces, and forced a humiliating sovereign retreat. We spend billions on defense contractors and state-of-the-art tech stacks, entirely ignoring the historical reality that a sluggish bureaucracy will always lose to a sufficiently motivated swarm of poultry that simply refuses to read the org chart.',
  },
  {
    title: 'Felicula Audiens',
    body:
      'We have this pervasive, sanitized narrative that modern institutional R&D and elite capital deployment are models of calculated, hyper-rational precision. It is a deeply comforting thought until you remember that in the 1960s, the CIA spent five years and $20 million trying to surgically transform a cat into a covert, mobile wiretap. They implanted a microphone in its ear canal and a radio transmitter at the base of its skull. On its inaugural field deployment in Washington D.C., the multi-million-dollar cyborg feline wandered directly into traffic and was immediately obliterated by a passing taxi. The next time you feel a wave of imposter syndrome because your startup\'s flagship "proprietary AI" is just a brittle API wrapper, remember that the most feared intelligence apparatus in human history once allocated the equivalent of a massive Series A round to a pet that could not look both ways before crossing the street.',
  },
  {
    title: 'The Cadaver Synod',
    body:
      'It is 897. The rotting corpse of Pope Formosus has been exhumed, dressed in full papal vestments, and propped up on a throne inside the Basilica of St. John Lateran. A terrified deacon has been assigned to speak on behalf of the deceased as the current Pope screams accusations of perjury at the skeleton. The corpse is subsequently found guilty. Whenever a distressed tech unicorn replaces its founder, brings in a turnaround CEO, and spends the next three quarters retroactively blaming the previous administration for a fundamentally broken business model, just know they are merely performing a sanitized, secular version of the Cadaver Synod.',
  },
  {
    title: 'Team Building',
    body:
      'Most modern M&A and hiring strategies destroy immense amounts of value while pretending to build it. Meanwhile, in 1866, Liechtenstein sent an 80-man army to war and returned with 81 men because they simply made a friend along the way. That is the only historically acceptable model for net-positive headcount growth.',
  },
];

function formatCategory(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function formatCoastTag(tag: string | undefined): string {
  return tag ? tag.replace(/-/g, ' ') : 'n/a';
}

function getSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

function isDeveloperOnlyMode(mode: AppMode): boolean {
  return mode === 'lab' || mode === 'mapOnly';
}

function getRequestedMode(params: URLSearchParams): AppMode {
  if (params.get('mapOnly') === '1') {
    return 'mapOnly';
  }

  const view = params.get('view');
  if (view === 'play' || view === 'notebook' || view === 'lab') {
    return view;
  }

  return 'home';
}

function getResolvedMode(params: URLSearchParams): AppMode {
  const requestedMode = getRequestedMode(params);
  if (!developerRoutesEnabled && isDeveloperOnlyMode(requestedMode)) {
    return 'home';
  }

  return requestedMode;
}

function getUrlForMode(mode: AppMode): string {
  const params = new URLSearchParams();

  if (mode === 'mapOnly') {
    params.set('mapOnly', '1');
  } else if (mode !== 'home') {
    params.set('view', mode);
  }

  const nextQuery = params.toString();
  return nextQuery.length > 0 ? `${window.location.pathname}?${nextQuery}` : window.location.pathname;
}

function syncUrlToMode(mode: AppMode): void {
  const nextUrl = getUrlForMode(mode);
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (currentUrl !== nextUrl) {
    window.history.replaceState({}, '', nextUrl);
  }
}

function destroyActiveResources(): void {
  activeSelectionSubscription?.();
  activeSelectionSubscription = undefined;

  if (activeGame) {
    activeGame.destroy(true);
    activeGame = undefined;
  }
}

function setBodyMode(mode: AppView | 'mapOnly'): void {
  document.body.classList.remove(
    'map-only-mode',
    'app-mode-home',
    'app-mode-play',
    'app-mode-notebook',
    'app-mode-lab',
  );

  if (mode === 'mapOnly') {
    document.body.classList.add('map-only-mode');
    return;
  }

  document.body.classList.add(`app-mode-${mode}`);
}

function navigateTo(mode: AppMode): void {
  const nextMode = !developerRoutesEnabled && isDeveloperOnlyMode(mode) ? 'home' : mode;
  window.history.pushState({}, '', getUrlForMode(nextMode));
  renderApp();
}

function buildModeChips(active: AppMode): string {
  if (!developerRoutesEnabled) {
    return '';
  }

  const chip = (label: string, mode: AppMode) => {
    const attrs = mode === 'mapOnly' ? 'data-map-only="1"' : `data-view="${mode}"`;
    const activeClass = active === mode ? ' is-active' : '';
    return `<button type="button" class="mode-chip${activeClass}" ${attrs}>${label}</button>`;
  };

  return [
    chip('Home', 'home'),
    chip('Play', 'play'),
    chip('Notebook', 'notebook'),
    chip('Game Lab', 'lab'),
    chip('Map Only', 'mapOnly'),
  ].join('');
}

function buildModeNav(active: AppMode, className = 'mode-nav'): string {
  const chips = buildModeChips(active);
  if (!chips) {
    return '';
  }

  return `<nav class="${className}">${chips}</nav>`;
}

function buildChoiceIcon(kind: 'controller' | 'notebook'): string {
  const src = kind === 'controller' ? controllerIconUrl : journalIconUrl;
  const alt = kind === 'controller' ? 'RC boat controller' : 'Notebook';
  return `<img class="choice-icon choice-icon--${kind}" src="${src}" alt="${alt}" />`;
}

function buildChoiceTile(
  kind: 'controller' | 'notebook',
  label: string,
  size: 'large' | 'small',
  mode: AppView,
): string {
  return `
    <button type="button" class="iso-choice iso-choice--${size} iso-choice--${kind}" data-view="${mode}">
      <span class="iso-choice__art">
        ${buildChoiceIcon(kind)}
      </span>
      <span class="iso-choice__label">${label}</span>
    </button>
  `;
}

function buildNotebookRings(): string {
  return Array.from({ length: 8 }, (_, index) => {
    const top = 14 + index * 10.5;
    return `<span class="open-notebook__ring" style="top:${top}%"></span>`;
  }).join('');
}

function buildNotebookArticleMarkup(): string {
  return `
    <div class="open-notebook__page open-notebook__page--left">
      <div class="open-notebook__page-content">
        <h2 class="open-notebook__title" data-notebook-title></h2>
        <p class="open-notebook__copy" data-notebook-left-copy></p>
        <div class="open-notebook__faux-text" data-notebook-left-faux aria-hidden="true"></div>
      </div>
    </div>
    <div class="open-notebook__binding">${buildNotebookRings()}</div>
    <div class="open-notebook__page open-notebook__page--right">
      <div class="open-notebook__page-content">
        <p class="open-notebook__copy" data-notebook-right-copy></p>
        <div class="open-notebook__faux-text open-notebook__faux-text--dense" data-notebook-right-faux aria-hidden="true"></div>
      </div>
    </div>
  `;
}

function pageOverflows(element: HTMLElement): boolean {
  return element.scrollHeight > element.clientHeight + 1;
}

function findLargestFittingWordCount(
  pageContent: HTMLElement,
  copyElement: HTMLElement,
  words: string[],
): number {
  let low = 0;
  let high = words.length;

  while (low < high) {
    const mid = Math.ceil((low + high + 1) / 2);
    copyElement.textContent = words.slice(0, mid).join(' ');

    if (pageOverflows(pageContent)) {
      high = mid - 1;
    } else {
      low = mid;
    }
  }

  return low;
}
function getRandomNextArticleIndex(currentIndex: number): number {
  if (notebookArticles.length <= 1) {
    return currentIndex;
  }

  const eligibleIndices = notebookArticles
    .map((_article, index) => index)
    .filter((index) => index !== currentIndex);
  const nextChoice = Math.floor(Math.random() * eligibleIndices.length);
  return eligibleIndices[nextChoice];
}

function updateNotebookArticle(pages: HTMLElement): void {
  const article = notebookArticles[activeNotebookArticleIndex];
  const leftPageContent = pages.querySelector<HTMLElement>('.open-notebook__page--left .open-notebook__page-content');
  const titleElement = pages.querySelector<HTMLElement>('[data-notebook-title]');
  const leftCopy = pages.querySelector<HTMLElement>('[data-notebook-left-copy]');
  const rightCopy = pages.querySelector<HTMLElement>('[data-notebook-right-copy]');
  const leftFaux = pages.querySelector<HTMLElement>('[data-notebook-left-faux]');
  const rightFaux = pages.querySelector<HTMLElement>('[data-notebook-right-faux]');

  if (!leftPageContent || !titleElement || !leftCopy || !rightCopy || !leftFaux || !rightFaux) {
    return;
  }

  const words = article.body.trim().split(/\s+/).filter(Boolean);
  titleElement.textContent = article.title;
  leftFaux.hidden = true;
  rightFaux.hidden = true;
  rightCopy.hidden = true;
  rightCopy.textContent = '';

  let leftWordCount = words.length;
  leftCopy.textContent = article.body.trim();
  if (pageOverflows(leftPageContent)) {
    leftWordCount = findLargestFittingWordCount(leftPageContent, leftCopy, words);
  }

  leftCopy.textContent = words.slice(0, leftWordCount).join(' ');
  rightCopy.textContent = words.slice(leftWordCount).join(' ');
  rightCopy.hidden = rightCopy.textContent.length === 0;
  leftFaux.hidden = false;
  rightFaux.hidden = false;
}

function renderHome(): void {
  const developerNav = buildModeNav('home', 'landing-links');

  app.innerHTML = `
    <main class="landing-shell">
      <div class="landing-grid">
        ${buildChoiceTile('controller', 'SAIL', 'large', 'play')}
        ${buildChoiceTile('notebook', 'WRITE', 'large', 'notebook')}
      </div>
      ${developerNav}
    </main>
  `;
}

function renderPlay(): void {
  app.innerHTML = `
    <main class="scene-shell scene-shell--play">
      ${buildModeNav('play')}
      <div class="scene-switch">
        ${buildChoiceTile('notebook', 'WRITE', 'small', 'notebook')}
      </div>
      <section class="scene-stage">
        <div id="game-root" class="game-root play-root"></div>
        <div class="scene-tip">Arrow keys sail the boat. WASD pans the camera.</div>
      </section>
    </main>
  `;

  activeGame = createGame('game-root');
}

function renderNotebook(): void {
  app.innerHTML = `
    <main class="scene-shell scene-shell--notebook">
      ${buildModeNav('notebook')}
      <div class="scene-switch">
        ${buildChoiceTile('controller', 'SAIL', 'small', 'play')}
      </div>
      <section class="notebook-screen">
        <div class="notebook-stage">
          <div class="open-notebook">
            <div class="open-notebook__shadow"></div>
            <div class="open-notebook__cover"></div>
            <div class="open-notebook__pages" id="notebook-pages">
              ${buildNotebookArticleMarkup()}
            </div>
          </div>
          <button type="button" class="notebook-article-button" data-cycle-article>Write Your Next Article</button>
        </div>
      </section>
    </main>
  `;
}

function renderLab(): void {
  const missingTileNote =
    firstPondMapMissingRequirements.map((requirement) => requirement.description).join(' ') ||
    'No canonical tile gaps detected.';
  const brandNav = buildModeChips('lab');

  app.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <section class="brand">
          <p class="eyebrow">Rule-Driven Map</p>
          <h1>Pond Game Lab</h1>
          ${brandNav ? `<div class="brand-nav">${brandNav}</div>` : ''}
          <p class="lede">
            ${firstPondMapDescription} Tile spacing now uses the full art footprint instead of the old compressed guide spacing.
          </p>
        </section>

        <section class="stat-row">
          <div class="stat-card">
            <span class="stat-label">Terrain tiles</span>
            <strong>${terrainTiles.length}</strong>
          </div>
          <div class="stat-card">
            <span class="stat-label">Map cells</span>
            <strong>${firstPondMapTileCount}</strong>
          </div>
        </section>

        <section class="selection-panel">
          <p class="eyebrow">Selected Tile</p>
          <strong id="selected-label" class="selected-label">Waiting for assets</strong>
          <img id="selected-preview" class="selected-preview" alt="Selected terrain tile preview" />
          <p id="selected-copy" class="selection-copy">
            Click a terrain tile below to inspect its category, coast tag, and matching placements inside the ${firstPondMapWidth} x ${firstPondMapHeight} ring map.
          </p>
        </section>

        <section class="palette-section">
          <div class="section-head">
            <h2>Terrain Library</h2>
            <p>${missingTileNote}</p>
          </div>
          <div id="tile-palette" class="tile-palette"></div>
        </section>
      </aside>

      <main class="workspace">
        <section class="workspace-header">
          <div class="workspace-title">${firstPondMapName}</div>
          <div class="workspace-note">Outer ring is grass. Inner ring is coast. The ${firstPondMapWaterCoreWidth} x ${firstPondMapWaterCoreHeight} core is all water. Coast tiles are checked against their screen-relative pond-position tag.</div>
        </section>

        <section class="game-frame">
          <div class="frame-copy">
            <strong>${firstPondMapWidth} x ${firstPondMapHeight} Pond Test</strong>
            <span>Arrow keys sail the boat, WASD pans the camera, and this lab stays separate from the true game flow.</span>
          </div>
          <div id="game-root" class="game-root"></div>
        </section>
      </main>
    </div>
  `;

  const palette = app.querySelector<HTMLDivElement>('#tile-palette');
  const selectedLabel = app.querySelector<HTMLElement>('#selected-label');
  const selectedPreview = app.querySelector<HTMLImageElement>('#selected-preview');
  const selectedCopy = app.querySelector<HTMLElement>('#selected-copy');

  if (!palette || !selectedLabel || !selectedPreview || !selectedCopy) {
    throw new Error('UI elements were not found after bootstrapping the app.');
  }

  const buttons = new Map<string, HTMLButtonElement>();
  for (const tile of terrainTiles) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile-button';
    button.dataset.key = tile.key;
    button.innerHTML = `
      <img src="${tile.url}" alt="${tile.label}" loading="lazy" />
      <span>${tile.label}</span>
    `;
    button.addEventListener('click', () => {
      setSelectedTile(tile.key);
    });
    buttons.set(tile.key, button);
    palette.append(button);
  }

  activeSelectionSubscription = subscribeToSelectedTile((tile) => {
    selectedLabel.textContent = tile.label;
    selectedPreview.src = tile.url;
    selectedCopy.textContent = `${tile.label} is tagged as ${formatCategory(tile.category)}. Coast tag: ${formatCoastTag(tile.coastTag)}. It is highlighted everywhere it appears in ${firstPondMapName}.`;

    for (const [key, button] of buttons) {
      button.classList.toggle('is-active', key === tile.key);
    }
  });

  activeGame = createGame('game-root');
}

function renderMapOnly(): void {
  app.innerHTML = `
    <main class="map-only-shell">
      <div id="game-root" class="game-root map-only-root"></div>
    </main>
  `;

  activeGame = createGame('game-root');
}

function wireNavigation(): void {
  app.querySelectorAll<HTMLElement>('[data-view]').forEach((element) => {
    element.addEventListener('click', () => {
      const nextView = element.dataset.view as AppView | undefined;
      if (!nextView) {
        return;
      }

      navigateTo(nextView);
    });
  });

  app.querySelectorAll<HTMLElement>('[data-map-only]').forEach((element) => {
    element.addEventListener('click', () => {
      navigateTo('mapOnly');
    });
  });
}

function wireNotebookInteractions(): void {
  const cycleButton = app.querySelector<HTMLButtonElement>('[data-cycle-article]');
  const pages = app.querySelector<HTMLElement>('#notebook-pages');
  if (!cycleButton || !pages) {
    return;
  }

  const renderArticle = () => {
    pages.innerHTML = buildNotebookArticleMarkup();
    updateNotebookArticle(pages);
  };

  renderArticle();

  cycleButton.addEventListener('click', () => {
    activeNotebookArticleIndex = getRandomNextArticleIndex(activeNotebookArticleIndex);
    renderArticle();
  });
}

function renderApp(): void {
  destroyActiveResources();

  const params = getSearchParams();
  const mode = getResolvedMode(params);
  syncUrlToMode(mode);

  if (mode === 'mapOnly') {
    setBodyMode('mapOnly');
    renderMapOnly();
    return;
  }

  setBodyMode(mode);

  switch (mode) {
    case 'play':
      renderPlay();
      break;
    case 'notebook':
      renderNotebook();
      break;
    case 'lab':
      renderLab();
      break;
    case 'home':
    default:
      renderHome();
      break;
  }

  wireNavigation();
  if (mode === 'notebook') {
    wireNotebookInteractions();
  }
}

const handlePopState = (): void => {
  renderApp();
};

window.addEventListener('popstate', handlePopState);
renderApp();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.removeEventListener('popstate', handlePopState);
    destroyActiveResources();
  });
}


