import mongoose from "mongoose";

const VariantSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["size", "color", "sku"], required: true },
    value: { type: String, required: true, trim: true },
    stock: { type: Number, default: 0, min: 0 },
    lowStockAlert: { type: Number, default: 5, min: 0 },
    isPrivate: { type: Boolean, default: false },
  },
  { _id: true },
);

const ProductSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    price: { type: Number, required: true, min: 0 },
    images: [{ type: String }],
    stock: { type: Number, default: 0, min: 0 },
    lowStockAlert: { type: Number, default: 5, min: 0 },
    variants: [VariantSchema],
    videoUrl: { type: String, default: "", trim: true },
  },
  { timestamps: true },
);

export default mongoose.models.Product ||
  mongoose.model("Product", ProductSchema);
