const signals = {
  general: [
    [
      "Audience",
      /\b(audience|readers?|clients?|beginners?|customers?|students?|users?|investors?|executives?|kids|teenagers?|parents?|founders?)\b/i,
      "Who will read it?",
      "First-time founders with no finance background",
    ],
    [
      "Format",
      /\b(format|table|checklist|bullet(s| points?)?|email|markdown|json|essay|steps?|guide|screenplay|script|headlines?|outline|paragraphs?|report|slides?|captions?|posts?)\b/i,
      "What should the answer look like?",
      "A table with a priority and next action for each row",
    ],
    [
      "Length",
      /\blength\b|\d+\s*[- ]?(words?|paragraphs?|pages?|characters?|sentences?|lines?|slides?|seconds?|minutes?)\b/i,
      "How long should it be?",
      "Under 200 words, with a one-sentence summary",
    ],
    [
      "Tone",
      /\b(tone|friendly|formal|professional|conversational|voice|academic|casual|persuasive|confident|playful)\b/i,
      "How should it sound?",
      "Direct and conversational, with short sentences",
    ],
    [
      "Context",
      /\b(context|background|source material|reference|example|based on|use the following)\b/i,
      "What background matters?",
      "We are launching our first service for local businesses",
    ],
  ],
  creative: [
    [
      "Framing",
      /framing|shot|composition|close.up|portrait|wide angle|macro|rule of thirds|centered|symmetry/i,
      "Where is the subject in frame?",
      "Low angle, subject on the right third with space on the left",
    ],
    [
      "Setting",
      /\b(setting|environment|indoors|outdoors|studio|forest|desert|ocean|street|room|skyline|kitchen|mountains?|city|coast|beach)\b|^background\b/im,
      "Where is the scene set?",
      "Rain-darkened pavement outside a quiet train station",
    ],
    [
      "Lighting",
      /\blight(ing)?\b|sun|shadow|dusk|dawn|glow|golden hour|overcast/i,
      "What is the light source?",
      "A soft window light from the left, low contrast",
    ],
    [
      "Aspect ratio",
      /\b\d+\s*:\s*\d+\b|aspect ratio|square|vertical|landscape/i,
      "Which crop do you need?",
      "4:5 portrait with space above the subject",
    ],
    [
      "Palette",
      /palette|monochrome|gr[ae]yscale|\b(red|blue|green|white|black|orange|teal|violet|pink|yellow|amber|brown|crimson|navy|beige|pastel)\b|#[0-9a-f]{6}\b/i,
      "Which colors should dominate?",
      "Warm amber highlights and deep charcoal shadows",
    ],
  ],
  video: [
    [
      "Duration",
      /\d\s*[- ]?(s\b|sec|min|ms\b)|\bDuration\b|\b\d+:[0-5]\d\b/i,
      "How long should it run?",
      "15 seconds total",
    ],
    [
      "Camera",
      /camera|dolly|track|push.in|close.up|pan\b|orbit|handheld/i,
      "How does the camera move?",
      "Slow truck left with a fixed lens and a level horizon",
    ],
    [
      "Continuity",
      /continu|identity|consistent|transition|match cut|loop/i,
      "What must stay the same?",
      "Keep wardrobe, face and direction of movement consistent",
    ],
    [
      "Sound",
      /\b(music|audio|sound|dialogue|ambien\w+|silent|foley|voiceover|voice.over)\b/i,
      "What should we hear?",
      "Footsteps on wet stone and a distant train, no dialogue",
    ],
    [
      "Aspect ratio",
      /\b(9:16|16:9|1:1|4:5|21:9)\b|aspect ratio|vertical|landscape|widescreen/i,
      "Where will it be shown?",
      "9:16 vertical with space for captions at the bottom",
    ],
  ],
  game: [
    [
      "Engine",
      /engine|godot|unity|roblox|unreal|luau|three\.js|html5|canvas/i,
      "What are you building in?",
      "Roblox Studio with Luau",
    ],
    [
      "Platform",
      /platform|\b(pc|mobile|touch|console|gamepad|desktop|browser|android|ios)\b/i,
      "Which devices should it support?",
      "PC and mobile, with simultaneous movement and aiming",
    ],
    [
      "Mechanics",
      /loop|controls?|mechanic|combat|reward|ability|attacks?|collect/i,
      "What can the player do?",
      "Dodge a hazard to earn enough energy for a counterattack",
    ],
    [
      "Architecture",
      /module|network|server|script|architecture|implementation|client|state machine/i,
      "Who owns each gameplay system?",
      "Keep score, cooldowns and hit validation on the server",
    ],
    [
      "Playtest",
      /test|acceptance|verify|reproduce/i,
      "What would prove it works?",
      "After a checkpoint, restart and verify the saved level",
    ],
  ],
};
const common = [
  [
    "Objective",
    /\p{L}[^\n]{14,}/u,
    "What result do you want?",
    "Describe the finished result and how you will use it",
  ],
  [
    "Specifics",
    /\b\d+|\b(example|exact|include|target|must|ensure|material|focal length)\b/i,
    "What detail matters most?",
    "Give a concrete example or a measurable target",
  ],
  [
    "Structure",
    /\n\s*\n[^\s]|^[•*-] .+\n|^#{1,3} /m,
    "How should the work be organized?",
    "Separate the brief, requirements and final deliverable",
  ],
  [
    "Constraints",
    /\b(avoid|exclude|preserve|constraints?|without|must|limit|keep|under|never|no|only|at least|up to)\b/i,
    "What should be preserved or avoided?",
    "Keep the exact names, numbers and terms from my brief",
  ],
];
export function assess(studio, text) {
  const lines = text.split("\n");
  const checks = [...signals[studio], ...common].map(
    ([name, re, question, hint]) => ({
      name,
      question,
      hint,
      ok:
        re.test(text) ||
        lines.some(
          (line, i, ls) => line.trim() === name && !!ls[i + 1]?.trim(),
        ),
    }),
  );
  const variables = [
    ...new Set(
      Array.from(
        text.matchAll(/(?<![!\w])\[([\p{L}][\p{L}\p{N} _-]{0,48})\](?!\()/gu),
        (m) => m[0],
      ),
    ),
  ].slice(0, 8);
  if (variables.length)
    checks.unshift({
      name: "Template fields",
      ok: false,
      question: "Fill in any remaining placeholders.",
      variables,
    });
  const yes = checks.filter((t) => t.ok).map((x) => x.name);
  return {
    checks,
    yes,
    missing: checks.filter((t) => !t.ok).map((x) => x.question),
    score: Math.round((100 * yes.length) / checks.length),
  };
}
// A reminder only. The user decides whether a change in wording is appropriate.
export function checkNumbers(before, after) {
  const re =
    /(?:\b\d+(?:[.:,]\d+)*\s*[- ]?(?:%|px\b|mm\b|fps\b|seconds?\b|secs?\b|s\b|minutes?\b|hours?\b|ms\b|words?\b|levels?\b|players?\b|shots?\b|scenes?\b|passes?\b|characters?\b)|\b\d+:\d+\b|\$\d+(?:\.\d+)?)/gi;
  const norm = (x) =>
    x
      .toLowerCase()
      .replace(/[\s-]/g, "")
      .replace(/seconds?$|secs?$/, "s")
      .replace(/minutes?$/, "min");
  const match = new Set((after.match(re) || []).map(norm));
  return [
    ...new Set((before.match(re) || []).filter((x) => !match.has(norm(x)))),
  ].slice(0, 8);
}
