import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import Category from "@/app/lib/models/Category";
import { categories as defaultCategories } from "@/data/products";
import { noStoreJson, PUBLIC_CATALOG_CACHE_CONTROL } from "@/app/lib/httpCache";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const itemType = new URL(request.url).searchParams.get("type") === "service" ? "service" : "product";
  try {
  await connectDB();
  const saved = await Category.find({ itemType }).select("name slug").sort({ name: 1 }).lean();
  const defaults = defaultCategories.map((category) => ({ ...category, name: null }));
  const bySlug = new Map(defaults.map((category) => [category.slug, category]));
  for (const category of saved) bySlug.set(category.slug, { slug: category.slug, name: category.name, key: null });
  return NextResponse.json([...bySlug.values()], { headers: { "Cache-Control": PUBLIC_CATALOG_CACHE_CONTROL } });
  } catch (error) {
    console.error("Public category catalogue load failed:", error);
    return noStoreJson(NextResponse, { error: "Could not load categories." }, { status: 500 });
  }
}
