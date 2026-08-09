import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const sourcePath = path.join(root, "data", "questions.generated.json");
const outputPath = path.join(root, "db", "seed.sql");

const roleSlug = (value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (value) => String(value ?? "").replace(/'/g, "''");

async function main() {
  const raw = await fs.readFile(sourcePath, "utf8");
  const dataset = JSON.parse(raw);
  const roleMap = new Map();
  const lines = [];

  lines.push("BEGIN TRANSACTION;");
  lines.push("DELETE FROM question_options;");
  lines.push("DELETE FROM question_roles;");
  lines.push("DELETE FROM questions;");
  lines.push("DELETE FROM exam_roles;");
  lines.push("DELETE FROM roles;");
  lines.push("DELETE FROM exams;");

  for (const exam of dataset.exams) {
    lines.push(`INSERT INTO exams (id, title, board, organization, year) VALUES ('${esc(exam.id)}', '${esc(exam.title)}', '${esc(exam.board)}', '${esc(exam.organization)}', ${Number(exam.year)});`);
    for (const roleName of exam.targetRoles ?? []) {
      const roleId = roleSlug(roleName);
      roleMap.set(roleId, roleName);
      lines.push(`INSERT OR IGNORE INTO roles (id, name) VALUES ('${esc(roleId)}', '${esc(roleName)}');`);
      lines.push(`INSERT OR IGNORE INTO exam_roles (exam_id, role_id) VALUES ('${esc(exam.id)}', '${esc(roleId)}');`);
    }
  }

  for (const question of dataset.questions) {
    lines.push(
      `INSERT INTO questions (id, exam_id, board, organization, year, subject, topic, subtopic, difficulty, statement, answer, commentary) VALUES ('${esc(question.id)}', '${esc(question.examId)}', '${esc(question.board)}', '${esc(question.organization)}', ${Number(question.year)}, '${esc(question.subject)}', '${esc(question.topic)}', '${esc(question.subtopic ?? "")}', '${esc(question.difficulty ?? "")}', '${esc(question.statement)}', '${esc(question.answer)}', '${esc(question.commentary ?? "")}');`
    );

    for (const roleName of question.targetRoles ?? []) {
      const roleId = roleSlug(roleName);
      roleMap.set(roleId, roleName);
      lines.push(`INSERT OR IGNORE INTO roles (id, name) VALUES ('${esc(roleId)}', '${esc(roleName)}');`);
      lines.push(`INSERT OR IGNORE INTO question_roles (question_id, role_id) VALUES ('${esc(question.id)}', '${esc(roleId)}');`);
    }

    for (const option of question.options ?? []) {
      lines.push(`INSERT INTO question_options (question_id, option_id, text) VALUES ('${esc(question.id)}', '${esc(option.id)}', '${esc(option.text)}');`);
    }
  }

  lines.push("COMMIT;");
  await fs.writeFile(outputPath, `${lines.join("\n")}\n`, "utf8");
  console.log(`Seed SQL gerado em ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
