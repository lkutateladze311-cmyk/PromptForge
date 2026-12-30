export const gameTemplates = [
  [
    "Night tram",
    "Horror",
    "/previews/tram-5eedf2279051.webp",
    {
      goal: "Create a ten-minute horror game on the last tram through a city that repeats the same block.",
      engine: "Godot / GDScript",
      device: "PC",
      genre: "Survival horror",
      view: "First person",
      players: "Single-player",
      deliverable: "Playable prototype",
      loop: "Check each ticket against the stop list. Spot the passenger who changes between loops, then choose whether to stop the tram.",
      art: "Rain on dark glass, sodium streetlights and an electric hum that falls silent when a passenger moves.",
      constraints:
        "One carriage, three loops and two endings. Include subtitles for important sound cues.",
    },
  ],
  [
    "Summit relay",
    "Co-op",
    "/previews/alpine-55c3ac5180d8.webp",
    {
      goal: "Build a two-player mountain rescue where a climber and a spotter guide each other across a foggy pass.",
      engine: "Roblox Studio / Luau",
      device: "PC and mobile",
      players: "Online co-op",
      deliverable: "Playable prototype",
      loop: "The spotter marks a safe route. The climber plants an anchor and pulls the spotter across. Swap roles after each ridge.",
      systems:
        "Give each anchor a visible weight limit. Add an accessible rescue interaction if a partner falls.",
      progress: "Save only completed ridges. Rejoin at the last safe anchor.",
    },
  ],
  [
    "Midnight drift",
    "Racing",
    "/previews/automotive-351452ef500c.webp",
    {
      goal: "Prototype a neon-lit garage drift trial where drivers trace a line of light before it fades.",
      engine: "Unity / C#",
      device: "PC",
      players: "Single-player",
      genre: "Racing",
      view: "Third person",
      loop: "Pick a route, chain clean drifts through illuminated gates and race a ghost of your best lap.",
      controls:
        "Support keyboard and gamepad. Add steering sensitivity and a reduced camera motion option.",
      systems:
        "Explain drift angle, scoring, wall penalties, recovery and which telemetry to inspect for tuning.",
    },
  ],
  [
    "The sunken keep",
    "Action RPG",
    "/story3.webp",
    {
      goal: "Design a ruined island kingdom that emerges from a lake for six minutes at low tide.",
      engine: "Roblox Studio / Luau",
      device: "PC and mobile",
      genre: "Action RPG",
      view: "Third person",
      deliverable: "Combat system",
      loop: "Explore flooded rooms, collect a relic and escape before the water rises. Returning with the relic reveals a shortcut.",
      systems:
        "Design a four-hit light attack chain, a two-second recovery after the finisher, timed parries and a dodge with stamina cost. Specify readable wind-ups and recovery animations.",
      world:
        "Connect the shore, gatehouse and flooded vault. Give the warden two phases and a counter to every major attack.",
    },
  ],
  [
    "Prism workshop",
    "Puzzle",
    "/previews/glass-470e1df9c8b6.webp",
    {
      goal: "Build a puzzle game about routing colored light through rotating pieces of blown glass.",
      engine: "HTML5 / JavaScript",
      device: "Mobile",
      genre: "Puzzle",
      view: "Top down",
      players: "Single-player",
      loop: "Rotate prisms, inspect reflections and illuminate the receivers. Offer unlimited undo and an optional hint.",
      art: "Use distinct beam patterns as well as colors. Let each receiver make a quiet click when powered.",
    },
  ],
  [
    "Signal lost",
    "Survival",
    "/story0.webp",
    {
      goal: "Make a survival game about a stranded astronaut repairing a transmitter before sunset.",
      device: "PC",
      players: "Single-player",
      view: "First person",
      loop: "Plan a route from the lander, collect spare parts and return before oxygen runs out.",
      constraints:
        "One map, one oxygen gauge and three damaged parts. No crafting tree.",
    },
  ],
].map(([title, category, picture, record], index) => ({
  id: "game:starter-" + index,
  studio: "game",
  title,
  category,
  picture,
  record,
}));

export const originals = [
  [
    "creative",
    "Orbit portrait",
    "Portraits",
    {
      subject:
        "An astronaut in a burnt orange pressure suit on a remote desert planet",
      style: "Cinematic film still",
      lighting: "Warm rim light from a low sun",
      shot: "Medium close-up",
      camera: "85mm portrait lens",
      direction:
        "Keep the reflective gold visor sharp against a soft ridge of eroded rock. Let the explorer face the light on the right.",
      details:
        "Dust in the suit seams and a faint horizon reflected in the visor.",
      format: "3:2 horizontal",
      negative: "Logos, lettering, extra figures",
    },
  ],
  [
    "creative",
    "Luxury product shot",
    "Advertising",
    {
      subject:
        "A translucent sage perfume bottle on wet black stone in a forest",
      style: "Editorial product photography",
      lighting: "A single shaft of morning light cutting through mist",
      direction:
        "Center the bottle against dark, softly blurred foliage. Use a white bounce to define one glass edge.",
      details:
        "Tiny water droplets on the glass and a matte black cylindrical cap.",
      format: "4:5 portrait",
      negative: "Text, duplicate bottles, blown reflections",
    },
  ],
  [
    "video",
    "Coastal car chase",
    "Automotive",
    {
      goal: "A silver sports car chasing the sunset down a winding coastal road",
      duration: "8",
      aspect: "16:9 landscape",
      role: "Low rear three-quarter tracking shot. Match the speed of the car.",
      context: "Open close to the red tail lights as the car enters a bend.",
      instructions:
        "From 0–5s, pull back smoothly to reveal the road. From 5–8s, ease left as the cliff gives way to open ocean.",
      extra: "Hold the car against the pink horizon.",
      sound: "Rising engine note, tire noise and a brief rush of wind.",
      constraints:
        "Keep the car geometry and lane position consistent. Blur the background, keeping the car sharp.",
    },
  ],
  [
    "general",
    "Fantasy worldbuilding",
    "Creative writing",
    {
      goal: "Design a lost kingdom built around a stone arch above an immense waterfall.",
      role: "Fantasy novelist",
      tone: "Vivid and grounded",
      context:
        "A lone traveler reaches the falls for the first time at sunrise.",
      instructions:
        "Describe one law of nature that works differently here. Show how it shapes trade, architecture and a local ritual. End with a choice the traveler must make.",
      format: "Three short scenes",
      constraints:
        "Reveal the history through physical clues. Avoid exposition and invented glossaries.",
    },
  ],
];
export function catalog(data) {
  const all = originals.map(([studio, title, category, record], i) => ({
    id: studio + ":pf2-" + i,
    studio,
    title,
    category,
    record,
    picture: "/story" + i + ".webp",
  }));
  all.push(...gameTemplates);
  for (const [studio, { records, pictures }] of Object.entries(data))
    for (const [key, r] of Object.entries(records)) {
      all.push({
        studio,
        id: studio + ":" + key,
        title: r.displayTitle || r.subject || r.goal,
        category: r.category,
        picture: "/" + pictures[key],
        record: r,
      });
    }
  return all;
}
