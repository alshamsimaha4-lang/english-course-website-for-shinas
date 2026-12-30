// Builds the classroom copy: one file, no login, works without internet.
//   npm run offline
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import "./page.js";

const here = import.meta.dirname;
const swap = {
  "server-only": "empty.ts", "next/link": "next.tsx", "next/navigation": "next.tsx", "next/image": "image.tsx",
  "@/app/actions": "empty.ts", "@/app/student/tutor/actions": "actions.ts", "./supabase": "empty.ts",
};
const plugin = {
  name: "offline",
  setup(b) {
    b.onResolve({ filter: /.*/ }, ({ path: p }) => (Object.hasOwn(swap, p) ? { path: path.join(here, swap[p]) } : undefined));
  },
};
const { outputFiles } = await build({
  entryPoints: [path.join(here, "app.tsx"), path.join(here, "offline.css")],
  bundle: true, minify: true, write: false, outdir: here, target: ["es2020", "safari15"], jsx: "automatic", charset: "utf8",
  tsconfig: path.join(here, "../tsconfig.json"), define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".jpg": "dataurl", ".woff2": "dataurl" }, plugins: [plugin], logLevel: "warning",
});
const text = (end) => outputFiles.find((f) => f.path.endsWith(end)).text;
const safe = (js) => js.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
const course = JSON.stringify(JSON.parse(readFileSync(path.join(here, "course.json"), "utf8")));
const parts = { css: text("offline.css"), page: safe(readFileSync(path.join(here, "page.js"), "utf8")), app: safe(text("app.js")), course };
for (const [file, teacher] of [["index.html", false], ["teacher.html", true]]) {
  writeFileSync(path.join(here, "../docs", file), globalThis.levelOnePage({ ...parts, teacher }));
  console.log(`docs/${file}`);
}
