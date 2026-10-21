import { formatTime, usePlayer } from '../../player/PlayerContext.jsx';
import ControlBar from './ControlBar.jsx';
import SeekBar from './SeekBar.jsx';
import { LibraryIcon, NoteIcon, QueueIcon } from './icons.jsx';

// Now Playing in the style of the old Windows Media Player: a dark blue
// stage with the album art (or a big glassy note) in the middle, a thin
// seek line, and the glossy pill of controls along the bottom.
function NowPlaying({ onOpenQueue, onExit }) {
  const player = usePlayer();
  const { currentSong, art, error, isPlaying, currentTime, duration } = player;
  const progress = duration ? Math.min(currentTime / duration, 1) : 0;

  return (
    <div className="wmp">
      <div className="wmp-stage">
        <div className="wmp-info">
          {currentSong ? (
            <>
              <span className="wmp-info-title">{currentSong.title}</span>
              <span>{currentSong.author}</span>
              {player.playlist && <span>{player.playlist.title} · {player.currentIndex + 1} of {player.queue.length}</span>}
              {error && <span className="wmp-error">{error}</span>}
            </>
          ) : (
            <span>Nothing playing — open a playlist to start listening.</span>
          )}
        </div>

        <button type="button" className="wmp-corner" onClick={onExit} title="Switch to Library" aria-label="Switch to Library">
          <LibraryIcon />
        </button>

        <div className={`wmp-art${isPlaying ? ' playing' : ''}`}>
          {art ? <img src={art} alt="" /> : <NoteIcon className="wmp-note" />}
        </div>
      </div>

      <SeekBar value={progress} onCommit={player.seekTo} className="wmp-seek" aria-label="Seek" disabled={!currentSong} />

      <div className="wmp-bar">
        <span className="wmp-time">{currentSong ? `${formatTime(currentTime)} / ${formatTime(duration)}` : ''}</span>
        <ControlBar />
        <span className="wmp-bar-end">
          {player.playlist && (
            <button type="button" className="wmp-btn" onClick={onOpenQueue} title="Open playlist" aria-label="Open playlist">
              <QueueIcon />
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

export default NowPlaying;
