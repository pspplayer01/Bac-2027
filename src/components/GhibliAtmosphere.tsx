const MOTES = [
  { left: '8%', top: '18%', size: 6, dur: '11s', delay: '0s' },
  { left: '22%', top: '68%', size: 8, dur: '14s', delay: '2s' },
  { left: '41%', top: '26%', size: 5, dur: '12s', delay: '4s' },
  { left: '58%', top: '82%', size: 7, dur: '16s', delay: '1s' },
  { left: '74%', top: '34%', size: 6, dur: '13s', delay: '3s' },
  { left: '89%', top: '58%', size: 9, dur: '15s', delay: '5s' },
  { left: '14%', top: '44%', size: 5, dur: '17s', delay: '6s' },
  { left: '66%', top: '14%', size: 7, dur: '12s', delay: '2.5s' },
];

export function GhibliAtmosphere({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {MOTES.map((m, idx) => (
        <span
          key={idx}
          className="ghibli-mote"
          style={{
            left: m.left,
            top: m.top,
            width: `${m.size}px`,
            height: `${m.size}px`,
            animationDuration: m.dur,
            animationDelay: m.delay,
          }}
        />
      ))}
    </div>
  );
}
