import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import { NextResponse } from "next/server";

export async function POST(request) {
  const body = await request.json();
  const { name, email } = body;

  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json(
      { error: "Name and email are required" },
      { status: 400 }
    );
  }

  await connectDB();
  const inquiry = await Inquiry.create({
    name: name.trim(),
    company: body.company?.trim() ?? "",
    email: email.trim(),
    phone: body.phone?.trim() ?? "",
    interest: body.interest ?? "",
    message: body.message?.trim() ?? "",
  });

  return NextResponse.json({ success: true, id: inquiry._id }, { status: 201 });
}
