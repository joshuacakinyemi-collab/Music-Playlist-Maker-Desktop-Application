import logo from '../../assets/logo.png';

// The console design's window: a title bar, a DOS-prompt header showing
// where you are (C:\PLAYLISTS\ROAD TRIP>), the screen, the mini player
// and a key hint bar.
function Shell({ nav, screen, miniPlayer, children }) {
  const { stack, titleOf, canGoBack, onBack, mp3Mode, onSetMp3, settingsOpen, onToggleSettings } = nav;
  const title = titleOf(stack[stack.length - 1]);
  const path = `C:\\${stack.map(titleOf).join('\\')}>`;

  return (
    <div className={`app${mp3Mode ? ' mp3-mode' : ''}`}>
      <div className="titlebar">
        <div className="titlebar-title">
          <img className="titlebar-icon" src={logo} alt="" aria-hidden="true" />
          <span className="titlebar-text">Playlist Maker</span>
        </div>
        <div className="winctl">
          {mp3Mode && (
            <button className="winbtn" title="Exit MP3 player mode" onClick={() => onSetMp3(false)}>&#x2922;</button>
          )}
          <button className="winbtn" title="Minimize" onClick={() => window.api.window.minimize()}>&#x2013;</button>
          <button className="winbtn" title="Maximize" onClick={() => window.api.window.maximize()}>❐</button>
          <button className="winbtn close" title="Close" onClick={() => window.api.window.close()}>&#x2715;</button>
        </div>
      </div>

      <div className="device">
        <div className="screen-header">
          <button
            type="button"
            className="header-btn"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Back"
            title="Back"
          >Esc</button>
          <h1 className="screen-title" title={title}>
            <span className="screen-path"><span>{path}</span></span>
            <span className="cursor" aria-hidden="true" />
          </h1>
          <div className="header-right">
            {mp3Mode ? (
              <button type="button" className="header-btn" onClick={() => onSetMp3(false)} title="Back to normal mode" aria-label="Back to normal mode">Full</button>
            ) : (
              <button type="button" className="header-btn" onClick={() => onSetMp3(true)} title="MP3 Player Mode" aria-label="MP3 Player Mode">MP3</button>
            )}
            <button
              type="button"
              className={`header-btn${settingsOpen ? ' on' : ''}`}
              onClick={onToggleSettings}
              title="Settings"
              aria-label="Settings"
            >Setup</button>
          </div>
        </div>

        {screen}
        {miniPlayer}

        <footer className="keybar" aria-hidden="true">
          <span><b>↑↓</b> Move</span>
          <span><b>Enter</b> Select</span>
          <span><b>Esc</b> Back</span>
        </footer>
      </div>

      {children}
    </div>
  );
}

export default Shell;
