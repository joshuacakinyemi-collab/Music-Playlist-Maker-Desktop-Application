import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { getProfile } from '../adapters/profile-adapters.js';
import { fetchAllPlaylists, exportPlaylist, importPlaylist } from '../adapters/playlist-adapters.js';
import { startLan, stopLan } from '../adapters/lan-adapters.js';
import { host, join } from '../connect/peer.js';
import { createInvite, acceptInvite } from '../connect/manual.js';
import { LAN_PORT, LAN_ROOM, encodeIp, decodeIp } from '../connect/lanCode.js';

// The connection to a friend lives here, above every screen, so it stays
// open while you browse the app. Leaving the Share tab no longer hangs up;
// only Disconnect (or the friend leaving) does. ShareScreen draws it, and
// the navigation pane shows a dot/badge from it.
//
// Same Wi-Fi (short code; the host's app runs the signal server):
//   choose → lanHosting ────────────────────────┐
//   choose → lanJoining → connecting ───────────┤
// Anywhere (two long codes, no server at all):  ├→ connected → left
//   choose → inviteMaking → inviteWaiting ──────┤
//   choose → invitePasting → replyMaking → replyWaiting ┘

const ShareContext = createContext(null);

// The other person's profile arrives over the network, so never trust it:
// cap the name and only show the picture if it really is an image.
const cleanFriend = (msg) => ({
  name: typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim().slice(0, 30) : 'Someone',
  avatar: typeof msg.avatar === 'string' && msg.avatar.startsWith('data:image/') ? msg.avatar : null,
});

// A playlist sent to us. Like the profile, it comes from the other person,
// so check everything: the title and song count are only for display, and
// the code itself gets checked again by importPlaylist before anything is saved.
const MAX_PLAYLIST_CODE = 200_000;
const cleanIncomingPlaylist = (msg) => {
  if (msg.type !== 'playlist' || typeof msg.code !== 'string' || !msg.code || msg.code.length > MAX_PLAYLIST_CODE) return null;
  return {
    id: crypto.randomUUID(),
    title: typeof msg.title === 'string' && msg.title.trim() ? msg.title.trim().slice(0, 80) : 'A playlist',
    songCount: Number.isInteger(msg.songCount) && msg.songCount >= 0 ? msg.songCount : null,
    code: msg.code,
    status: 'new', // new → saving → saved | error
    error: null,
    saved: null, // the playlist once it's in your library
  };
};

// Making a code should take a few seconds at most. If it ever takes longer,
// stop waiting and say so, instead of leaving a spinner up forever.
const withTimeout = (promise, ms, message) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);

// Errors from Electron IPC arrive as "Error invoking remote method 'x': Error: message".
export const cleanError = (err) =>
  (err?.message || String(err || 'Something went wrong.')).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

export function ShareProvider({ children }) {
  const [step, setStep] = useState('choose');
  const [lanCode, setLanCode] = useState(null);
  const [shownCode, setShownCode] = useState(null); // invite or reply code to copy
  const [friend, setFriend] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sendStatus, setSendStatus] = useState({}); // playlist_id → 'sending' | 'sent' | 'error'
  const [incoming, setIncoming] = useState([]); // playlists the friend sent us

  // The live connection: { send, close, acceptReply? }.
  const connection = useRef(null);
  const lanRunning = useRef(false);
  // Bumped on every hang-up, so late events from an old attempt are ignored.
  const session = useRef(0);

  const hangUp = () => {
    session.current += 1;
    connection.current?.close();
    connection.current = null;
    if (lanRunning.current) {
      lanRunning.current = false;
      stopLan();
    }
  };

  // Only when the whole app goes away.
  useEffect(() => hangUp, []);

  const reset = () => {
    hangUp();
    setStep('choose');
    setLanCode(null);
    setShownCode(null);
    setFriend(null);
    setError(null);
    setBusy(false);
    setSendStatus({});
    setIncoming([]);
  };

  const fail = (message) => {
    hangUp();
    setError(message);
    setBusy(false);
    setStep('choose');
  };

  // Callbacks for this attempt only: once we hang up, they go quiet.
  const makeCallbacks = () => {
    const id = session.current;
    const live = (fn) => (...args) => { if (session.current === id) fn(...args); };
    return {
      onPeerProfile: live((msg) => {
        setFriend(cleanFriend(msg));
        setStep('connected');
      }),
      onPeerMessage: live((msg) => {
        const playlist = cleanIncomingPlaylist(msg);
        if (playlist) setIncoming((list) => [...list, playlist]);
      }),
      onPeerLeft: live(() => {
        hangUp();
        setStep('left');
      }),
      onError: live((message) => fail(message || 'Something went wrong.')),
    };
  };

  const loadProfile = async () => {
    const { data, error: err } = await getProfile();
    if (err || !data) {
      fail('Could not load your profile.');
      return null;
    }
    return data;
  };

  // Moves between the "type something" steps without connecting yet.
  const goTo = (next) => {
    setError(null);
    setStep(next);
  };

  // ── Same Wi-Fi ───────────────────────────
  const hostLan = async () => {
    setError(null);
    setStep('lanHosting');
    const id = session.current;
    const profile = await loadProfile();
    if (!profile || session.current !== id) return;

    const { data, error: err } = await startLan(LAN_PORT);
    if (session.current !== id) {
      // They pressed Cancel while the server was starting: shut it back down.
      if (!err) stopLan();
      return;
    }
    if (err) return fail(cleanError(err));
    lanRunning.current = true;
    setLanCode(encodeIp(data.ip));

    // The host talks to its own server.
    connection.current = host(
      { url: `ws://localhost:${data.port}`, room: LAN_ROOM, unreachable: 'Could not start hosting.' },
      profile,
      makeCallbacks(),
    );
  };

  const joinLan = async (code) => {
    const ip = decodeIp(code);
    if (!ip) return setError("That code doesn't look right. It should be 7 letters and numbers.");
    setError(null);
    const profile = await loadProfile();
    if (!profile) return;
    setStep('connecting');
    connection.current = join(
      {
        url: `ws://${ip}:${LAN_PORT}`,
        room: LAN_ROOM,
        unreachable: "Couldn't reach your friend. Check you're on the same Wi-Fi and they're still hosting.",
      },
      profile,
      makeCallbacks(),
    );
  };

  // ── Anywhere: host side ──────────────────
  const makeInvite = async () => {
    setError(null);
    setStep('inviteMaking');
    const profile = await loadProfile();
    if (!profile) return;
    const id = session.current;
    try {
      const making = createInvite(profile, makeCallbacks());
      const invite = await withTimeout(making, 15000, 'Making the invite took too long. Try again.');
      if (session.current !== id) return invite.close(); // cancelled while we waited
      connection.current = invite;
      setShownCode(invite.inviteCode);
      setStep('inviteWaiting');
    } catch (err) {
      console.error('[share] createInvite failed:', err);
      if (session.current === id) fail(cleanError(err));
    }
  };

  // Resolves true if the reply was accepted (the screen clears its box).
  const pasteReply = async (code) => {
    if (!code.trim() || !connection.current?.acceptReply) return false;
    setError(null);
    setBusy(true);
    try {
      await connection.current.acceptReply(code);
      // Now the two computers link up on their own; onPeerProfile moves us on.
      setStep('connecting');
      return true;
    } catch (err) {
      // A bad paste shouldn't throw away the invite: stay here and let them retry.
      setError(cleanError(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  // ── Anywhere: friend side ────────────────
  const pasteInvite = async (code) => {
    if (!code.trim()) return;
    setError(null);
    const profile = await loadProfile();
    if (!profile) return;
    setStep('replyMaking');
    const id = session.current;
    try {
      const making = acceptInvite(code, profile, makeCallbacks());
      const reply = await withTimeout(making, 15000, 'Making the reply took too long. Try again.');
      if (session.current !== id) return reply.close();
      connection.current = reply;
      setShownCode(reply.replyCode);
      setStep('replyWaiting');
    } catch (err) {
      console.error('[share] acceptInvite failed:', err);
      if (session.current !== id) return;
      // Probably a bad paste: go back to the paste box with the message.
      setError(cleanError(err));
      setStep('invitePasting');
    }
  };

  // ── Sending and receiving playlists (the same from either side) ──
  const sendPlaylist = async (pl) => {
    if (sendStatus[pl.playlist_id] === 'sending') return;
    setSendStatus((s) => ({ ...s, [pl.playlist_id]: 'sending' }));
    // Same code the share code uses: the friend's app imports it the same way.
    const { data: code, error: err } = await exportPlaylist(pl.playlist_id);
    const songCount = pl.songs?.length;
    const sent = !err && connection.current?.send({ type: 'playlist', code, title: pl.title, songCount });
    setSendStatus((s) => ({ ...s, [pl.playlist_id]: sent ? 'sent' : 'error' }));
  };

  const updateIncoming = (id, changes) =>
    setIncoming((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  const saveIncoming = async (item) => {
    updateIncoming(item.id, { status: 'saving', error: null });
    const { data, error: err } = await importPlaylist(item.code, friend?.name);
    updateIncoming(item.id, err ? { status: 'error', error: cleanError(err) } : { status: 'saved', saved: data });
  };

  const dismissIncoming = (item) => setIncoming((list) => list.filter((i) => i.id !== item.id));

  const connected = step === 'connected';
  // Playlists waiting for Save/Ignore: shown as a badge on the Share tab.
  const unread = incoming.filter((i) => i.status !== 'saved').length;

  return (
    <ShareContext.Provider
      value={{
        step, lanCode, shownCode, friend, error, busy, sendStatus, incoming, connected, unread,
        goTo, reset, hostLan, joinLan, makeInvite, pasteReply, pasteInvite,
        sendPlaylist, saveIncoming, dismissIncoming,
      }}
    >
      {children}
    </ShareContext.Provider>
  );
}

export const useShare = () => useContext(ShareContext);

// Loads the playlists list for screens that offer to share them.
export function usePlaylists() {
  const [playlists, setPlaylists] = useState(null);
  useEffect(() => {
    fetchAllPlaylists().then(({ data }) => setPlaylists(data || []));
  }, []);
  return playlists;
}
