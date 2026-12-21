import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const images = body?.images;
  if (!Array.isArray(images) || images.length < 1 || images.length > 88) {
    return NextResponse.json({ error: "Choose between 1 and 88 images." }, { status: 400 });
  }

  const ids = new Set();
  for (const image of images) {
    if (!image || typeof image !== "object" || Array.isArray(image) || typeof image.productId !== "string" || image.productId.length !== 2 || typeof image.url !== "string" || image.url.length > 8192) {
      return NextResponse.json({ error: "Image mapping is invalid or contains a duplicate product." }, { status: 400 });
    }
    let url;
    try {
      url = new URL(image.url);
    } catch {
      return NextResponse.json({ error: "An image URL is invalid." }, { status: 400 });
    }

    if (
      !/^\d{2}$/.test(image.productId) ||
      ids.has(image.productId) ||
      url.protocol !== "https:" ||
      url.hostname !== "res.cloudinary.com"
    ) {
      return NextResponse.json(
        { error: "Image mapping is invalid or contains a duplicate product." },
        { status: 400 }
      );
    }
    ids.add(image.productId);
  }

  try {
    await connectDB();
    const existingIds = await Product.find({ productId: { $in: [...ids] } })
      .distinct("productId");
    if (existingIds.length !== ids.size) {
      return NextResponse.json(
        { error: "One or more selected product IDs do not exist." },
        { status: 404 }
      );
    }

    const result = await Product.bulkWrite(
      images.map(({ productId, url }) => ({
        updateOne: {
          filter: { productId },
          update: { $set: { coverImage: url } },
        },
      }))
    );

    return NextResponse.json({ updated: result.modifiedCount });
  } catch {
    return NextResponse.json({ error: "Could not update product images." }, { status: 500 });
  }
}
