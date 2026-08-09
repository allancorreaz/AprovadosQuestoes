import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const seedPath = path.join(root, "data", "questions.seed.json");
const importsPath = path.join(root, "data", "imports");
const outputPath = path.join(root, "data", "questions.generated.json");
const manifestPath = path.join(root, "data", "source-manifest.json");

async function main() {
  const payload = {
    generatedAt: new Date().toISOString().slice(0, 10),
    exams: [],
    questions: [],
    sources: []
  };

  const seed = await readJson(seedPath);
  if (seed) {
    payload.exams.push(...(seed.exams || []));
    payload.questions.push(...(seed.questions || []));
  }

  const files = await safeReadDir(importsPath);
  for (const file of files.filter((entry) => entry.endsWith('.json'))) {
    const parsed = await readJson(path.join(importsPath, file));
    if (!parsed) continue;
    if (Array.isArray(parsed.exams)) payload.exams.push(...parsed.exams);
    if (Array.isArray(parsed.questions)) payload.questions.push(...parsed.questions);
    if (Array.isArray(parsed.sources)) payload.sources.push(...parsed.sources);
  }

  const manifest = await readJson(manifestPath);
  if (manifest?.sources) {
    payload.sources.push(...manifest.sources);
  }

  payload.exams = uniqueBy(payload.exams, (exam) => exam.id);
  payload.questions = uniqueBy(payload.questions, (question) => question.id);
  payload.sources = uniqueBy(payload.sources, (source) => source.id || source.path || JSON.stringify(source));

  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2));
  console.log(`Arquivo gerado em ${outputPath}`);
  console.log(`questions=${payload.questions.length}`);
  console.log(`sources=${payload.sources.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

async function safeReadDir(target) {
  try {
    return await fs.readdir(target);
  } catch {
    return [];
  }
}

async function readJson(target) {
  try {
    return JSON.parse(await fs.readFile(target, 'utf8'));
  } catch {
    return null;
  }
}

function uniqueBy(items, keyFn) {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
