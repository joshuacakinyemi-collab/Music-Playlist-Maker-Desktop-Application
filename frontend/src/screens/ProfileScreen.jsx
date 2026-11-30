import { useEffect, useRef, useState } from 'react';
import { getProfile, setProfile } from '../adapters/profile-adapters.js';

const AVATAR_SIZE = 128;
const MAX_NAME = 30;

// Turns any picture the user picks into a small square JPEG data URL
// (~5–10KB), so it's cheap to save and to send to a friend later.
const shrinkImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Crop the biggest centered square, so faces don't get squished.
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;

      const canvas = document.createElement('canvas');
      canvas.width = AVATAR_SIZE;
      canvas.height = AVATAR_SIZE;
      canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file is not an image we can read.'));
    };
    img.src = url;
  });

function ProfileScreen() {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const fileInput = useRef(null);

  useEffect(() => {
    const load = async () => {
      const { data, error: err } = await getProfile();
      if (err) setError('Could not load your profile.');
      if (data) {
        setName(data.name || '');
        setAvatar(data.avatar || null);
      }
      setLoading(false);
    };
    load();
  }, []);

  const handlePickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets you pick the same file again after removing it
    if (!file) return;
    setError(null);
    try {
      setAvatar(await shrinkImage(file));
      setSaved(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError('Pick a name first.');
    setError(null);
    setSaved(false);
    const { error: err } = await setProfile({ name: trimmed, avatar });
    if (err) return setError('Could not save your profile.');
    setSaved(true);
  };

  if (loading) return <p className="muted small">Loading…</p>;

  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <form className="panel form" onSubmit={handleSave}>
      <div className="profile-avatar-row">
        {avatar ? (
          <img className="profile-avatar" src={avatar} alt="Your profile picture" />
        ) : (
          <span className="profile-avatar profile-avatar-empty" aria-hidden="true">{initial}</span>
        )}
        <div className="profile-avatar-actions">
          <button type="button" className="pill" onClick={() => fileInput.current?.click()}>
            {avatar ? 'Change Picture' : 'Add Picture'}
          </button>
          {avatar && (
            <button type="button" className="pill" onClick={() => { setAvatar(null); setSaved(false); }}>
              Remove
            </button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={handlePickImage} />
      </div>

      <label htmlFor="profile-name-input">Name</label>
      <p className="muted small">This is what friends see when you connect.</p>
      <input
        id="profile-name-input"
        type="text"
        placeholder="Your name"
        maxLength={MAX_NAME}
        value={name}
        onChange={(e) => { setName(e.target.value); setSaved(false); }}
        autoFocus
      />

      {error && <p className="error">{error}</p>}
      {saved && <p className="saved-note">✓ Saved</p>}
      <button type="submit" className="pill primary wide" disabled={!name.trim()}>Save Profile</button>
    </form>
  );
}

export default ProfileScreen;
