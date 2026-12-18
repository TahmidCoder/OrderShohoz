"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader,
  Package,
  Plus,
  Search,
  Trash2,
  Pencil,
  X,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import Link from "next/link";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  images: [],
  stock: 0,
  lowStockAlert: 5,
  variants: [],
  videoUrl: "",
};

export default function ProductsPage() {
  const { data: session } = useSession();
  const [products, setProducts] = useState([]);
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [pendingImages, setPendingImages] = useState([]);
  const [search, setSearch] = useState("");
  const [sizeDraft, setSizeDraft] = useState("");
  const [colorDraft, setColorDraft] = useState("");
  const [sizePrivate, setSizePrivate] = useState(false);
  const [colorPrivate, setColorPrivate] = useState(false);
  const [viewingImage, setViewingImage] = useState(0);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const [productsResponse, formsResponse] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/forms"),
      ]);
      const [productsData, formsData] = await Promise.all([
        productsResponse.json(),
        formsResponse.json(),
      ]);
      if (!productsResponse.ok)
        throw new Error(productsData.error || "Failed to fetch products");
      const loadedProducts = productsData.products || [];
      const loadedForms = formsResponse.ok ? formsData.forms || [] : [];
      setProducts(loadedProducts);
      setForms(loadedForms);

      const productId = new URL(window.location.href).searchParams.get(
        "product",
      );
      if (productId) {
        setViewingProduct(
          loadedProducts.find(
            (product) => String(product._id) === String(productId),
          ) || null,
        );
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? products.filter((product) =>
          [product.name, product.description].some((value) =>
            String(value || "")
              .toLowerCase()
              .includes(query),
          ),
        )
      : products;
  }, [products, search]);

  const openAdd = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setPendingImages([]);
    setSizeDraft("");
    setColorDraft("");
    setSizePrivate(false);
    setColorPrivate(false);
    setShowForm(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setViewingProduct(null);
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      images: product.images || [],
      stock: product.stock ?? 0,
      lowStockAlert: product.lowStockAlert ?? 5,
      variants: product.variants || [],
      videoUrl: product.videoUrl || "",
    });
    setPendingImages([]);
    setSizeDraft("");
    setColorDraft("");
    const sizeVariants = (product.variants || []).filter(
      (item) => item.type === "size",
    );
    const colorVariants = (product.variants || []).filter(
      (item) => item.type === "color",
    );
    setSizePrivate(
      sizeVariants.length > 0 && sizeVariants.every((item) => item.isPrivate),
    );
    setColorPrivate(
      colorVariants.length > 0 && colorVariants.every((item) => item.isPrivate),
    );
    setShowForm(true);
  };

  const closeForm = () => {
    pendingImages.forEach((item) => URL.revokeObjectURL(item.preview));
    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setPendingImages([]);
    setSizePrivate(false);
    setColorPrivate(false);
  };

  const selectImages = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setPendingImages((current) => [
      ...current,
      ...files.map((file) => ({ file, preview: URL.createObjectURL(file) })),
    ]);
    event.target.value = "";
  };

  const addVariantValue = (type, value) => {
    const cleanValue = value.trim();
    if (!cleanValue) return;
    setForm((current) => {
      const exists = current.variants.some(
        (variant) =>
          variant.type === type &&
          String(variant.value).toLowerCase() === cleanValue.toLowerCase(),
      );
      if (exists) return current;
      return {
        ...current,
        variants: [
          ...current.variants,
          {
            type,
            value: cleanValue,
            stock: 0,
            lowStockAlert: 0,
            isPrivate:
              type === "size"
                ? sizePrivate
                : type === "color"
                  ? colorPrivate
                  : false,
          },
        ],
      };
    });
  };

  const handleVariantDraftKeyDown = (event, type) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addVariantValue(type, type === "size" ? sizeDraft : colorDraft);
      type === "size" ? setSizeDraft("") : setColorDraft("");
    }
  };

  const removeVariant = (variant) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.filter(
        (item) => !(item.type === variant.type && item.value === variant.value),
      ),
    }));
  };

  const updateSku = (value) => {
    setForm((current) => ({
      ...current,
      variants: [
        ...current.variants.filter((variant) => variant.type !== "sku"),
        ...(value.trim()
          ? [{ type: "sku", value: value.trim(), stock: 0, lowStockAlert: 0 }]
          : []),
      ],
    }));
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || form.price === "")
      return toast.error("Name and price are required");
    setSaving(true);
    try {
      const uploadedUrls = [];
      if (pendingImages.length > 0) {
        const uploadToast = toast.loading(
          `Uploading ${pendingImages.length} image${pendingImages.length > 1 ? "s" : ""}...`,
        );
        try {
          for (const item of pendingImages) {
            const data = new FormData();
            data.append("file", item.file);
            const uploadResponse = await fetch("/api/upload", {
              method: "POST",
              body: data,
            });
            const contentType =
              uploadResponse.headers.get("content-type") || "";
            if (!contentType.includes("application/json")) {
              throw new Error("Upload server returned an invalid response");
            }
            const uploadResult = await uploadResponse.json();
            if (!uploadResponse.ok)
              throw new Error(uploadResult.error || "Image upload failed");
            uploadedUrls.push(uploadResult.url);
          }
        } finally {
          toast.dismiss(uploadToast);
        }
      }

      const response = await fetch(
        editingProduct
          ? `/api/products/${editingProduct._id}`
          : "/api/products",
        {
          method: editingProduct ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            images: [...form.images, ...uploadedUrls],
          }),
        },
      );
      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await response.json()
        : null;
      if (!response.ok)
        throw new Error(data?.error || "Failed to save product");
      toast.success(editingProduct ? "Product updated" : "Product added");
      closeForm();
      await fetchProducts();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return;
    const response = await fetch(`/api/products/${product._id}`, {
      method: "DELETE",
    });
    if (response.ok) {
      setProducts((current) =>
        current.filter((item) => item._id !== product._id),
      );
      setViewingProduct(null);
      toast.success("Product deleted");
    }
  };

  const sizes = form.variants.filter((variant) => variant.type === "size");
  const colors = form.variants.filter((variant) => variant.type === "color");
  const sku =
    form.variants.find((variant) => variant.type === "sku")?.value || "";

  return (
    <div className="mx-auto max-w-7xl pb-12">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Products</h1>
          <p className="mt-1 text-slate-600">
            Manage product details, inventory and variants.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:w-96">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products"
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <span className="text-sm font-medium text-slate-500">
          {filteredProducts.length} product
          {filteredProducts.length === 1 ? "" : "s"}
        </span>
      </div>

      {loading ? (
        <div className="grid h-64 place-items-center text-slate-500">
          <Loader className="h-6 w-6 animate-spin" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Package className="mx-auto mb-3 h-9 w-9 text-slate-300" />
          <p className="font-semibold text-slate-700">
            {search ? "No matching products" : "No products yet"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => {
            const connectedForms = forms.filter((form) => {
              const formProductId =
                typeof form.productId === "object"
                  ? form.productId?._id
                  : form.productId;
              return String(formProductId || "") === String(product._id);
            });
            return (
              <div
                key={product._id}
                className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    setViewingImage(0);
                    setViewingProduct(product);
                  }}
                  className="w-full text-left"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full place-items-center">
                        <Package className="h-12 w-12 text-slate-300" />
                      </div>
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${Number(product.stock) <= Number(product.lowStockAlert) ? "bg-red-50 text-red-700" : "bg-white/95 text-emerald-700"}`}
                    >
                      {Number(product.stock) <= Number(product.lowStockAlert)
                        ? "Low stock"
                        : "In stock"}
                    </span>
                  </div>
                  <div className="p-4">
                    <h2 className="truncate text-[15px] font-bold text-slate-900">
                      {product.name}
                    </h2>
                    {product.description && (
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {product.description}
                      </p>
                    )}
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <p className="text-lg font-black text-slate-950">
                        ৳{Number(product.price || 0).toLocaleString()}
                      </p>
                      <p className="text-xs font-semibold text-slate-500">
                        {product.stock} units
                      </p>
                    </div>
                  </div>
                </button>
                <div className="border-t border-slate-100 px-4 py-3">
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Connected forms
                  </p>
                  {connectedForms.length > 0 ? (
                    <div className="space-y-1">
                      {connectedForms.map((form) => (
                        <Link
                          key={form._id}
                          href={`/${session?.user?.shopName || ""}/order/${form.slug}`}
                          target="_blank"
                          className="block truncate text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                          title={form.title}
                        >
                          {form.title}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No connected form</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={saveProduct}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-xl font-bold text-slate-900">
                {editingProduct ? "Edit Product" : "Add Product"}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Product name *
                </span>
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="e.g. Premium Cotton Shirt"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Price *
                </span>
                <input
                  required
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      price: event.target.value,
                    }))
                  }
                  placeholder="e.g. 1200"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description
                </span>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Describe this product"
                  className="min-h-24 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Product video URL
                </span>
                <input
                  type="url"
                  value={form.videoUrl}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      videoUrl: event.target.value,
                    }))
                  }
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  YouTube, Vimeo, or a direct video link. Video files are not
                  uploaded.
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Stock
                </span>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      stock: event.target.value,
                    }))
                  }
                  placeholder="Available quantity"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Low stock alert
                </span>
                <input
                  type="number"
                  min="0"
                  value={form.lowStockAlert}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      lowStockAlert: event.target.value,
                    }))
                  }
                  placeholder="Alert quantity"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"
                />
              </label>

              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Product images
                </span>
                <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center transition hover:border-blue-400 hover:bg-blue-50">
                  <UploadCloud className="mb-2 h-7 w-7 text-slate-400" />
                  <span className="text-sm font-bold text-slate-700">
                    Select product images
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    Multiple images can be selected
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={selectImages}
                    className="hidden"
                  />
                </label>
                {(form.images.length > 0 || pendingImages.length > 0) && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {form.images.map((url) => (
                      <div key={url} className="relative">
                        <img
                          src={url}
                          alt=""
                          className="h-20 w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              images: current.images.filter(
                                (image) => image !== url,
                              ),
                            }))
                          }
                          className="absolute right-1 top-1 rounded-full bg-white p-1 text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {pendingImages.map((item, index) => (
                      <div key={item.preview} className="relative">
                        <img
                          src={item.preview}
                          alt=""
                          className="h-20 w-full rounded-lg object-cover"
                        />
                        <span className="absolute bottom-1 left-1 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Pending
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(item.preview);
                            setPendingImages((current) =>
                              current.filter((_, i) => i !== index),
                            );
                          }}
                          className="absolute right-1 top-1 rounded-full bg-white p-1 text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 p-4 sm:col-span-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Variants{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Type a size or color and press Enter to add multiple values.
                  </p>
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">
                      Size
                    </span>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <input
                        type="checkbox"
                        checked={sizePrivate}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setSizePrivate(checked);
                          setForm((current) => ({
                            ...current,
                            variants: current.variants.map((item) =>
                              item.type === "size"
                                ? { ...item, isPrivate: checked }
                                : item,
                            ),
                          }));
                        }}
                      />{" "}
                      Private
                    </label>
                  </div>
                  <input
                    value={sizeDraft}
                    onChange={(event) => setSizeDraft(event.target.value)}
                    onKeyDown={(event) =>
                      handleVariantDraftKeyDown(event, "size")
                    }
                    placeholder="e.g. S, M, L — press Enter"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                  {sizes.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sizes.map((variant) => (
                        <span
                          key={variant.value}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold"
                        >
                          {variant.value}
                          <button
                            type="button"
                            onClick={() => removeVariant(variant)}
                            className="text-slate-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">
                      Color
                    </span>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <input
                        type="checkbox"
                        checked={colorPrivate}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setColorPrivate(checked);
                          setForm((current) => ({
                            ...current,
                            variants: current.variants.map((item) =>
                              item.type === "color"
                                ? { ...item, isPrivate: checked }
                                : item,
                            ),
                          }));
                        }}
                      />{" "}
                      Private
                    </label>
                  </div>
                  <input
                    value={colorDraft}
                    onChange={(event) => setColorDraft(event.target.value)}
                    onKeyDown={(event) =>
                      handleVariantDraftKeyDown(event, "color")
                    }
                    placeholder="e.g. Red, Blue — press Enter"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                  {colors.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {colors.map((variant) => (
                        <span
                          key={variant.value}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold"
                        >
                          {variant.value}
                          <button
                            type="button"
                            onClick={() => removeVariant(variant)}
                            className="text-slate-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    SKU
                  </span>
                  <input
                    value={sku}
                    onChange={(event) => updateSku(event.target.value)}
                    placeholder="e.g. SHIRT-BLU-M"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t bg-white px-6 py-4">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border px-4 py-2.5 text-sm font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingProduct
                    ? "Update Product"
                    : "Add Product"}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingProduct && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Product
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  Product Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="rounded-xl border p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-7 overflow-y-auto p-6 md:grid-cols-[1fr_1.1fr]">
              <div>
                <div className="group relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
                  {viewingProduct.images?.[viewingImage] ? (
                    <img
                      src={viewingProduct.images[viewingImage]}
                      alt={viewingProduct.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <Package className="h-16 w-16 text-slate-300" />
                    </div>
                  )}
                  {viewingProduct.images?.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous image"
                        onClick={() =>
                          setViewingImage(
                            (viewingImage - 1 + viewingProduct.images.length) %
                              viewingProduct.images.length,
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 opacity-0 shadow-lg transition group-hover:opacity-100"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next image"
                        onClick={() =>
                          setViewingImage(
                            (viewingImage + 1) % viewingProduct.images.length,
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 opacity-0 shadow-lg transition group-hover:opacity-100"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>
                {viewingProduct.images?.length > 1 && (
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {viewingProduct.images.map((url, index) => (
                      <button
                        type="button"
                        key={url}
                        onClick={() => setViewingImage(index)}
                        className={`overflow-hidden rounded-xl border-2 ${viewingImage === index ? "border-blue-500" : "border-transparent"}`}
                      >
                        <img
                          src={url}
                          alt=""
                          loading="lazy"
                          className="h-16 w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-3xl font-black text-slate-950">
                  {viewingProduct.name}
                </h3>
                <p className="mt-2 text-2xl font-black text-blue-600">
                  ৳{Number(viewingProduct.price || 0).toLocaleString()}
                </p>
                {viewingProduct.description && (
                  <p className="mt-5 text-sm leading-6 text-slate-600">
                    {viewingProduct.description}
                  </p>
                )}
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Stock
                    </p>
                    <p className="mt-1 text-xl font-black text-slate-900">
                      {viewingProduct.stock}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Low stock alert
                    </p>
                    <p className="mt-1 text-xl font-black text-slate-900">
                      {viewingProduct.lowStockAlert}
                    </p>
                  </div>
                </div>
                {viewingProduct.variants?.length > 0 && (
                  <div className="mt-6 space-y-4">
                    {["size", "color", "sku"].map((type) => {
                      const values = viewingProduct.variants.filter(
                        (variant) => variant.type === type,
                      );
                      if (!values.length) return null;
                      return (
                        <div key={type}>
                          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                            {type}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {values.map((variant) => (
                              <span
                                key={`${variant.type}-${variant.value}`}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700"
                              >
                                {variant.value}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => deleteProduct(viewingProduct)}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
              <button
                type="button"
                onClick={() => openEdit(viewingProduct)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"
              >
                <Pencil className="h-4 w-4" /> Edit Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
