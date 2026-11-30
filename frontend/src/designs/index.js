import ClassicShell from './classic/Shell.jsx';
import ClassicNowPlaying from './classic/NowPlaying.jsx';
import ClassicMiniPlayer from './classic/MiniPlayer.jsx';
import classicCss from './classic/classic.css?inline';

// The app's look: its window frame (Shell), Now Playing screen, mini
// player and stylesheet. The screens themselves (library, playlist, forms)
// are shared and the design styles them. There's one design now (the
// glossy media player); to add another, make a folder beside classic/,
// list it here, and bring back a picker in Settings.
export const DESIGNS = [
  {
    id: 'classic',
    label: 'Classic Media Player',
    description: 'Glossy desktop media player',
    Shell: ClassicShell,
    NowPlaying: ClassicNowPlaying,
    MiniPlayer: ClassicMiniPlayer,
    css: classicCss,
    screenClass: 'screen--wmp',
  },
];

export const DEFAULT_DESIGN = 'classic';

export const getDesign = (id) =>
  DESIGNS.find((d) => d.id === id) || DESIGNS.find((d) => d.id === DEFAULT_DESIGN);

// Swaps the page's design stylesheet for `design`'s.
export function applyDesignStyles(design) {
  let style = document.getElementById('design-styles');
  if (!style) {
    style = document.createElement('style');
    style.id = 'design-styles';
    document.head.appendChild(style);
  }
  if (style.dataset.design !== design.id) {
    style.textContent = design.css;
    style.dataset.design = design.id;
  }
  document.body.dataset.design = design.id;
}
