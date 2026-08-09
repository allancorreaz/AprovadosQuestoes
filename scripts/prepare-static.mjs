import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
const filesToCopy = ["index.html", "styles.css", "app.js"];

async function main() {
  await fs.rm(dist, { recursive: true, force: true });
  await fs.mkdir(dist, { recursive: true });

  for (const relativeFile of filesToCopy) {
    const source = path.join(root, relativeFile);
    const target = path.join(dist, relativeFile);
    await fs.copyFile(source, target);
  }

  await fs.writeFile(path.join(dist, "_headers"), '/*\n  X-Frame-Options: SAMEORIGIN\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n', 'utf8');
  await fs.writeFile(path.join(dist, "_redirects"), '/ /index.html 200\n', 'utf8');
  console.log(`Build estatico pronto em ${dist}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
