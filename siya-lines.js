// Character offsets refer to this exact recording's Hindi text. Times are ms.
export function prepareLines(node, text, times, onChange) {
  if (!times?.length) return null;
  if (times[0][0] !== 0 || times.some(([i,t], n) =>
    !Number.isInteger(i) || i<0 || i>=text.length || !Number.isFinite(t) || t<0 ||
    (n && (i<=times[n-1][0] || t<=times[n-1][1])))) return null;
  const spans = times.map(([start], n) => {
    const span = node.ownerDocument.createElement('span');
    span.textContent = text.slice(start,times[n+1]?.[0]);
    return span;
  });
  node.replaceChildren(...spans);
  let current = -1;
  return seconds => {
    const ms = seconds * 1000;
    const target = times.findLastIndex(([,at])=>at<=ms);
    if (target === current) return;
    spans[current]?.classList.remove('siyaSpeaking');
    spans[target]?.classList.add('siyaSpeaking');
    current = target;
    onChange?.(spans[target]);
  };
}
