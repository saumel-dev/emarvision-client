import { access } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

export async function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith("@/")) return nextResolve(specifier, context);

  const target = path.resolve(projectRoot, "src", specifier.slice(2));
  const candidates = [target, `${target}.js`, path.join(target, "index.js")];
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return { url: pathToFileURL(candidate).href, shortCircuit: true };
    } catch {
      // Try the next supported alias target form.
    }
  }

  throw new Error(`Cannot resolve project alias: ${specifier}`);
}
