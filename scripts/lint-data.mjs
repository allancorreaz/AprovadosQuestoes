import fs from "node:fs/promises";
import path from "node:path";

const datasetPath = path.join(process.cwd(), "data", "questions.seed.json");

const requiredQuestionFields = [
  "id",
  "examId",
  "board",
  "organization",
  "year",
  "targetRoles",
  "subject",
  "topic",
  "statement",
  "options",
  "answer",
  "commentary"
];

async function main() {
  const raw = await fs.readFile(datasetPath, "utf8");
  const parsed = JSON.parse(raw);
  const examIds = new Set(parsed.exams.map((exam) => exam.id));

  for (const question of parsed.questions) {
    for (const field of requiredQuestionFields) {
      if (!(field in question)) {
        throw new Error(`Questao ${question.id ?? "<sem id>"} sem o campo ${field}`);
      }
    }

    if (!examIds.has(question.examId)) {
      throw new Error(`Questao ${question.id} referencia exame inexistente: ${question.examId}`);
    }

    if (!Array.isArray(question.options) || question.options.length < 2) {
      throw new Error(`Questao ${question.id} precisa ter pelo menos duas alternativas`);
    }

    if (!question.options.some((option) => option.id === question.answer)) {
      throw new Error(`Questao ${question.id} tem gabarito sem alternativa correspondente`);
    }
  }

  console.log("Base validada com sucesso.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
