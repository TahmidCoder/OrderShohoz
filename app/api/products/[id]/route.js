import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Product from "@/models/Product";

export async function PUT(req, { params }) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const body = await req.json();

    await dbConnect();
    const product = await Product.findOneAndUpdate(
      { _id: id, userId: session.user.id },
      {
        name: String(body.name || "").trim(),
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
      },
      { new: true, runValidators: true },
    );
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (error) {
    console.error("Update product error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update product" },
      { status: 500 },
    );
  }
}

export async function DELETE(req, { params }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  await dbConnect();
  const product = await Product.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  return NextResponse.json({ message: "Product deleted" });
}
