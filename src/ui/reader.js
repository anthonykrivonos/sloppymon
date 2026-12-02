// Native reading keys belong to the focused pane, never to the fixed game surface.
// Some desktop platforms send Home/End to the document rather than a nested overflow region.
export function scrollReading(pane, code, shift = false, reading = false) {
  if (!pane || pane.scrollHeight <= pane.clientHeight + 1) return false;
  const page = Math.max(32, pane.clientHeight - 28);
  let y = pane.scrollTop;
  if (code === 'Home') y = 0;
  else if (code === 'End') y = pane.scrollHeight;
  else if (code === 'PageUp') y -= page;
  else if (code === 'PageDown') y += page;
  else if (reading && code === 'Space') y += shift ? -page : page;
  else if (reading && code === 'ArrowUp') y -= 32;
  else if (reading && code === 'ArrowDown') y += 32;
  else return false;
  pane.scrollTop = y;
  return true;
}
