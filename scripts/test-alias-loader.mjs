import { access } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

export async function resolve(specifier, context, nextResolve) {
  if (context.parentURL?.includes("/src/app/api/admin/products/") || context.parentURL?.includes("/src/app/api/admin/categories/") || context.parentURL?.includes("/src/app/api/admin/service-configs/") || context.parentURL?.includes("/src/app/api/admin/upload/")) {
    const mocks = {
      "next/server": "./test/mocks/next-server.js",
      "@/app/lib/db": "./test/mocks/admin-product-db.js",
      "@/app/lib/models/Product": "./test/mocks/admin-product-model.js",
      "@/app/lib/models/ServiceConfig": "./test/mocks/admin-service-model.js",
      "@/app/lib/requireAdmin": "./test/mocks/admin-auth.js",
      "@/app/lib/servicePricing": "./test/mocks/admin-service-pricing.js",
      "@/app/lib/models/Category": "./test/mocks/admin-category-model.js",
      "@/app/lib/serviceConfigDefaults": "./test/mocks/admin-service-config-defaults.js",
      "@/app/lib/serviceConfigValidation": "./test/mocks/admin-service-config-validation.js",
    };
    if (mocks[specifier]) {
      const target = new URL(mocks[specifier], new URL("../", import.meta.url));
      return { url: target.href, shortCircuit: true };
    }
  }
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
