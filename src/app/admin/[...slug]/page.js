import { notFound } from "next/navigation";
import { requireAdminPage } from "@/app/lib/requireAdminPage";

export default async function UnknownAdminPage() {
  await requireAdminPage();
  notFound();
}
