import { usePlayer } from '../../player/PlayerContext.jsx';
import { NextIcon, PauseIcon, PlayIcon, PrevIcon, RepeatIcon, ShuffleIcon, StopIcon, VolumeIcon } from './icons.jsx';

// The glossy pill of transport buttons with the big round play button in
// the middle. `compact` drops shuffle/repeat/stop for the mini player.
function ControlBar({ compact = false }) {
  const player = usePlayer();
  const { isPlaying, shuffle, loop, volume, muted } = player;

  return (
    <div className={`wmp-pill${compact ? ' compact' : ''}`}>
      {!compact && (
        <>
          <button type="button" className={`wmp-btn${shuffle ? ' on' : ''}`} onClick={player.toggleShuffle} title="Turn shuffle on/off" aria-pressed={shuffle}>
            <ShuffleIcon />
          </button>
          <button type="button" className={`wmp-btn${loop ? ' on' : ''}`} onClick={player.toggleLoop} title="Turn repeat on/off" aria-pressed={loop}>
            <RepeatIcon />
          </button>
          <span className="wmp-sep" aria-hidden="true" />
          <button type="button" className="wmp-btn" onClick={player.stopPlayback} title="Stop">
            <StopIcon size={13} />
          </button>
        </>
      )}

      <span className="wmp-cluster">
        <button type="button" className="wmp-skip prev" onClick={player.prev} title="Previous">
          <PrevIcon size={14} />
        </button>
        <button type="button" className="wmp-play" onClick={player.togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <PauseIcon size={20} /> : <PlayIcon size={22} />}
        </button>
        <button type="button" className="wmp-skip next" onClick={player.next} title="Next">
          <NextIcon size={14} />
        </button>
      </span>

      <button type="button" className={`wmp-btn${muted ? ' on' : ''}`} onClick={player.toggleMute} title={muted ? 'Sound' : 'Mute'} aria-pressed={muted}>
        <VolumeIcon muted={muted} level={volume} />
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={muted ? 0 : volume}
        className="wmp-range wmp-volume"
        style={{ '--fill': `${muted ? 0 : volume}%` }}
        onChange={(e) => player.setVolume(Number(e.target.value))}
        aria-label="Volume"
        title="Volume"
      />
    </div>
  );
}

export default ControlBar;
