const OPTIONS = [
  { mode: 'blank', emoji: '🟢', label: 'Forever bounce' },
  { mode: 'animation', emoji: '🎨', label: 'Animation / Art' },
  { mode: 'game', emoji: '🎮', label: 'Game' },
  { mode: 'turtle', emoji: '🐢', label: 'Turtle Drawing' },
  { mode: 'math', emoji: '📐', label: 'Math Patterns' },
  { mode: 'music', emoji: '🎵', label: 'Music' },
];

export default function ModePicker({ onPick }){
  return (
    <div id="mode-picker-overlay" role="dialog" aria-label="Choose what to make">
      <div id="mode-picker">
        <h2>What do you want to make? 🚀</h2>
        <p>Pick a starting point — you can always change your mind later.</p>
        <div className="mode-grid">
          {OPTIONS.map((o) => (
            <button key={o.mode} className="mode-opt" onClick={() => onPick(o.mode)}>
              {o.emoji}<span className="emoji" />{o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
