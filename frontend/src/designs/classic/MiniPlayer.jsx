import { usePlayer } from '../../player/PlayerContext.jsx';
import ControlBar from './ControlBar.jsx';
import { NoteIcon, NowPlayingIcon } from './icons.jsx';

// The playback bar along the bottom of the library, like Windows Media
// Player's: always there, with the art and title on the left, the control
// pill in the middle, and a button to switch to Now Playing.
function MiniPlayer({ onOpen }) {
  const player = usePlayer();
  const { currentSong, art, currentTime, duration, error } = player;
  const progress = duration ? Math.min(currentTime / duration, 1) : 0;

  return (
    <div className="wmp-mini">
      <div className="wmp-mini-progress" style={{ width: `${progress * 100}%` }} />
      <button type="button" className="wmp-mini-info" onClick={onOpen} title="Switch to Now Playing" disabled={!currentSong}>
        <span className="wmp-mini-art">{art ? <img src={art} alt="" /> : <NoteIcon className="wmp-note" />}</span>
        <span className="wmp-mini-text">
          {currentSong ? (
            <>
              <span className="wmp-mini-title">{currentSong.title}</span>
              <span className={error ? 'wmp-error' : undefined}>{error ? "Can't play this video" : currentSong.author}</span>
            </>
          ) : (
            <span>Nothing playing</span>
          )}
        </span>
      </button>
      <ControlBar compact />
      <button type="button" className="wmp-btn wmp-mini-np" onClick={onOpen} title="Switch to Now Playing" aria-label="Switch to Now Playing">
        <NowPlayingIcon />
      </button>
    </div>
  );
}

export default MiniPlayer;
