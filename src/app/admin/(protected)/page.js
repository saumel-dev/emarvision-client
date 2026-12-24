import { connectDB } from "@/app/lib/db";
import { requireAdminPage } from "@/app/lib/requireAdminPage";
import Link from "next/link";
import Product from "@/app/lib/models/Product";
import Inquiry from "@/app/lib/models/Inquiry";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import Application from "@/app/lib/models/Application";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { categories } from "@/data/products";
import enMessages from "../../../../messages/en.json";
import SeedButton from "./SeedButton";
import dynamic from "next/dynamic";

const DashboardCharts = dynamic(() => import("./DashboardCharts"), {
  loading: () => <div aria-hidden="true" className="mb-8 grid min-h-72 gap-6 xl:grid-cols-[1fr_280px]"><div className="animate-pulse rounded-2xl border border-white/10 bg-[#1D1929]" /><div className="animate-pulse rounded-2xl border border-white/10 bg-[#1D1929]" /></div>,
});

function StatusBadge({ status }) {
  const map = {
    new: "bg-blue-500/15 text-blue-300 border border-blue-500/25",
    in_progress: "bg-amber-500/15 text-amber-300 border border-amber-500/25",
    closed: "bg-white/5 text-white/40 border border-white/10",
  };
  const label = { new: "New", in_progress: "In Progress", closed: "Closed" };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${map[status] ?? map.new}`}>
      {label[status] ?? status}
    </span>
  );
}

function KpiCard({ label, value, sub, color = "brand" }) {
  const colorMap = {
    brand: "text-brand-light",
    amber: "text-amber-300",
    green: "text-emerald-300",
    blue: "text-blue-300",
  };
  return (
    <div className="rounded-2xl border border-white/10 bg-[#1D1929] p-5">
      <p className="text-sm text-white/50">{label}</p>
      <p className={`mt-2 font-heading text-3xl font-normal ${colorMap[color] ?? "text-white"}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-white/40">{sub}</p>}
    </div>
  );
}

export default async function DashboardPage() {
  await requireAdminPage();
  await connectDB();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    totalProducts, totalInquiries, newInquiries, closedInquiries,
    recentInquiries, productsByCategory, rawTrend,
    totalClients, ongoingProjects, deliveredProjects, recentClients,
  ] = await Promise.all([
    Product.countDocuments(),
    Inquiry.countDocuments(),
    Inquiry.countDocuments({ status: "new" }),
    Inquiry.countDocuments({ status: "closed" }),
    Inquiry.find({}).sort({ createdAt: -1 }).limit(8).lean(),
    Product.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Inquiry.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Client.countDocuments(),
    Project.countDocuments({ status: "ongoing" }),
    Project.countDocuments({ status: "delivered" }),
    Client.find({}).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const inProgressCount = totalInquiries - newInquiries - closedInquiries;

  const stageConfigs = await ServiceConfig.find({}).select("productId tracking.stages").lean();
  const completedStages = stageConfigs.flatMap((config) => (config.tracking?.stages || []).filter((stage) => /complete|deliver|done/i.test(`${stage.key} ${stage.name?.en || ""}`)).map((stage) => ({ productId: config.productId, stage: stage.key })));
  const [totalApplications, completedApplications, paidByCurrency] = await Promise.all([
    Application.countDocuments(),
    Application.countDocuments({ $or: completedStages.length ? completedStages : [{ stage: "completed" }] }),
    Application.aggregate([{ $match: { "payment.status": "paid" } }, { $group: { _id: "$service.pricing.currency", total: { $sum: "$payment.amount" } } }, { $sort: { _id: 1 } }]),
  ]);
  const paidSummary = paidByCurrency.length ? paidByCurrency.map((entry) => `${entry._id || "—"} ${Number(entry.total).toLocaleString("en-US", { maximumFractionDigits: 2 })}`).join(" · ") : "0";

  // Fill in all 30 days (days with 0 inquiries included)
  const trendMap = Object.fromEntries(rawTrend.map((d) => [d._id, d.count]));
  const trendData = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(thirtyDaysAgo);
    d.setDate(d.getDate() + i + 1);
    const key = d.toISOString().slice(0, 10);
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      count: trendMap[key] ?? 0,
    };
  });

  const statusData = [
    { name: "New", value: newInquiries },
    { name: "In Progress", value: Math.max(0, inProgressCount) },
    { name: "Closed", value: closedInquiries },
  ];

  const catLabelMap = Object.fromEntries(
    categories.map((c) => [c.slug, enMessages.Services.items[c.key].title])
  );
  const maxCount = productsByCategory.reduce((m, c) => Math.max(m, c.count), 0);

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-normal text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-white/50">Welcome back — here&apos;s an overview.</p>
        </div>
        {totalProducts === 0 && <SeedButton />}
      </div>

      {/* KPI strip — inquiries */}
      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard label="Total products" value={totalProducts} sub="in catalog" color="brand" />
        <KpiCard label="Total inquiries" value={totalInquiries} sub="all time" color="blue" />
        <KpiCard label="New inquiries" value={newInquiries} sub="awaiting response" color="amber" />
        <KpiCard label="In progress" value={Math.max(0, inProgressCount)} sub="being handled" color="green" />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <KpiCard label="Total applications" value={totalApplications} sub="all time" color="brand" />
        <KpiCard label="Ongoing applications" value={Math.max(0, totalApplications - completedApplications)} sub="not completed" color="amber" />
        <KpiCard label="Completed applications" value={completedApplications} sub="by configured service stages" color="green" />
        <KpiCard label="Paid amount" value={paidSummary} sub="grouped by currency" color="blue" />
      </div>

      {/* KPI strip — clients */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <KpiCard label="Total clients" value={totalClients} sub="in CRM" color="brand" />
        <KpiCard label="Ongoing projects" value={ongoingProjects} sub="in progress" color="amber" />
        <KpiCard label="Delivered projects" value={deliveredProjects} sub="completed" color="green" />
      </div>

      {/* Charts */}
      <DashboardCharts trendData={trendData} statusData={statusData} />

      {/* Recent clients */}
      {totalClients > 0 && (
        <div className="mb-6 rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">Recent clients</h2>
            <Link href="/admin/clients" className="text-xs text-brand-light/80 hover:text-brand-light">View all →</Link>
          </div>
          <div className="divide-y divide-white/5">
            {recentClients.map((c) => (
              <Link key={String(c._id)} href={`/admin/clients/${c._id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-white/[0.02] transition-colors">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/20 text-xs font-semibold text-brand-light">
                  {c.name[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-white">{c.name}</p>
                  <p className="truncate text-xs text-white/40">{c.company || c.region || c.email || "—"}</p>
                </div>
                <span className={`shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  c.status === "vip" ? "bg-amber-500/15 text-amber-300" :
                  c.status === "active" ? "bg-emerald-500/15 text-emerald-300" :
                  "bg-white/5 text-white/40"
                }`}>
                  {c.status === "vip" ? "VIP" : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Bottom: recent inquiries + products by category */}
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        {/* Recent inquiries */}
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-sm font-medium text-white">Recent inquiries</h2>
          </div>
          {recentInquiries.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-white/40">
              No inquiries yet. They will appear here after someone submits the contact form.
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {recentInquiries.map((inq) => (
                <div key={String(inq._id)} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/20 text-xs font-medium text-brand-light">
                    {inq.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">{inq.name}</p>
                    <p className="truncate text-xs text-white/40">{inq.email}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={inq.status} />
                    <p className="mt-1 text-xs text-white/30">
                      {new Date(inq.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-white/10 px-5 py-3">
            <Link href="/admin/inquiries" className="text-xs text-brand-light/80 hover:text-brand-light">
              View all inquiries →
            </Link>
          </div>
        </div>

        {/* Products by category */}
        <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-sm font-medium text-white">Products by category</h2>
          </div>
          {productsByCategory.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-white/40">
              Seed products to see the breakdown.
            </div>
          ) : (
            <div className="space-y-3 px-5 py-4">
              {productsByCategory.map((cat) => (
                <div key={cat._id}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="max-w-[180px] truncate text-xs text-white/70">
                      {catLabelMap[cat._id] ?? cat._id}
                    </span>
                    <span className="text-xs font-medium text-white">{cat.count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/5">
                    <div
                      className="h-1.5 rounded-full bg-brand transition-all"
                      style={{ width: `${(cat.count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-white/10 px-5 py-3">
            <Link href="/admin/products" className="text-xs text-brand-light/80 hover:text-brand-light">
              Manage products →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
