import logo from '../../assets/logo.png';
import { useShare } from '../../share/ShareContext.jsx';
import { BackIcon, NowPlayingIcon, PlaylistIcon, PlusIcon, SettingsIcon, ShareIcon } from './icons.jsx';

// The classic design's window, laid out like Windows Media Player's
// library: a dark title bar, a breadcrumb bar with a round Back button, a
// navigation pane down the left, the screen, and the playback bar along
// the bottom. Now Playing drops the library chrome for the dark stage.
function Shell({ nav, screen, miniPlayer, children }) {
  const { stack, titleOf, canGoBack, onBack, onJumpTo, onOpen, mp3Mode, onSetMp3, settingsOpen, onToggleSettings } = nav;
  const top = stack[stack.length - 1];
  const nowPlaying = top.screen === 'nowPlaying';
  const share = useShare();

  const paneItems = [
    { screen: 'library', label: 'Playlists', icon: <PlaylistIcon /> },
    { screen: 'nowPlaying', label: 'Now Playing', icon: <NowPlayingIcon /> },
    { screen: 'newPlaylist', label: 'New Playlist', icon: <PlusIcon /> },
    { screen: 'share', label: 'Share', icon: <ShareIcon /> },
    { screen: 'settings', label: 'Settings', icon: <SettingsIcon /> },
  ];

  return (
    <div className={`wmp-app${mp3Mode ? ' mp3-mode' : ''}${nowPlaying ? ' is-now-playing' : ''}`}>
      <div className="wmp-titlebar">
        <div className="wmp-titlebar-title">
          <img src={logo} alt="" aria-hidden="true" />
          <span>Playlist Maker</span>
        </div>
        <div className="wmp-winctl">
          <button className="wmp-winbtn" title={mp3Mode ? 'Exit MP3 player mode' : 'MP3 player mode'} onClick={() => onSetMp3(!mp3Mode)}>
            {mp3Mode ? '⤢' : '⤡'}
          </button>
          <button className="wmp-winbtn" title="Minimize" onClick={() => window.api.window.minimize()}>&#x2013;</button>
          <button className="wmp-winbtn" title="Maximize" onClick={() => window.api.window.maximize()}>☐</button>
          <button className="wmp-winbtn close" title="Close" onClick={() => window.api.window.close()}>&#x2715;</button>
        </div>
      </div>

      {!nowPlaying && (
        <div className="wmp-navbar">
          <button type="button" className="wmp-back" onClick={onBack} disabled={!canGoBack} title="Back" aria-label="Back">
            <BackIcon size={14} />
          </button>
          <nav className="wmp-crumbs" aria-label="Location">
            <span className="wmp-crumb-root">Library</span>
            {stack.map((entry, i) => (
              <span key={i} className="wmp-crumb">
                <span className="wmp-crumb-sep" aria-hidden="true">▸</span>
                {i < stack.length - 1 ? (
                  <button type="button" onClick={() => onJumpTo(i)}>{titleOf(entry)}</button>
                ) : (
                  <span className="wmp-crumb-current">{titleOf(entry)}</span>
                )}
              </span>
            ))}
          </nav>
          <button
            type="button"
            className={`wmp-tool${settingsOpen ? ' on' : ''}`}
            onClick={onToggleSettings}
            title="Settings"
            aria-label="Settings"
          >
            <SettingsIcon />
          </button>
        </div>
      )}

      <div className="wmp-body">
        {!nowPlaying && (
          <nav className="wmp-pane" aria-label="Navigation">
            <div className="wmp-pane-head">Library</div>
            {paneItems.map((item) => (
              <button
                key={item.screen}
                type="button"
                className={`wmp-pane-item${top.screen === item.screen ? ' on' : ''}`}
                onClick={() => (item.screen === 'library' ? onJumpTo(0) : onOpen({ screen: item.screen }))}
              >
                {item.icon}
                <span>{item.label}</span>
                {/* Share tab: a dot while connected, a count of playlists waiting. */}
                {item.screen === 'share' && share.unread > 0 && (
                  <span className="wmp-badge" aria-label={`${share.unread} new`}>{share.unread}</span>
                )}
                {item.screen === 'share' && share.connected && !share.unread && (
                  <span className="live-dot" title={`Connected to ${share.friend.name}`} />
                )}
              </button>
            ))}
          </nav>
        )}
        {screen}
      </div>

      {miniPlayer}
      {children}
    </div>
  );
}

export default Shell;
