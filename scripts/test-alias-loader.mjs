import { access } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const projectRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

export async function resolve(specifier, context, nextResolve) {
  if (context.parentURL?.endsWith("/src/app/lib/auditLog.js")) {
    const mocks = { "@/app/lib/models/AuditLog": "./test/mocks/admin-audit-log.js", "next/server": "./test/mocks/next-server.js" };
    if (mocks[specifier]) {
      const target = new URL(mocks[specifier], new URL("../", import.meta.url));
      return { url: target.href, shortCircuit: true };
    }
  }
  if (context.parentURL?.includes("/src/app/api/auth/") || context.parentURL?.includes("/src/app/api/admin/setup/") || context.parentURL?.includes("/src/app/api/admin/reset-admin/") || context.parentURL?.endsWith("/src/app/api/applications/route.js") || context.parentURL?.endsWith("/src/app/api/applications/quote/route.js") || context.parentURL?.includes("/src/app/api/applications/checkout/")) {
    const mocks = {
      "next/server": "./test/mocks/next-server.js",
      "@/app/lib/auth": "./test/mocks/security-auth.js",
      "@/app/lib/db": "./test/mocks/security-db.js",
      "@/app/lib/rateLimit": "./test/mocks/security-rate-limit.js",
      "@/app/lib/models/RateLimitBucket": "./test/mocks/security-rate-limit.js",
      "@/app/lib/models/Product": "./test/mocks/security-product.js",
      "@/app/lib/models/ServiceConfig": "./test/mocks/security-service-config.js",
      "@/app/lib/models/Application": "./test/mocks/security-application.js",
      "@/app/lib/models/MpgsWebhookReceipt": "./test/mocks/mpgs-webhook-receipt.js",
      "@/app/lib/models/ApplicationUpload": "./test/mocks/security-application-upload.js",
      "@/app/lib/applicationEmail": "./test/mocks/admin-application-email.js",
      "next/headers": "./test/mocks/security-next-headers.js",
      mongoose: "./test/mocks/admin-mongoose.js",
    };
    if (mocks[specifier]) {
      const target = new URL(mocks[specifier], new URL("../", import.meta.url));
      return { url: target.href, shortCircuit: true };
    }
  }
  if (context.parentURL?.includes("/src/app/api/admin/branding/")) {
    const mocks = {
      "next/server": "./test/mocks/next-server.js",
      "next/cache": "./test/mocks/admin-branding-cache.js",
      "@/app/lib/db": "./test/mocks/admin-branding-db.js",
      "@/app/lib/requireAdmin": "./test/mocks/admin-auth.js",
      "@/app/lib/requireOwner": "./test/mocks/admin-auth.js",
      "@/app/lib/readLimitedFormData": "./src/app/lib/readLimitedFormData.js",
      "@/app/lib/models/Branding": "./test/mocks/admin-branding-model.js",
      "@/app/lib/branding": "./test/mocks/admin-branding-defaults.js",
      "@/app/lib/auditLog": "./test/mocks/admin-branding-audit.js",
    };
    if (mocks[specifier]) return { url: new URL(mocks[specifier], new URL("../", import.meta.url)).href, shortCircuit: true };
  }
  if (context.parentURL?.includes("/src/app/api/admin/users/") || context.parentURL?.includes("/src/app/api/admin/audit-logs/") || context.parentURL?.includes("/src/app/api/admin/products/") || context.parentURL?.includes("/src/app/api/admin/categories/") || context.parentURL?.includes("/src/app/api/admin/service-configs/") || context.parentURL?.includes("/src/app/api/admin/upload/") || context.parentURL?.includes("/src/app/api/admin/clients/") || context.parentURL?.includes("/src/app/api/admin/projects/") || context.parentURL?.includes("/src/app/api/admin/inquiries/") || context.parentURL?.includes("/src/app/api/admin/applications/") || context.parentURL?.includes("/src/app/api/admin/policies/") || context.parentURL?.includes("/src/app/api/admin/company/") || context.parentURL?.includes("/src/app/api/admin/seed/")) {
    const mocks = {
      "next/server": "./test/mocks/next-server.js",
      "@/app/lib/db": "./test/mocks/admin-product-db.js",
      "@/app/lib/models/Product": "./test/mocks/admin-product-model.js",
      "@/app/lib/models/ServiceConfig": "./test/mocks/admin-service-model.js",
      "@/app/lib/requireAdmin": "./test/mocks/admin-auth.js",
      "@/app/lib/requireOwner": "./test/mocks/admin-auth.js",
      "@/app/lib/auth": "./test/mocks/admin-user-auth.js",
      "next/headers": "./test/mocks/security-next-headers.js",
      "@/app/lib/servicePricing": "./test/mocks/admin-service-pricing.js",
      "@/app/lib/models/Category": "./test/mocks/admin-category-model.js",
      "@/app/lib/serviceConfigDefaults": "./test/mocks/admin-service-config-defaults.js",
      "@/app/lib/serviceConfigValidation": "./test/mocks/admin-service-config-validation.js",
      "@/app/lib/models/Client": "./test/mocks/admin-client-model.js",
      "@/app/lib/models/Project": "./test/mocks/admin-project-model.js",
      "@/app/lib/adminCrmValidation": "./src/app/lib/adminCrmValidation.js",
      "@/app/lib/models/Inquiry": "./test/mocks/admin-inquiry-model.js",
      "@/app/lib/rateLimit": "./test/mocks/admin-rate-limit.js",
      "@/app/lib/applicationEmail": "./test/mocks/admin-application-email.js",
      mongoose: "./test/mocks/admin-mongoose.js",
      "@/app/lib/models/Application": "./test/mocks/admin-application-model.js",
      "@/app/lib/cloudinarySignedUrl": "./test/mocks/admin-cloudinary-signed.js",
      "@/app/lib/policies": "./test/mocks/admin-policies.js",
      "@/app/lib/models/Policy": "./test/mocks/admin-policy-model.js",
      "@/app/lib/models/Company": "./test/mocks/admin-company-model.js",
      "@/app/lib/models/AuditLog": "./test/mocks/admin-audit-log.js",
      "@/data/products": "./test/mocks/admin-seed-data.js",
      "@/data/productTypes": "./test/mocks/admin-seed-data.js",
      "../../../../../messages/en.json": "./test/mocks/admin-seed-data.js",
      "../../../../../messages/ar.json": "./test/mocks/admin-seed-data.js",
      "../../../../../messages/bn.json": "./test/mocks/admin-seed-data.js",
      "../../../../../messages/hi.json": "./test/mocks/admin-seed-data.js",
      "../../../../../messages/id.json": "./test/mocks/admin-seed-data.js",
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
