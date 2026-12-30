import "server-only";
import { inflateRawSync } from "node:zlib";

const MAX_XML = 5_000_000;

/**
 * Reads only the text of a Word file. The size limit on unpacking stops a small file
 * that opens into a huge one. Returns null if this is not a readable .docx.
 */
export function docxText(file: Buffer): string | null {
  try {
    const end = file.lastIndexOf("PK\x05\x06", undefined, "latin1");
    if (end < 0) return null;
    let at = file.readUInt32LE(end + 16);
    for (let n = file.readUInt16LE(end + 10); n > 0; n--) {
      if (file.readUInt32LE(at) !== 0x02014b50) return null;
      const nameLength = file.readUInt16LE(at + 28);
      if (file.toString("utf8", at + 46, at + 46 + nameLength) === "word/document.xml") {
        const method = file.readUInt16LE(at + 10);
        const size = file.readUInt32LE(at + 20);
        const local = file.readUInt32LE(at + 42);
        const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
        const data = file.subarray(start, start + size);
        if (method !== 0 && method !== 8) return null;
        return xmlText((method === 8 ? inflateRawSync(data, { maxOutputLength: MAX_XML }) : data).toString("utf8"));
      }
      at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
    }
  } catch {
    // Damaged file, or too large when unpacked.
  }
  return null;
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function xmlText(xml: string) {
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
