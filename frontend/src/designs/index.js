import ConsoleShell from './console/Shell.jsx';
import ConsoleNowPlaying from './console/NowPlaying.jsx';
import ConsoleMiniPlayer from './console/MiniPlayer.jsx';
import consoleCss from './console/console.css?inline';
import ClassicShell from './classic/Shell.jsx';
import ClassicNowPlaying from './classic/NowPlaying.jsx';
import ClassicMiniPlayer from './classic/MiniPlayer.jsx';
import classicCss from './classic/classic.css?inline';

// Every design the user can pick in Settings. A design is the whole look
// of the app: its window frame (Shell), Now Playing screen, mini player
// and its own stylesheet. Each lives in its own folder and never shares
// styles with another — only the active design's stylesheet is on the
// page. The screens themselves (library, playlist, forms) are shared and
// each design styles them. To add a design, make a folder beside these
// and list it here.
export const DESIGNS = [
  {
    id: 'console',
    label: 'Console',
    description: 'Text-mode terminal',
    Shell: ConsoleShell,
    NowPlaying: ConsoleNowPlaying,
    MiniPlayer: ConsoleMiniPlayer,
    css: consoleCss,
    screenClass: 'screen--now-playing',
    // Which Appearance settings this design responds to.
    themeOptions: { darkMode: true, accent: true, tintArt: true },
  },
  {
    id: 'classic',
    label: 'Classic Media Player',
    description: 'Glossy desktop media player',
    Shell: ClassicShell,
    NowPlaying: ClassicNowPlaying,
    MiniPlayer: ClassicMiniPlayer,
    css: classicCss,
    screenClass: 'screen--wmp',
    themeOptions: { darkMode: true, accent: true, tintArt: false },
  },
];

export const DEFAULT_DESIGN = 'console';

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
