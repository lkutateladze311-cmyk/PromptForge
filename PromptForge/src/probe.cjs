"use strict";
const { D, V, ids, error } = require("./router.cjs");
function probeInput(id) {
  if (!ids.includes(id)) throw error(403, "Unknown model.", "MODEL_DENIED");
  if (id === D)
    return { data: "Debug a Python script that fails to import a module." };
  if (id === V) return { data: "A coastal lighthouse at dawn." };
  return {
    instruction: "Return exactly the requested text.",
    data: "Reply only with FORGE-READY",
    limit: 512,
  };
}
async function probe(quota, actor, id) {
  const started = Date.now();
  await quota.call(
    actor,
    id,
    probeInput(id),
    "check",
    new AbortController().signal,
    true,
  );
  return { passed: true, ms: Date.now() - started };
}
module.exports = { probe, probeInput };
