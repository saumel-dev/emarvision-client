import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Inquiry from "@/app/lib/models/Inquiry";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Mail, Phone, Building2 } from "lucide-react";
import InquiryStatusPicker from "../InquiryStatusPicker";
import InquiryDeleteButton from "./InquiryDeleteButton";
import enMessages from "../../../../../../messages/en.json";
import InquiryAutoReplyButton from "../InquiryAutoReplyButton";

function StatusBadge({ status }) {
  const map = {
    new: "bg-blue-500/15 text-blue-300 border border-blue-500/25",
    in_progress: "bg-amber-500/15 text-amber-300 border border-amber-500/25",
    closed: "bg-white/5 text-white/40 border border-white/10",
  };
  const label = { new: "New", in_progress: "In Progress", closed: "Closed" };
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${map[status] ?? map.new}`}>
      {label[status] ?? status}
    </span>
  );
}

export default async function InquiryDetailPage({ params }) {
  await requireAdminPage();
  const { id } = await params;
  await connectDB();
  const inq = await Inquiry.findById(id).lean();
  if (!inq) notFound();

  const serviceLabel =
    inq.serviceReference?.title || (inq.interest
      ? enMessages.Services.items[inq.interest]?.title ?? inq.interest
      : null);

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/inquiries"
            className="inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors"
          >
            <ChevronLeft size={15} />
            Back to inquiries
          </Link>
          <h1 className="mt-3 font-heading text-2xl font-normal text-white">
            Inquiry from {inq.name}
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Received{" "}
            {new Date(inq.createdAt).toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={inq.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Main content */}
        <div className="space-y-6">
          {/* Message */}
          <div className="rounded-2xl border border-white/10 bg-[#1D1929] p-6">
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">Message</h2>
            {inq.message ? (
              <p className="text-base leading-7 text-white/80 whitespace-pre-wrap">
                {inq.message}
              </p>
            ) : (
              <p className="text-sm text-white/30 italic">No message provided.</p>
            )}
          </div>

          {/* Contact info */}
          <div className="rounded-2xl border border-white/10 bg-[#1D1929] p-6">
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">Contact info</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail size={15} className="shrink-0 text-white/30" />
                <a
                  href={`mailto:${inq.email}`}
                  className="text-sm text-brand-light hover:underline"
                >
                  {inq.email}
                </a>
              </div>
              {inq.phone && (
                <div className="flex items-center gap-3">
                  <Phone size={15} className="shrink-0 text-white/30" />
                  <span className="text-sm text-white/70">{inq.phone}</span>
                </div>
              )}
              {inq.company && (
                <div className="flex items-center gap-3">
                  <Building2 size={15} className="shrink-0 text-white/30" />
                  <span className="text-sm text-white/70">{inq.company}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar panel */}
        <div className="space-y-4">
          <InquiryAutoReplyButton id={String(inq._id)} initialStatus={inq.autoReplyStatus} initialReason={inq.autoReplyReason} />
          {/* Quick actions */}
          <div className="rounded-2xl border border-white/10 bg-[#1D1929] p-5">
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">Actions</h2>
            <div className="space-y-3">
              <div>
                <p className="mb-2 text-xs text-white/50">Update status</p>
                <InquiryStatusPicker id={String(inq._id)} current={inq.status} />
              </div>
              <div>
                <p className="mb-2 text-xs text-white/50">Reply via email</p>
                <a
                  href={`mailto:${inq.email}?subject=Re: Your inquiry`}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-white/70 transition-colors hover:border-white/20 hover:text-white"
                >
                  <Mail size={14} />
                  Reply
                </a>
              </div>
              <div className="pt-2 border-t border-white/10">
                <InquiryDeleteButton id={String(inq._id)} />
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="rounded-2xl border border-white/10 bg-[#1D1929] p-5">
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-white/40">Details</h2>
            <dl className="space-y-3 text-sm">
              {serviceLabel && (
                <div>
                  <dt className="text-white/40">Service interest</dt>
                  <dd className="mt-0.5 text-white/80">{serviceLabel}</dd>
                </div>
              )}
              <div>
                <dt className="text-white/40">Submitted</dt>
                <dd className="mt-0.5 text-white/80">
                  {new Date(inq.createdAt).toLocaleString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                    hour: "2-digit", minute: "2-digit",
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-white/40">Last updated</dt>
                <dd className="mt-0.5 text-white/80">
                  {new Date(inq.updatedAt).toLocaleString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                    hour: "2-digit", minute: "2-digit",
                  })}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
