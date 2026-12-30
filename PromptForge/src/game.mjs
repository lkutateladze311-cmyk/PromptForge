export const gameMode = {
  label: "Game",
  hint: "Describe the world, what the player does, and what makes it fun…",
  goals: [
    "Refine the core loop",
    "Balance combat",
    "Design a playable demo",
    "Improve mobile controls",
    "Check multiplayer rules",
  ],
};
export const gameFields = [
  [
    "engine",
    "Engine",
    "Roblox Studio / Luau|Godot / GDScript|Unity / C#|Unreal Engine|HTML5 / JavaScript|Three.js|Babylon.js|HTML5 Canvas|Custom engine",
  ],
  ["device", "Target platform", "PC|Mobile|PC and mobile|Browser|Console"],
  [
    "genre",
    "Genre",
    "Action RPG|Survival horror|Puzzle|Racing|Platformer|Strategy|Simulation",
  ],
  [
    "players",
    "Players",
    "Single-player|Two-player co-op|Online PvP|Online co-op|Local multiplayer",
  ],
  ["view", "Camera", "First person|Third person|Side view|Isometric|Top down"],
  [
    "deliverable",
    "Deliverable",
    "Playable prototype|Game design document|Level design|Implementation plan|Combat system|QA plan",
  ],
  ["loop", "Core loop & objectives"],
  ["controls", "Controls & feedback"],
  ["world", "World, characters & encounters"],
  ["systems", "Mechanics, abilities & balance"],
  ["progress", "Progression & saving"],
  ["art", "Art direction, animation & audio"],
  ["constraints", "Scope, performance & exclusions"],
];
export function gameBrief(idea, f, add, join) {
  const work = [
    idea,
    f.mode,
    f.existing,
    f.deliverable,
    f.combat,
    f.systems,
    f.progress,
    f.performance,
  ]
    .filter(Boolean)
    .join(" ");
  const change =
    !!f.existing ||
    /\b(fix(?:ing)?|debug|bugs?|existing|refactor|repair|redesign|regression|overhaul|upgrade|broken|doesn.t work|not working)\b/i.test(
      work,
    );
  const online =
    !/single.player|offline only/i.test(f.players || "") &&
    /online|pvp|network|multiplayer|co.op|server/i.test(
      [work, f.players, f.network].join(" "),
    );
  const mobile = /mobile|touch|phone|android|ios\b/i.test(f.device || work);
  add(change ? "Requested changes" : "Game concept", idea);
  add("Target", join(f.engine, f.device, f.genre, f.players, f.view));
  if (change) {
    add(
      "Work in place",
      "Inspect the current project and trace the relevant scripts and assets before editing. Reproduce each reported problem. Preserve unrelated features, account data and existing save formats.",
    );
    add(
      "Deliverable",
      f.deliverable ||
        "Implement the requested changes in the existing project. List each changed file, the cause of each problem, and a check that would fail on the previous version.",
    );
    if (f.loop) add("Core loop", f.loop);
    if (f.controls || mobile)
      add(
        "Controls and feedback",
        f.controls ||
          "Keep touch controls within thumb reach. Test simultaneous movement, aiming and actions on a small screen.",
      );
    add("World and encounters", f.world);
    add("Mechanics", f.systems);
    add("Progression", f.progress);
    add("Art and audio", f.art);
    add("Scope", f.constraints);
  } else {
    add(
      "Deliverable",
      f.deliverable ||
        "Design a small playable demo. Describe the first minute from the player’s perspective and define a clear stopping point.",
    );
    add(
      "Core loop",
      f.loop ||
        "Define a goal, a repeatable action, a risk and a reward. Show how a player recovers after failure.",
    );
    add(
      "Controls and feedback",
      f.controls ||
        (mobile
          ? "Map every action to reachable touch controls. Keep the play area visible, respect safe areas and test simultaneous movement and interaction."
          : "Map player actions to inputs. Describe the visual and sound cues for success, danger and mistakes."),
    );
    add("World and encounters", f.world);
    add(
      "Mechanics",
      f.systems ||
        "Walk through one complete encounter. Specify the rules, timing, success and failure states, then suggest two parameters to tune in playtests.",
    );
    add("Progression", f.progress);
    add("Art and audio", f.art);
    add("Scope", f.constraints);
  }
  if (online)
    add(
      "Online play",
      "Keep gameplay decisions on the server. Define synchronization, player joins and departures, disconnect recovery and tests with two clients under latency.",
    );
  if (
    /stamina|stat points|skill points|level.up|skill tree|levelling|leveling/i.test(
      work,
    )
  )
    add(
      "Progression checks",
      "Record base stats, spend a point, then check the displayed values and actual gameplay effect. Recalculate from base values so bonuses never stack twice. Rejoin, reset and verify caps, unspent points and migrated saves.",
    );
  if (/combo|m1\b|punch|melee/i.test(work))
    add(
      "Input and cooldowns",
      "Define the combo index, input buffer and reset conditions. Enforce requested timing at the authoritative hit check. Test held input, rapid taps, interrupted attacks and simultaneous inputs immediately before and after recovery ends.",
    );
  if (/animation|vfx|moveset|abilities/i.test(work))
    add(
      "Move presentation",
      "For each distinct move specify the wind-up pose, contact marker, reaction, recovery, camera cue, sound and effects. Match each cue to an actual gameplay state. Cancel effects on interruption and check readability at mobile scale.",
    );
  if (
    !change &&
    /playable|prototype|implementation|system/i.test(f.deliverable)
  )
    add(
      "Implementation",
      "Give the file structure, setup steps and runnable code for the smallest working version. Identify required assets and provide original placeholders for missing assets.",
    );
  add(
    "Playtest",
    change
      ? "Run the same reproduction before and after the patch, including relevant edge cases. Report measured outcomes, regressions and anything that still needs testing in the actual editor."
      : "Give repeatable checks with expected outcomes for first play, completion, failure, restarting and each target input method. Separate suggested targets from measured results.",
  );
}
