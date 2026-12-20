"use client";

import { useState, useRef, useEffect } from "react";
import DOMPurify from "isomorphic-dompurify";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Download,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Maximize2,
  ShoppingBag,
  Lock,
  X,
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { hasFeatureAccess } from "@/lib/planRestrictions";
import {
  calculateOrderItemsTotal,
  getOrderQuantity,
  isQuantityField,
} from "@/lib/orderPricing";

const getVideoEmbed = (url) => {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host.includes("youtube.com")) {
      const id =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/").filter(Boolean).pop();
      return id
        ? {
            type: "iframe",
            src: `https://www.youtube-nocookie.com/embed/${id}`,
          }
        : null;
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      return id
        ? {
            type: "iframe",
            src: `https://www.youtube-nocookie.com/embed/${id}`,
          }
        : null;
    }
    if (host.includes("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop();
      return id
        ? { type: "iframe", src: `https://player.vimeo.com/video/${id}` }
        : null;
    }
  } catch {}
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url)
    ? { type: "video", src: url }
    : { type: "iframe", src: url };
};

// Helper to extract customer info
const extractInfo = (customerData) => {
  const data = customerData || {};
  const entries = Object.entries(data);
  const findValue = (keywords) => {
    const match = entries.find(([key]) =>
      keywords.some((k) => key.toLowerCase().includes(k)),
    );
    return match ? match[1] : null;
  };
  return {
    name:
      findValue(["name", "customer", "full name", "fullname"]) ||
      "Valued Customer",
    phone:
      findValue(["phone", "mobile", "contact", "number", "whatsapp"]) || "N/A",
    address: findValue(["address", "location", "area", "city"]) || "N/A",
  };
};

// UI-only: status -> colours
const STATUS_STYLES = {
  delivered: {
    bar: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  confirmed: {
    bar: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
  },
  cancelled: {
    bar: "bg-red-500",
    badge: "bg-red-50 text-red-700 border-red-200",
  },
  pending: {
    bar: "bg-orange-500",
    badge: "bg-orange-50 text-orange-700 border-orange-200",
  },
};
const getStatusStyle = (status) =>
  STATUS_STYLES[status] || STATUS_STYLES.pending;

export default function PublicOrderForm({ form, user }) {
  const [formData, setFormData] = useState({});
  const [deliveryType, setDeliveryType] = useState("insideCity");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomImage, setZoomImage] = useState(null);
  const [yourOrders, setYourOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [viewMode, setViewMode] = useState("loading"); // 'loading' | 'form' | 'dashboard'
  const [isEditing, setIsEditing] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);

  const isFormValid = () => {
    // Check required form fields
    const requiredFields = form.fields.filter((f) => f.required);
    for (const field of requiredFields) {
      if (
        !formData[field.label] ||
        (Array.isArray(formData[field.label]) &&
          formData[field.label].length === 0)
      ) {
        return false;
      }
    }
    if (getOrderQuantity(form, formData) === null) return false;

    return true;
  };

  const lastTrackedFormId = useRef(null);

  useEffect(() => {
    // Prevent double tallying in StrictMode or if effect re-runs
    if (lastTrackedFormId.current === form._id) return;
    lastTrackedFormId.current = form._id;

    const trackView = async () => {
      try {
        // Generate or get persistent visitorId
        let visitorId = localStorage.getItem("os_vid");
        if (!visitorId) {
          visitorId =
            "v_" +
            Math.random().toString(36).substring(2, 15) +
            Date.now().toString(36);
          localStorage.setItem("os_vid", visitorId);
        }

        // Send tracking request - Server handles 24h throttle and unique visitor logic
        const response = await fetch("/api/forms/stats", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formId: form._id, visitorId }),
        });
        if (!response.ok) {
          console.error("View tracking failed", await response.text());
        }
      } catch (error) {
        console.error("Tracking failed", error);
      }
    };

    trackView();
  }, [form._id]);

  // Order History Logic
  const fetchYourOrders = async () => {
    const shopKey = `os_shop_orders_${user.shopName?.toLowerCase()}`;
    const stored = localStorage.getItem(shopKey);
    if (!stored) return;

    const capabilities = JSON.parse(stored);
    if (!Array.isArray(capabilities) || capabilities.length === 0) return;
    if (capabilities.some((item) => typeof item === "string")) {
      localStorage.removeItem(shopKey);
      return;
    }

    setIsLoadingOrders(true);
    try {
      const res = await fetch("/api/public/orders/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ capabilities }),
      });
      const data = await res.json();
      if (data.orders) setYourOrders(data.orders);
    } catch (e) {
      console.error("Failed to load history");
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const handleEditOrder = (order) => {
    if (order.status !== "pending") {
      toast.error("Cannot edit this order after confirmation.");
      return;
    }

    // Populate form data
    setFormData(order.customerData || {});
    setPaymentMethod(order.paymentMethod);

    // Determine delivery type based on charge
    const insideCharge = form.deliveryCharges?.insideCity || 0;
    const outsideCharge = form.deliveryCharges?.outsideCity || 0;
    // Simple heuristic: match charge. If matches inside, use inside. Else default to outside or keep current if 0.
    if (order.deliveryCharge === insideCharge) setDeliveryType("insideCity");
    else if (order.deliveryCharge === outsideCharge)
      setDeliveryType("outsideCity");

    setEditingOrderId(order._id);
    setIsEditing(true);
    setViewMode("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelOrder = async (orderId) => {
    if (
      !confirm(
        "Are you sure you want to cancel this order? This action cannot be undone.",
      )
    )
      return;

    setIsLoadingOrders(true);
    try {
      const res = await fetch("/api/public/orders/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          capability: (() => {
            const stored = JSON.parse(localStorage.getItem(`os_shop_orders_${user.shopName?.toLowerCase()}`) || "[]");
            return stored.find((item) => item.orderId === orderId)?.capability;
          })(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Order cancelled successfully");
        fetchYourOrders(); // Refresh list to show updated status
        // If the current order view is the dashboard for this order, refresh that too
        if (orderComplete && orderComplete._id === orderId) {
          setOrderComplete({ ...orderComplete, status: "cancelled" });
        }
      } else {
        toast.error(data.error || "Failed to cancel order");
      }
    } catch (e) {
      toast.error("Failed to cancel order");
    } finally {
      setIsLoadingOrders(false);
    }
  };

  useEffect(() => {
    // Initial View Logic
    const shopKey = `os_shop_orders_${user.shopName?.toLowerCase()}`;
    const stored = localStorage.getItem(shopKey);
    if (stored) {
      const capabilities = JSON.parse(stored);
      if (Array.isArray(capabilities) && capabilities.length > 0 && capabilities.every((item) => typeof item !== "string")) {
        // Fetch orders to check status
        setIsLoadingOrders(true);
        fetch("/api/public/orders/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ capabilities }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.orders) {
              setYourOrders(data.orders);
              // Check for any active order
              const activeOrder = data.orders.find((o) =>
                ["pending", "confirmed"].includes(o.status),
              );

              // If URL forces edit mode? No, relying on state.
              // If active order exists, SHOW DASHBOARD. Even if they want to order, they can't until it's done.
              // If NO active order, they can see form (unless they click edit later).

              if (activeOrder) {
                setViewMode("dashboard");
                // Set orderComplete to active order so it shows in the main card
                setOrderComplete(activeOrder);
              } else {
                setViewMode("form");
              }
            } else {
              setViewMode("form");
            }
          })
          .catch(() => setViewMode("form"))
          .finally(() => setIsLoadingOrders(false));
      } else {
        setViewMode("form");
      }
    } else {
      setViewMode("form");
    }
  }, []);

  const saveOrderLocally = (orderId, capability) => {
    const shopKey = `os_shop_orders_${user.shopName?.toLowerCase()}`;
    const stored = localStorage.getItem(shopKey);
    let capabilities = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(capabilities)) capabilities = [];
    if (!capabilities.some((item) => item.orderId === orderId)) {
      capabilities = [{ orderId, capability }, ...capabilities];
      localStorage.setItem(shopKey, JSON.stringify(capabilities));
    }
    fetchYourOrders();
  };

  const userPlan = user?.plan || "free";
  const canUseCustomBranding = hasFeatureAccess(userPlan, "customBranding");
  const showShohojBranding = hasFeatureAccess(userPlan, "brandedInvoice");

  const branding =
    canUseCustomBranding && user.branding
      ? user.branding
      : {
          businessName: "OrderShohoj",
          logo: "/logo.png",
          primaryColor: "#2563eb",
        };
  const primaryColor = branding.primaryColor || "#2563eb";
  const invoiceRef = useRef(null);

  const handleInputChange = (label, value) => {
    setFormData((prev) => ({ ...prev, [label]: value }));
  };

  const handleCheckboxChange = (label, option, checked) => {
    setFormData((prev) => {
      const currentValues = Array.isArray(prev[label]) ? prev[label] : [];
      if (checked) {
        return { ...prev, [label]: [...currentValues, option] };
      } else {
        return { ...prev, [label]: currentValues.filter((v) => v !== option) };
      }
    });
  };

  const calculateTotal = () => {
    const quantity = getOrderQuantity(form, formData) || 1;
    const basePrice = calculateOrderItemsTotal(form.price, quantity);
    const charge = form.deliveryCharges?.[deliveryType] || 0;
    return basePrice + charge;
  };

  const generateInvoiceHTML = (order) => {
    const customer = extractInfo(order.customerData);
    const charge = order.deliveryCharge || 0;
    const total = (order.totalAmount || 0) + charge;
    const productName =
      order.formId?.productName ||
      order.formId?.title ||
      form.productName ||
      form.title;

    return `
<div style="font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; line-height: 1.2;">

  <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 40px;">

    <div style="display: flex; align-items: center; gap: 12px;">
      ${branding.logo ? `<img src="${branding.logo}" style="height: 40px; width: auto; object-fit: contain; display: block;" />` : ""}
      <span style="font-size: 22px; font-weight: 800; color: ${primaryColor}; margin: 0; padding: 0; line-height: 1;">
        ${branding.businessName}
      </span>
    </div>

    <h1 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0; padding: 0; line-height: 1; text-transform: uppercase; letter-spacing: 1px;">
      INVOICE
    </h1>
  </div>

  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 40px;">
    <div>
      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 10px;">Billed To</div>
      <div style="background: #f8fafc; padding: 18px; border-radius: 12px; border: 1px solid #f1f5f9; min-height: 80px;">
        <strong style="font-size: 16px; color: #0f172a; display: block; margin-bottom: 4px;">${customer.name}</strong>
        <span style="color: #64748b; font-size: 14px; display: block;">${customer.phone}</span>
        <span style="color: #64748b; font-size: 14px; display: block;">${customer.address}</span>
      </div>
    </div>
    <div>
      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 10px;">Order Info</div>
      <div style="background: #f8fafc; padding: 18px; border-radius: 12px; border: 1px solid #f1f5f9; min-height: 80px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 14px;">
          <span style="color: #64748b;">Order ID:</span>
          <strong style="color: #0f172a;">#${order._id.slice(-6).toUpperCase()}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 14px;">
          <span style="color: #64748b;">Date:</span>
          <strong style="color: #0f172a;">${new Date(order.createdAt).toLocaleDateString()}</strong>
        </div>
      </div>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse;">
    <thead>
      <tr style="border-bottom: 2px solid #f1f5f9;">
        <th style="text-align: left; padding: 12px; color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">Description</th>
        <th style="text-align: right; padding: 12px; color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding: 20px 12px; border-bottom: 1px solid #f1f5f9;">
          <strong style="color: #0f172a; font-size: 15px;">Product Price</strong>
        </td>
        <td style="padding: 20px 12px; border-bottom: 1px solid #f1f5f9; text-align: right; font-weight: 700; color: #0f172a; font-size: 15px;">৳${order.totalAmount?.toLocaleString()}</td>
      </tr>
      <tr>
        <td style="padding: 16px 12px; color: #64748b; font-size: 14px;">Delivery Charge</td>
        <td style="padding: 16px 12px; text-align: right; font-weight: 600; color: #0f172a; font-size: 14px;">৳${charge.toLocaleString()}</td>
      </tr>
    </tbody>
  </table>

  <div style="display: flex; flex-direction: column; align-items: flex-end; margin-top: 30px;">
    <div style="display: flex; justify-content: space-between; width: 260px; font-size: 20px; font-weight: 800; color: ${primaryColor}; border-top: 3px solid #f1f5f9; padding-top: 15px;">
      <span>Total Amount</span>
      <span>৳${total.toLocaleString()}</span>
    </div>
  </div>
</div>
`;
  };

  const downloadInvoice = async (orderToDownload) => {
    const order = orderToDownload || orderComplete;
    if (!order) return;

    const toastId = toast.loading("Generating PDF...");

    try {
      // Create a temporary container for the invoice
      const element = document.createElement("div");
      element.style.position = "absolute";
      element.style.left = "-9999px";
      element.style.top = "0";
      element.innerHTML = generateInvoiceHTML(order);
      document.body.appendChild(element);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice-${order._id.slice(-6).toUpperCase()}.pdf`);

      document.body.removeChild(element);
      toast.success("Invoice downloaded!", { id: toastId });
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF", { id: toastId });
    }
  };

  const printInvoice = () => {
    const invoiceWindow = window.open("", "_blank");
    invoiceWindow.document.write(`
      <html>
        <head><title>Invoice #${orderComplete._id.slice(-6).toUpperCase()}</title></head>
        <body style="margin: 0; background: #f8fafc;">
          ${generateInvoiceHTML(orderComplete)}
          <script>window.print();</script>
        </body>
      </html>
    `);
    invoiceWindow.document.close();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      let res;
      if (isEditing && editingOrderId) {
        // UPDATE EXISTING ORDER
        res = await fetch("/api/public/orders/update", {
          method: "POST", // Using POST for update route as per convention in Next.js App Router for custom actions usually
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: editingOrderId,
            capability: (() => {
              const stored = JSON.parse(localStorage.getItem(`os_shop_orders_${user.shopName?.toLowerCase()}`) || "[]");
              return stored.find((item) => item.orderId === editingOrderId)?.capability;
            })(),
            customerData: formData,
            paymentMethod,
            deliveryType: deliveryType, // Passing type so backend can calculate charge
          }),
        });
      } else {
        // NEW ORDER
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            formId: form._id,
            customerData: formData,
            paymentMethod,
            deliveryCharge: form.deliveryCharges?.[deliveryType] || 0,
          }),
        });
      }

      const data = await res.json();
      if (res.ok) {
        if (isEditing) {
          toast.success("Order updated successfully!");
          setIsEditing(false);
          setEditingOrderId(null);
          // Don't reset form, just go to dashboard
          setOrderComplete(data.order); // Update the success view with new data
        } else {
          setOrderComplete(data.order);
          saveOrderLocally(data.order._id, data.capability);
          toast.success("Order placed successfully!");
        }
        setViewMode("dashboard");
        window.scrollTo({ top: 0, behavior: "smooth" });
        fetchYourOrders(); // Refresh list
      } else {
        toast.error(data.error || "Failed to place order");
      }
    } catch (error) {
      toast.error("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------- Shared UI pieces (presentation only) ----------
  const BrandLogo = ({ size = "md" }) => (
    <div className="flex items-center gap-2.5 min-w-0">
      {branding.logo ? (
        <img
          src={branding.logo}
          alt="Logo"
          className={`${size === "lg" ? "h-10" : "h-8"} w-auto object-contain shrink-0`}
        />
      ) : (
        <div
          className={`${size === "lg" ? "w-10 h-10" : "w-8 h-8"} rounded-lg flex items-center justify-center text-white shrink-0`}
          style={{ backgroundColor: primaryColor }}
        >
          <ShoppingBag size={size === "lg" ? 20 : 16} />
        </div>
      )}
      <span
        className={`${size === "lg" ? "text-2xl" : "text-lg sm:text-xl"} font-extrabold tracking-tight text-slate-900 truncate`}
      >
        {branding.businessName === "OrderShohoj" ? (
          <>
            Order<span style={{ color: primaryColor }}>Shohoj</span>
          </>
        ) : (
          branding.businessName
        )}
      </span>
    </div>
  );

  const SectionTitle = ({ step, children }) => (
    <div className="flex items-center gap-3 mb-4">
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
        style={{ backgroundColor: primaryColor }}
      >
        {step}
      </span>
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
        {children}
      </h3>
    </div>
  );

  if (viewMode === "loading") {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div
          className="w-8 h-8 border-[3px] border-t-transparent rounded-full animate-spin"
          style={{ borderColor: primaryColor, borderTopColor: "transparent" }}
        ></div>
      </div>
    );
  }

  const globalStyles = (
    <style jsx global>{`
      .no-scrollbar::-webkit-scrollbar {
        display: none;
      }
      .no-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
      .os-input {
        width: 100%;
        padding: 0.8rem 1rem;
        background: #fff;
        border: 1.5px solid #e2e8f0;
        border-radius: 0.75rem;
        font-size: 1rem;
        line-height: 1.4;
        color: #0f172a;
        outline: none;
        transition:
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .os-input::placeholder {
        color: #94a3b8;
      }
      .os-input:hover {
        border-color: #cbd5e1;
      }
      .os-input:focus {
        border-color: var(--os-primary);
        box-shadow: 0 0 0 4px
          color-mix(in srgb, var(--os-primary) 15%, transparent);
      }
      @media (min-width: 640px) {
        .os-input {
          font-size: 0.9375rem;
        }
      }
    `}</style>
  );

  if (viewMode === "dashboard") {
    return (
      <div
        className="min-h-screen bg-slate-50 py-6 sm:py-12 px-4 font-sans text-slate-900"
        style={{ "--os-primary": primaryColor }}
      >
        <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="flex items-center justify-center pb-2">
            <BrandLogo size="lg" />
          </div>

          {/* Important Notice - Top Priority */}
          <div className="bg-amber-50 border border-amber-200 p-4 sm:p-6 rounded-2xl">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="p-2 bg-amber-100 rounded-xl text-amber-600 shrink-0">
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-amber-900 font-bold uppercase text-xs tracking-widest mb-1.5">
                  Notice from Shop
                </h3>
                <div
                  className="text-sm font-medium text-amber-800 prose prose-sm max-w-none break-words whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(
                      form.settings?.importantNote ||
                        "Our representative will call you within 24 hours to confirm your order. Please ensure to pick up the call, or the order may be cancelled.",
                    ),
                  }}
                />
              </div>
            </div>
          </div>

          {form.settings?.flashSale?.enabled &&
            form.settings.flashSale.endDate &&
            new Date(form.settings.flashSale.endDate).getTime() >
              Date.now() && (
              <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
                  Flash Sale
                </p>
                <p className="mt-1 font-semibold text-orange-900">
                  Ends{" "}
                  {new Date(form.settings.flashSale.endDate).toLocaleString()}
                </p>
              </div>
            )}

          {/* Success Card */}
          {orderComplete && (
            <div className="bg-white rounded-2xl p-5 sm:p-7 shadow-sm border border-slate-200 animate-in slide-in-from-top-4 duration-500">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-slate-100 pb-5 mb-5">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center border-2 border-green-100 shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      Order Successful!
                    </h2>
                    <p className="text-slate-500 text-sm">
                      Order #{orderComplete._id.slice(-6).toUpperCase()}
                    </p>
                  </div>
                </div>
                {form.settings?.invoice?.enabled && (
                  <button
                    onClick={() => downloadInvoice(orderComplete)}
                    className="w-full sm:w-auto px-5 py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2 text-sm"
                  >
                    <Download size={16} />
                    Download Invoice
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="block text-slate-400 font-semibold text-[11px] uppercase tracking-wider mb-1">
                    Total Amount
                  </span>
                  <span className="block text-slate-900 font-extrabold text-lg">
                    ৳
                    {(
                      (orderComplete.totalAmount || 0) +
                      (orderComplete.deliveryCharge || 0)
                    ).toLocaleString()}
                  </span>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="block text-slate-400 font-semibold text-[11px] uppercase tracking-wider mb-1">
                    Order Status
                  </span>
                  <span className="block text-slate-900 font-extrabold text-lg capitalize">
                    {orderComplete.status}
                  </span>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 col-span-2 sm:col-span-1">
                  <span className="block text-slate-400 font-semibold text-[11px] uppercase tracking-wider mb-1">
                    Payment Method
                  </span>
                  <span className="block text-slate-900 font-extrabold text-lg">
                    {orderComplete.paymentMethod === "cod"
                      ? "COD"
                      : orderComplete.paymentMethod.toUpperCase()}
                  </span>
                </div>
              </div>

              {orderComplete.status === "pending" && (
                <button
                  onClick={() => handleCancelOrder(orderComplete._id)}
                  className="mt-5 w-full py-3 bg-red-50 text-red-600 font-bold rounded-xl border border-red-100 hover:bg-red-100 transition-all active:scale-[0.98] text-sm uppercase tracking-wider"
                >
                  Cancel Order
                </button>
              )}
            </div>
          )}

          {/* Recent Orders List */}
          <div>
            <div className="flex items-center justify-between mb-4 px-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Your Orders
              </h3>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                {yourOrders.length} total
              </span>
            </div>

            {!isLoadingOrders && yourOrders.length > 0 ? (
              <div className="space-y-4">
                {yourOrders.map((order) => {
                  const style = getStatusStyle(order.status);
                  return (
                    <div
                      key={order._id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                    >
                      <div className="flex">
                        <div className={`w-1.5 shrink-0 ${style.bar}`} />
                        <div className="flex-1 min-w-0 p-4 sm:p-5">
                          {/* Header: ID, Status, Date */}
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <span className="font-mono font-bold text-slate-600 text-xs bg-slate-100 px-2 py-1 rounded-md">
                              #{order._id.slice(-6).toUpperCase()}
                            </span>
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${style.badge}`}
                            >
                              {order.status}
                            </span>
                            {order.isEdited && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700">
                                Edited
                              </span>
                            )}
                            <span className="text-xs text-slate-400 font-medium ml-auto">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Product & Amount */}
                          <div className="flex justify-between items-start gap-3 mt-3">
                            <h4 className="font-bold text-slate-900 text-base leading-snug">
                              {order.formId?.productName ||
                                order.formId?.title ||
                                "Product"}
                            </h4>
                            <span className="font-extrabold text-slate-900 whitespace-nowrap">
                              ৳
                              {(
                                (order.totalAmount || 0) +
                                (order.deliveryCharge || 0)
                              ).toLocaleString()}
                            </span>
                          </div>

                          {/* Customer Details Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-100 mt-3">
                            {Object.entries(order.customerData || {}).map(
                              ([key, val]) => (
                                <div key={key} className="min-w-0">
                                  <span className="block font-semibold text-slate-400 uppercase text-[10px] tracking-wider">
                                    {key}
                                  </span>
                                  <span className="block leading-snug break-words">
                                    {val?.toString()}
                                  </span>
                                </div>
                              ),
                            )}
                            {order.paymentMethod && (
                              <div className="sm:col-span-2 border-t border-slate-200 pt-2 mt-1 flex items-center gap-2">
                                <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">
                                  Payment
                                </span>
                                <span
                                  className="uppercase font-bold text-[11px] px-2 py-0.5 rounded-md text-white"
                                  style={{ backgroundColor: primaryColor }}
                                >
                                  {order.paymentMethod}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          {(order.status === "pending" ||
                            form.settings?.invoice?.enabled) && (
                            <div className="flex flex-col sm:flex-row gap-2 mt-4">
                              {order.status === "pending" && (
                                <button
                                  onClick={() => handleEditOrder(order)}
                                  className="flex-1 px-4 py-2.5 bg-slate-900 text-white text-xs font-bold uppercase tracking-wide rounded-xl hover:bg-slate-800 transition-all"
                                >
                                  Edit Order
                                </button>
                              )}
                              {order.status === "pending" && (
                                <button
                                  onClick={() => handleCancelOrder(order._id)}
                                  className="flex-1 px-4 py-2.5 bg-red-50 text-red-600 text-xs font-bold uppercase tracking-wide rounded-xl border border-red-100 hover:bg-red-100 transition-all"
                                >
                                  Cancel Order
                                </button>
                              )}
                              {form.settings?.invoice?.enabled && (
                                <button
                                  onClick={() => downloadInvoice(order)}
                                  className="flex-1 px-4 py-2.5 bg-white text-slate-700 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                                >
                                  <Download size={14} />
                                  Invoice
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 sm:p-12 text-center">
                <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                <p className="text-slate-400 text-sm font-medium">
                  No previous orders found on this device.
                </p>
              </div>
            )}
          </div>

          {/* Place New Order Action */}
          <div className="pt-2 pb-6">
            <button
              disabled={true}
              className="w-full py-4 text-slate-400 bg-slate-100 font-bold text-base sm:text-lg rounded-2xl cursor-not-allowed flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-5 h-5" />
              Pending Order Exists
            </button>
          </div>

          {showShohojBranding && (
            <p className="text-center text-[10px] uppercase tracking-widest text-slate-400 font-bold">
              Powered by OrderShohoj
            </p>
          )}
        </div>
        {globalStyles}
      </div>
    );
  }

  const video = form.videoUrl ? getVideoEmbed(form.videoUrl) : null;
  const quantityForSummary = getOrderQuantity(form, formData) || 1;
  const itemsTotal = calculateOrderItemsTotal(form.price, quantityForSummary);
  const deliveryChargeForSummary = form.deliveryCharges?.[deliveryType] || 0;

  return (
    <div
      className="min-h-screen bg-slate-50 py-5 sm:py-10 lg:py-14 px-4 font-sans text-slate-900"
      style={{ "--os-primary": primaryColor }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Top Branding Section */}
        <div className="flex items-center justify-between gap-3 mb-5 sm:mb-8 bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm">
          <BrandLogo />
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-slate-500 shrink-0">
            <Lock size={13} style={{ color: primaryColor }} />
            <span className="hidden sm:inline">Secure Checkout</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-start">
          {/* Left Side: Product Details */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-6">
            <div className="bg-white p-4 sm:p-6 border border-slate-200 shadow-sm rounded-2xl">
              {form.images?.length > 0 && (
                <div className="mb-5 space-y-3">
                  <div className="relative aspect-square bg-slate-50 border border-slate-100 rounded-xl overflow-hidden group">
                    <img
                      src={form.images[activeImage]}
                      alt="Product"
                      loading={activeImage === 0 ? "eager" : "lazy"}
                      fetchPriority={activeImage === 0 ? "high" : "auto"}
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    {form.images.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous image"
                          onClick={() =>
                            setActiveImage(
                              (activeImage - 1 + form.images.length) %
                                form.images.length,
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/95 rounded-full shadow-lg transition-opacity opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label="Next image"
                          onClick={() =>
                            setActiveImage(
                              (activeImage + 1) % form.images.length,
                            )
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/95 rounded-full shadow-lg transition-opacity opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                        >
                          <ChevronRight size={18} />
                        </button>
                        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white">
                          {activeImage + 1} / {form.images.length}
                        </span>
                      </>
                    )}
                    <button
                      type="button"
                      aria-label="Zoom image"
                      onClick={() => setZoomImage(form.images[activeImage])}
                      className="absolute top-3 right-3 p-2 bg-white/95 shadow-md rounded-full transition-opacity opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                    >
                      <Maximize2 size={16} className="text-slate-700" />
                    </button>
                  </div>
                  {form.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                      {form.images.map((img, i) => (
                        <button
                          type="button"
                          key={i}
                          onClick={() => setActiveImage(i)}
                          className="w-14 h-14 sm:w-16 sm:h-16 border-2 rounded-lg overflow-hidden flex-shrink-0 transition-all"
                          style={{
                            borderColor:
                              activeImage === i ? primaryColor : "transparent",
                            opacity: activeImage === i ? 1 : 0.65,
                          }}
                        >
                          <img
                            src={img}
                            className="w-full h-full object-cover"
                            alt=""
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <h3
                className="text-[11px] font-bold uppercase tracking-widest mb-2"
                style={{ color: primaryColor }}
              >
                Item Details
              </h3>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2 leading-tight">
                {form.productName || form.title}
              </h1>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4">
                ৳{form.price?.toLocaleString()}
              </div>
              <div className="text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-4 whitespace-pre-line">
                {form.productDescription ||
                  "High quality product available for immediate shipping."}
              </div>
              {form.publicVariants?.length > 0 && (
                <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                  {["size", "color"].map((type) => {
                    const values = form.publicVariants.filter(
                      (variant) => variant.type === type,
                    );
                    return values.length ? (
                      <div key={type}>
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          {type}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {values.map((variant) => (
                            <span
                              key={`${type}-${variant.value}`}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-semibold text-slate-700"
                            >
                              {variant.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })}
                </div>
              )}
            </div>

            {/* Product Video - its own card right under the product details */}
            {video && (
              <div className="bg-white p-4 sm:p-6 border border-slate-200 shadow-sm rounded-2xl">
                <h3
                  className="text-[11px] font-bold uppercase tracking-widest mb-3"
                  style={{ color: primaryColor }}
                >
                  Product Video
                </h3>
                <div className="relative w-full overflow-hidden rounded-xl bg-black aspect-video">
                  {video.type === "video" ? (
                    <video
                      src={video.src}
                      controls
                      playsInline
                      preload="metadata"
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  ) : (
                    <iframe
                      src={video.src}
                      title="Product video"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Side: Form */}
          <div className="lg:col-span-7 bg-white p-5 sm:p-8 lg:p-10 border border-slate-200 shadow-sm rounded-2xl">
            <header className="mb-6 sm:mb-8 border-b border-slate-100 pb-5 sm:pb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {isEditing
                  ? `Edit Order #${editingOrderId?.slice(-6).toUpperCase()}`
                  : form.title || "Order & Shipping Form"}
              </h2>
              <p className="text-slate-500 text-sm mt-2">
                {form.description ||
                  "Please fill out the form below to complete your order."}
              </p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Step 1: Details */}
              <section>
                <SectionTitle step={1}>Your Details</SectionTitle>
                <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2">
                  {[...form.fields]
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <div
                        key={field.id || field._id}
                        className={
                          field.type === "textarea" ||
                          field.type === "checkbox" ||
                          field.label.toLowerCase().includes("address")
                            ? "sm:col-span-2"
                            : ""
                        }
                      >
                        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1.5">
                          {field.label}{" "}
                          {field.required && (
                            <span className="text-red-500">*</span>
                          )}
                        </label>

                        {field.type === "textarea" ? (
                          <textarea
                            required={field.required}
                            value={formData[field.label] || ""}
                            onChange={(e) =>
                              handleInputChange(field.label, e.target.value)
                            }
                            placeholder={
                              field.placeholder || "Enter your full address"
                            }
                            rows={3}
                            className="os-input resize-none"
                          />
                        ) : isQuantityField(field) ? (
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            inputMode="numeric"
                            value={formData[field.label] ?? ""}
                            onChange={(e) =>
                              handleInputChange(field.label, e.target.value)
                            }
                            placeholder={field.placeholder || "Enter quantity"}
                            className="os-input"
                          />
                        ) : field.type === "dropdown" ? (
                          <div className="relative">
                            <select
                              required={field.required}
                              value={formData[field.label] || ""}
                              onChange={(e) =>
                                handleInputChange(field.label, e.target.value)
                              }
                              className="os-input appearance-none pr-10"
                            >
                              <option value="">Select {field.label}</option>
                              {field.options?.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              size={18}
                              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                          </div>
                        ) : field.type === "checkbox" ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {field.options?.map((opt, i) => {
                              const isChecked = (
                                formData[field.label] || []
                              ).includes(opt);
                              return (
                                <label
                                  key={i}
                                  className="flex items-center gap-3 p-3.5 border-[1.5px] rounded-xl cursor-pointer transition-all active:scale-[0.98]"
                                  style={{
                                    borderColor: isChecked
                                      ? primaryColor
                                      : "#e2e8f0",
                                    backgroundColor: isChecked
                                      ? `${primaryColor}0D`
                                      : "white",
                                  }}
                                >
                                  <div
                                    className="w-5 h-5 shrink-0 rounded-md border-2 flex items-center justify-center transition-all"
                                    style={{
                                      backgroundColor: isChecked
                                        ? primaryColor
                                        : "white",
                                      borderColor: isChecked
                                        ? primaryColor
                                        : "#cbd5e1",
                                    }}
                                  >
                                    {isChecked && (
                                      <CheckCircle2
                                        size={12}
                                        className="text-white"
                                      />
                                    )}
                                  </div>
                                  <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={isChecked}
                                    onChange={(e) =>
                                      handleCheckboxChange(
                                        field.label,
                                        opt,
                                        e.target.checked,
                                      )
                                    }
                                  />
                                  <span
                                    className={`text-sm font-semibold ${isChecked ? "text-slate-900" : "text-slate-600"}`}
                                  >
                                    {opt}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <input
                            type={field.type === "number" ? "number" : "text"}
                            required={field.required}
                            value={formData[field.label] || ""}
                            onChange={(e) =>
                              handleInputChange(field.label, e.target.value)
                            }
                            placeholder={
                              field.placeholder || `Enter ${field.label}`
                            }
                            className="os-input"
                          />
                        )}
                      </div>
                    ))}
                </div>
              </section>

              {/* Step 2: Delivery Zone */}
              <section>
                <SectionTitle step={2}>Delivery Zone</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: "insideCity", label: "Inside Dhaka" },
                    { key: "outsideCity", label: "Outside Dhaka" },
                  ].map((zone) => {
                    const selected = deliveryType === zone.key;
                    return (
                      <button
                        key={zone.key}
                        type="button"
                        onClick={() => setDeliveryType(zone.key)}
                        className="flex items-center justify-between gap-3 rounded-xl border-[1.5px] px-4 py-3.5 text-left transition-all active:scale-[0.98]"
                        style={{
                          borderColor: selected ? primaryColor : "#e2e8f0",
                          backgroundColor: selected
                            ? `${primaryColor}0D`
                            : "white",
                        }}
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
                            style={{
                              borderColor: selected ? primaryColor : "#cbd5e1",
                            }}
                          >
                            {selected && (
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: primaryColor }}
                              />
                            )}
                          </span>
                          <span className="text-sm font-semibold text-slate-800">
                            {zone.label}
                          </span>
                        </span>
                        <span
                          className="text-sm font-bold"
                          style={{ color: selected ? primaryColor : "#64748b" }}
                        >
                          ৳{form.deliveryCharges?.[zone.key] || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 3: Payment */}
              <section>
                <SectionTitle step={3}>Payment Method</SectionTitle>
                <div className="space-y-3">
                  <label
                    className="flex items-center gap-3 p-4 border-[1.5px] rounded-xl cursor-pointer transition-all"
                    style={{
                      borderColor:
                        paymentMethod === "cod" ? primaryColor : "#e2e8f0",
                      backgroundColor:
                        paymentMethod === "cod" ? `${primaryColor}0D` : "white",
                    }}
                  >
                    <input
                      type="radio"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="w-4 h-4"
                      style={{ accentColor: primaryColor }}
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      Cash on Delivery
                    </span>
                  </label>

                  {form.settings?.paymentMethods?.cod?.description?.trim() && (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-600 leading-relaxed">
                      {form.settings.paymentMethods.cod.description}
                    </p>
                  )}
                </div>
              </section>

              {/* Order Summary + Submit */}
              <div className="space-y-5 pt-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Product Price</span>
                    <span className="font-semibold text-slate-800">
                      ৳{itemsTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Charge</span>
                    <span className="font-semibold text-slate-800">
                      ৳{deliveryChargeForSummary.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                    <span className="font-bold text-slate-900">
                      Total Amount Payable
                    </span>
                    <span
                      className="text-xl sm:text-2xl font-extrabold"
                      style={{ color: primaryColor }}
                    >
                      ৳{calculateTotal().toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !isFormValid()}
                  className="w-full py-4 text-white font-bold text-base sm:text-lg rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {isSubmitting ? (
                    "Processing..."
                  ) : (
                    <>
                      CONFIRM ORDER <ChevronRight size={20} />
                    </>
                  )}
                </button>
                {showShohojBranding && (
                  <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    Secure Checkout Powered by OrderShohoj
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {zoomImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomImage(null)}
            className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => setZoomImage(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/90 text-slate-800 shadow-lg"
            >
              <X size={20} />
            </button>
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              src={zoomImage}
              className="max-h-full max-w-full rounded-lg shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* WhatsApp Button */}
      {form.settings?.whatsapp?.enabled &&
        hasFeatureAccess(userPlan, "whatsappButton") && (
          <a
            href={`https://wa.me/${form.settings.whatsapp.number.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-[90] w-14 h-14 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-2xl transition-all hover:scale-110 active:scale-95 group"
            title="Chat with us on WhatsApp"
          >
            <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            <span className="absolute right-16 bg-white text-slate-900 px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-slate-100">
              Need help? Chat with us
            </span>
          </a>
        )}

      {globalStyles}
    </div>
  );
}
