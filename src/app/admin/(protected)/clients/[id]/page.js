import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Pencil, Mail, Phone, MapPin, Building2 } from "lucide-react";
import AddProjectForm from "./AddProjectForm";
import ProjectStatusPicker from "./ProjectStatusPicker";
import ProjectDeleteButton from "./ProjectDeleteButton";
import { categories } from "@/data/products";
import enMessages from "../../../../../../messages/en.json";

const catLabelMap = Object.fromEntries(
  categories.map((c) => [c.slug, enMessages.Services.items[c.key].title])
);

const clientStatusStyle = {
  active: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25",
  vip: "bg-amber-500/15 text-amber-300 border border-amber-500/25",
  inactive: "bg-white/5 text-white/40 border border-white/10",
};

const projectStatusStyle = {
  pending: "bg-white/5 text-white/50 border border-white/10",
  ongoing: "bg-amber-500/15 text-amber-300 border border-amber-500/25",
  delivered: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25",
  cancelled: "bg-red-500/15 text-red-300 border border-red-500/25",
};

function ProgressSteps({ status }) {
  const steps = ["pending", "ongoing", "delivered"];
  const idx = steps.indexOf(status);
  return (
    <div className="flex items-center gap-1.5">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-1.5">
          <div className={`h-1.5 w-8 rounded-full transition-colors ${
            i <= idx ? "bg-brand" : "bg-white/10"
          }`} />
          {i < steps.length - 1 && null}
        </div>
      ))}
    </div>
  );
}

export default async function ClientDetailPage({ params }) {
  await requireAdminPage();
  const { id } = await params;
  await connectDB();

  const [client, projects] = await Promise.all([
    Client.findById(id).lean(),
    Project.find({ clientId: id }).sort({ createdAt: -1 }).lean(),
  ]);

  if (!client) notFound();

  const totalValue = projects.reduce((s, p) => s + (p.value ?? 0), 0);
  const ongoingCount = projects.filter((p) => p.status === "ongoing").length;
  const deliveredCount = projects.filter((p) => p.status === "delivered").length;

  return (
    <div className="p-6 lg:p-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2 text-sm text-white/40">
        <Link href="/admin/clients" className="hover:text-white/70">Clients</Link>
        <span>/</span>
        <span className="text-white/70">{client.name}</span>
      </div>

      {/* Client info card */}
      <div className="mb-6 rounded-2xl border border-white/10 bg-[#1D1929] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand/20 text-xl font-semibold text-brand-light">
              {client.name[0]?.toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-2xl font-normal text-white">{client.name}</h1>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${clientStatusStyle[client.status]}`}>
                  {client.status === "vip" ? "VIP" : client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                </span>
              </div>
              {client.company && (
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-white/50">
                  <Building2 size={13} /> {client.company}
                </p>
              )}
            </div>
          </div>
          <Link
            href={`/admin/clients/${id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
          >
            <Pencil size={14} />
            Edit
          </Link>
        </div>

        {/* Contact row */}
        <div className="mt-5 flex flex-wrap gap-5">
          {client.email && (
            <a href={`mailto:${client.email}`} className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white/80">
              <Mail size={14} className="text-brand-light/60" />
              {client.email}
            </a>
          )}
          {client.phone && (
            <a href={`tel:${client.phone}`} className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white/80">
              <Phone size={14} className="text-brand-light/60" />
              {client.phone}
            </a>
          )}
          {client.region && (
            <span className="flex items-center gap-1.5 text-sm text-white/50">
              <MapPin size={14} className="text-brand-light/60" />
              {client.region}
            </span>
          )}
        </div>

        {client.notes && (
          <p className="mt-4 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3 text-sm text-white/50">
            {client.notes}
          </p>
        )}

        {/* Mini KPIs */}
        <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/5 pt-5">
          <div>
            <p className="text-xs text-white/40">Total projects</p>
            <p className="mt-1 text-xl font-heading text-white">{projects.length}</p>
          </div>
          <div>
            <p className="text-xs text-white/40">Ongoing</p>
            <p className="mt-1 text-xl font-heading text-amber-300">{ongoingCount}</p>
          </div>
          <div>
            <p className="text-xs text-white/40">Total value</p>
            <p className="mt-1 text-xl font-heading text-brand-light">
              {totalValue > 0 ? `SAR ${totalValue.toLocaleString("en-US")}` : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Projects section */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-medium text-white">
          Projects
          {projects.length > 0 && (
            <span className="ml-2 text-sm font-normal text-white/40">({projects.length})</span>
          )}
        </h2>
        <AddProjectForm clientId={String(client._id)} />
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center">
          <p className="text-sm text-white/40">No projects yet. Add the first one above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((p) => (
            <div
              key={String(p._id)}
              className="rounded-2xl border border-white/10 bg-[#1D1929] p-4"
            >
              <div className="flex flex-wrap items-start gap-4">
                {/* Left */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-white">{p.title}</span>
                    {p.serviceType && (
                      <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[10px] text-brand-light/80">
                        {catLabelMap[p.serviceType] ?? p.serviceType}
                      </span>
                    )}
                  </div>
                  {p.description && (
                    <p className="mt-1 text-xs text-white/40 line-clamp-1">{p.description}</p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-white/40">
                    {p.startDate && (
                      <span>Start: {new Date(p.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    )}
                    {p.dueDate && (
                      <span>Due: {new Date(p.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    )}
                    {p.value > 0 && (
                      <span className="text-white/60">SAR {p.value.toLocaleString("en-US")}</span>
                    )}
                  </div>
                  {p.status !== "cancelled" && (
                    <div className="mt-2.5">
                      <ProgressSteps status={p.status} />
                    </div>
                  )}
                </div>

                {/* Right: status + delete */}
                <div className="flex shrink-0 items-center gap-2">
                  <ProjectStatusPicker id={String(p._id)} current={p.status} />
                  <ProjectDeleteButton id={String(p._id)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
