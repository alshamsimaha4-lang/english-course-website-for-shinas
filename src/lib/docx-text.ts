const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** The text inside word/document.xml. */
export function xmlText(xml: string) {
  let text = "";
  let skip = 0; // Word stores text boxes twice; the second copy is inside mc:Fallback.
  for (const [, tag, close, inner] of xml.matchAll(/<((\/)?[^>]*)>([^<]*)/g)) {
    const name = tag.match(/^\/?([\w:]+)/)?.[1];
    if (name === "mc:Fallback" && !tag.endsWith("/")) skip += close ? -1 : 1;
    if (skip) continue;
    if (name === "w:t" && !close) text += inner;
    else if (name === "w:br" || (name === "w:p" && close)) text += "\n";
    else if (name === "w:tab") text += " ";
  }
  return text
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
      name ? entities[name] ?? all : String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10)))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
