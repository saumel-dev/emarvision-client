import { connectDB } from "@/app/lib/db";
import Policy from "@/app/lib/models/Policy";
import seedPolicies from "@/data/policy-seed.json";
import { getCompany, hydratePolicyText } from "@/app/lib/company";

// Source privacy clauses are not a complete PDPL disclosure; complete it and obtain Saudi legal review before publication.
export async function ensurePolicies() {
  await connectDB();
  const company = await getCompany();
  for (const item of seedPolicies) {
    const initial = { ...item, version: 1, lastUpdated: new Date() };
    await Policy.updateOne({ slug: item.slug }, { $setOnInsert: initial }, { upsert: true });
  }
  return (await Policy.find({ slug: { $in: seedPolicies.map((item) => item.slug) } }).sort({ slug: 1 }).lean()).map((policy) => ({ ...policy, title: hydratePolicyText(policy.title, company), sections: policy.sections.map((section) => ({ ...section, title: hydratePolicyText(section.title, company), clauses: section.clauses.filter((clause) => !/\[CLIENT_INPUT:/i.test(clause)).map((clause) => hydratePolicyText(clause, company)) })).filter((section) => section.title || section.clauses.some(Boolean)) }));
}

export function serializePolicy(policy) {
  return { ...policy, _id: String(policy._id), lastUpdated: policy.lastUpdated?.toISOString() ?? null, effectiveDate: policy.effectiveDate?.toISOString() ?? null };
}
