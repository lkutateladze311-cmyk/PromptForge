export function clean(text) {
  return text
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .split("\n")
            .map((l) =>
              l
                .trimEnd()
                .replace(/ +([,!?])/g, "$1")
                .replace(
                  /\b(teh|recieve|seperate|wich|adress|occured)\b/g,
                  (s) =>
                    ({
                      teh: "the",
                      recieve: "receive",
                      seperate: "separate",
                      wich: "which",
                      adress: "address",
                      occured: "occurred",
                    })[s],
                )
                .replace(/\b(the|to|is|and|a|an)(?: +\1\b)+/gi, "$1"),
            )
            .join("\n")
            .replace(/\n{3,}/g, "\n\n"),
    )
    .join("")
    .trim();
}
