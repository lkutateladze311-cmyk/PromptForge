import { expand } from "./quality.mjs";
import { gameMode, gameFields, gameBrief } from "./game.mjs";
export const modes = {
  general: {
    label: "Text",
    hint: "Describe what you want to write, plan, or build…",
    goals: [
      "Make it actionable",
      "Clarify the deliverable",
      "Add acceptance criteria",
      "Make it concise",
    ],
  },
  creative: {
    label: "Photo",
    hint: "Describe your subject, the setting, and the mood…",
    goals: [
      "Refine the composition",
      "Make it photorealistic",
      "Improve the lighting",
      "Simplify the scene",
    ],
  },
  video: {
    label: "Video",
    hint: "Describe the scene, the action, and how the camera moves…",
    goals: [
      "Tighten the timing",
      "Smooth the camera motion",
      "Preserve continuity",
      "Create a seamless loop",
    ],
  },
  game: gameMode,
};
export const fields = {
  general: [
    [
      "role",
      "Role",
      "Editor|Product designer|Software engineer|Teacher|Copywriter|Researcher",
    ],
    ["audience", "Audience", "Beginners|Experts|Customers|Students|Investors"],
    [
      "tone",
      "Tone",
      "Conversational|Direct|Professional|Persuasive|Playful|Academic",
    ],
    [
      "format",
      "Format",
      "Step-by-step guide|Bullet points|Table|Email|Script|Markdown|JSON",
    ],
    ["length", "Length", "Under 100 words|Under 300 words|One page|Detailed"],
    ["language", "Language", "English|Georgian|Spanish|French|German|Japanese"],
    ["context", "Context & source material"],
    ["instructions", "Instructions"],
    ["constraints", "Constraints"],
  ],
  creative: [
    [
      "style",
      "Style",
      "Photorealistic|Cinematic|Editorial|Film photography|Watercolor|3D render|Minimalist|Anime|Product photography|Luxury commercial|Fashion editorial|Architecture|Automotive|Character design|Environmental concept art|Fantasy|Science fiction|Documentary|Vintage",
    ],
    [
      "format",
      "Aspect ratio",
      "1:1 square|4:5 portrait|9:16 vertical|3:2 horizontal|16:9 landscape|21:9 panoramic",
    ],
    [
      "lighting",
      "Lighting",
      "Golden hour|Soft window light|Neon rim light|Hard sunlight|Studio softbox|Overcast",
    ],
    [
      "shot",
      "Framing",
      "Extreme close-up|Close-up|Medium shot|Wide shot|Full body|Macro",
    ],
    [
      "camera",
      "Lens",
      "24mm wide angle|35mm prime|50mm standard|85mm portrait|100mm macro",
    ],
    ["angle", "Angle", "Eye level|Low angle|High angle|Overhead|Dutch angle"],
    [
      "composition",
      "Composition",
      "Rule of thirds|Centered symmetry|Negative space|Leading lines",
    ],
    ["mood", "Mood", "Nostalgic|Serene|Atmospheric|Dramatic|Dreamlike"],
    [
      "colors",
      "Palette",
      "Muted earth tones|Monochrome|Teal and orange|Pastels|High contrast",
    ],
    ["resolution", "Resolution", "HD|4K|8K"],
    ["environment", "Environment"],
    ["direction", "Art direction"],
    ["details", "Key details"],
    ["negative", "Exclude"],
  ],
  video: [
    ["duration", "Duration (seconds)", "5|6|8|10|15|30|45|60"],
    [
      "aspect",
      "Aspect ratio",
      "16:9 landscape|9:16 vertical|1:1 square|4:5 portrait|21:9 widescreen",
    ],
    [
      "style",
      "Style",
      "Cinematic realism|Documentary|Product commercial|Analog film|3D animation",
    ],
    [
      "format",
      "Deliverable",
      "Single shot|Seamless loop|Timed storyboard|Script or dialogue",
    ],
    ["role", "Camera direction or role"],
    ["context", "Opening frame & context"],
    ["instructions", "Action & timing · one line per shot"],
    ["extra", "Final frame"],
    ["sound", "Sound design"],
    ["constraints", "Continuity & exclusions"],
  ],
  game: gameFields,
};
export const blank = () => ({
  idea: "",
  options: {},
  output: "",
  title: "",
  folder: "",
});
export function fromTemplate(item, values = {}) {
  const r = Object.fromEntries(
    Object.entries(item.record).map(([k, v]) => [
      k,
      String(v).replace(
        /\[([^\[\]]+)\]/g,
        (s, key) => values[key]?.trim() || s,
      ),
    ]),
  );
  const { subject, goal, displayTitle, category, ...options } = r;
  return { ...blank(), title: item.title, idea: subject || goal, options };
}
export function placeholders(item) {
  return [
    ...new Set(
      Object.values(item.record).flatMap((v) =>
        Array.from(String(v).matchAll(/\[([^\[\]]+)\]/g), (m) => m[1]),
      ),
    ),
  ];
}
const sentence = (t) => (/[.!?…]$/.test(t) ? t : t + ".");
export function build(studio, idea, settings = {}) {
  const f = Object.fromEntries(
    Object.entries(settings).map(([k, v]) => [k, String(v ?? "").trim()]),
  );
  const brief = idea.trim();
  if (!brief) return "";
  const out = [];
  function add(title, s) {
    if (s) out.push(title + "\n" + s);
  }
  const join = (...arr) => arr.filter(Boolean).join(" · ");
  if (studio === "game") {
    gameBrief(brief, f, add, join);
  } else if (studio === "general") {
    const preset = [
      [
        /\b(code|debug|react|python|app|website|function|api|program)\b/i,
        "software engineer",
        "State the assumptions and dependencies. Provide complete runnable code, setup steps, and a small test covering normal input and one failure case.",
      ],
      [
        /\b(email|message|reply|letter)\b/i,
        "editor",
        "Open with the reason for writing, include the key details, and close with one clear next step.",
      ],
      [
        /\b(plan|strategy|launch|roadmap|campaign)\b/i,
        "strategist",
        "Prioritize the work by impact. Give each step an owner, a concrete deliverable and a way to measure success. Flag blockers.",
      ],
      [
        /\b(explain|teach|learn|lesson|study)\b/i,
        "tutor",
        "Start with an intuitive explanation, work through one concrete example, then give a short practice exercise with a solution.",
      ],
      [
        /\b(compare|research|analyze|analyse)\b/i,
        "research analyst",
        "Set out your criteria, compare the evidence, identify uncertainties, and finish with a recommendation.",
      ],
      [
        /\b(story|novel|fiction|screenplay)\b/i,
        "story editor",
        "Give the protagonist a specific goal, build tension through a choice, and let the ending show what changed.",
      ],
    ].find(([re]) => re.test(brief));
    const role = f.role || preset?.[1];
    if (role)
      out.push(
        f.role
          ? "Role\n" + f.role
          : "Act as " +
              (/^[aeiou]/i.test(role) ? "an " : "a ") +
              sentence(role),
      );
    add("Task", brief);
    add("Audience", f.audience);
    add("Context", f.context);
    add(
      "Approach",
      f.instructions ||
        preset?.[2] ||
        "Lead with the requested deliverable. Use specific examples where helpful and make the next action clear.",
    );
    add(
      "Output",
      join(f.format, f.length, f.tone && f.tone + " tone", f.language),
    );
    add(
      "Constraints",
      f.constraints ||
        "If an essential detail is missing, ask a focused question. Label assumptions and avoid inventing facts.",
    );
  } else if (studio === "creative") {
    out.push(
      "Create " +
        (f.style
          ? (/^[aeiou]/i.test(f.style) ? "an " : "a ") +
            f.style.toLowerCase() +
            " image"
          : "an image") +
        " depicting " +
        sentence(brief),
    );
    add("Setting", f.environment);
    add("Camera & framing", join(f.shot, f.angle, f.camera, f.composition));
    add(
      "Art direction",
      f.direction ||
        "Give the subject a clear silhouette. Separate foreground and background through depth and contrast.",
    );
    add(
      "Light & color",
      join(f.lighting, f.mood, f.colors) ||
        "Use one motivated key light with consistent shadow direction and natural color transitions.",
    );
    add(
      "Details",
      f.details ||
        "Preserve material texture and consistent proportions at the focal point.",
    );
    add("Output", join(f.format, f.resolution));
    add(
      "Avoid",
      f.negative ||
        "Distracting background clutter, unintended lettering and watermarks.",
    );
  } else {
    out.push(
      join(
        f.format || "Video brief",
        f.duration &&
          (/^[0-9.]+$/.test(f.duration) ? f.duration + " seconds" : f.duration),
        f.aspect,
        f.style,
      ),
    );
    add("Concept", brief);
    add(
      "Opening",
      f.context ||
        "Establish the subject and the direction of movement before the main action.",
    );
    add(
      "Action",
      f.instructions ||
        "Follow the main movement in real time. Allow natural acceleration, a clear peak and a smooth settle.",
    );
    add(
      "Camera",
      f.role ||
        "Track the subject with stable framing and a steady focal length.",
    );
    add(
      "Ending",
      f.extra ||
        (/loop/i.test(f.format)
          ? "Return to the opening pose, framing and lighting for a seamless loop."
          : "Let the motion resolve. Hold the last composition for a beat."),
    );
    add("Audio", f.sound);
    add(
      "Continuity",
      f.constraints ||
        "Keep identity, scale, screen direction and lighting consistent. Avoid flicker, jumps and warping.",
    );
  }
  expand(studio, brief, f, add);
  return out.join("\n\n");
}
