import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const scanRoots = ["src", "messages"];

function hasMojibake(text) {
  return /\uFFFD|\u00E2\u20AC|\u00C3[\u0080-\u00BF]|\u00C2[\u0080-\u00BF]|\u00E0\u00A6|\u00E0\u00A4|\u00D8[\u00A0-\u00BF]|\u00D9[\u0080-\u00BF]/u.test(text);
}

async function* textFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* textFiles(fullPath);
    else if (entry.isFile() && /\.(?:js|jsx|ts|tsx|json|md|css|html|txt)$/i.test(entry.name)) yield fullPath;
  }
}

test("mojibake detector catches common broken UTF-8 and replacement characters", () => {
  const brokenSamples = [
    "SAR \u00E2\u20AC\u201D",
    "caf\u00C3\u00A9",
    "price\u00C2\u00A0value",
    "\u00E0\u00A6\u09AC",
    "\u00E0\u00A4\u0928",
    "\u00D8\u00A7\u00D9\u201E",
    "bad\uFFFDtext",
  ];
  for (const sample of brokenSamples) assert.equal(hasMojibake(sample), true, JSON.stringify(sample));
});

test("mojibake detector allows healthy South Asian scripts and valid accent characters", () => {
  const healthySamples = [
    "বাংলা লেখা ঠিক আছে",
    "نص عربي سليم",
    "हिन्दी पाठ सही है",
    "café naïve résumé",
    "São Tomé — déjà vu",
  ];
  for (const sample of healthySamples) assert.equal(hasMojibake(sample), false, JSON.stringify(sample));
});

test("src and messages contain no recognized mojibake sequences", async () => {
  const findings = [];
  for (const relativeRoot of scanRoots) {
    for await (const file of textFiles(path.join(root, relativeRoot))) {
      const content = await readFile(file, "utf8");
      content.split(/\r?\n/).forEach((line, index) => {
        if (hasMojibake(line)) findings.push(`${path.relative(root, file)}:${index + 1}`);
      });
    }
  }
  assert.deepEqual(findings, [], `Mojibake found at: ${findings.join(", ")}`);
});
