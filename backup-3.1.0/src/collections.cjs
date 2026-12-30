"use strict";

// The dashboard and studio editors use the same records and preview files.
const studioInfo = {'creative': {'label': 'Photo', 'path': '/index.html', 'art': 'previews/creative-941befc256bc.webp'}, 'general': {'label': 'Text', 'path': '/general.html', 'art': 'previews/general-be837b64463d.webp'}, 'video': {'label': 'Video', 'path': '/general.html?studio=video', 'art': 'previews/video-99b72a444d08.webp'}};

function photoCollection() {
  const templates = {
    cafe: {
      category: "Advertising",
      subject: "Pistachio pastry and espresso",
      direction: "Leave the upper third clear for the café name on a breakfast poster.",
      style: "Editorial",
      mood: "Warm and nostalgic",
      lighting: "Soft diffused lighting",
      colors: "Pistachio green, cream and coffee brown",
      camera: "50mm standard lens",
      shot: "Close-up",
      angle: "High-angle perspective",
      composition: "Negative space composition",
      environment: "A marble café counter beside a north-facing window.",
      details: "Show the broken edge of the pastry and the thin ring of crema.",
      negative: "Printed lettering, extra cups and plastic-looking crumbs",
      format: "4:5 portrait format",
    },
    courtyard: {
      category: "Architecture",
      subject: "A timber courtyard after rain",
      direction: "Frame the transition from the sheltered walkway into the open courtyard.",
      style: "Photorealistic",
      mood: "Natural and peaceful",
      lighting: "Blue hour",
      colors: "Cedar, wet slate and pale blue",
      camera: "24mm wide-angle lens",
      shot: "Wide shot",
      angle: "Eye-level perspective",
      composition: "Leading lines",
      environment: "A small reading room opens onto a rain garden.",
      details: "Keep posts vertical and catch the light in shallow puddles.",
      negative: "Warped beams, mirror-like paving and tilted walls",
      format: "3:2 landscape format",
    },
    headphones: {
      category: "Product design",
      subject: "Foldable headphones for a launch campaign",
      direction: "Use a three-quarter view to show how the hinge folds into the headband.",
      style: "Photorealistic",
      mood: "Elegant and sophisticated",
      lighting: "Dramatic studio lighting",
      colors: "Graphite, brushed silver and burnt orange",
      camera: "85mm portrait lens",
      shot: "Close-up",
      angle: "Eye-level perspective",
      composition: "Centered composition",
      environment: "A matte plinth against a seamless charcoal backdrop.",
      details: "Separate the ear cushions from the backdrop with a narrow rim light.",
      negative: "Invented logos, extra hinges and blown highlights",
      format: "1:1 square format",
    },
    tram: {
      category: "Cinematic",
      subject: "The last tram on a rainy night",
      direction: "Frame a lone passenger through the lit window just before the doors close.",
      style: "Editorial",
      mood: "Dark and mysterious",
      lighting: "Neon lighting",
      colors: "Amber, petrol blue and muted red",
      camera: "35mm lens",
      shot: "Medium shot",
      angle: "Eye-level perspective",
      composition: "Rule of thirds",
      environment: "A quiet tram stop with rain running down the glass shelter.",
      details: "Keep the passenger sharp and let the distant streetlights blur.",
      negative: "Duplicate passengers, illegible signage in focus and exaggerated rain",
      format: "16:9 landscape format",
    },
    automotive: {
      category: "Automotive",

      subject: "Nissan GT-R R35",

      direction:
        "Create a premium automotive advertising campaign showcasing the vehicle's design, engineering and performance.",

      style: "Photorealistic",

      mood: "Epic and dramatic",

      lighting: "Golden hour",

      colors:
        "Metallic silver, deep black, graphite grey and subtle cool blue highlights",

      camera: "35mm lens",

      shot: "Wide shot",

      angle: "Low-angle perspective",

      composition: "Dynamic diagonal composition",

      environment:
        "An elegant mountain road with dramatic surrounding landscapes, realistic road surfaces and natural atmospheric depth.",

      details:
        "Accurate vehicle proportions, realistic paint reflections, detailed bodywork, natural shadows, authentic automotive photography and sophisticated commercial production quality.",

      negative:
        "Artificial CGI appearance, distorted wheels, incorrect vehicle proportions, excessive reflections, unrealistic lighting, visual artifacts and excessive visual effects.",

      format: "16:9 landscape format",
    },

    portrait: {
      category: "Photography",

      subject: "A cinematic editorial portrait of a mysterious individual",

      direction:
        "Create a sophisticated editorial portrait that communicates personality, emotion and atmosphere.",

      style: "Editorial",

      mood: "Dark and mysterious",

      lighting: "Soft diffused lighting",

      colors: "Muted charcoal, natural skin tones and subtle warm highlights",

      camera: "85mm portrait lens",

      shot: "Close-up",

      angle: "Eye-level perspective",

      composition: "Rule of thirds",

      environment:
        "A minimal architectural interior with a softly blurred background.",

      details:
        "Natural facial expression, realistic textures, subtle depth of field, carefully controlled shadows and professional editorial photography.",

      negative:
        "Artificial skin texture, exaggerated retouching, distorted facial features, oversaturated colors and unnatural lighting.",

      format: "4:5 portrait format",
    },

    alpine: {
      category: "Photography",
      subject: "A glacial lake beneath jagged alpine peaks",
      direction: "Lead the eye from the lake surface to the mountain ridge.",
      style: "Photorealistic", mood: "Cold and atmospheric", lighting: "Soft diffused lighting",
      colors: "Glacial teal, slate blue and pale granite", camera: "24mm wide-angle lens",
      shot: "Wide shot", angle: "Eye-level perspective", composition: "Rule of thirds",
      environment: "A quiet alpine basin with mist in the distant pines.",
      details: "Preserve the texture of the rock and the changing reflections on the water.",
      negative: "Oversaturated skies and artificial sharpening", format: "16:9 landscape format",
    },
    fantasy: {
      category: "Anime and illustration",

      subject:
        "An imposing original dark fantasy antagonist standing in an ancient forest",

      direction:
        "Create an atmospheric dark fantasy character illustration with a strong sense of tension, mystery and supernatural presence.",

      style: "Anime",

      mood: "Cold and atmospheric",

      lighting: "Volumetric lighting",

      colors:
        "Desaturated blue, charcoal black, pale grey and restrained crimson accents",

      camera: "50mm lens",

      shot: "Wide shot",

      angle: "Low-angle perspective",

      composition: "Centered composition",

      environment:
        "An ancient forest filled with enormous trees, distant fog, faint moonlight and an oppressive atmosphere.",

      details:
        "Detailed character silhouette, sophisticated anime linework, expressive facial design, cinematic cel shading, realistic environmental depth and controlled visual storytelling.",

      negative:
        "Overly bright colors, excessive decorative effects, generic character design, childish proportions, inconsistent anatomy and cluttered composition.",

      format: "16:9 landscape format",
    },
  };

  Object.assign(templates, {
  "photo1": {
    "subject": "Blood orange",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Backlit segments on a chipped plate.",
    "format": "4:5 portrait format"
  },
  "photo2": {
    "subject": "Ravioli",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Flour caught in hand-crimped edges.",
    "format": "4:5 portrait format"
  },
  "photo3": {
    "subject": "Sourdough",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Crumb structure in a torn loaf.",
    "format": "4:5 portrait format"
  },
  "photo4": {
    "subject": "Honeycomb",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "A single amber thread falling from a spoon.",
    "format": "4:5 portrait format"
  },
  "photo5": {
    "subject": "Oyster",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Salt water pooling inside the shell.",
    "format": "4:5 portrait format"
  },
  "photo6": {
    "subject": "Tea service",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Steam curling past a glazed rim.",
    "format": "4:5 portrait format"
  },
  "photo7": {
    "subject": "Figs",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "One split fruit beside two whole ones.",
    "format": "4:5 portrait format"
  },
  "photo8": {
    "subject": "Saffron rice",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Threads against a copper pot.",
    "format": "4:5 portrait format"
  },
  "photo9": {
    "subject": "Pear tart",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "A missing wedge and loose crumbs.",
    "format": "4:5 portrait format"
  },
  "photo10": {
    "subject": "Miso soup",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Keep surface texture visible and side-light the point of interest.",
    "details": "Ripples around floating scallions.",
    "format": "4:5 portrait format"
  },
  "photo11": {
    "subject": "Late ferry",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A deckhand winding a rope.",
    "format": "3:2 landscape format"
  },
  "photo12": {
    "subject": "Corner florist",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "Buckets lined up under the last lit awning.",
    "format": "3:2 landscape format"
  },
  "photo13": {
    "subject": "Empty cinema",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A folded ticket beside the aisle light.",
    "format": "3:2 landscape format"
  },
  "photo14": {
    "subject": "Rainy crossing",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "One umbrella above the reflected signal.",
    "format": "3:2 landscape format"
  },
  "photo15": {
    "subject": "Record shop",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A listening booth behind fogged glass.",
    "format": "3:2 landscape format"
  },
  "photo16": {
    "subject": "Laundromat",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A spinning drum facing an empty chair.",
    "format": "3:2 landscape format"
  },
  "photo17": {
    "subject": "Bus depot",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A driver checking the departure board.",
    "format": "3:2 landscape format"
  },
  "photo18": {
    "subject": "Night bakery",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "Bread trays emerging through a lit doorway.",
    "format": "3:2 landscape format"
  },
  "photo19": {
    "subject": "Footbridge",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A cyclist crossing a band of light.",
    "format": "3:2 landscape format"
  },
  "photo20": {
    "subject": "Station kiosk",
    "category": "Cinematic",
    "style": "Cinematic",
    "lighting": "Blue hour",
    "shot": "Wide shot",
    "direction": "Hold detail in the brightest practical light and use foreground shapes to frame the scene.",
    "details": "A vendor folding the last newspaper.",
    "format": "3:2 landscape format"
  },
  "photo21": {
    "subject": "Fountain pen",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Ink gathered at the nib.",
    "format": "4:5 portrait format"
  },
  "photo22": {
    "subject": "Desk lamp",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Shadow cast by the adjustable joint.",
    "format": "4:5 portrait format"
  },
  "photo23": {
    "subject": "Glass carafe",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Water bending a line behind the glass.",
    "format": "4:5 portrait format"
  },
  "photo24": {
    "subject": "Sneaker",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Stitching around the heel cup.",
    "format": "4:5 portrait format"
  },
  "photo25": {
    "subject": "Portable radio",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Light grazing the tuning dial.",
    "format": "4:5 portrait format"
  },
  "photo26": {
    "subject": "Mechanical keyboard",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "A single sculpted keycap.",
    "format": "4:5 portrait format"
  },
  "photo27": {
    "subject": "Wristwatch",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Brushed finish around the crown.",
    "format": "4:5 portrait format"
  },
  "photo28": {
    "subject": "Ceramic speaker",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Perforations wrapping a curved shell.",
    "format": "4:5 portrait format"
  },
  "photo29": {
    "subject": "Film camera",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Engraved marks on the focus ring.",
    "format": "4:5 portrait format"
  },
  "photo30": {
    "subject": "Pocket notebook",
    "category": "Product design",
    "style": "Minimalist",
    "lighting": "Dramatic studio lighting",
    "shot": "Close-up",
    "direction": "Arrange the object against a seamless surface and trace its functional edge with a narrow reflection.",
    "details": "Cloth binding lifting at one corner.",
    "format": "4:5 portrait format"
  },
  "photo31": {
    "subject": "Violin maker",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Checking the bridge at eye level.",
    "format": "3:2 landscape format"
  },
  "photo32": {
    "subject": "Potter",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Trimming a foot ring.",
    "format": "3:2 landscape format"
  },
  "photo33": {
    "subject": "Tailor",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Chalking a sleeve.",
    "format": "3:2 landscape format"
  },
  "photo34": {
    "subject": "Mapmaker",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Aligning a compass with a coastline.",
    "format": "3:2 landscape format"
  },
  "photo35": {
    "subject": "Bicycle mechanic",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Truing a wheel.",
    "format": "3:2 landscape format"
  },
  "photo36": {
    "subject": "Bookbinder",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Pulling thread through a signature.",
    "format": "3:2 landscape format"
  },
  "photo37": {
    "subject": "Weaver",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Passing a shuttle through warp threads.",
    "format": "3:2 landscape format"
  },
  "photo38": {
    "subject": "Sign painter",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Steadying a small lettering brush.",
    "format": "3:2 landscape format"
  },
  "photo39": {
    "subject": "Luthier",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Shaping a guitar brace.",
    "format": "3:2 landscape format"
  },
  "photo40": {
    "subject": "Clock repairer",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Include the hands and a tool in the frame. Let the workspace explain the sitter's trade.",
    "details": "Placing a gear with tweezers.",
    "format": "3:2 landscape format"
  },
  "photo41": {
    "subject": "Spiral stair",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Daylight falling through its open core.",
    "format": "3:2 landscape format"
  },
  "photo42": {
    "subject": "Bathhouse",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Steam catching the clerestory light.",
    "format": "3:2 landscape format"
  },
  "photo43": {
    "subject": "Brick arcade",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Wet paving beneath repeating arches.",
    "format": "3:2 landscape format"
  },
  "photo44": {
    "subject": "Library stacks",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "A stool between tall shelves.",
    "format": "3:2 landscape format"
  },
  "photo45": {
    "subject": "Glass pavilion",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Sliding panels open to a lawn.",
    "format": "3:2 landscape format"
  },
  "photo46": {
    "subject": "Courtyard school",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Children's coats along a covered walkway.",
    "format": "3:2 landscape format"
  },
  "photo47": {
    "subject": "Atrium garden",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Ferns beneath a glazed roof.",
    "format": "3:2 landscape format"
  },
  "photo48": {
    "subject": "Stone chapel",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "One slit of light on the floor.",
    "format": "3:2 landscape format"
  },
  "photo49": {
    "subject": "Converted mill",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "Timber columns beside a new stair.",
    "format": "3:2 landscape format"
  },
  "photo50": {
    "subject": "Tiny cabin",
    "category": "Architecture",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Wide shot",
    "direction": "Keep vertical lines straight and place a familiar object near the focal point to establish scale.",
    "details": "A folding table beneath a deep window.",
    "format": "3:2 landscape format"
  },
  "photo51": {
    "subject": "Salt flat",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Thin water reflecting a distant ridge.",
    "format": "3:2 landscape format"
  },
  "photo52": {
    "subject": "River delta",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Braided channels around pale silt.",
    "format": "3:2 landscape format"
  },
  "photo53": {
    "subject": "Sand dune",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Wind marks below the crest.",
    "format": "3:2 landscape format"
  },
  "photo54": {
    "subject": "Lava field",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Lichen along a cooled fissure.",
    "format": "3:2 landscape format"
  },
  "photo55": {
    "subject": "Tidal marsh",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "A channel winding through reeds.",
    "format": "3:2 landscape format"
  },
  "photo56": {
    "subject": "Ice cave",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Diffused light through a blue wall.",
    "format": "3:2 landscape format"
  },
  "photo57": {
    "subject": "Pine ridge",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "A fallen trunk pointing toward fog.",
    "format": "3:2 landscape format"
  },
  "photo58": {
    "subject": "Chalk coast",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Dark pebbles below white cliffs.",
    "format": "3:2 landscape format"
  },
  "photo59": {
    "subject": "Autumn gorge",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Yellow leaves caught in a pool.",
    "format": "3:2 landscape format"
  },
  "photo60": {
    "subject": "High meadow",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Golden hour",
    "shot": "Wide shot",
    "direction": "Use a foreground detail to lead toward a clear horizon and keep distant contrast soft.",
    "details": "Grass bending in a passing gust.",
    "format": "3:2 landscape format"
  },
  "photo61": {
    "subject": "Skater",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Wheels leaving a concrete lip.",
    "format": "3:2 landscape format"
  },
  "photo62": {
    "subject": "Sprinter",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Shoe lifting from the blocks.",
    "format": "3:2 landscape format"
  },
  "photo63": {
    "subject": "Rowing crew",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Four blades breaking the surface.",
    "format": "3:2 landscape format"
  },
  "photo64": {
    "subject": "Ballet rehearsal",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Toes brushing a chalked floor.",
    "format": "3:2 landscape format"
  },
  "photo65": {
    "subject": "Mountain biker",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Dust beneath the rear tire.",
    "format": "3:2 landscape format"
  },
  "photo66": {
    "subject": "Goalkeeper",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Gloved fingers meeting the ball.",
    "format": "3:2 landscape format"
  },
  "photo67": {
    "subject": "Long jumper",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Sand lifting at impact.",
    "format": "3:2 landscape format"
  },
  "photo68": {
    "subject": "Kayaker",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Paddle slicing a standing wave.",
    "format": "3:2 landscape format"
  },
  "photo69": {
    "subject": "Fencer",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Foil bending on contact.",
    "format": "3:2 landscape format"
  },
  "photo70": {
    "subject": "Skier",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "direction": "Track the subject and keep one point of contact sharp while allowing motion at the edges.",
    "details": "Snow trailing the downhill edge.",
    "format": "3:2 landscape format"
  },
  "photo71": {
    "subject": "Woodcut print",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "Ink gathering on a carved ridge.",
    "format": "4:5 portrait format"
  },
  "photo72": {
    "subject": "Silver pendant",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "A file smoothing the bezel.",
    "format": "4:5 portrait format"
  },
  "photo73": {
    "subject": "Marbled paper",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "Color pulled into a feather pattern.",
    "format": "4:5 portrait format"
  },
  "photo74": {
    "subject": "Basket weaving",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "A reed crossing the rim.",
    "format": "4:5 portrait format"
  },
  "photo75": {
    "subject": "Leather wallet",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "Thread tension at the corner.",
    "format": "4:5 portrait format"
  },
  "photo76": {
    "subject": "Stained glass",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "A solder bead on copper foil.",
    "format": "4:5 portrait format"
  },
  "photo77": {
    "subject": "Ceramic tile",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "A brush loading a cobalt line.",
    "format": "4:5 portrait format"
  },
  "photo78": {
    "subject": "Pressed flowers",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "A petal between blotting sheets.",
    "format": "4:5 portrait format"
  },
  "photo79": {
    "subject": "Wax seal",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "An impression lifting from warm wax.",
    "format": "4:5 portrait format"
  },
  "photo80": {
    "subject": "Lace making",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "direction": "Show the meeting point of tool and material. Keep one finished example just behind the work.",
    "details": "Bobbins crossing above a pin.",
    "format": "4:5 portrait format"
  },
  "photo81": {
    "subject": "Dew on moss",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "Droplets balanced on spore stalks.",
    "format": "4:5 portrait format"
  },
  "photo82": {
    "subject": "Rock pool",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "A hermit crab crossing wet sand.",
    "format": "4:5 portrait format"
  },
  "photo83": {
    "subject": "Leaf litter",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "A snail threading through beech leaves.",
    "format": "4:5 portrait format"
  },
  "photo84": {
    "subject": "Garden pollinator",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "A bee dusted with courgette pollen.",
    "format": "4:5 portrait format"
  },
  "photo85": {
    "subject": "Pond edge",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "Water striders dimpling the surface.",
    "format": "4:5 portrait format"
  },
  "photo86": {
    "subject": "Fallen log",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "Bracket fungi stepping along bark.",
    "format": "4:5 portrait format"
  },
  "photo87": {
    "subject": "Milkweed pod",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "One seed caught on silk.",
    "format": "4:5 portrait format"
  },
  "photo88": {
    "subject": "Fern frond",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "A fiddlehead beginning to unfurl.",
    "format": "4:5 portrait format"
  },
  "photo89": {
    "subject": "Reed bed",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "A dragonfly gripping a stem.",
    "format": "4:5 portrait format"
  },
  "photo90": {
    "subject": "Spider web",
    "category": "Photography",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Close-up",
    "direction": "Focus on the interaction at the center and let the surrounding habitat fall out of focus.",
    "details": "Morning mist outlining a repaired strand.",
    "format": "4:5 portrait format"
  },
  "photo91": {
    "subject": "Harbor market",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "Fish scales on a vendor's apron.",
    "format": "3:2 landscape format"
  },
  "photo92": {
    "subject": "Mountain platform",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "A rucksack beside the timetable.",
    "format": "3:2 landscape format"
  },
  "photo93": {
    "subject": "Canal crossing",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "A lock keeper winding the gate.",
    "format": "3:2 landscape format"
  },
  "photo94": {
    "subject": "Desert stop",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "Tea glasses on a shaded bench.",
    "format": "3:2 landscape format"
  },
  "photo95": {
    "subject": "Village square",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "A chessboard waiting in the shade.",
    "format": "3:2 landscape format"
  },
  "photo96": {
    "subject": "Island jetty",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "Paint worn away beside a mooring cleat.",
    "format": "3:2 landscape format"
  },
  "photo97": {
    "subject": "Railway buffet",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "A spoon balanced on a tea saucer.",
    "format": "3:2 landscape format"
  },
  "photo98": {
    "subject": "Old bookstall",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "A seller sorting weathered maps.",
    "format": "3:2 landscape format"
  },
  "photo99": {
    "subject": "Festival morning",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "Paper lanterns waiting to be hung.",
    "format": "3:2 landscape format"
  },
  "photo100": {
    "subject": "River landing",
    "category": "Photography",
    "style": "Editorial",
    "lighting": "Golden hour",
    "shot": "Medium shot",
    "direction": "Anchor the scene with one locally observed detail and keep background activity legible.",
    "details": "A boatman bailing rainwater.",
    "format": "3:2 landscape format"
  }
});

  const everydayTemplates = {
    "everydayPhoto1": {
        "displayTitle": "Shop listing cover photo",
        "subject": "[Product name and exact finish] on a plain backdrop",
        "direction": "Show the whole item at a three-quarter angle with enough margin for a square thumbnail.",
        "details": "Keep the silhouette distinct and preserve the actual finish, labels and included parts.",
        "style": "Photorealistic",
        "format": "1:1 square format",
        "category": "Photography",
        "lighting": "Soft diffused lighting",
        "shot": "Medium shot"
    },
    "everydayPhoto2": {
        "displayTitle": "Show a product's true size",
        "subject": "[Item] beside [reference object of known size]",
        "direction": "Place both objects on the same plane and frame them together at eye level.",
        "details": "Preserve their measured proportions. Keep the reference visible from end to end.",
        "style": "Photorealistic",
        "format": "4:5 portrait format",
        "category": "Photography",
        "lighting": "Soft diffused lighting",
        "shot": "Medium shot"
    },
    "everydayPhoto3": {
        "displayTitle": "Document wear on a used item",
        "subject": "The [scratch, dent or worn seam] on [item]",
        "direction": "Capture one close detail and enough surrounding surface to identify its location.",
        "details": "Use side lighting to show the full extent of wear. Preserve every visible flaw.",
        "style": "Photorealistic",
        "format": "1:1 square format",
        "category": "Photography",
        "lighting": "Soft diffused lighting",
        "shot": "Close-up"
    },
    "everydayPhoto4": {
        "displayTitle": "Menu photo for online ordering",
        "subject": "[Dish] served with [actual sides] on [actual plate]",
        "direction": "Frame one complete serving at a slight angle so ingredients and portion size are clear in a small preview.",
        "details": "Match the portion and toppings customers receive. Leave the rim visible.",
        "style": "Photorealistic",
        "format": "1:1 square format",
        "category": "Photography",
        "lighting": "Soft diffused lighting",
        "shot": "Medium shot"
    },
    "everydayPhoto5": {
        "displayTitle": "Website hero photo with room for a headline",
        "subject": "[Product in use] in [customer setting]",
        "direction": "Place the main action in the right third and keep the left half visually quiet for headline text added later.",
        "details": "Keep hands and product fully inside the frame. Leave the image text-free.",
        "style": "Photorealistic",
        "format": "16:9 landscape format",
        "category": "Photography",
        "lighting": "Soft diffused lighting",
        "shot": "Medium shot"
    },
    "everydayPhoto6": {
        "displayTitle": "Professional profile headshot",
        "subject": "[Person from reference] wearing [chosen outfit]",
        "direction": "Frame head and shoulders at eye level against a simple backdrop. Leave room for a circular crop.",
        "details": "Preserve facial features, skin texture, glasses and hair from the reference.",
        "style": "Photorealistic",
        "format": "1:1 square format",
        "category": "Photography",
        "lighting": "Soft diffused lighting",
        "shot": "Medium shot"
    }
};
  Object.assign(templates, everydayTemplates);

  const templatePictures = {
  "photo17": "previews/photo17-d378d0fc6ccf.webp",
  "photo18": "previews/photo18-f49c10f89eaf.webp",
  "photo19": "previews/photo19-efb49f7dfbfe.webp",
  "photo20": "previews/photo20-bb13f9ef4355.webp",
  "photo21": "previews/photo21-638ac1e284d6.webp",
  "photo22": "previews/photo22-886056a6a163.webp",
  "photo23": "previews/photo23-bd1f7fd5389d.webp",
  "photo24": "previews/photo24-032556408e9c.webp",
  "photo25": "previews/photo25-c440db06cda4.webp",
  "photo26": "previews/photo26-f742b003724d.webp",
  "photo27": "previews/photo27-b34e6a09aa71.webp",
  "photo28": "previews/photo28-a0d968751acc.webp",
  "photo29": "previews/photo29-d1f0607fa3c6.webp",
  "photo30": "previews/photo30-e81f9c6599b4.webp",
  "photo31": "previews/photo31-9bcd895f51f5.webp",
  "photo32": "previews/photo32-4010422327d3.webp",
  "automotive": "previews/automotive-351452ef500c.webp",
  "alpine": "previews/alpine-55c3ac5180d8.webp",
  "portrait": "previews/portrait-ee6383c6dcf2.webp",
  "photo1": "previews/photo1-3e06e1e6c16a.webp",
  "photo2": "previews/photo2-e0b1ae4e69df.webp",
  "photo3": "previews/photo3-30c8dd33a477.webp",
  "photo4": "previews/photo4-fc1460320904.webp",
  "photo5": "previews/photo5-152f65a1abbb.webp",
  "photo6": "previews/photo6-ccb08e7e5748.webp",
  "photo7": "previews/photo7-4907b4d1a876.webp",
  "photo8": "previews/photo8-a6fc09826ad9.webp",
  "photo9": "previews/photo9-fe9bcb507a27.webp",
  "photo10": "previews/photo10-e28de37a2c3e.webp",
  "photo11": "previews/photo11-1ad8549f9a51.webp",
  "photo12": "previews/photo12-3254914990cf.webp",
  "photo13": "previews/photo13-acfe8f889278.webp",
  "photo14": "previews/photo14-d4c498d55879.webp",
  "photo15": "previews/photo15-540d0d7b56e6.webp",
  "photo16": "previews/photo16-f4062e66b47a.webp",
  "photo33": "previews/photo33-5ebb3079e9d1.webp",
  "photo34": "previews/photo34-3615b63b3a28.webp",
  "photo35": "previews/photo35-2f8e2dfcca62.webp",
  "photo36": "previews/photo36-ce6663ce3606.webp",
  "photo37": "previews/photo37-0e1251b26d2d.webp",
  "photo38": "previews/photo38-4ae70208a75e.webp",
  "photo39": "previews/photo39-225e81936bcb.webp",
  "photo40": "previews/photo40-98c03398631b.webp",
  "photo41": "previews/photo41-9e7085acbc57.webp",
  "photo42": "previews/photo42-f234185c9847.webp",
  "photo43": "previews/photo43-f0416c77a1d2.webp",
  "photo44": "previews/photo44-a32f979575b2.webp",
  "photo45": "previews/photo45-7f9d0aba6842.webp",
  "photo46": "previews/photo46-b6df8df3ea84.webp",
  "photo47": "previews/photo47-5a1fd28718c7.webp",
  "photo48": "previews/photo48-65f3493e7e25.webp",
  "photo49": "previews/photo49-e9d1f395c360.webp",
  "photo50": "previews/photo50-bd4a7cfae24e.webp",
  "photo51": "previews/photo51-4bca7661a9ef.webp",
  "photo52": "previews/photo52-764396330da9.webp",
  "photo53": "previews/photo53-3798881c5b32.webp",
  "photo54": "previews/photo54-73988fc746e5.webp",
  "photo55": "previews/photo55-4b0a1e761d6d.webp",
  "photo56": "previews/photo56-a35a2186e7a4.webp",
  "photo57": "previews/photo57-4f6b913e84c8.webp",
  "photo58": "previews/photo58-c912706c2326.webp",
  "photo59": "previews/photo59-7cd54a5f5233.webp",
  "photo60": "previews/photo60-60b2cfdbdafa.webp",
  "photo61": "previews/photo61-716d5f3bc3ac.webp",
  "photo62": "previews/photo62-cc8ed5191b65.webp",
  "photo63": "previews/photo63-d24291ff830f.webp",
  "photo64": "previews/photo64-21240eedcc1d.webp",
  "photo65": "previews/photo65-46b8c46110e6.webp",
  "photo66": "previews/photo66-2156e74736ff.webp",
  "photo67": "previews/photo67-f7ac76b82542.webp",
  "photo68": "previews/photo68-9b5c5d160d10.webp",
  "photo69": "previews/photo69-983026d8a4c7.webp",
  "photo70": "previews/photo70-ed0e6661af1b.webp",
  "photo71": "previews/photo71-c64118971384.webp",
  "photo72": "previews/photo72-e9c8a0c5e550.webp",
  "photo73": "previews/photo73-a728c367e9f2.webp",
  "photo74": "previews/photo74-40d676e15eb4.webp",
  "photo75": "previews/photo75-276ff478ff2d.webp",
  "photo76": "previews/photo76-42ceb4cd3bd1.webp",
  "photo77": "previews/photo77-2905e8cddc0b.webp",
  "photo78": "previews/photo78-b62be26cb39c.webp",
  "photo79": "previews/photo79-4b3267296ee6.webp",
  "photo80": "previews/photo80-06cc3a7cdf02.webp",
  "photo81": "previews/photo81-169b737ff8f4.webp",
  "photo82": "previews/photo82-f038eb8588fd.webp",
  "photo83": "previews/photo83-f8171e12c5ee.webp",
  "photo84": "previews/photo84-1d3aeeb208ec.webp",
  "photo85": "previews/photo85-fcc7a73a8b8f.webp",
  "photo86": "previews/photo86-d7b91b918b31.webp",
  "photo87": "previews/photo87-fabc5bab9129.webp",
  "photo88": "previews/photo88-be412fdbdce1.webp",
  "photo89": "previews/photo89-dfdf36be7cfc.webp",
  "photo90": "previews/photo90-73b2b55357ca.webp",
  "photo91": "previews/photo91-61ed65fc7547.webp",
  "photo92": "previews/photo92-fa1bceb3d067.webp",
  "photo93": "previews/photo93-7c28b827c0ac.webp",
  "photo94": "previews/photo94-953690b157c2.webp",
  "photo95": "previews/photo95-7aa1c5632f74.webp",
  "photo96": "previews/photo96-e6c146613045.webp",
  "photo97": "previews/photo97-477a3076595a.webp",
  "photo98": "previews/photo98-987362505be1.webp",
  "photo99": "previews/photo99-559bcd1d1a9c.webp",
  "photo100": "previews/photo100-b84344d65d3a.webp",
  "cafe": "previews/cafe-0ce319e2a458.webp",
  "courtyard": "previews/courtyard-1701c6e3c76f.webp",
  "headphones": "previews/headphones-007b3494348e.webp",
  "tram": "previews/tram-5eedf2279051.webp",
  "fantasy": "previews/fantasy-26ca3802db27.webp",
  "everydayPhoto1": "previews/everydayPhoto1-98a5faa5e6f4.webp",
  "everydayPhoto2": "previews/everydayPhoto2-6e5d96d27c15.webp",
  "everydayPhoto3": "previews/everydayPhoto3-a56c75d955b4.webp",
  "everydayPhoto4": "previews/everydayPhoto4-38319218e9aa.webp",
  "everydayPhoto5": "previews/everydayPhoto5-2cad74bad75c.webp",
  "everydayPhoto6": "previews/everydayPhoto6-cdcdeeb2a7f6.webp"
};

  const featuredPhotos = {
  "coffeeMenu": {
    "displayTitle": "Café menu cover",
    "subject": "[Signature pastry] served with an espresso at [café]",
    "category": "Advertising",
    "direction": "Set the pastry in the lower third with the espresso just behind it. Reserve a clear upper corner for the menu title.",
    "details": "Show the actual portion, crumb texture and cup finish. Leave the artwork free of lettering.",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Medium shot",
    "format": "4:5 portrait format"
  },
  "jewelryListing": {
    "displayTitle": "Jewelry detail listing",
    "subject": "[Silver pendant] showing the setting and chain attachment",
    "category": "Photography",
    "direction": "Frame the pendant straight on with the bail fully visible. Place a small soft reflection along one edge to separate it from the background.",
    "details": "Retain real surface marks and metal color. Keep the setting sharp from rim to rim.",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "format": "1:1 square format"
  },
  "makerProfile": {
    "displayTitle": "Maker profile portrait",
    "subject": "[Ceramic artist] working at the wheel in their studio",
    "category": "Photography",
    "direction": "Frame the artist with both hands and the rim of the vessel in view. Keep enough space around the wheel to establish the workplace.",
    "details": "Keep clay residue, apron texture and tool placement. Let the background shelves fall gently out of focus.",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Medium shot",
    "format": "3:2 landscape format"
  },
  "stationeryLaunch": {
    "displayTitle": "Stationery catalog opener",
    "subject": "[Fountain pen] from the new stationery collection",
    "category": "Advertising",
    "direction": "Place the pen on a diagonal with the nib facing into the frame. Leave an open margin for a catalog heading.",
    "details": "Show the nib engraving and barrel finish at their actual scale. Avoid invented lettering.",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "format": "3:2 landscape format"
  },
  "cabinArrival": {
    "displayTitle": "Cabin booking cover",
    "subject": "The entrance to [rental cabin] seen from its real approach",
    "category": "Architecture",
    "direction": "Show where an arriving guest would walk, with the front door and the path in one frame. Keep vertical lines upright.",
    "details": "Include only amenities visible from the approach. Preserve the true distance from the path to the door.",
    "style": "Photorealistic",
    "lighting": "Natural daylight",
    "shot": "Wide shot",
    "format": "16:9 landscape format"
  },
  "breadFeature": {
    "displayTitle": "Bakery crumb study",
    "subject": "A cut loaf of [sourdough variety] from [bakery]",
    "category": "Photography",
    "direction": "Place the cut face beside the intact crust so the viewer can compare the crumb and bake in one frame.",
    "details": "Use side light to reveal the size of the air pockets. Keep flour and crumbs from covering the cut face.",
    "style": "Photorealistic",
    "lighting": "Soft diffused lighting",
    "shot": "Close-up",
    "format": "4:5 portrait format"
  }
};
  const featuredReferences = {
  "coffeeMenu": "cafe",
  "jewelryListing": "photo72",
  "makerProfile": "photo32",
  "stationeryLaunch": "photo21",
  "cabinArrival": "photo50",
  "breadFeature": "photo3"
};
  Object.assign(templates,featuredPhotos);
  for (const [key, reference] of Object.entries(featuredReferences)) templatePictures[key] = templatePictures[reference];


  return {records: {...featuredPhotos,...templates}, pictures:templatePictures,
          featured:featuredPhotos, everyday:everydayTemplates};
}

function writingCollection(videoMode) {
  const starters = {
    automotive: {
      category: "Marketing", goal: "Write a product launch brief for a new electric sports coupe.",
      context: "The creative team is planning a campaign for design-conscious drivers.",
      instructions: "Define the audience, the central message, three creative directions, and the deliverables.",
      constraints: "Flag any unverified performance claims.", format: "Structured report",
    },
    portrait: {
      category: "Writing", goal: "Prepare an interview with an editorial portrait photographer.",
      context: "The interview will accompany a photo essay for an arts magazine.",
      instructions: "Ask open questions about lighting, collaboration with the sitter, and selecting the final frame.",
      constraints: "Leave room for follow-up questions.", format: "Bullet points",
    },
    alpine: {
      category: "Writing", goal: "Draft a travel field guide to an alpine lake.",
      context: "The reader wants to plan a first visit and photograph the landscape.",
      instructions: "Organize the guide around access, viewpoints, seasonal changes, and trip planning.",
      constraints: "Mark trail conditions and access information that need local verification.", format: "Structured report",
    },
  };
  Object.assign(starters, {
  "brief1": {
    "category": "Writing",
    "goal": "Profile a neighborhood volunteer.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief2": {
    "category": "Writing",
    "goal": "Write a museum object label.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief3": {
    "category": "Writing",
    "goal": "Draft a literary magazine introduction.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief4": {
    "category": "Writing",
    "goal": "Edit a personal essay opening.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief5": {
    "category": "Writing",
    "goal": "Write liner notes for an acoustic EP.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief6": {
    "category": "Writing",
    "goal": "Introduce a collection of oral histories.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief7": {
    "category": "Writing",
    "goal": "Turn a diary entry into a travel vignette.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief8": {
    "category": "Writing",
    "goal": "Write a festival program note.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief9": {
    "category": "Writing",
    "goal": "Introduce a cookbook chapter.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief10": {
    "category": "Writing",
    "goal": "Draft a short author biography.",
    "role": "editor",
    "instructions": "Use the supplied notes to build a clear narrative. Open with the most concrete detail and trim repeated ideas.",
    "format": "Essay or article",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief11": {
    "category": "Marketing",
    "goal": "Launch a pottery workshop.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief12": {
    "category": "Marketing",
    "goal": "Promote a local book fair.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief13": {
    "category": "Marketing",
    "goal": "Introduce a repair café.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief14": {
    "category": "Marketing",
    "goal": "Announce a seasonal menu.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief15": {
    "category": "Marketing",
    "goal": "Fill seats for a design talk.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief16": {
    "category": "Marketing",
    "goal": "Launch a used camera exchange.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief17": {
    "category": "Marketing",
    "goal": "Invite readers to a paid newsletter.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief18": {
    "category": "Marketing",
    "goal": "Promote a museum late opening.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief19": {
    "category": "Marketing",
    "goal": "Announce a refill station.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief20": {
    "category": "Marketing",
    "goal": "Introduce a reusable lunch kit.",
    "role": "campaign planner",
    "instructions": "Identify the reader, the single benefit to demonstrate, and the next action. Provide two headline options tied to that benefit.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief21": {
    "category": "Coding",
    "goal": "Parse a CSV with quoted fields.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief22": {
    "category": "Coding",
    "goal": "Build a keyboard-accessible accordion.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief23": {
    "category": "Coding",
    "goal": "Validate an event date range.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief24": {
    "category": "Coding",
    "goal": "Group expenses by calendar month.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief25": {
    "category": "Coding",
    "goal": "Implement an undo stack for notes.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief26": {
    "category": "Coding",
    "goal": "Convert a nested menu into breadcrumbs.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief27": {
    "category": "Coding",
    "goal": "Add pagination to a local list.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief28": {
    "category": "Coding",
    "goal": "Detect duplicate inventory codes.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief29": {
    "category": "Coding",
    "goal": "Sort tasks by due date.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief30": {
    "category": "Coding",
    "goal": "Format durations for a media player.",
    "role": "software developer",
    "instructions": "Provide a small working example, explain its inputs and outputs, and include a normal case and a failing case.",
    "format": "Code with explanations",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief31": {
    "category": "Business",
    "goal": "Plan a second bakery shift.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief32": {
    "category": "Business",
    "goal": "Compare packaging suppliers.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief33": {
    "category": "Business",
    "goal": "Prepare a seasonal staffing proposal.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief34": {
    "category": "Business",
    "goal": "Design a returns intake process.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief35": {
    "category": "Business",
    "goal": "Plan a studio relocation.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief36": {
    "category": "Business",
    "goal": "Evaluate a wholesale pilot.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief37": {
    "category": "Business",
    "goal": "Write a handover for a shop manager.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief38": {
    "category": "Business",
    "goal": "Define a repair service offering.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief39": {
    "category": "Business",
    "goal": "Plan a weekend pop-up budget.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief40": {
    "category": "Business",
    "goal": "Review delivery bottlenecks.",
    "role": "operations lead",
    "instructions": "Summarize the decision, list the people responsible, and specify evidence that would justify changing course.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief41": {
    "category": "Education",
    "goal": "Teach equivalent fractions with recipes.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief42": {
    "category": "Education",
    "goal": "Explain erosion using a stream table.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief43": {
    "category": "Education",
    "goal": "Teach dialogue punctuation.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief44": {
    "category": "Education",
    "goal": "Introduce rhythm with hand claps.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief45": {
    "category": "Education",
    "goal": "Explain scale on a city map.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief46": {
    "category": "Education",
    "goal": "Teach the difference between mean and median.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief47": {
    "category": "Education",
    "goal": "Introduce perspective drawing.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief48": {
    "category": "Education",
    "goal": "Model a simple electrical circuit.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief49": {
    "category": "Education",
    "goal": "Compare primary and secondary sources.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief50": {
    "category": "Education",
    "goal": "Teach revision through sentence combining.",
    "role": "teacher",
    "instructions": "Begin with a diagnostic question. Model one example, offer a practice task, and include an answer with reasoning.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief51": {
    "category": "Research",
    "goal": "Study library wayfinding.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief52": {
    "category": "Research",
    "goal": "Compare commuting diary methods.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief53": {
    "category": "Research",
    "goal": "Investigate abandoned checkout sessions.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief54": {
    "category": "Research",
    "goal": "Analyze feedback on a public park.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief55": {
    "category": "Research",
    "goal": "Study how beginners choose cameras.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief56": {
    "category": "Research",
    "goal": "Review evidence on spaced practice.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief57": {
    "category": "Research",
    "goal": "Compare caption preferences in videos.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief58": {
    "category": "Research",
    "goal": "Examine multilingual menu navigation.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief59": {
    "category": "Research",
    "goal": "Investigate barriers to equipment repair.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief60": {
    "category": "Research",
    "goal": "Study neighborhood access to fresh produce.",
    "role": "research coordinator",
    "instructions": "State the question, identify the evidence needed, and distinguish observed facts from hypotheses. List limitations.",
    "format": "Structured report",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief61": {
    "category": "Productivity",
    "goal": "Organize a community cleanup.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief62": {
    "category": "Productivity",
    "goal": "Prepare a podcast recording day.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief63": {
    "category": "Productivity",
    "goal": "Plan a home office move.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief64": {
    "category": "Productivity",
    "goal": "Coordinate a volunteer rota.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief65": {
    "category": "Productivity",
    "goal": "Build a thesis revision schedule.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief66": {
    "category": "Productivity",
    "goal": "Organize a digital photo archive.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief67": {
    "category": "Productivity",
    "goal": "Prepare a weekly meal workflow.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief68": {
    "category": "Productivity",
    "goal": "Plan a workshop materials pickup.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief69": {
    "category": "Productivity",
    "goal": "Coordinate a newsletter handoff.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief70": {
    "category": "Productivity",
    "goal": "Plan a gallery installation day.",
    "role": "project coordinator",
    "instructions": "Sequence tasks by dependency. Give each task an owner placeholder, a completion check, and an estimate labeled as an estimate.",
    "format": "Checklist",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief71": {
    "category": "Video",
    "goal": "Storyboard a bicycle repair tutorial.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief72": {
    "category": "Video",
    "goal": "Script a one-minute pottery portrait.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief73": {
    "category": "Video",
    "goal": "Open a documentary about night workers.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief74": {
    "category": "Video",
    "goal": "Plan a silent cooking reel.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief75": {
    "category": "Video",
    "goal": "Introduce a campus orientation film.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief76": {
    "category": "Video",
    "goal": "Script a short animation about tides.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief77": {
    "category": "Video",
    "goal": "Plan a backstage rehearsal montage.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief78": {
    "category": "Video",
    "goal": "Film a before-and-after room makeover.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief79": {
    "category": "Video",
    "goal": "Introduce an indie game trailer.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief80": {
    "category": "Video",
    "goal": "Storyboard a public transit explainer.",
    "role": "video producer",
    "instructions": "Write a timed sequence with a visual cue, spoken line or natural sound, and transition for each beat.",
    "format": "Script or dialogue",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief81": {
    "category": "AI agent",
    "goal": "Design a reading-list curator.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief82": {
    "category": "AI agent",
    "goal": "Design a meeting action extractor.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief83": {
    "category": "AI agent",
    "goal": "Design a recipe substitution helper.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief84": {
    "category": "AI agent",
    "goal": "Design a museum itinerary assistant.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief85": {
    "category": "AI agent",
    "goal": "Design a flashcard drafting assistant.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief86": {
    "category": "AI agent",
    "goal": "Design a product FAQ organizer.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief87": {
    "category": "AI agent",
    "goal": "Design a translation review assistant.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief88": {
    "category": "AI agent",
    "goal": "Design a volunteer matching assistant.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief89": {
    "category": "AI agent",
    "goal": "Design a note tagging assistant.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief90": {
    "category": "AI agent",
    "goal": "Design a local event digest editor.",
    "role": "workflow designer",
    "instructions": "Define allowed inputs, the steps the assistant can perform, and when to ask a human. Show a sample interaction with missing information.",
    "format": "Step-by-step guide",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief91": {
    "category": "General task",
    "goal": "Prepare a book club discussion.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief92": {
    "category": "General task",
    "goal": "Create a neighborhood welcome guide.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief93": {
    "category": "General task",
    "goal": "Draft a game night rule sheet.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief94": {
    "category": "General task",
    "goal": "Plan an accessible walking tour.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief95": {
    "category": "General task",
    "goal": "Design a family oral history interview.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief96": {
    "category": "General task",
    "goal": "Organize a plant swap.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief97": {
    "category": "General task",
    "goal": "Prepare a makerspace induction.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief98": {
    "category": "General task",
    "goal": "Plan a school science showcase.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief99": {
    "category": "General task",
    "goal": "Draft a shared kitchen agreement.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  },
  "brief100": {
    "category": "General task",
    "goal": "Create a beginner birdwatching activity.",
    "role": "facilitator",
    "instructions": "Give a workable first draft and a short list of decisions the organizer still needs to make. Adapt the scope to the audience and time available.",
    "format": "Bullet points",
    "context": "Audience: [who will use this]. Source material: [paste your notes].",
    "constraints": "Flag missing details and label assumptions."
  }
});

  const everydayTemplates = {
    "everydayBrief1": {
        "category": "Business",
        "goal": "Reply to a customer about a late order",
        "context": "Customer message: [paste]. Tracking status: [paste]. Options I can offer: [list].",
        "instructions": "Acknowledge the specific problem, explain the last confirmed status, then give one next step. Deliver a ready-to-send email under 120 words.",
        "constraints": "Use only confirmed dates. Offer compensation only if it appears in my options."
    },
    "everydayBrief2": {
        "category": "Productivity",
        "goal": "Turn meeting notes into action items",
        "context": "Meeting notes: [paste]. Intended recipients: [team].",
        "instructions": "Start with decisions, then create an action table with task, owner and deadline. End with open questions.",
        "constraints": "Mark missing owners or dates as unassigned. Separate suggestions from commitments."
    },
    "everydayBrief3": {
        "category": "Writing",
        "goal": "Tailor my résumé bullets to a job posting",
        "context": "Job posting: [paste]. Current bullets: [paste].",
        "instructions": "Pick the three most relevant experiences. Give a revised bullet for each and show which job requirement it demonstrates.",
        "constraints": "Keep every claim traceable to my original experience. Ask me for missing metrics."
    },
    "everydayBrief4": {
        "category": "Writing",
        "goal": "Follow up after a job interview",
        "context": "Role: [role]. Interviewer: [name]. One point we discussed: [detail]. Relevant experience: [example].",
        "instructions": "Draft a subject line and a short thank-you email. Connect the conversation detail to one specific way I could contribute.",
        "constraints": "Keep it under 100 words and avoid promising an outcome."
    },
    "everydayBrief5": {
        "category": "Marketing",
        "goal": "Write a marketplace listing for a used item",
        "context": "Item: [name]. Condition and flaws: [details]. Included accessories: [list]. Pickup or shipping: [terms].",
        "instructions": "Write a searchable title, a two-sentence summary, and a scannable condition and pickup section.",
        "constraints": "Disclose every listed flaw. Leave unknown dimensions or specs open."
    },
    "everydayBrief6": {
        "category": "Education",
        "goal": "Make a practice quiz from my class notes",
        "context": "Course: [course]. Notes: [paste]. Exam question style: [example].",
        "instructions": "Create six questions spanning recall, explanation and application. Put the answer key at the end with a one-sentence reason per answer.",
        "constraints": "Base answers on the notes. Flag unclear passages for review."
    },
    "everydayBrief7": {
        "category": "Business",
        "goal": "Write a freelance project proposal",
        "context": "Client request: [paste]. Deliverables: [list]. My quote: [amount]. Timing: [dates].",
        "instructions": "Draft a client-ready proposal with scope, milestones, revision terms and a clear acceptance step.",
        "constraints": "Flag missing terms for me to fill in. Use only the supplied quote."
    },
    "everydayBrief8": {
        "category": "Productivity",
        "goal": "Turn a messy task list into today's plan",
        "context": "Tasks: [paste]. Hours available: [number]. Fixed commitments: [times]. Deadlines: [list].",
        "instructions": "Choose priorities, fit them around fixed commitments, and show a short list of tasks to defer.",
        "constraints": "Label time estimates and leave space for breaks."
    },
    "everydayBrief9": {
        "category": "Video",
        "goal": "Script a 15-second vertical product demo",
        "context": "Product: [item]. Viewer problem: [problem]. Feature I can show: [feature]. Next step: [action].",
        "instructions": "Plan three timed shots: show the problem, demonstrate the feature, and show the result. Give one caption and one camera cue per shot.",
        "constraints": "Fit within 15 seconds. Use observable benefits."
    },
    "everydayBrief10": {
        "category": "Video",
        "goal": "Turn a product photo into a six-second video prompt",
        "context": "Starting image: [describe]. Detail to reveal: [detail]. Brand elements to preserve: [list].",
        "instructions": "Write one paste-ready video prompt specifying the first frame, one camera move, subject motion and the final frame.",
        "constraints": "Keep labels and product geometry consistent. Use one continuous shot."
    },
    "everydayBrief11": {
        "category": "Video",
        "goal": "Cut a long tutorial into three short clips",
        "context": "Transcript with timestamps: [paste]. Audience: [viewer]. Target clip length: [seconds].",
        "instructions": "Pick three self-contained moments. For each give source boundaries, an opening caption and a closing line drawn from the transcript.",
        "constraints": "Quote faithfully. Mark missing timestamps for the editor."
    },
    "everydayBrief12": {
        "category": "Video",
        "goal": "Plan a vertical walkthrough of a rental listing",
        "context": "Rooms in walking order: [list]. Features to show: [facts]. Duration: [seconds].",
        "instructions": "Make a timed shot list from entry to final room. Note camera position, movement and the feature visible in each shot.",
        "constraints": "Preserve the real floor plan and room proportions."
    }
};
  Object.assign(starters, everydayTemplates);

  const templatePictures = {
  "shot1": "previews/shot1-b34e6a09aa71.webp",
  "shot2": "previews/shot2-0ce319e2a458.webp",
  "shot3": "previews/shot3-7f9d0aba6842.webp",
  "shot4": "previews/shot4-032556408e9c.webp",
  "shot5": "previews/shot5-f49c10f89eaf.webp",
  "shot6": "previews/shot6-55c3ac5180d8.webp",
  "shot7": "previews/shot7-ee6383c6dcf2.webp",
  "shot9": "previews/shot9-3254914990cf.webp",
  "shot10": "previews/shot10-4010422327d3.webp",
  "shot11": "previews/shot11-5eedf2279051.webp",
  "shot12": "previews/shot12-886056a6a163.webp"
};

  Object.assign(templatePictures, {
  "brief1": "previews/portrait-ee6383c6dcf2.webp",
  "brief2": "previews/photo72-e9c8a0c5e550.webp",
  "brief3": "previews/photo98-987362505be1.webp",
  "brief4": "previews/photo21-638ac1e284d6.webp",
  "brief5": "previews/photo39-225e81936bcb.webp",
  "brief6": "previews/photo30-e81f9c6599b4.webp",
  "brief7": "previews/alpine-55c3ac5180d8.webp",
  "brief8": "previews/photo99-559bcd1d1a9c.webp",
  "brief9": "previews/photo9-fe9bcb507a27.webp",
  "brief10": "previews/photo44-a32f979575b2.webp",
  "brief11": "previews/photo32-4010422327d3.webp",
  "brief12": "previews/photo98-987362505be1.webp",
  "brief13": "previews/photo35-2f8e2dfcca62.webp",
  "brief14": "previews/cafe-0ce319e2a458.webp",
  "brief15": "previews/photo45-7f9d0aba6842.webp",
  "brief16": "previews/photo29-d1f0607fa3c6.webp",
  "brief17": "previews/photo21-638ac1e284d6.webp",
  "brief18": "previews/photo48-65f3493e7e25.webp",
  "brief19": "previews/photo23-bd1f7fd5389d.webp",
  "brief20": "previews/photo7-4907b4d1a876.webp",
  "brief21": "previews/photo26-f742b003724d.webp",
  "brief22": "previews/photo26-f742b003724d.webp",
  "brief23": "previews/photo30-e81f9c6599b4.webp",
  "brief24": "previews/photo75-276ff478ff2d.webp",
  "brief25": "previews/photo21-638ac1e284d6.webp",
  "brief26": "previews/photo44-a32f979575b2.webp",
  "brief27": "previews/photo98-987362505be1.webp",
  "brief28": "previews/everydayPhoto1-98a5faa5e6f4.webp",
  "brief29": "previews/photo27-b34e6a09aa71.webp",
  "brief30": "previews/headphones-007b3494348e.webp",
  "brief31": "previews/photo18-f49c10f89eaf.webp",
  "brief32": "previews/everydayPhoto1-98a5faa5e6f4.webp",
  "brief33": "previews/photo20-bb13f9ef4355.webp",
  "brief34": "previews/photo24-032556408e9c.webp",
  "brief35": "previews/photo45-7f9d0aba6842.webp",
  "brief36": "previews/photo91-61ed65fc7547.webp",
  "brief37": "previews/photo15-540d0d7b56e6.webp",
  "brief38": "previews/photo35-2f8e2dfcca62.webp",
  "brief39": "previews/photo95-7aa1c5632f74.webp",
  "brief40": "previews/photo17-d378d0fc6ccf.webp",
  "brief41": "previews/photo2-e0b1ae4e69df.webp",
  "brief42": "previews/photo52-764396330da9.webp",
  "brief43": "previews/photo21-638ac1e284d6.webp",
  "brief44": "previews/photo39-225e81936bcb.webp",
  "brief45": "previews/photo34-3615b63b3a28.webp",
  "brief46": "previews/photo30-e81f9c6599b4.webp",
  "brief47": "previews/photo41-9e7085acbc57.webp",
  "brief48": "previews/photo22-886056a6a163.webp",
  "brief49": "previews/photo98-987362505be1.webp",
  "brief50": "previews/photo36-ce6663ce3606.webp",
  "brief51": "previews/photo44-a32f979575b2.webp",
  "brief52": "previews/tram-5eedf2279051.webp",
  "brief53": "previews/everydayPhoto1-98a5faa5e6f4.webp",
  "brief54": "previews/photo47-5a1fd28718c7.webp",
  "brief55": "previews/photo29-d1f0607fa3c6.webp",
  "brief56": "previews/photo30-e81f9c6599b4.webp",
  "brief57": "previews/headphones-007b3494348e.webp",
  "brief58": "previews/photo10-e28de37a2c3e.webp",
  "brief59": "previews/photo35-2f8e2dfcca62.webp",
  "brief60": "previews/photo91-61ed65fc7547.webp",
  "brief61": "previews/photo55-4b0a1e761d6d.webp",
  "brief62": "previews/headphones-007b3494348e.webp",
  "brief63": "previews/photo22-886056a6a163.webp",
  "brief64": "previews/photo95-7aa1c5632f74.webp",
  "brief65": "previews/photo44-a32f979575b2.webp",
  "brief66": "previews/photo29-d1f0607fa3c6.webp",
  "brief67": "previews/photo8-a6fc09826ad9.webp",
  "brief68": "previews/photo32-4010422327d3.webp",
  "brief69": "previews/photo21-638ac1e284d6.webp",
  "brief70": "previews/photo71-c64118971384.webp",
  "brief71": "previews/photo35-2f8e2dfcca62.webp",
  "brief72": "previews/photo32-4010422327d3.webp",
  "brief73": "previews/photo18-f49c10f89eaf.webp",
  "brief74": "previews/photo2-e0b1ae4e69df.webp",
  "brief75": "previews/photo46-b6df8df3ea84.webp",
  "brief76": "previews/photo56-a35a2186e7a4.webp",
  "brief77": "previews/photo64-21240eedcc1d.webp",
  "brief78": "previews/courtyard-1701c6e3c76f.webp",
  "brief79": "previews/fantasy-26ca3802db27.webp",
  "brief80": "previews/tram-5eedf2279051.webp",
  "brief81": "previews/photo44-a32f979575b2.webp",
  "brief82": "previews/photo30-e81f9c6599b4.webp",
  "brief83": "previews/photo8-a6fc09826ad9.webp",
  "brief84": "previews/photo48-65f3493e7e25.webp",
  "brief85": "previews/photo36-ce6663ce3606.webp",
  "brief86": "previews/headphones-007b3494348e.webp",
  "brief87": "previews/photo21-638ac1e284d6.webp",
  "brief88": "previews/photo95-7aa1c5632f74.webp",
  "brief89": "previews/photo98-987362505be1.webp",
  "brief90": "previews/photo99-559bcd1d1a9c.webp",
  "brief91": "previews/photo98-987362505be1.webp",
  "brief92": "previews/photo95-7aa1c5632f74.webp",
  "brief93": "previews/photo30-e81f9c6599b4.webp",
  "brief94": "previews/photo19-efb49f7dfbfe.webp",
  "brief95": "previews/portrait-ee6383c6dcf2.webp",
  "brief96": "previews/photo12-3254914990cf.webp",
  "brief97": "previews/photo31-9bcd895f51f5.webp",
  "brief98": "previews/photo45-7f9d0aba6842.webp",
  "brief99": "previews/photo2-e0b1ae4e69df.webp",
  "brief100": "previews/photo84-1d3aeeb208ec.webp",
  "clientHandoff": "previews/photo21-638ac1e284d6.webp",
  "releaseNote": "previews/photo26-f742b003724d.webp",
  "researchDigest": "previews/photo30-e81f9c6599b4.webp",
  "workSample": "previews/photo32-4010422327d3.webp",
  "practiceSet": "previews/photo44-a32f979575b2.webp",
  "bugReport": "previews/photo26-f742b003724d.webp",
  "automotive": "previews/automotive-351452ef500c.webp",
  "portrait": "previews/portrait-ee6383c6dcf2.webp",
  "alpine": "previews/alpine-55c3ac5180d8.webp",
  "shot8": "previews/photo26-f742b003724d.webp",
  "everydayBrief1": "previews/everydayPhoto1-98a5faa5e6f4.webp",
  "everydayBrief2": "previews/photo30-e81f9c6599b4.webp",
  "everydayBrief3": "previews/photo21-638ac1e284d6.webp",
  "everydayBrief4": "previews/portrait-ee6383c6dcf2.webp",
  "everydayBrief5": "previews/everydayPhoto3-a56c75d955b4.webp",
  "everydayBrief6": "previews/photo44-a32f979575b2.webp",
  "everydayBrief7": "previews/photo45-7f9d0aba6842.webp",
  "everydayBrief8": "previews/photo27-b34e6a09aa71.webp",
  "everydayBrief9": "previews/headphones-007b3494348e.webp",
  "everydayBrief10": "previews/photo29-d1f0607fa3c6.webp",
  "everydayBrief11": "previews/photo13-acfe8f889278.webp",
  "everydayBrief12": "previews/courtyard-1701c6e3c76f.webp"
});

  const shotTemplates={
  "shot1": {
    "category": "Motion shot",
    "goal": "A brushed-steel watch on slate",
    "duration": "6",
    "aspect": "9:16 vertical",
    "context": "Dial in shadow with a thin glint at the edge.",
    "instructions": "A band of light sweeps across the hands.",
    "role": "Slow push toward the face.",
    "extra": "Hold on the engraving.",
    "constraints": "Keep lettering and dial markings stable."
  },
  "shot2": {
    "category": "Motion shot",
    "goal": "An espresso pouring into a white cup",
    "duration": "8",
    "aspect": "9:16 vertical",
    "context": "Empty cup beneath the portafilter.",
    "instructions": "Two streams merge and crema spreads to the rim.",
    "role": "Locked close-up at cup height.",
    "extra": "The final drop ripples across the crema.",
    "constraints": "Maintain a single cup and consistent liquid level."
  },
  "shot3": {
    "category": "Motion shot",
    "goal": "A compact apartment opening onto a garden",
    "duration": "12",
    "aspect": "16:9 landscape",
    "context": "Start just inside the front door.",
    "instructions": "Move through the sitting room toward the open terrace.",
    "role": "Smooth eye-level forward tracking shot.",
    "extra": "Settle on the view through the doorway.",
    "constraints": "Preserve room dimensions and doorway positions."
  },
  "shot4": {
    "category": "Motion shot",
    "goal": "A white running shoe on a turntable",
    "duration": "6",
    "aspect": "1:1 square",
    "context": "Tight view of the toe stitching.",
    "instructions": "The platform rotates a quarter turn.",
    "role": "Hold a fixed low angle.",
    "extra": "Finish with the heel seam in focus.",
    "constraints": "Keep laces and branding consistent."
  },
  "shot5": {
    "category": "Motion shot",
    "goal": "A baker glazing a warm cinnamon roll",
    "duration": "8",
    "aspect": "4:5 portrait",
    "context": "Frame the plain roll on parchment.",
    "instructions": "A spoon lays one ribbon of glaze across the spiral.",
    "role": "Track the spoon from above.",
    "extra": "Hold as the glaze settles.",
    "constraints": "Keep the pastry shape intact."
  },
  "shot6": {
    "category": "Motion shot",
    "goal": "A glacial lake beneath a granite ridge",
    "duration": "6",
    "aspect": "16:9 landscape",
    "context": "Match the supplied landscape reference.",
    "instructions": "A breeze ripples the lake from left to right.",
    "role": "Gentle forward drift over the near shore.",
    "extra": "Finish with the ridge reflected in the water.",
    "constraints": "Keep the shoreline and mountains fixed."
  },
  "shot7": {
    "category": "Motion shot",
    "goal": "A musician seated by a window",
    "duration": "8",
    "aspect": "4:5 portrait",
    "context": "Side profile, eyes on the instrument.",
    "instructions": "The musician looks up toward the window.",
    "role": "Slow arc from profile to three-quarter view.",
    "extra": "Hold on the expression.",
    "constraints": "Preserve identity, clothing and instrument."
  },
  "shot8": {
    "category": "Motion shot",
    "goal": "A calendar interface with an unscheduled task",
    "duration": "10",
    "aspect": "16:9 landscape",
    "context": "Show the task list and the week in one frame.",
    "instructions": "A pointer drags one task into Wednesday morning.",
    "role": "Static screen capture.",
    "extra": "Hold on the scheduled event.",
    "constraints": "Keep interface labels readable and stable."
  },
  "shot9": {
    "category": "Motion shot",
    "goal": "A caf\u00e9 opening at dawn",
    "duration": "10",
    "aspect": "9:16 vertical",
    "context": "Begin outside the closed entrance.",
    "instructions": "A barista opens the door and switches on the lights.",
    "role": "Slow approach from the pavement.",
    "extra": "Settle on the lit counter.",
    "constraints": "Keep the signage and layout consistent."
  },
  "shot10": {
    "category": "Motion shot",
    "goal": "A potter shaping a small bowl",
    "duration": "8",
    "aspect": "1:1 square",
    "context": "Hands rest against a centered cylinder of clay.",
    "instructions": "The clay spins as the rim opens outward.",
    "role": "Steady three-quarter close-up.",
    "extra": "End on the finished rim.",
    "constraints": "Keep both hands and wheel continuous."
  },
  "shot11": {
    "category": "Motion shot",
    "goal": "A tram arriving on a rainy evening",
    "duration": "10",
    "aspect": "16:9 landscape",
    "context": "Wet tracks lead toward the distant tram.",
    "instructions": "The tram approaches and stops by the shelter.",
    "role": "Locked wide shot from the sidewalk.",
    "extra": "Doors open beside the waiting passengers.",
    "constraints": "Keep the track alignment and screen direction."
  },
  "shot12": {
    "category": "Motion shot",
    "goal": "A desk lamp casting a moving shadow",
    "duration": "6",
    "aspect": "9:16 vertical",
    "context": "A pencil shadow points to the lower left.",
    "instructions": "The lamp rocks gently out and back.",
    "role": "Fixed overhead shot.",
    "extra": "Land exactly on the opening composition.",
    "constraints": "Match lighting and shadow position at the loop point."
  }
};
  const featuredText = {
  "clientHandoff": {
    "displayTitle": "Client handoff email",
    "category": "Business",
    "goal": "Hand over a finished project to my client in one email.",
    "context": "Client: [name]. Delivered files: [links]. Approval owner: [name]. Support window: [dates].",
    "instructions": "Open with what is ready. List each deliverable beside its link, then give the client one acceptance step and its deadline.",
    "constraints": "Use only the supplied links. Keep the body under 180 words."
  },
  "releaseNote": {
    "displayTitle": "Customer release note",
    "category": "Writing",
    "goal": "Turn a shipped change into a customer-facing release note.",
    "context": "Feature: [change]. Previous workflow: [before]. New workflow: [after]. Available to: [users].",
    "instructions": "Write a short headline, one before-and-after example and two steps for trying the change.",
    "constraints": "Use the exact interface labels supplied. Flag any missing availability detail."
  },
  "researchDigest": {
    "displayTitle": "Interview evidence digest",
    "category": "Productivity",
    "goal": "Turn interview notes into a product decision brief.",
    "context": "Decision: [question]. Participants: [aliases]. Notes with speaker labels: [paste].",
    "instructions": "Group observations by theme. For each, give a supporting quote, its speaker and one implication for the decision. End with one open question.",
    "constraints": "Keep quotations verbatim. Distinguish one-person observations from repeated patterns."
  },
  "workSample": {
    "displayTitle": "Interview work sample",
    "category": "Business",
    "goal": "Design a short work sample for the role I am hiring for.",
    "context": "Role: [title]. Actual task: [example]. Time available: [minutes]. Skills to assess: [list].",
    "instructions": "Write the candidate brief, the materials to provide and a scoring guide with observable signs for each skill.",
    "constraints": "Use a fictional scenario and keep the assignment achievable within the time budget."
  },
  "practiceSet": {
    "displayTitle": "Worked-example practice set",
    "category": "Education",
    "goal": "Create practice questions that reveal which step a learner misunderstands.",
    "context": "Topic: [skill]. Level: [level]. Worked example: [paste]. Common misconception: [describe].",
    "instructions": "Show one solved example, one partially completed problem and one independent problem. Provide an answer key explaining the critical step.",
    "constraints": "Use only prerequisites listed in the example. Keep the answers separate from the questions."
  },
  "bugReport": {
    "displayTitle": "Developer bug report",
    "category": "Coding",
    "goal": "Turn a rough issue description into a reproducible bug report.",
    "context": "Environment: [device and browser]. Steps tried: [list]. Expected: [result]. Observed: [result].",
    "instructions": "Write a searchable issue title, numbered reproduction steps, expected and actual behavior, and a short list of missing evidence.",
    "constraints": "Do not guess the cause. Keep user identifiers and access tokens out of the report."
  }
};
  const featuredVideo = {
  "soleDemo": {
    "displayTitle": "Shoe flex demonstration",
    "category": "Motion shot",
    "duration": "7",
    "aspect": "9:16 vertical",
    "goal": "A side-on product demo of [running shoe] on a bench",
    "context": "Start with the heel planted and the toe pointing to the right.",
    "instructions": "A hand slowly bends the forefoot upward, pauses at the flex point and releases it.",
    "role": "Locked side view with the outsole fully inside the frame.",
    "extra": "Hold on the shoe resting flat again.",
    "constraints": "Keep the tread pattern and stitching stable. Show the actual range of flex."
  },
  "ceramicLoop": {
    "displayTitle": "Pottery process loop",
    "category": "Motion shot",
    "duration": "6",
    "aspect": "1:1 square",
    "goal": "A finished [ceramic bowl] turning on the studio wheel",
    "context": "Start with a distinctive glaze mark facing the lens.",
    "instructions": "The wheel completes one steady revolution while the finished bowl stays centered.",
    "role": "Locked camera level with the rim.",
    "extra": "End with the same glaze mark facing the lens.",
    "constraints": "Match the starting speed, lighting and crop across the loop."
  },
  "doorTour": {
    "displayTitle": "Rental doorway reveal",
    "category": "Motion shot",
    "duration": "8",
    "aspect": "9:16 vertical",
    "goal": "A doorway revealing the main room of [rental property]",
    "context": "Start just outside the open door with a narrow view inside.",
    "instructions": "The camera crosses the threshold and settles where the window and seating area can both be seen.",
    "role": "Walk forward at eye level, then ease to a stop.",
    "extra": "Hold the wide view for the final two seconds.",
    "constraints": "Preserve the room layout, window position and actual furnishings."
  },
  "watchDemo": {
    "displayTitle": "Watch clasp demonstration",
    "category": "Motion shot",
    "duration": "9",
    "aspect": "4:5 portrait",
    "goal": "A tabletop demonstration of the clasp on [watch model]",
    "context": "Start on the open clasp with the dial partly visible.",
    "instructions": "Two fingers fold the clasp shut, hold briefly, then release it.",
    "role": "Locked three-quarter close-up with focus on the hinge.",
    "extra": "Hold on the closed clasp beside the dial.",
    "constraints": "Keep the band links, finish and hand positions consistent."
  },
  "venueBroll": {
    "displayTitle": "Venue opening shot",
    "category": "Motion shot",
    "duration": "8",
    "aspect": "16:9 landscape",
    "goal": "An opening shot for a profile of [neighborhood café]",
    "context": "Start outside the window as warm interior light comes on.",
    "instructions": "A staff member sets a cup on the counter and opens the door.",
    "role": "Slow lateral slide along the window, ending at the door.",
    "extra": "Frame the entrance with the lit counter visible beyond it.",
    "constraints": "Preserve signage and keep the same morning light throughout."
  },
  "musicTeaser": {
    "displayTitle": "Acoustic session teaser",
    "category": "Motion shot",
    "duration": "10",
    "aspect": "9:16 vertical",
    "goal": "A seated [musician] beginning an acoustic session",
    "context": "Start with the instrument resting still and hands poised.",
    "instructions": "The player takes a breath and begins a short phrase.",
    "role": "Ease from a medium view toward the playing hand.",
    "extra": "Hold on the final movement of the fingers.",
    "constraints": "Keep the instrument, handedness and window light fixed."
  }
};
  const featured = videoMode ? featuredVideo : featuredText;
  const studioTemplates = {...featured, ...Object.fromEntries(Object.entries(starters).filter(([,item]) =>
    videoMode ? item.category === "Video" : item.category !== "Video"))};
  if (videoMode) {
    Object.assign(studioTemplates, shotTemplates);
    for (const [key, artwork] of Object.entries({
  "soleDemo": "shot4",
  "ceramicLoop": "shot10",
  "doorTour": "shot3",
  "watchDemo": "shot1",
  "venueBroll": "shot9",
  "musicTeaser": "shot7"
})) templatePictures[key] = templatePictures[artwork];
  }

  return {records:studioTemplates, pictures:templatePictures, featured, everyday:everydayTemplates};
}

const collections = {
  creative: photoCollection(),
  general: writingCollection(false),
  video: writingCollection(true)
};

module.exports={collections,studioInfo};
