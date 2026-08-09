import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const sourceManifestPath = path.join(root, "data", "source-manifest.json");
const libraryPath = path.join(root, "library.json");
const reportPath = path.join(root, "outputs", "open-sources-report.json");

async function main() {
  const manifest = JSON.parse(stripBom(await fs.readFile(sourceManifestPath, "utf8")));
  const library = JSON.parse(stripBom(await fs.readFile(libraryPath, "utf8")));
  const checkedAt = new Date().toISOString();

  const results = [];
  for (const source of manifest.sources ?? []) {
    try {
      const response = await fetch(source.url, { method: "HEAD", redirect: "follow" });
      results.push({
        id: source.id,
        label: source.label,
        url: source.url,
        ok: response.ok,
        status: response.status,
        checkedAt
      });
    } catch (error) {
      results.push({
        id: source.id,
        label: source.label,
        url: source.url,
        ok: false,
        status: null,
        checkedAt,
        error: error.message
      });
    }
  }

  const payload = {
    checkedAt,
    sources: results,
    libraryItems: library.items?.length ?? 0
  };

  await fs.mkdir(path.dirname(reportPath), { recursive: true });
  await fs.writeFile(reportPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Relatorio salvo em ${reportPath}`);
}

function stripBom(value) {
  return value.replace(/^\uFEFF/, "");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
