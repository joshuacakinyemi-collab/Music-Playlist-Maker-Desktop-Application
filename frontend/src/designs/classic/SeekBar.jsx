import { useEffect, useRef, useState } from 'react';

// A slider that seeks once you settle on a spot, so dragging (or nudging it
// with the D-pad) doesn't fire a seek for every step. Letting go of the
// mouse seeks straight away. `value` and the result are 0–1.
function SeekBar({ value, onCommit, className = '', ...rest }) {
  const [scrub, setScrub] = useState(null);
  const timerRef = useRef(null);
  const shown = scrub ?? value;

  const commit = (to = scrub) => {
    clearTimeout(timerRef.current);
    if (to === null) return;
    onCommit(to);
    setScrub(null);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleChange = (e) => {
    const to = Number(e.target.value) / 1000;
    setScrub(to);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => commit(to), 350);
  };

  return (
    <input
      type="range"
      min={0}
      max={1000}
      value={Math.round(shown * 1000)}
      className={`wmp-range ${className}`}
      style={{ '--fill': `${shown * 100}%` }}
      onChange={handleChange}
      onPointerUp={() => commit()}
      {...rest}
    />
  );
}

export default SeekBar;
