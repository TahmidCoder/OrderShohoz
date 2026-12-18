import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Product from "@/models/Product";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const products = await Product.find({ userId: session.user.id }).sort({ createdAt: -1 });
  return NextResponse.json({ products });
}

export async function POST(req) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    if (!body.name?.trim() || body.price === undefined) {
      return NextResponse.json({ error: "Name and price are required" }, { status: 400 });
    }

    await dbConnect();
    const product = await Product.create({
      userId: session.user.id,
      name: body.name.trim(),
      description: body.description || "",
      price: Number(body.price) || 0,
      images: Array.isArray(body.images) ? body.images : [],
      stock: Number(body.stock) || 0,
      lowStockAlert: Number(body.lowStockAlert) || 0,
      videoUrl: String(body.videoUrl || "").trim(),
      variants: (Array.isArray(body.variants) ? body.variants : [])
        .filter(
          (variant) =>
            ["size", "color", "sku"].includes(variant.type) &&
            String(variant.value || "").trim(),
        )
        .map((variant) => ({
          type: variant.type,
          value: String(variant.value).trim(),
          stock: Number(variant.stock) || 0,
          lowStockAlert: Number(variant.lowStockAlert) || 0,
          isPrivate: Boolean(variant.isPrivate),
        })),
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create product" },
      { status: 500 },
    );
  }
}
