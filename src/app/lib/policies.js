import { connectDB } from "@/app/lib/db";
import Policy from "@/app/lib/models/Policy";
import seedPolicies from "@/data/policy-seed.json";

// Source privacy clauses are not a complete PDPL disclosure; complete it and obtain Saudi legal review before publication.
function cleanText(value) {
  return value.replace(/\[([^\]]+)\]/g, (placeholder, field) => {
    const normalized = field.toLowerCase();
    if (normalized.includes("legal name")) return "[CLIENT_INPUT: Legal Company Name]";
    if (normalized.includes("insert number") || normalized.includes("commercial registration")) return "[CLIENT_INPUT: CR / Unified Number]";
    if (normalized.includes("national address")) return "[CLIENT_INPUT: National Address]";
    if (normalized.includes("telephone")) return "[CLIENT_INPUT: Official Phone]";
    if (normalized.includes("complaints email")) return "[CLIENT_INPUT: Complaints Email]";
    if (normalized.includes("support email") || normalized.includes("official email")) return "[CLIENT_INPUT: Support Email]";
    return placeholder;
  });
}

export async function ensurePolicies() {
  await connectDB();
  for (const item of seedPolicies) {
    const initial = { ...item, title: cleanText(item.title), sections: item.sections.map((section) => ({ ...section, title: cleanText(section.title), clauses: section.clauses.map(cleanText) })), version: 1, lastUpdated: new Date() };
    await Policy.updateOne({ slug: item.slug }, { $setOnInsert: initial }, { upsert: true });
  }
  return Policy.find({ slug: { $in: seedPolicies.map((item) => item.slug) } }).sort({ slug: 1 }).lean();
}

export function serializePolicy(policy) {
  return { ...policy, _id: String(policy._id), lastUpdated: policy.lastUpdated?.toISOString() ?? null, effectiveDate: policy.effectiveDate?.toISOString() ?? null };
}
