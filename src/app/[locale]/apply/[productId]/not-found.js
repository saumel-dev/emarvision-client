import Link from "next/link";

const copy = {
  en: ["Applications are not open for this service", "This service is currently unavailable for applications."],
  ar: ["التقديم غير متاح لهذه الخدمة", "لا تستقبل هذه الخدمة طلبات التقديم حاليًا."],
  bn: ["এই সেবায় আবেদন নেওয়া হচ্ছে না", "এই সেবায় এখন আবেদন গ্রহণ করা হচ্ছে না।"],
  hi: ["इस सेवा के लिए आवेदन उपलब्ध नहीं है", "इस सेवा के लिए अभी आवेदन स्वीकार नहीं किए जा रहे हैं।"],
  id: ["Pendaftaran layanan ini tidak tersedia", "Layanan ini sedang tidak menerima pendaftaran."],
};

export default function ApplyNotFound() {
  return <main className="min-h-[70vh] px-5 py-32 text-center text-white"><section className="mx-auto max-w-xl rounded-3xl border border-current/10 bg-white/5 p-8"><h1 className="text-3xl font-heading">{Object.values(copy).map(([title]) => <span key={title} className="block">{title}</span>)}</h1><p className="mt-5 opacity-70">{Object.values(copy).map(([, message]) => <span key={message} className="block">{message}</span>)}</p><Link href="/services" className="mt-7 inline-flex rounded-full bg-brand px-6 py-3 text-white">Back to services</Link></section></main>;
}
