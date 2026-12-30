// Undo records text and the matching brief together. Project identity stays current.
const snapshot = (d) => ({
  output: d.output,
  source: d.source || JSON.stringify([d.idea, d.options]),
});
export function previous(d) {
  return (
    d.past ??
    (d.undo ? [{ output: d.undo, source: d.undoSource || d.source }] : [])
  );
}
function bounded(list) {
  let bytes = 0;
  const next = [];
  for (const entry of list.slice(-8).reverse()) {
    bytes += entry.output.length + (entry.source || "").length;
    if (next.length && bytes > 160000) break;
    next.unshift(entry);
  }
  return next;
}
export function revise(d, values, continued = false) {
  const updated = { ...d, ...values };
  if (
    !Object.hasOwn(values, "output") ||
    (values.output === d.output && updated.source === d.source)
  )
    return updated;
  const past = previous(d);
  return {
    ...updated,
    undo: undefined,
    undoSource: undefined,
    future: [],
    past: !continued && d.output ? bounded([...past, snapshot(d)]) : past,
  };
}
export function step(d, direction) {
  const undo = direction === "undo",
    past = previous(d),
    future = d.future || [];
  const target = (undo ? past : future).at(-1);
  if (!target) return d;
  const [idea, options] = JSON.parse(
    target.source || JSON.stringify([d.idea, d.options]),
  );
  return {
    ...d,
    ...target,
    idea,
    options,
    undo: undefined,
    undoSource: undefined,
    past: undo ? past.slice(0, -1) : bounded([...past, snapshot(d)]),
    future: undo ? bounded([...future, snapshot(d)]) : future.slice(0, -1),
  };
}
const tokens = (s) => s.match(/[\p{L}\p{M}\p{N}_]+|\s+|[^\s]/gu) || [];
// Common edges plus a bounded word comparison. Keep both full strings for long passages.
export function diff(before, after) {
  const a = tokens(before),
    b = tokens(after);
  let start = 0,
    end = 0;
  const n = Math.min(a.length, b.length);
  while (start < n && a[start] === b[start]) start++;
  while (end < n - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const l = a.length - start - end,
    r = b.length - start - end;
  const diffA = [],
    diffB = [];
  function append(to, text, changed) {
    if (!text) return;
    if (to.at(-1)?.changed === changed) to.at(-1).text += text;
    else to.push({ text, changed });
  }
  for (const arr of [diffA, diffB])
    append(arr, a.slice(0, start).join(""), false);
  const exact = l * r <= 700000 && l + r < 14000;
  if (!exact || l === 0 || r === 0) {
    append(diffA, a.slice(start, a.length - end).join(""), true);
    append(diffB, b.slice(start, b.length - end).join(""), true);
  } else {
    const w = r + 1,
      memo = new Uint16Array((l + 1) * w);
    for (let i = l - 1; i >= 0; i--)
      for (let j = r - 1; j >= 0; j--) {
        const k = i * w + j;
        memo[k] =
          a[start + i] === b[start + j]
            ? 1 + memo[k + w + 1]
            : Math.max(memo[k + 1], memo[k + w]);
      }
    let i = 0,
      j = 0;
    while (i < l || j < r) {
      if (i < l && j < r && a[start + i] === b[start + j]) {
        append(diffA, a[start + i++], false);
        append(diffB, b[start + j++], false);
      } else if (
        i < l &&
        (j === r || memo[(i + 1) * w + j] >= memo[i * w + j + 1])
      ) {
        append(diffA, a[start + i++], true);
      } else append(diffB, b[start + j++], true);
    }
  }
  for (const arr of [diffA, diffB])
    append(arr, a.slice(a.length - end).join(""), false);
  return { before: diffA, after: diffB, exact };
}
