"use strict";
const { catalog } = require("./templates.mjs");
const { collections } = require("./collections.cjs");
const plans = require("./plans.json");
const games = `Parry window|Combat|Roblox Studio|Prototype a duel in which perfect defense reverses initiative.|Tie active frames to markers, validate contacts on the server and compare touch and keyboard timing under latency.
Caravan road|Open world|Godot|Design a trading route through three towns with shifting weather.|Map road closures to price changes and provide a way back from bankruptcy.
Silent ward|Horror|Unreal Engine|Plan a hospital escape where power follows the player between rooms.|Route light switches and enemy hearing separately so each failure can be understood.
Echo arena|Combat|Unity|Build tag combat using two original companion spirits.|Define summon costs, interrupt rules, combo decay and a training opponent with readable tells.
Cold start|Racing|Three.js|Build a downhill bike time trial with a ghost rival.|Record fixed-step input, synchronize gates and reset missed checkpoints without saving invalid times.
Deep salvage|Survival|Godot|Prototype underwater salvage with a tether instead of a health bar.|Trade reach against return time and model cable collisions around wrecks.
Clockwork bakery|Tycoon|Roblox Studio|Design a bakery production line where stale goods become fuel.|Balance queue length, server-owned inventory and early upgrades without idle dead ends.
Lunar freight|Simulation|Babylon.js|Implement low-gravity docking at a rotating station.|Provide relative velocity indicators, an abort corridor and scoring for gentle contact.
Folded paths|Puzzle|HTML5 Canvas|Make a paper-folding puzzle where paths align across creases.|Validate mirrored coordinates, unlimited undo and a solvable sequence of teaching levels.
Rain city|Open world|Unreal Engine|Lay out a rooftop courier district readable without a minimap.|Make skyline landmarks visible from spawn, stream roof blocks and test jumps at low frame rates.
Signal fire|Co-op|Unity|Build a two-player rescue in which one player can see a map and the other can see terrain.|Provide a shared beacon vocabulary, accessibility cues and reconnect recovery.
Mothlight|Platformer|Godot|Develop flight around swinging lamps in a moonlit greenhouse.|Define attraction radius, glide decay and safe landing assists for small screens.
Dust frontier|RPG|Roblox Studio|Create a reputation system where helping one frontier town changes another.|Make quest rewards idempotent and persist branch choices across servers.
Salt crown|Strategy|HTML5 Canvas|Prototype a hex strategy game built on trading clean water.|Compare two opening strategies and prevent a first-player resource lock.
Solar forge|Progression|Unity|Design a forging tree powered by the day cycle.|Balance craft times, refunds and a path for players who miss daylight.
Museum after hours|Stealth|Unreal Engine|Plan a stealth level around rotating sculptures and patrol sight lines.|Block out a safe observation zone, two exits and fair recovery from detection.
Crosswind|Simulation|Three.js|Build a glider landing tutorial with visible wind shear.|Use wind ribbons, instrument feedback and a replay showing the first unstable approach.
Boss of glass|Boss design|Roblox Studio|Create a boss that mirrors the party's last attack.|Define reflection delay, friendly-fire exclusions, telegraphs and scalable phases.
Tide pools|Ecology|Godot|Simulate a shoreline ecosystem where moving rocks changes shelter.|Create a small food web and debug view for ecosystem collapse.
Tiny conductor|Rhythm|HTML5 Canvas|Design a rhythm trainer using original percussive cues.|Include device latency calibration, visible beats and accessible timing windows.
Shield relay|PvP|Unity|Create a team arena where passing a shield charges a goal.|Test interception priority, cooldown exploits, overtime rules and a disconnect during scoring.
Cloud gardens|Building|Roblox Studio|Prototype a floating garden editor with shared building permissions.|Snap rotated parts, budget geometry and resolve two editors moving one plant.
Snow line|Survival|Unreal Engine|Plan a mountain trip with exposure, nutrition and limited pack space.|Model wind shelter, route markers and the last safe turnaround point.
The missing bell|Narrative|Godot|Outline a village mystery with clues discovered in any order.|Track evidence flags and prove the final deduction remains reachable.
Pulse vault|Audio|Unity|Create an echo navigation mechanic for a dark vault.|Map reverb to distance and provide visual and haptic alternatives to every clue.
Ink dash|Movement|Roblox Studio|Implement wall running that paints its permitted surfaces.|Validate surface normals, transitions, stamina and release on touch interruption.
Sky harbor|Networking|Roblox Studio|Diagnose jitter on moving airships carrying several players.|Separate ownership, interpolation and server corrections. Reproduce with two Studio clients.
Tower archive|Saving|Roblox Studio|Upgrade checkpoint saves for a shared tower climb.|Specify session ownership, retry limits, schema migration and shutdown tests.
Canyon duel|Animation|Unreal Engine|Design a sword clash that blends back to locomotion.|Align feet, root motion, impact markers and interrupted recovery without snapping.
Hotbar lab|Interface|Unity|Redesign inventory navigation across controller, mouse and touch.|Map focus order, drag cancellation, safe areas and input hot swapping.
Forest market|Economy|Roblox Studio|Balance a player-run market for seasonal crops.|Use atomic trades, stable sinks and an audit trail to prevent duplicate grants.
Lantern run|Optimization|Godot|Profile stutter on a crowded night festival map.|Separate CPU and GPU costs, pool lights and validate frame pacing on a slow device.
Gravity claim|Abilities|Unity|Build a gravity well power with a short warning pulse.|Specify force falloff, line of sight, co-op immunity and interrupt windows.
Canal courier|Level design|Babylon.js|Design a canal puzzle about opening locks in a moving boat.|Track water levels and show how a stranded boat can reset one lock.
Shade line|Enemy AI|Unreal Engine|Design a hunter that follows footprints but fears open light.|Specify memory expiry, search behavior and transitions between alert and pursuit.
Sand atlas|World generation|Godot|Create a seed-based desert with wells and buried shrines.|Test travel distances and reroll only unreachable chunks.
Frost gate|Quest design|Roblox Studio|Design an escort quest with a frozen bridge repair objective.|Handle party joins, a missing NPC, duplicate rewards and checkpoint restarts.
String quartet|Co-op|HTML5 Canvas|Turn four linked switches into a local party puzzle.|Distribute actions evenly and let players remap controls when keys conflict.
Ghost garage|Bug fixing|Unity|Diagnose vehicles disappearing after loading a save.|Trace prefab identifiers through serialization and propose a backwards-compatible repair test.
Mosaic city|Accessibility|Three.js|Adapt a color-matching city puzzle for low vision.|Add patterns, scalable controls and a contrast validation scene.
Field medic|Class design|Roblox Studio|Balance a support class that redistributes teammate damage.|Prevent recursive transfers while keeping healing choices meaningful in PvP.
Boarding call|Matchmaking|Unity|Create a round lobby for short asymmetrical games.|Balance roles, implement ready checks and define late join and AFK rules.
Last light|Production|Unreal Engine|Scope a playable ten-minute horror vertical slice in a lighthouse.|Break exploration, a puzzle and pursuit into milestones with asset and performance budgets.
Orbit chef|Mobile|Godot|Make a one-thumb cooking game inside a spinning space station.|Use a forgiving drag arc, escalating orders and clear failure feedback.`;
const videos = `Railway reunion|Drama|15|Follow two travelers spotting each other across a busy platform.|Hold their opposing eyelines through a foreground commuter wipe and let the station noise drop at recognition.
Glass tide|Macro|8|Follow a bead of water rolling over frosted glass.|Rack focus to its inverted reflection and finish on a physical drop.
Last practice|Sports|30|Cut a runner's final training lap against their first attempt.|Match strides at the same bend and bridge both days with breath.
Paper sky|Animation|10|Animate a paper crane unfolding into a map.|Preserve fold geometry, paper fibers and a continuous overhead shadow.
Tail lamp|Automotive|15|Reveal a polished car through moving reflections in a detailing bay.|Track a towel over one panel, match the wipe to a light sweep and end on the same rear lamp.
Frozen valley|Nature|45|Trace thawing meltwater from a snowbank to a river.|Match the direction of water through three scales and grow the ambient sound.
Ribbon lift|Fashion|8|Follow a silk coat turning on a windy terrace.|Hold fabric seams and body proportions while the hem settles in real time.
Market dawn|Documentary|60|Tell the story of the first exchange of the day at a produce market.|Use setup, a handoff and a closing receipt shot with authentic room tone.
Lost frequency|Science fiction|30|Show an operator tuning an unfamiliar radio signal.|Motivate the camera push with the first pulse and repeat its rhythm in the practical lighting.
Quiet rescue|Wildlife|15|Observe a bird testing its healed wing before takeoff.|Use natural weight shift, a stable long lens and a final empty perch.
One line|Education|10|Demonstrate how a compass draws a perfect circle.|Keep the center pin fixed and end with a clean overhead diagram.
Clay storm|Stop motion|8|Transform a clay cloud into a miniature rain shower.|Preserve fingerprints and shadows while animating droplets in stepped poses.
Midnight crossing|Anime|15|Stage a cyclist slowing at a deserted intersection at midnight.|Animate brake compression and a changing signal reflection with consistent character proportions.
Peak descent|Adventure|30|Track a skier choosing a safe route through trees.|Match landmark positions across aerial and ground shots and use snow spray to motivate a cut.
Tidal kingdom|Game trailer|45|Introduce an original flooded kingdom and its changing traversal routes.|Show one location at two tide levels and connect the gameplay objective to a closing gate.
Cutaway circuit|Technology|10|Explain a circuit board by following one indicator light.|Align a sectional reveal to actual component positions and avoid floating labels.
Studio door|Performance|5|Capture a dancer entering a sunlit studio in one take.|Dolly backward at walking pace and settle when their feet stop.`;
const original = catalog(collections);
const all = [...original];
for (const [studio, source] of [
  ["game", games],
  ["video", videos],
]) {
  for (const [i, line] of source.split("\n").entries()) {
    const [title, category, a, goal, action] = line.split("|");
    const pool = original.filter((t) => t.studio === studio);
    const key = studio === "game" ? "game" : "video";
    const record =
      studio === "game"
        ? {
            goal,
            engine: a,
            loop: action,
            constraints:
              "Preserve [key requirement]. Include repeatable tests and original assets.",
          }
        : {
            goal,
            duration: a,
            instructions: action,
            style: "[visual style]",
            constraints:
              "Retain subject identity and direction. Respect the total running time.",
          };
    const terms = line
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((t) => t.length > 4);
    const rank = (t) =>
      terms.reduce(
        (q, s) =>
          q + Number((t.category + " " + t.title).toLowerCase().includes(s)),
        0,
      );
    const match = [...original].sort((a, b) => rank(b) - rank(a))[0];
    all.push({
      id: key + ":director-" + i,
      studio,
      title,
      category,
      record,
      picture: (rank(match) ? match : pool[i % pool.length]).picture,
    });
  }
}
// Round-robin allocation keeps all four studios accessible at every tier.
const ordered = [],
  used = new Set();
for (
  let i = 0;
  i <
  Math.max(
    ...Object.values(collections).map((x) => Object.keys(x.records).length),
  ) +
    5;
  i++
) {
  for (const s of ["creative", "video", "game", "general"]) {
    const t = all.filter((x) => x.studio === s)[i];
    if (t && !used.has(t.id)) {
      ordered.push(t);
      used.add(t.id);
    }
  }
}
function library(plan) {
  const max = plans[plan].templates ?? all.length;
  return all.map((t) => {
    const i = ordered.indexOf(t);
    const tier = Object.keys(plans).find(
      (name) => (plans[name].templates ?? Infinity) > i,
    );
    const { record, ...meta } = t;
    const base = {
      ...meta,
      tier,
      difficulty: i < 25 ? "Starter" : i < 100 ? "Intermediate" : "Advanced",
      platform:
        record.engine ||
        record.target ||
        {
          video: "Video generator",
          creative: "Image generator",
          general: "Writing assistant",
          game: "Game engine",
        }[t.studio],
    };
    return i >= max
      ? {
          ...base,
          title:
            base.title.length > 48 ? base.title.slice(0, 45) + "…" : base.title,
          locked: true,
        }
      : { ...base, record };
  });
}
module.exports = { library };
