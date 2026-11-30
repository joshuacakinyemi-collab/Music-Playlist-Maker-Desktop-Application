import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import GamepadKeyboard from './components/GamepadKeyboard';
import LibraryScreen from './screens/LibraryScreen';
import PlaylistScreen from './screens/PlaylistScreen';
import AddSongScreen from './screens/AddSongScreen';
import PlaylistFormScreen from './screens/PlaylistFormScreen';
import SettingsScreen from './screens/SettingsScreen';
import ProfileScreen from './screens/ProfileScreen';
import ShareScreen from './screens/ShareScreen';
import { usePlayer } from './player/PlayerContext';
import { applyDesignStyles, getDesign } from './designs/index.js';
import { useTheme } from './ThemeContext.jsx';
import { isUsingPointer, registerGamepadActions } from './gamepad.js';

// Navigation works like an mp3 player's menus: a stack of screens, where
// opening something pushes a screen and Back pops one. Each entry is
// { screen, ...params }.
const ROOT = { screen: 'library' };

const TITLES = {
  library: 'Playlists',
  addSong: 'Add Song',
  newPlaylist: 'New Playlist',
  editPlaylist: 'Edit Playlist',
  settings: 'Settings',
  profile: 'Profile',
  share: 'Share',
  nowPlaying: 'Now Playing',
};

function App() {
  const player = usePlayer();
  const { playerDesign } = useTheme();
  const design = getDesign(playerDesign);
  const { Shell, NowPlaying, MiniPlayer, screenClass } = design;
  const [stack, setStack] = useState([ROOT]);
  // Which way the screen slides in: forward (push) or back (pop).
  const [direction, setDirection] = useState('forward');
  const [mp3Mode, setMp3Mode] = useState(false);
  const screenRef = useRef(null);

  const top = stack[stack.length - 1];
  const canGoBack = stack.length > 1;

  const push = (entry) => {
    setDirection('forward');
    setStack((s) => [...s, entry]);
  };

  // Each step reads the latest stack (not this render's copy), so several
  // quick Back presses — or a mashed controller button — can never pop
  // past the root screen.
  const pop = () => {
    setDirection('back');
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  };

  // Opens a screen, or jumps back to it if it's already open further down
  // the stack (so Now Playing ⇄ playlist hops don't pile up forever).
  const open = (entry) => {
    const matches = (e) => e.screen === entry.screen && e.playlist?.playlist_id === entry.playlist?.playlist_id;
    setDirection(stack.some(matches) ? 'back' : 'forward');
    setStack((s) => {
      const existing = s.findIndex(matches);
      return existing !== -1 ? s.slice(0, existing + 1) : [...s, entry];
    });
  };

  // Jumps back to the screen at `index` in the stack (a breadcrumb click).
  const jumpTo = (index) => {
    setDirection('back');
    setStack((s) => s.slice(0, index + 1));
  };

  const goHome = () => {
    setDirection('back');
    setStack([ROOT]);
  };

  // A playlist was renamed: update it wherever it sits in the stack.
  const replacePlaylist = (updated) => {
    setStack((s) => s.map((e) => (e.playlist?.playlist_id === updated.playlist_id ? { ...e, playlist: updated } : e)));
    player.updatePlaylistInfo(updated);
  };

  // Shrinks the window down to a pocket player; turning it off puts the
  // window back where it was.
  const setMp3 = (enabled) => {
    setMp3Mode(enabled);
    window.api.window.setMp3Mode(enabled);
    if (enabled && player.currentSong && top.screen !== 'nowPlaying') open({ screen: 'nowPlaying' });
  };

  const openNowPlaying = () => open({ screen: 'nowPlaying' });
  const openQueue = () => player.playlist && open({ screen: 'playlist', playlist: player.playlist });
  const toggleSettings = () => (top.screen === 'settings' ? pop() : open({ screen: 'settings' }));

  // Before paint, so switching designs never flashes the old look.
  useLayoutEffect(() => applyDesignStyles(design), [design]);

  // Move focus into each new screen so the controller's D-pad and the
  // keyboard always start from something on screen (skipped for mouse
  // users, who'd just see a stray highlight).
  useEffect(() => {
    const el = screenRef.current;
    if (!el || isUsingPointer() || el.contains(document.activeElement)) return;
    el.querySelector('[autofocus], .menu-row, button, input')?.focus({ preventScroll: true });
  }, [stack]);

  // B = back (or leave MP3 mode from its root), Start = Settings.
  useEffect(
    () =>
      registerGamepadActions({
        onBack: () => {
          if (canGoBack) pop();
          else if (mp3Mode) setMp3(false);
        },
        onStart: toggleSettings,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stack, mp3Mode]
  );

  let content;
  switch (top.screen) {
    case 'playlist':
      content = (
        <PlaylistScreen
          playlist={top.playlist}
          onAddSong={() => push({ screen: 'addSong', playlist: top.playlist })}
          onEdit={() => push({ screen: 'editPlaylist', playlist: top.playlist })}
          onDeleted={goHome}
          onOpenNowPlaying={openNowPlaying}
          onOpenShare={() => open({ screen: 'share' })}
        />
      );
      break;
    case 'addSong':
      content = <AddSongScreen playlist={top.playlist} onDone={pop} />;
      break;
    case 'newPlaylist':
      content = (
        <PlaylistFormScreen
          onSaved={(created) => {
            setDirection('forward');
            setStack([ROOT, { screen: 'playlist', playlist: created }]);
          }}
        />
      );
      break;
    case 'editPlaylist':
      content = (
        <PlaylistFormScreen
          playlist={top.playlist}
          onSaved={(updated) => {
            replacePlaylist(updated);
            pop();
          }}
        />
      );
      break;
    case 'settings':
      content = (
        <SettingsScreen
          mp3Mode={mp3Mode}
          onToggleMp3Mode={() => setMp3(!mp3Mode)}
          onOpenProfile={() => push({ screen: 'profile' })}
        />
      );
      break;
    case 'profile':
      content = <ProfileScreen />;
      break;
    case 'share':
      content = (
        <ShareScreen
          onOpenPlaylist={(pl) => push({ screen: 'playlist', playlist: pl })}
          onOpenProfile={() => push({ screen: 'profile' })}
        />
      );
      break;
    case 'nowPlaying':
      content = <NowPlaying onOpenQueue={openQueue} onExit={canGoBack ? pop : goHome} />;
      break;
    default:
      content = (
        <LibraryScreen
          onOpenPlaylist={(pl) => push({ screen: 'playlist', playlist: pl })}
          onNewPlaylist={() => push({ screen: 'newPlaylist' })}
          onShare={() => open({ screen: 'share' })}
        />
      );
  }

  const titleOf = (e) => (e.screen === 'playlist' ? e.playlist.title : TITLES[e.screen]);

  // Everything a design's Shell needs to draw its frame and navigation.
  const nav = {
    stack,
    titleOf,
    canGoBack,
    onBack: pop,
    onJumpTo: jumpTo,
    onOpen: open,
    mp3Mode,
    onSetMp3: setMp3,
    settingsOpen: top.screen === 'settings',
    onToggleSettings: toggleSettings,
  };

  return (
    <Shell
      nav={nav}
      screen={
        <main
          ref={screenRef}
          key={`${stack.length}-${top.screen}-${top.playlist?.playlist_id || ''}`}
          className={`screen slide-${direction}${top.screen === 'nowPlaying' ? ` ${screenClass}` : ''}`}
        >
          {content}
        </main>
      }
      miniPlayer={top.screen !== 'nowPlaying' && <MiniPlayer onOpen={openNowPlaying} />}
    >
      <GamepadKeyboard />
    </Shell>
  );
}

export default App;
