// Starlight Survey — the discovery log.
// Every scan, survey, hazard and unlock writes one timestamped line
// here; the HUD shows the newest entries so the pilot can always see
// what was just found, and the mission summary reads the whole log.

export function createLog() {
  return { entries: [], elapsed: 0 };
}

// `kind` drives the log's colour: info, find, danger, win.
export function addLog(log, text, kind = 'info') {
  const minutes = Math.floor(log.elapsed / 60);
  const seconds = Math.floor(log.elapsed % 60);
  const stamp = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  log.entries.push({ stamp, text, kind });
  if (log.entries.length > 60) log.entries.shift();
  return log.entries[log.entries.length - 1];
}

export function latestEntries(log, count) {
  return log.entries.slice(-count);
}

export function countFinds(log) {
  return log.entries.filter((e) => e.kind === 'find').length;
}
