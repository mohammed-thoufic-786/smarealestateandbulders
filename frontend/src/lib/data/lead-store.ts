import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");

function fileFor(name: string) {
  return path.join(DATA_DIR, `${name}.json`);
}

export function readStored<T>(name: string): T[] {
  try {
    const raw = fs.readFileSync(fileFor(name), "utf8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function writeStored<T>(name: string, items: T[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const target = fileFor(name);
  const temp = `${target}.${process.pid}.${randomUUID()}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(items, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  for (let attempt = 0; ; attempt += 1) {
    try {
      fs.renameSync(temp, target);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "EPERM" && code !== "EACCES") throw error;
      if (attempt >= 10) throw error;
      const until = Date.now() + Math.min(50, (attempt + 1) * 5);
      while (Date.now() < until) {
        continue;
      }
    }
  }
}
