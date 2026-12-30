// Apply the palette before React starts. Older releases used a two-theme
// switch. Start with the original Week 14 palette on first use of this one.
(() => {
  const palettes = [
    { id: "classic", label: "Classic", color: "#101011" },
    { id: "midnight", label: "Midnight", color: "#131419" },
    { id: "graphite", label: "Graphite", color: "#202021" },
  ];
  const key = "pf.studioTheme";
  function apply(id, persist = true) {
    const theme = palettes.find((item) => item.id === id) || palettes[0];
    document.documentElement.dataset.theme = theme.id;
    document.querySelector("meta[name=theme-color]").content = theme.color;
    document.querySelector("link[rel=icon]").href =
      theme.id === "classic" ? "/mark.svg" : "/mark-violet.svg";
    if (persist) {
      try {
        localStorage.setItem(key, theme.id);
      } catch {
        // This tab can still change themes without storage.
      }
    }
  }
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {
    // The HTML already uses Classic.
  }
  apply(saved, false);
  window.promptForgeTheme = { palettes, apply };
})();
