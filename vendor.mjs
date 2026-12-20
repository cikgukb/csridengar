import { mkdirSync, copyFileSync } from "node:fs";
const dir = "public/assets/vendor/";
mkdirSync(dir, { recursive: true });
for (const [source, file] of Object.entries({
  "quill/dist/quill.js": "quill.js",
  "quill/dist/quill.snow.css": "quill.css",
  "fflate/umd/index.js": "fflate.js",
  "quill/LICENSE": "quill-license.txt",
  "fflate/LICENSE": "fflate-license.txt",
}))
  copyFileSync("node_modules/" + source, dir + file);
