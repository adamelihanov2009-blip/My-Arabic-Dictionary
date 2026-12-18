export function nextInterval(repetitions: number, interval: number, ease: number, quality: number): {repetitions: number; interval: number; ease: number} {
  const q = Math.max(0, Math.min(5, quality));
  let reps = repetitions; let days = interval;
  if (q < 3) { reps = 0; days = 1; }
  else { days = reps === 0 ? 1 : reps === 1 ? 6 : Math.round(days * ease); reps += 1; }
  const nextEase = Math.max(1.3, ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return {repetitions: reps, interval: Math.max(1, days), ease: nextEase};
}
