import { useEffect, useState } from 'react';
import { fetchAllPlaylists } from '../adapters/playlist-adapters.js';
import { Menu, MenuRow } from '../components/Menu.jsx';
import { usePlayer } from '../player/PlayerContext.jsx';
import { useShare } from '../share/ShareContext.jsx';

const songCount = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`;

// Home screen: every playlist, plus rows to make one or share.
function LibraryScreen({ onOpenPlaylist, onNewPlaylist, onShare }) {
  const player = usePlayer();
  const share = useShare();
  const [playlists, setPlaylists] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      const { data, error: err } = await fetchAllPlaylists();
      if (err) setError(err.message);
      else setPlaylists(data);
    };
    load();
  }, []);

  if (error) return <p className="error screen-message">Something went wrong: {error}</p>;
  if (!playlists) return <p className="muted screen-message">Loading playlists…</p>;

  const total = playlists.reduce((n, pl) => n + pl.songs.length, 0);

  return (
    <>
      <header className="screen-head">
        <div>
          <h2>Playlists</h2>
          <p className="muted">
            {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'} · {songCount(total)}
          </p>
        </div>
        <button type="button" className="pill primary" onClick={onNewPlaylist}>+ New Playlist</button>
      </header>

      <Menu>
        {playlists.length === 0 && (
          <li className="menu-empty">No playlists yet. Press “+ New Playlist” to make your first one.</li>
        )}
        {playlists.map((pl) => {
          const isCurrent = player.playlist?.playlist_id === pl.playlist_id;
          return (
            <MenuRow
              key={pl.playlist_id}
              icon={isCurrent && player.isPlaying ? '►' : '♫'}
              title={pl.title}
              detail={`${songCount(pl.songs.length)}${pl.from ? ` · from ${pl.from}` : ''}${pl.description ? ` · ${pl.description}` : ''}`}
              active={isCurrent}
              onClick={() => onOpenPlaylist(pl)}
            />
          );
        })}
      </Menu>

      <Menu>
        <MenuRow
          icon="⇄"
          title="Share with a Friend"
          detail={share.connected ? `Connected to ${share.friend.name}` : 'Send playlists, or add one from a code'}
          onClick={onShare}
        />
      </Menu>
    </>
  );
}

export default LibraryScreen;
