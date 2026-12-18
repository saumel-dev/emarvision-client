import { connectDB } from "@/app/lib/db";
import Company from "@/app/lib/models/Company";

export async function getCompany() {
  await connectDB();
  const data = await Company.findOne({ key: "default" }).lean();
  if (!data) return {};
  const { _id, __v, key, createdAt, updatedAt, ...company } = data;
  return company;
}

export function hydratePolicyText(text, company) {
  const values = [
    [/\[insert the Company’s full legal name\]|\[insert full legal name\]/gi, company.legalName],
    [/\[insert number\]/gi, company.crNumber],
    [/\[insert support email\]/gi, company.supportEmail],
    [/\[insert (?:official )?complaints email\]/gi, company.complaintsEmail],
    [/\[insert privacy (?:contact )?email\]/gi, company.privacyEmail],
    [/\[insert (?:the )?national address\]/gi, company.nationalAddress],
    [/\[insert (?:official )?telephone(?: number)?\]/gi, company.phone],
    [/\[insert VAT number\]/gi, company.vatNumber],
  ];
  let output = text;
  for (const [pattern, value] of values) output = output.replace(pattern, value || "");
  return output.replace(/\s{2,}/g, " ").trim();
}
