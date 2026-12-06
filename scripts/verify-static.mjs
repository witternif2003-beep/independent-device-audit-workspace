import { access } from "node:fs/promises";

const requiredFiles = [
  "public/index.html",
  "public/app.js",
  "public/styles.css",
  "public/schema.json",
  "public/standards-profile.schema.json"
];

await Promise.all(requiredFiles.map((file) => access(new URL(`../${file}`, import.meta.url))));
console.log("Read-only preview assets verified.");
