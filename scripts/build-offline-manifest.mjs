import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(async (entry) =>
        entry.isDirectory()
          ? files(path.join(directory, entry.name))
          : [path.join(directory, entry.name)],
      ),
    )
  ).flat();
}
const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
const staticFiles = (await files(".next/static")).filter(
  (file) => !file.endsWith(".map"),
);
const publicFiles = (await files("public")).filter((file) =>
  /\.(svg|png|webp|jpe?g|ico|woff2?)$/.test(file),
);
const routes = [
  "/",
  "/streams",
  "/streams/electronics-engineering",
  "/streams/electrical-engineering",
  "/resources",
  "/pyqs",
  "/practice",
  "/flashcards",
  "/pinboard",
  "/progress",
  "/tools",
  "/tools/focus",
  "/tools/grades",
  "/tools/cgpa",
  "/tools/quiz-evaluator",
  "/tools/calculators",
  "/search",
];
const prerender = JSON.parse(
  await readFile(".next/prerender-manifest.json", "utf8"),
);
for (const route of Object.keys(prerender.routes))
  if (route.startsWith("/streams/") && !route.includes("[")) routes.push(route);
const assets = [
  ...staticFiles.map((file) => file.replace(".next/", "/_next/")),
  ...publicFiles.map((file) => file.replace("public/", "/")),
];
const assetBytes = (
  await Promise.all([...staticFiles, ...publicFiles].map((file) => stat(file)))
).reduce((total, item) => total + item.size, 0);
await writeFile(
  "public/offline-manifest.json",
  JSON.stringify({ buildId, assetBytes, assets, routes: [...new Set(routes)] }),
);
console.log(
  `Offline manifest: ${assets.length} assets, ${new Set(routes).size} routes, ${(assetBytes / 1024 / 1024).toFixed(1)} MB before compression.`,
);
