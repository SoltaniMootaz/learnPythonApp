import { useState } from "react";
import { languages } from "./content";
import { getProgress, parseProgress, reset, update, useProgress, type Theme } from "./progress";

export function Options() {
  const progress = useProgress();
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);

  const copy = async () => {
    const backup = JSON.stringify(getProgress());
    try {
      await navigator.clipboard.writeText(backup);
      setMessage("Copied. Keep the text somewhere safe.");
    } catch {
      setText(backup);
      setMessage("Your progress is in the box. Select it and copy it.");
    }
  };
  const restore = () => {
    const restored = parseProgress(text.trim());
    if (!restored) return setMessage("That text isn't a copy of your progress. Paste all of it, from { to }.");
    update(restored);
    setText("");
    setMessage("Progress restored.");
  };

  return (
    <div className="page">
      <h1>Options</h1>
      <div className="field">
        <label htmlFor="theme">Colours</label>
        <select id="theme" value={progress.theme} onChange={({ target }) => update({ theme: target.value as Theme })}>
          <option value="auto">Same as this device</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="language">Compare Python with</label>
        <select id="language" value={progress.language} onChange={({ target }) => update({ language: target.value })}>
          {Object.entries(languages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>

      <h2>Your progress</h2>
      <p>Progress is saved in this browser only. Clearing the browser's data deletes it, so keep a copy, or use one to move to another device.</p>
      <button className="button" onClick={copy}>Copy my progress</button>
      <div className="field">
        <label htmlFor="backup">Restore from a copy</label>
        <textarea id="backup" rows={4} value={text} onChange={({ target }) => setText(target.value)} />
      </div>
      <button className="button" onClick={restore} disabled={!text.trim()}>Replace my progress with this copy</button>
      <p role="status">{message}</p>

      {confirming ? (
        <p>
          This deletes your answers, passed exercises, code, and LeetCode ticks and notes.{" "}
          <button className="button danger" onClick={() => (reset(), setConfirming(false), setMessage("Progress deleted."))}>Delete my progress</button>{" "}
          <button className="quiet" onClick={() => setConfirming(false)}>Keep it</button>
        </p>
      ) : (
        <button className="quiet" onClick={() => setConfirming(true)}>Start over</button>
      )}
    </div>
  );
}
