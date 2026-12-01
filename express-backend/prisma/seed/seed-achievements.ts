import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { prisma } from "../../src/prisma.js";

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } 
      else {
        quoted = !quoted;
      }
    } 
    else if (char === "," && !quoted) {
      values.push(value);
      value = "";
    } 
    else {
      value += char;
    }
  }
  values.push(value);
  return values;
}

async function main() {
  // AI attribution: GPT-6 was used for achievements.csv generation. Project developer added modifications.
  const csvPath = fileURLToPath(new URL("./achievements.csv", import.meta.url));
  const csv = (await readFile(csvPath, "utf8")).replace(/^\uFEFF/, "");
  const [headerLine, ...lines] = csv.trim().split(/\r?\n/);
  const headers = parseCsvLine(headerLine);
  const records = lines.filter((line) => line.trim().length > 0).map((line) => {const values = parseCsvLine(line); const record = Object.fromEntries(headers.map((header, index) => [header, values[index]]));
      return {name: record.name, description: record.description, icon: record.icon, criteria_type: record.criteria_type, criteria_value: record.criteria_value,};});
  for (const achievement of records) {
    await prisma.achievement.upsert({where: { name: achievement.name }, update: {description: achievement.description, icon: achievement.icon, criteria_type: achievement.criteria_type, criteria_value: achievement.criteria_value,}, create: achievement,});
  }
  console.log(`Seeded ${records.length} achievement definitions.`);
}

main()
  .catch((error) => {console.error("Failed to seed achievements:", error); process.exitCode = 1;})
  .finally(async () => {await prisma.$disconnect();});