import { connectDB } from "@/app/lib/db";
import Branding from "@/app/lib/models/Branding";

export const DEFAULT_BRANDING = {
  lightLogo: "/assets/logo_dark.svg",
  darkLogo: "/assets/logo.svg",
  watermark: "/assets/footer/Wordmark.svg",
};

export async function getBranding() {
  try {
    await connectDB();
    const record = await Branding.findOne({ key: "default" }).lean();
    return {
      lightLogo: record?.lightLogo || DEFAULT_BRANDING.lightLogo,
      darkLogo: record?.darkLogo || DEFAULT_BRANDING.darkLogo,
      watermark: record?.darkLogo || DEFAULT_BRANDING.watermark,
    };
  } catch {
    return DEFAULT_BRANDING;
  }
}
