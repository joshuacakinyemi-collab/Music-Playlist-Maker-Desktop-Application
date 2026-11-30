import { useEffect, useState } from 'react';
import { getProfile } from '../adapters/profile-adapters.js';
import { exportPlaylist, importPlaylist } from '../adapters/playlist-adapters.js';
import { Menu, MenuRow } from '../components/Menu.jsx';
import { LAN_CODE_LENGTH, formatLanCode } from '../connect/lanCode.js';
import { cleanError, usePlaylists, useShare } from '../share/ShareContext.jsx';

const songCount = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`;

export function Avatar({ person, small = false }) {
  const cls = `profile-avatar${small ? ' profile-avatar-small' : ''}`;
  return person.avatar ? (
    <img className={cls} src={person.avatar} alt="" />
  ) : (
    <span className={`${cls} profile-avatar-empty`} aria-hidden="true">
      {(person.name || '?').charAt(0).toUpperCase()}
    </span>
  );
}

function CopyButton({ text, label = 'Copy Code' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button type="button" className="pill primary" onClick={copy}>
      {copied ? '✓ Copied' : label}
    </button>
  );
}

// ── With a friend: connecting ──────────────

function ChooseHow({ share }) {
  return (
    <div className="share-options">
      <div className="share-option">
        <span className="share-option-icon" aria-hidden="true">⌂</span>
        <h4>Same Wi-Fi</h4>
        <p className="muted">For someone nearby. One of you hosts and reads out a short code.</p>
        <div className="panel-actions">
          <button type="button" className="pill primary" onClick={share.hostLan}>Host</button>
          <button type="button" className="pill" onClick={() => share.goTo('lanJoining')}>Join</button>
        </div>
      </div>
      <div className="share-option">
        <span className="share-option-icon" aria-hidden="true">✉</span>
        <h4>Anywhere</h4>
        <p className="muted">For someone far away. Swap two codes over any chat app.</p>
        <div className="panel-actions">
          <button type="button" className="pill primary" onClick={share.makeInvite}>Create Invite</button>
          <button type="button" className="pill" onClick={() => share.goTo('invitePasting')}>Paste Invite</button>
        </div>
      </div>
    </div>
  );
}

function Waiting({ label, note, onCancel }) {
  return (
    <div className="panel connect-panel">
      <p className="connect-label">{label}</p>
      <div className="connect-spinner" aria-hidden="true" />
      <p className="muted small">{note}</p>
      <div className="panel-actions">
        <button type="button" className="pill" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function Connecting({ share }) {
  const { step, lanCode, shownCode, error, busy } = share;
  const [typed, setTyped] = useState('');

  if (step === 'choose') return <ChooseHow share={share} />;

  if (step === 'lanHosting') {
    return (
      <div className="panel connect-panel">
        <p className="connect-label">Your code</p>
        <p className={`connect-code${lanCode ? '' : ' connect-code-loading'}`} aria-live="polite">
          {lanCode ? formatLanCode(lanCode) : '···-····'}
        </p>
        <p className="muted small">
          {lanCode ? 'Your friend picks Same Wi-Fi → Join and types this code. Waiting for them…' : 'Getting ready…'}
        </p>
        <p className="muted small">If your computer asks to allow incoming connections, choose Allow.</p>
        <div className="panel-actions">
          {lanCode && <CopyButton text={lanCode} />}
          <button type="button" className="pill" onClick={share.reset}>Cancel</button>
        </div>
      </div>
    );
  }

  if (step === 'lanJoining') {
    return (
      <form className="panel form connect-panel" onSubmit={(e) => { e.preventDefault(); share.joinLan(typed); }}>
        <label htmlFor="connect-code-input">Friend's code</label>
        <p className="muted small">Ask your friend to pick Same Wi-Fi → Host, then type the code they see.</p>
        <input
          id="connect-code-input"
          className="connect-code-input"
          type="text"
          placeholder="ABC-DEFG"
          autoComplete="off"
          spellCheck={false}
          maxLength={LAN_CODE_LENGTH + 1}
          value={typed}
          // Letters and numbers only (the dash is optional), always uppercase.
          onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LAN_CODE_LENGTH))}
          autoFocus
        />
        {error && <p className="error">{error}</p>}
        <div className="panel-actions">
          <button type="submit" className="pill primary" disabled={typed.length !== LAN_CODE_LENGTH}>Connect</button>
          <button type="button" className="pill" onClick={share.reset}>Back</button>
        </div>
      </form>
    );
  }

  if (step === 'inviteMaking' || step === 'replyMaking') {
    return (
      <Waiting
        label={step === 'inviteMaking' ? 'Making your invite' : 'Making your reply'}
        note="This takes a few seconds."
        onCancel={share.reset}
      />
    );
  }

  if (step === 'inviteWaiting') {
    return (
      <form
        className="panel form connect-panel"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await share.pasteReply(typed)) setTyped('');
        }}
      >
        <label htmlFor="invite-code"><span className="step-num">1</span> Send this invite to your friend</label>
        <textarea id="invite-code" className="connect-textarea" readOnly value={shownCode} onFocus={(e) => e.target.select()} rows={3} />
        <div className="panel-actions">
          <CopyButton text={shownCode} label="Copy Invite" />
        </div>

        <label htmlFor="reply-code-input"><span className="step-num">2</span> Paste the reply they send back</label>
        <textarea
          id="reply-code-input"
          className="connect-textarea"
          placeholder="RPL1-…"
          spellCheck={false}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          rows={3}
        />
        <p className="muted small">You can browse the app while you wait. Cancel or Disconnect ends the invite.</p>
        {error && <p className="error">{error}</p>}
        <div className="panel-actions">
          <button type="submit" className="pill primary" disabled={!typed.trim() || busy}>Connect</button>
          <button type="button" className="pill" onClick={share.reset}>Cancel</button>
        </div>
      </form>
    );
  }

  if (step === 'invitePasting') {
    return (
      <form className="panel form connect-panel" onSubmit={(e) => { e.preventDefault(); share.pasteInvite(typed); }}>
        <label htmlFor="invite-code-input">Paste the invite your friend sent</label>
        <textarea
          id="invite-code-input"
          className="connect-textarea"
          placeholder="INV1-…"
          spellCheck={false}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          rows={4}
          autoFocus
        />
        {error && <p className="error">{error}</p>}
        <div className="panel-actions">
          <button type="submit" className="pill primary" disabled={!typed.trim()}>Make Reply</button>
          <button type="button" className="pill" onClick={share.reset}>Back</button>
        </div>
      </form>
    );
  }

  if (step === 'replyWaiting') {
    return (
      <div className="panel form connect-panel">
        <label htmlFor="reply-code">Send this reply back to your friend</label>
        <textarea id="reply-code" className="connect-textarea" readOnly value={shownCode} onFocus={(e) => e.target.select()} rows={3} />
        <p className="muted small">You'll connect as soon as they paste it.</p>
        <div className="panel-actions">
          <CopyButton text={shownCode} label="Copy Reply" />
          <button type="button" className="pill" onClick={share.reset}>Cancel</button>
        </div>
      </div>
    );
  }

  if (step === 'connecting') {
    return <Waiting label="Connecting" note="Linking the two computers…" onCancel={share.reset} />;
  }

  // step === 'left'
  return (
    <div className="panel connect-panel">
      <p className="connect-label">Disconnected</p>
      <p>{share.friend ? `${share.friend.name} left.` : 'Your friend left.'}</p>
      <div className="panel-actions">
        <button type="button" className="pill primary" onClick={share.reset}>Connect Again</button>
      </div>
    </div>
  );
}

// ── With a friend: connected ───────────────

function Incoming({ share, onOpenPlaylist }) {
  const { friend } = share;
  return share.incoming.map((item) => (
    <div key={item.id} className="panel connect-panel connect-incoming" aria-live="polite">
      <p className="connect-label">{friend?.name || 'Your friend'} sent you a playlist</p>
      <p className="connect-incoming-title">♫ {item.title}</p>
      {item.songCount !== null && <p className="muted small">{songCount(item.songCount)}</p>}
      {item.status === 'saved' ? (
        <div className="panel-actions">
          <span className="saved-note">✓ Saved to your playlists</span>
          {item.saved && <button type="button" className="pill" onClick={() => onOpenPlaylist(item.saved)}>Open</button>}
          <button type="button" className="pill" onClick={() => share.dismissIncoming(item)}>Dismiss</button>
        </div>
      ) : (
        <>
          {item.error && <p className="error">{item.error}</p>}
          <div className="panel-actions">
            <button type="button" className="pill primary" onClick={() => share.saveIncoming(item)} disabled={item.status === 'saving'}>
              {item.status === 'saving' ? 'Saving…' : 'Save'}
            </button>
            <button type="button" className="pill" onClick={() => share.dismissIncoming(item)} disabled={item.status === 'saving'}>Ignore</button>
          </div>
        </>
      )}
    </div>
  ));
}

function FriendCard({ share }) {
  return (
    <div className="panel connect-panel connect-connected">
      <div className="connect-friend">
        <Avatar person={share.friend} />
        <div>
          <p className="connect-label"><span className="live-dot" aria-hidden="true" /> Connected</p>
          <p className="connect-friend-name">{share.friend.name}</p>
        </div>
        <button type="button" className="pill danger connect-disconnect" onClick={share.reset}>Disconnect</button>
      </div>
      <p className="muted small">Pick a playlist below to send it. You stay connected while you use the rest of the app.</p>
    </div>
  );
}

// ── Share codes (no connection needed) ─────

function PasteCode({ onOpenPlaylist }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [added, setAdded] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setError(null);
    setAdded(null);
    setBusy(true);
    const { data, error: err } = await importPlaylist(code.trim());
    setBusy(false);
    if (err) return setError(cleanError(err));
    setAdded(data);
    setCode('');
  };

  return (
    <form className="panel form" onSubmit={submit}>
      <label htmlFor="import-code-input">Got a share code?</label>
      <p className="muted small">Paste it here to add that playlist to your library.</p>
      <div className="inline-field">
        <input
          id="import-code-input"
          type="text"
          placeholder="Paste a share code"
          value={code}
          onChange={(e) => { setCode(e.target.value); setAdded(null); }}
        />
        <button type="submit" className="pill primary" disabled={!code.trim() || busy}>{busy ? 'Adding…' : 'Add'}</button>
      </div>
      {error && <p className="error">{error}</p>}
      {added && (
        <div className="panel-actions">
          <span className="saved-note">✓ Added “{added.title}”</span>
          <button type="button" className="pill" onClick={() => onOpenPlaylist(added)}>Open</button>
        </div>
      )}
    </form>
  );
}

// ── The screen ─────────────────────────────

function ShareScreen({ onOpenPlaylist, onOpenProfile }) {
  const share = useShare();
  const playlists = usePlaylists();
  const [me, setMe] = useState(null);
  const [copied, setCopied] = useState({}); // playlist_id → 'copied' | code (when the clipboard failed)

  useEffect(() => {
    getProfile().then(({ data }) => data && setMe(data));
  }, []);

  const copyCode = async (pl) => {
    const { data: code, error: err } = await exportPlaylist(pl.playlist_id);
    if (err) return setCopied((c) => ({ ...c, [pl.playlist_id]: 'error' }));
    try {
      await navigator.clipboard.writeText(code);
      setCopied((c) => ({ ...c, [pl.playlist_id]: 'copied' }));
    } catch {
      setCopied((c) => ({ ...c, [pl.playlist_id]: code })); // show it so they can copy by hand
    }
  };

  const detailFor = (pl) => {
    const sent = share.connected && share.sendStatus[pl.playlist_id];
    if (sent === 'sending') return 'Sending…';
    if (sent === 'sent') return `✓ Sent to ${share.friend.name}`;
    if (sent === 'error') return "Couldn't send. Try again.";
    if (copied[pl.playlist_id] === 'copied') return '✓ Code copied. Paste it to your friend.';
    if (copied[pl.playlist_id] === 'error') return "Couldn't make a code.";
    return songCount(pl.songs.length);
  };

  const handCopy = Object.entries(copied).find(([, v]) => v !== 'copied' && v !== 'error');

  return (
    <>
      <header className="screen-head">
        <div>
          <h2>Share</h2>
          <p className="muted">Send playlists to friends who use Playlist Maker.</p>
        </div>
        {me && (
          <button type="button" className="me-chip" onClick={onOpenProfile} title="Edit your name and picture">
            <Avatar person={me} small />
            <span>
              <span className="me-chip-name">{me.name}</span>
              <span className="muted small">Edit profile</span>
            </span>
          </button>
        )}
      </header>

      <section className="share-section">
        <h3 className="section-title">With a friend</h3>
        {share.error && share.step === 'choose' && <p className="error connect-error">{share.error}</p>}
        {share.connected ? <FriendCard share={share} /> : <Connecting share={share} />}
        <Incoming share={share} onOpenPlaylist={onOpenPlaylist} />
      </section>

      <section className="share-section">
        <h3 className="section-title">
          {share.connected ? `Send to ${share.friend.name}` : 'Your playlists'}
        </h3>
        <p className="muted small section-hint">
          {share.connected ? 'Click a playlist to send it. ⧉ copies its share code instead.' : 'Click a playlist to copy its share code, then paste it to a friend.'}
        </p>
        <Menu>
          {!playlists && <li className="menu-empty">Loading your playlists…</li>}
          {playlists?.length === 0 && <li className="menu-empty">You don't have any playlists yet.</li>}
          {playlists?.map((pl) => (
            <MenuRow
              key={pl.playlist_id}
              icon={share.connected ? (share.sendStatus[pl.playlist_id] === 'sent' ? '✓' : '⇪') : '⧉'}
              title={pl.title}
              detail={detailFor(pl)}
              chevron={false}
              onClick={() => (share.connected ? share.sendPlaylist(pl) : copyCode(pl))}
              trailing={share.connected && (
                <button type="button" className="row-action" onClick={() => copyCode(pl)} title="Copy share code" aria-label={`Copy share code for ${pl.title}`}>⧉</button>
              )}
            />
          ))}
        </Menu>
        {handCopy && (
          <div className="panel form">
            <label htmlFor="hand-copy">Copy this code</label>
            <textarea id="hand-copy" className="connect-textarea" readOnly rows={3} value={handCopy[1]} onFocus={(e) => e.target.select()} />
          </div>
        )}
        <PasteCode onOpenPlaylist={onOpenPlaylist} />
      </section>
    </>
  );
}

export default ShareScreen;
