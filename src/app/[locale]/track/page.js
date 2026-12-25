import TrackerForm from "@/Components/TrackerForm";
import { connectDB } from "@/app/lib/db";
import Application from "@/app/lib/models/Application";
import { checkoutReturnStatus } from "@/app/lib/paymentReturnStatus";

export const metadata = { robots: { index: false, follow: false } };

const TRACKING_CODE_PATTERN = /^EMV-\d{4}-[A-F0-9]{12}$/;

export default async function TrackPage({ searchParams }) {
  const query = await searchParams;
  const isCheckoutReturn = query?.checkout === "return";
  const rawTrackingCode = typeof query?.trackingCode === "string" ? query.trackingCode.trim().toUpperCase() : "";
  const trackingCode = TRACKING_CODE_PATTERN.test(rawTrackingCode) ? rawTrackingCode : "";
  const orderId = typeof query?.mpgsOrderId === "string" ? query.mpgsOrderId : "";
  let checkoutStatus = null;

  if (isCheckoutReturn) {
    checkoutStatus = "pending";
    if (trackingCode) {
      try {
        await connectDB();
        const application = await Application.findOne({ trackingCode }).select("payment.status payment.mpgsAttempts").lean();
        checkoutStatus = checkoutReturnStatus(application?.payment, orderId);
      } catch {
        checkoutStatus = "pending";
      }
    }
  }

  return <TrackerForm checkoutStatus={checkoutStatus} checkoutTrackingCode={trackingCode} />;
}
