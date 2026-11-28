import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openDatabase } from "./database.js";
import { seed } from "./seed.js";

const file = process.env.DB_FILE ?? join(dirname(fileURLToPath(import.meta.url)), "../../data/jinni.db");
rmSync(file, { force: true });
const db = openDatabase(file);
seed(db);
console.log("Database reset and seeded:", file);
