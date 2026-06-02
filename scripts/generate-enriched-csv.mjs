import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, stringifyCsv } from "../src/lib/csv.js";
import { enrichRecords, EXPORT_HEADERS } from "../src/lib/enrichment.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const inputPath = "/Users/devanshi/Downloads/challenge_data-v1.csv";
const outputDir = path.join(projectRoot, "data");
const outputPath = path.join(outputDir, "enriched_challenge_data-v1.csv");

await fs.mkdir(outputDir, { recursive: true });

const csvText = await fs.readFile(inputPath, "utf8");
const enriched = enrichRecords(parseCsv(csvText));
const outputCsv = stringifyCsv(enriched, EXPORT_HEADERS);

await fs.writeFile(outputPath, outputCsv, "utf8");

console.log(`Generated ${outputPath}`);
