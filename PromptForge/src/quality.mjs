import { writeShots } from "./timing.mjs";
export { assess } from "./review.mjs";
export const extras = {
  general: [
    ["target", "Target AI", "ChatGPT|Gemini|Claude|Codex|Other"],
    ["goalText", "Objective"],
    ["style", "Style", "Narrative|Instructional|Editorial|Technical"],
    ["detail", "Detail", "Brief|Standard|In depth"],
  ],
  creative: [
    [
      "target",
      "Target model",
      "GPT Image|Midjourney|Stable Diffusion|FLUX|Gemini|Other",
    ],
    ["portrait", "Appearance, pose and expression"],
    ["background", "Background and time of day"],
    ["aperture", "Aperture and depth of field"],
    ["materials", "Materials, textures and realism"],
    ["reference", "Reference description"],
  ],
  video: [
    [
      "target",
      "Target platform",
      "Google Flow|Veo|Sora|Kling|Runway|Seedance|PixVerse|Higgsfield|Other",
    ],
    ["scenes", "Scene count", "1|2|3|4|5|6|8"],
    ["subjectLook", "Subject and appearance"],
    ["location", "Environment and story"],
    ["lens", "Lens and framing"],
    ["grading", "Lighting, grading and mood"],
    ["motion", "Movement and animation style"],
    ["dialogue", "Dialogue and ambient audio"],
    ["clip", "Maximum clip length (seconds)", "5|8|10|15"],
  ],
  game: [
    [
      "mode",
      "Game workflow",
      "New game architect|Existing game improvement|Bug fixing|Combat system designer|Ability designer|Character designer|Map designer|Animation director|UI and UX designer|Multiplayer engineer|Performance specialist|Complete game overhaul|Codex master prompt",
    ],
    ["name", "Game title"],
    ["lang", "Programming language"],
    ["audience", "Target audience"],
    ["existing", "Existing project and features to preserve"],
    ["map", "Map and character design"],
    ["combat", "Combat, abilities and movement"],
    ["items", "Inventory, economy and skill trees"],
    ["story", "Bosses, quests, NPCs and dialogue"],
    ["effects", "Animation, VFX and sound"],
    ["hud", "HUD, mobile and controller input"],
    ["network", "Networking, multiplayer and saving"],
    ["monetization", "Monetization"],
    ["performance", "Known problems and performance"],
  ],
};
export function expand(studio, idea, f, add) {
  for (const [key, label] of extras[studio])
    if (f[key] && !["scenes", "clip"].includes(key)) add(label, f[key]);
  if (studio === "game") {
    if (/roblox|luau/i.test(idea + " " + f.engine))
      add(
        "Roblox implementation",
        "Use Luau. Keep authority in ServerScriptService, shared contracts in ReplicatedStorage and input in StarterPlayerScripts. Validate RemoteEvents, range, timing and ownership on the server. Align animation markers with hit windows. Handle DataStore throttling and shutdowns. Test two Studio clients, touch input, StreamingEnabled and memory use on a low-end device.",
      );
    if (/combat|fight|boss|pvp/i.test(idea + " " + f.combat))
      add(
        "Encounter tests",
        "Define startup, active frames, recovery, hit detection, cooldowns and counterplay. Test a block, a missed attack, simultaneous hits and an interrupted ability under latency.",
      );
    if (
      !f.existing &&
      !/bug|fix|existing|overhaul|repair/i.test(idea + " " + (f.mode || "")) &&
      /architecture|overhaul|open.world|multiplayer/i.test(idea)
    )
      add(
        "Milestones",
        "Map each requested mechanic to a module and a test. Prototype movement, encounters and progression first. Describe world landmarks, quest dependencies, accessible feedback and persistence. Budget performance by device and keep original assets. Verify an end-to-end session before expanding content.",
      );
    if (/bug|fix/i.test(f.mode))
      add(
        "Diagnosis",
        "Reproduce the issue in the smallest scene, trace the cause, preserve working behavior and include a regression test.",
      );
  }
  if (studio === "video") writeShots(idea, f, add);
}
