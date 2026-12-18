"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  Loader,
  Filter,
  Search,
  Calendar,
  Download,
  X,
  User,
  Phone,
  MapPin,
  CreditCard,
  ChevronRight,
  RotateCcw,
  Plus,
  CheckCircle2,
  RefreshCw,
  FileDown,
} from "lucide-react";
import { hasFeatureAccess } from "@/lib/planRestrictions";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// Helper to extract customer info from dynamic customerData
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

function OrdersContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    formId: "",
    status: "",
    dateRange: "all", // all, today, week, month
    search: "",
  });
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [selectedOrderForModal, setSelectedOrderForModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const [hiddenOrdersCount, setHiddenOrdersCount] = useState(0);
  const [showManualOrder, setShowManualOrder] = useState(false);
  const [manualOrder, setManualOrder] = useState({
    formId: "",
    name: "",
    phone: "",
    address: "",
    quantity: 1,
    paymentMethod: "COD",
  });

  // Read status from URL parameters
  useEffect(() => {
    const statusParam = searchParams.get("status");
    if (statusParam) {
      setFilter((prev) => ({ ...prev, status: statusParam }));
    }
  }, [searchParams]);

  useEffect(() => {
    fetchForms();
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    let result = [...orders];

    if (filter.formId) {
      result = result.filter((o) => o.formId?._id === filter.formId);
    }

    if (filter.status) {
      if (filter.status === "edited") {
        result = result.filter((o) => o.isEdited);
      } else {
        result = result.filter((o) => o.status === filter.status);
      }
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter((o) => {
        const info = extractInfo(o.customerData);
        return (
          info.name.toLowerCase().includes(q) ||
          info.phone.toString().includes(q) ||
          o._id.slice(-6).includes(q)
        );
      });
    }

    const now = new Date();
    if (filter.dateRange === "today") {
      result = result.filter(
        (o) => new Date(o.createdAt).toDateString() === now.toDateString(),
      );
    } else if (filter.dateRange === "week") {
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      result = result.filter((o) => new Date(o.createdAt) >= oneWeekAgo);
    } else if (filter.dateRange === "month") {
      const monthStart = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        now.getDate(),
      );
      result = result.filter((o) => new Date(o.createdAt) >= monthStart);
    }

    return result;
  }, [orders, filter]);

  // Pagination logic
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, currentPage]);

  useEffect(() => {
    setCurrentPage(1); // Reset to page 1 when filters change
  }, [filter]);

  useEffect(() => {
    setShowBulkActions(selectedOrders.length > 0);
  }, [selectedOrders]);

  const fetchForms = async () => {
    try {
      const res = await fetch("/api/forms");
      const data = await res.json();
      setForms(data.forms || []);
    } catch (error) {
      console.error("Failed to fetch forms:", error);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/orders`);
      const data = await res.json();
      setOrders(data.orders || []);
      setHiddenOrdersCount(data.hiddenOrdersCount || 0);
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const submitManualOrder = async (event) => {
    event.preventDefault();
    if (!manualOrder.formId) return toast.error("Please select a form");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formId: manualOrder.formId,
          customerData: {
            "Customer Name": manualOrder.name,
            "Mobile Number": manualOrder.phone,
            "Full Address": manualOrder.address,
            "Quantity": Number(manualOrder.quantity) || 1,
          },
          paymentMethod: manualOrder.paymentMethod,
          manual: true,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to add order");
      toast.success("Order added");
      setShowManualOrder(false);
      setManualOrder({
        formId: "",
        name: "",
        phone: "",
        address: "",
        quantity: 1,
        paymentMethod: "COD",
      });
      await fetchOrders();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId ? { ...o, status: newStatus } : o,
          ),
        );
        if (selectedOrderForModal && selectedOrderForModal._id === orderId) {
          setSelectedOrderForModal((prev) => ({ ...prev, status: newStatus }));
        }
        toast.success(`Order status updated to ${newStatus}`);
      }
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleBulkStatusUpdate = async (newStatus) => {
    if (!confirm(`Update ${selectedOrders.length} orders to ${newStatus}?`))
      return;

    for (const id of selectedOrders) {
      await updateStatus(id, newStatus);
    }
    setSelectedOrders([]);
  };

  const toggleSelectOrder = (id) => {
    if (selectedOrders.includes(id)) {
      setSelectedOrders((prev) => prev.filter((o) => o !== id));
    } else {
      setSelectedOrders((prev) => [...prev, id]);
    }
  };

  const selectAll = () => {
    if (selectedOrders.length === filteredOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(filteredOrders.map((o) => o._id));
    }
  };

  const generateInvoiceHTML = (order) => {
    const customer = extractInfo(order.customerData);
    const charge = order.deliveryCharge || 0;
    const total = (order.totalAmount || 0) + charge;

    const userPlan = session?.user?.plan || "free";
    const canUseCustomBranding = hasFeatureAccess(userPlan, "customBranding");

    const branding =
      canUseCustomBranding && session?.user?.branding
        ? session.user.branding
        : {
            businessName: "OrderShohoz",
            logo: "/logo.jpg",
            primaryColor: "#2563eb",
          };
    const primaryColor = branding.primaryColor || "#2563eb";

    return `
      <div class="invoice-container" style="font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; page-break-after: always; line-height: 1.5;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 30px; margin-bottom: 40px;">
          <div>
            <div style="font-size: 24px; font-weight: 800; color: ${primaryColor}; letter-spacing: -1px; display: flex; align-items: center; gap: 10px;">
              ${branding.logo ? `<img src="${branding.logo}" style="height: 40px; width: auto;" />` : ""}
              <span>${branding.businessName}</span>
            </div>
            <p style="margin: 4px 0 0 0; font-size: 13px; font-weight: 500; color: #64748b;">${isPro ? "Official Invoice" : "Premium E-commerce Partner"}</p>
          </div>
          <h1 style="font-size: 32px; font-weight: 800; color: #0f172a; margin: 0;">INVOICE</h1>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px;">
          <div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px; letter-spacing: 0.1em;">Billed To</div>
            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #f1f5f9;">
              <strong style="font-size: 16px; color: #0f172a;">${customer.name}</strong><br>
              <span style="color: #64748b; font-size: 14px;">${customer.phone}</span><br>
              <span style="color: #64748b; font-size: 14px;">${customer.address}</span>
            </div>
          </div>
          <div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px; letter-spacing: 0.1em;">Order Information</div>
            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #f1f5f9;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #64748b;">Order ID:</span>
                <span style="font-weight: 600;">#${order._id.slice(-6).toUpperCase()}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #64748b;">Date:</span>
                <span style="font-weight: 600;">${new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Status:</span>
                <span style="font-weight: 600; text-transform: capitalize;">${order.status}</span>
              </div>
            </div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <thead>
            <tr>
              <th style="text-align: left; padding: 12px; border-bottom: 2px solid #f1f5f9; color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700;">Description</th>
              <th style="text-align: right; padding: 12px; border-bottom: 2px solid #f1f5f9; color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700;">Total</th>
            </tr>
          </thead>
          <tbody>
             <tr>
              <td style="padding: 16px 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px;">
                <strong style="color: #0f172a; font-size: 15px;">${order.formId?.productName || order.formId?.title || "Form Product"}</strong><br>
                <span style="font-size: 12px; color: #94a3b8;">${order.formId?.title || ""}</span>
              </td>
              <td style="padding: 16px 12px; border-bottom: 1px solid #f1f5f9; font-size: 15px; text-align: right; font-weight: 700; color: #0f172a;">৳${order.totalAmount?.toLocaleString() || 0}</td>
            </tr>
            <tr>
              <td style="padding: 16px 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #64748b;">Delivery Service Charge</td>
              <td style="padding: 16px 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; text-align: right; font-weight: 600; color: #64748b;">৳${charge.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        <div style="display: flex; flex-direction: column; align-items: flex-end; margin-top: 30px; gap: 8px;">
          <div style="display: flex; justify-content: space-between; width: 240px; font-size: 14px;">
            <span style="color: #64748b;">Subtotal</span>
            <span style="color: #0f172a; font-weight: 600;">৳${order.totalAmount?.toLocaleString() || 0}</span>
          </div>
           <div style="display: flex; justify-content: space-between; width: 240px; font-size: 14px;">
            <span style="color: #64748b;">Delivery</span>
            <span style="color: #0f172a; font-weight: 600;">৳${charge.toLocaleString()}</span>
          </div>
          <div style="display: flex; justify-content: space-between; width: 240px; font-size: 18px; font-weight: 800; color: ${primaryColor}; margin-top: 8px; border-top: 2px solid #f1f5f9; padding-top: 8px;">
            <span>Total Amount</span>
            <span>৳${total.toLocaleString()}</span>
          </div>
        </div>

        <div style="margin-top: 60px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px;">
          <p style="font-weight: 600; color: #64748b; margin-bottom: 4px;">Thank you for your business!</p>
          <p>Generated via ${branding.businessName}</p>
        </div>
      </div>
    `;
  };

  const downloadInvoice = async (order) => {
    const toastId = toast.loading("Generating PDF...");
    try {
      const element = document.createElement("div");
      element.style.position = "fixed";
      element.style.left = "0";
      element.style.top = "0";
      element.style.width = "794px";
      element.style.background = "#ffffff";
      element.style.zIndex = "-9999";
      element.dataset.invoiceRender = "true";
      element.innerHTML = generateInvoiceHTML(order);
      document.body.appendChild(element);
      await Promise.all(
        Array.from(element.querySelectorAll("img")).map(
          (image) =>
            image.complete
              ? Promise.resolve()
              : new Promise((resolve) => {
                  image.onload = resolve;
                  image.onerror = resolve;
                }),
        ),
      );

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        width: 794,
        windowWidth: 794,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let renderedHeight = (imgProps.height * pdfWidth) / imgProps.width;
      let heightLeft = renderedHeight;
      let position = 0;
      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, renderedHeight);
      heightLeft -= pageHeight;
      while (heightLeft > 0) {
        position = heightLeft - renderedHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, renderedHeight);
        heightLeft -= pageHeight;
      }
      pdf.save(`Invoice-${order._id.slice(-6).toUpperCase()}.pdf`);

      document.body.removeChild(element);
      toast.success("Invoice downloaded!", { id: toastId });
    } catch (error) {
      console.error("PDF generation failed:", error);
      document.querySelector("[data-invoice-render='true']")?.remove();
      toast.error("Failed to generate PDF", { id: toastId });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-orange-100 text-orange-700 border-orange-200";
      case "confirmed":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "delivered":
        return "bg-emerald-100 text-emerald-700 border-emerald-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const OrderSummaryCard = ({
    order,
    isSelected,
    toggleSelect,
    updateStatus,
    downloadInvoice,
    openModal,
  }) => {
    const info = extractInfo(order.customerData);
    return (
      <motion.div
        className={`relative bg-white rounded-2xl border transition-all hover:shadow-md ${isSelected ? "border-emerald-600 ring-2 ring-emerald-600/10 bg-emerald-50/20" : "border-slate-200"} flex flex-col group`}
      >
        <div className="absolute top-4 left-4 z-10">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggleSelect(order._id)}
            className="w-5 h-5 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition-all"
          />
        </div>

        <div
          className="p-5 pl-12 flex-1 cursor-pointer"
          onClick={() => openModal(order)}
        >
          <div className="flex justify-between items-start mb-3">
            <span className="px-2 py-0.5 bg-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase tracking-wider">
              ID: #{order._id.slice(-6).toUpperCase()}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${getStatusColor(order.status)}`}
            >
              {order.status}
            </span>
          </div>

          <h3 className="font-black text-slate-900 text-base mb-1 truncate group-hover:text-blue-600 transition-colors">
            {info.name}
          </h3>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <Phone className="w-3 h-3" /> {info.phone}
          </div>

          <div className="flex items-center gap-3 mt-4">
            <div className="px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-bold text-slate-500">
              {new Date(order.createdAt).toLocaleDateString()}
            </div>
            <span className="text-sm font-black text-blue-600">
              ৳{(order.totalAmount + order.deliveryCharge).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="px-4 py-4 bg-slate-50/50 rounded-b-2xl border-t border-slate-100 flex items-center justify-between gap-1">
          <select
            value={order.status}
            onChange={(e) => updateStatus(order._id, e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 text-[11px] font-black text-slate-700 rounded-xl py-2 px-3 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none cursor-pointer hover:bg-slate-50 transition-all shadow-sm flex-1"
          >
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <div className="flex gap-1 shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                downloadInvoice(order);
              }}
              className="p-2 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 rounded-xl transition-all shadow-sm"
              title="Download PDF"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  };

  const OrderDetailsModal = ({
    order,
    onClose,
    downloadInvoice,
  }) => {
    if (!order) return null;
    const customer = order.customerData || {};
    const info = extractInfo(customer);

    const total = (order.totalAmount || 0) + (order.deliveryCharge || 0);

    return (
      <div className="fixed inset-0 z-70">
        <motion.button
          type="button"
          aria-label="Close order details"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]"
        />
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{
            type: "tween",
            duration: 0.28,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute inset-y-0 right-0 flex w-full max-w-155 flex-col bg-white shadow-2xl"
        >
          <header className="flex h-20 shrink-0 items-center justify-between border-b border-slate-200 px-5 sm:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Order details
              </p>
              <div className="mt-1 flex items-center gap-3">
                <h2 className="brand-latin text-xl font-bold text-slate-950">
                  #{order._id.slice(-6).toUpperCase()}
                </h2>
                <span
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(order.status)}`}
                >
                  {order.status}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-10 w-10 place-items-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            <section className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
              <div className="bg-white p-4">
                <p className="text-xs font-semibold text-slate-400">
                  Order date
                </p>
                <p className="mt-2 text-sm font-bold text-slate-800">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="bg-white p-4">
                <p className="text-xs font-semibold text-slate-400">
                  Order source
                </p>
                <p className="mt-2 text-sm font-bold text-slate-800">
                  {order.formId?.title || "Direct order"}
                </p>
              </div>
            </section>

            <section className="mt-8">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <User className="h-4 w-4 text-emerald-700" /> Customer
              </h3>
              <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                <div className="grid grid-cols-[120px_1fr] gap-4 px-4 py-3">
                  <span className="text-sm text-slate-500">Name</span>
                  <span className="text-sm font-bold text-slate-900">
                    {info.name}
                  </span>
                </div>
                <div className="grid grid-cols-[120px_1fr] gap-4 px-4 py-3">
                  <span className="text-sm text-slate-500">Phone</span>
                  <a
                    href={`tel:${info.phone}`}
                    className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                  >
                    {info.phone}
                  </a>
                </div>
                <div className="grid grid-cols-[120px_1fr] gap-4 px-4 py-3">
                  <span className="text-sm text-slate-500">Address</span>
                  <span className="text-sm font-semibold leading-6 text-slate-800">
                    {info.address}
                  </span>
                </div>
              </div>
            </section>

            <section className="mt-8">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <CreditCard className="h-4 w-4 text-emerald-700" /> Payment
              </h3>
              <div className="mt-4 rounded-lg border border-slate-200 p-4">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment method</span>
                    <span className="font-bold capitalize text-slate-900">
                      {order.paymentMethod || "Cash on delivery"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Items total</span>
                    <span className="font-bold text-slate-900">
                      ৳{(order.totalAmount || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Delivery</span>
                    <span className="font-bold text-slate-900">
                      ৳{(order.deliveryCharge || 0).toLocaleString()}
                    </span>
                  </div>
                  {order.paymentDetails?.trxId && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Transaction ID</span>
                      <span className="brand-latin font-bold text-slate-900">
                        {order.paymentDetails.trxId}
                      </span>
                    </div>
                  )}
                  {order.paymentDetails?.phoneNumber && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sender number</span>
                      <span className="brand-latin font-bold text-slate-900">
                        {order.paymentDetails.phoneNumber}
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm font-bold text-slate-700">
                    Total
                  </span>
                  <span className="brand-latin text-2xl font-bold text-slate-950">
                    ৳{total.toLocaleString()}
                  </span>
                </div>
              </div>
            </section>

            <section className="mt-8">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Package className="h-4 w-4 text-emerald-700" /> Submission
                details
              </h3>
              <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
                {Object.entries(customer).length > 0 ? (
                  Object.entries(customer).map(([key, value]) => (
                    <div
                      key={key}
                      className="grid grid-cols-[140px_1fr] gap-4 border-b border-slate-100 px-4 py-3 last:border-b-0"
                    >
                      <span className="text-xs font-bold uppercase text-slate-400">
                        {key}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        {value?.toString() || "N/A"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-sm text-slate-500">
                    No additional submission details.
                  </p>
                )}
              </div>
            </section>
          </div>

          <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-8">
            <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-500">
                  Order status
                </label>
                <select
                  value={order.status}
                  onChange={(event) =>
                    updateStatus(order._id, event.target.value)
                  }
                  className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-bold text-slate-800 outline-none focus:border-emerald-700"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-bold text-slate-500">
                  Documents
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => downloadInvoice(order)}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-slate-950 text-sm font-bold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-4 w-4" /> PDF
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </motion.aside>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl pb-20 relative">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Order Management
          </h1>
          <p className="text-slate-600">
            Track and fulfill your incoming customer orders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowManualOrder(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-black text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Add Order
          </button>
          <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <button
            onClick={fetchOrders}
            className="px-4 py-2 hover:bg-slate-50 rounded-xl transition-all text-xs font-black text-slate-600 flex items-center gap-2"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </button>
          </div>
        </div>
      </div>

      {showManualOrder && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={submitManualOrder} className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-xl font-bold text-slate-900">Add Order</h2>
              <button type="button" onClick={() => setShowManualOrder(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Form *</span><select required value={manualOrder.formId} onChange={(e) => setManualOrder({ ...manualOrder, formId: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"><option value="">Select form</option>{forms.map((form) => <option key={form._id} value={form._id}>{form.title}</option>)}</select></label>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Customer Name *</span><input required value={manualOrder.name} onChange={(e) => setManualOrder({ ...manualOrder, name: e.target.value })} placeholder="Customer name" className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Phone *</span><input required value={manualOrder.phone} onChange={(e) => setManualOrder({ ...manualOrder, phone: e.target.value })} placeholder="Phone number" className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></label>
              <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Address *</span><textarea required value={manualOrder.address} onChange={(e) => setManualOrder({ ...manualOrder, address: e.target.value })} placeholder="Full address" className="min-h-20 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Quantity *</span><input required type="number" min="1" value={manualOrder.quantity} onChange={(e) => setManualOrder({ ...manualOrder, quantity: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Payment Method *</span><select value={manualOrder.paymentMethod} onChange={(e) => setManualOrder({ ...manualOrder, paymentMethod: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"><option value="COD">Cash on Delivery</option><option value="bKash">bKash</option><option value="Nagad">Nagad</option><option value="Rocket">Rocket</option></select></label>
            </div>
            <div className="flex justify-end gap-3 border-t px-6 py-4"><button type="button" onClick={() => setShowManualOrder(false)} className="rounded-xl border px-4 py-2.5 text-sm font-bold text-slate-600">Cancel</button><button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">Add Order</button></div>
          </form>
        </div>
      )}

      {hiddenOrdersCount > 0 && (
        <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-5 text-slate-950 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-amber-200 bg-white text-amber-700">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-black leading-tight">
                You have {hiddenOrdersCount} more hidden orders
              </h3>
              <p className="mt-1 text-sm font-medium text-slate-600">
                Upgrade your plan to unlock and view these orders.
              </p>
            </div>
          </div>
          <button
            onClick={() => (window.location.href = "/dashboard/upgrade")}
            className="shrink-0 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:border-slate-950 whitespace-nowrap"
          >
            Upgrade Plan
          </button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: "All Orders", value: orders.length, dot: "bg-slate-900" },
          {
            label: "Confirmed",
            value: orders.filter((order) => order.status === "confirmed")
              .length,
            dot: "bg-blue-600",
          },
          {
            label: "Pending",
            value: orders.filter((order) => order.status === "pending").length,
            dot: "bg-amber-500",
          },
          {
            label: "Delivered",
            value: orders.filter((order) => order.status === "delivered")
              .length,
            dot: "bg-emerald-600",
          },
          {
            label: "Cancelled",
            value: orders.filter((order) => order.status === "cancelled")
              .length,
            dot: "bg-red-500",
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() =>
              setFilter({
                ...filter,
                status:
                  item.label === "All Orders" ? "" : item.label.toLowerCase(),
              })
            }
            className="rounded-lg border border-slate-200 bg-white px-4 py-4 text-left transition hover:border-slate-300 hover:shadow-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span className={`h-2 w-2 rounded-full ${item.dot}`} />
              {item.label}
            </div>
            <div className="brand-latin mt-2 text-2xl font-bold text-slate-950">
              {item.value}
            </div>
          </button>
        ))}
      </div>

      {/* Modern Filter Bar */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 mb-8">
        <div className="xl:col-span-3 bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col md:flex-row gap-2">
          <div className="flex-1 flex items-center gap-2 px-4 py-3 bg-slate-50 rounded-2xl border border-transparent focus-within:border-blue-500 focus-within:bg-white transition-all">
            <Search className="w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, phone, order ID..."
              value={filter.search}
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
              className="flex-1 bg-transparent border-none outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="px-3 py-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={filter.status}
                onChange={(e) =>
                  setFilter({ ...filter, status: e.target.value })
                }
                className="bg-transparent text-xs font-black text-slate-700 outline-none cursor-pointer"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="edited">Edited Only</option>
              </select>
            </div>

            <div className="px-3 py-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <select
                value={filter.dateRange}
                onChange={(e) =>
                  setFilter({ ...filter, dateRange: e.target.value })
                }
                className="bg-transparent text-xs font-black text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">Past 7 Days</option>
                <option value="month">Past 30 Days</option>
              </select>
            </div>

            <div className="px-3 py-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-2">
              <Package className="w-4 h-4 text-slate-400" />
              <select
                value={filter.formId}
                onChange={(e) =>
                  setFilter({ ...filter, formId: e.target.value })
                }
                className="bg-transparent text-xs font-black text-slate-700 outline-none cursor-pointer max-w-30"
              >
                <option value="">All Sources</option>
                {forms.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-2xl p-3 flex items-center gap-4 text-white shadow-sm">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-70">
              Total Found
            </div>
            <div className="text-xl font-black">
              {filteredOrders.length} Orders
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Actions Floating Bar */}
      <AnimatePresence>
        {showBulkActions && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 flex-wrap items-center gap-3 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white shadow-2xl sm:w-auto"
          >
            <div className="flex items-center gap-4 border-r border-slate-700 pr-8">
              <span className="w-9 h-9 bg-emerald-700 flex items-center justify-center rounded-md text-sm font-black">
                {selectedOrders.length}
              </span>
              <div>
                <span className="text-sm font-black block leading-none">
                  Selected
                </span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Orders
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleBulkStatusUpdate("confirmed")}
                className="hidden md:block rounded-md border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white hover:text-slate-950"
              >
                Confirm All
              </button>
              <button
                onClick={() => handleBulkStatusUpdate("delivered")}
                className="flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
              >
                <CheckCircle2 className="w-4 h-4" /> Confirm Delivery
              </button>
              <button
                onClick={async () => {
                  for (const id of selectedOrders) {
                    const order = orders.find((o) => o._id === id);
                    if (order) await downloadInvoice(order);
                  }
                }}
                className="bg-white/10 hover:bg-white text-white hover:text-slate-900 px-5 py-2.5 rounded-2xl transition-all text-xs font-black flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Download Invoices
              </button>
            </div>

            <button
              onClick={() => setSelectedOrders([])}
              className="ml-4 p-2 bg-white/10 hover:bg-red-500 transition-colors rounded-xl"
              title="Cancel Selection"
            >
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Orders Table */}
      {loading ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="hidden w-full table-fixed border-collapse text-left md:table">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70">
                {[...Array(6)].map((_, index) => (
                  <th key={index} className="px-3 py-4">
                    <div className="h-3 animate-pulse rounded bg-slate-200" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...Array(9)].map((_, rowIndex) => (
                <tr key={rowIndex}>
                  {[...Array(6)].map((_, columnIndex) => (
                    <td key={columnIndex} className="px-3 py-4">
                      <div className="h-3 animate-pulse rounded bg-slate-100" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-3 p-3 md:hidden">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl p-24 text-center border-4 border-dashed border-slate-100">
          <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8">
            <Package className="w-12 h-12 text-slate-200" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 mb-2 italic">
            Nothing found, yet!
          </h3>
          <p className="text-slate-400 font-bold max-w-xs mx-auto">
            Try adjusting your filters or wait for new orders to arrive.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center px-2">
            <div className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Displaying {filteredOrders.length} Results
            </div>
            <button
              onClick={selectAll}
              className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-black text-slate-600 transition-all active:scale-95"
            >
              {selectedOrders.length === filteredOrders.length
                ? "Reset Selection"
                : "Select All"}
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-245 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="w-14 px-5 py-4">
                      <input
                        type="checkbox"
                        checked={
                          filteredOrders.length > 0 &&
                          selectedOrders.length === filteredOrders.length
                        }
                        onChange={selectAll}
                        className="h-4 w-4 rounded border-slate-300 accent-slate-950"
                      />
                    </th>
                    <th className="px-3 py-4">Order</th>
                    <th className="px-3 py-4">Customer</th>
                    <th className="px-3 py-4">Date</th>
                    <th className="px-3 py-4">Source</th>
                    <th className="px-3 py-4">Quantity</th>
                    <th className="px-3 py-4">Payment</th>
                    <th className="px-3 py-4">Total</th>
                    <th className="px-3 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedOrders.map((order) => {
                    const info = extractInfo(order.customerData);
                    return (
                      <tr
                        key={order._id}
                        onClick={() => setSelectedOrderForModal(order)}
                        className={`cursor-pointer text-sm transition hover:bg-slate-50 ${selectedOrders.includes(order._id) ? "bg-emerald-50/50" : "bg-white"}`}
                      >
                        <td
                          className="px-5 py-4"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selectedOrders.includes(order._id)}
                            onChange={() => toggleSelectOrder(order._id)}
                            className="h-4 w-4 rounded border-slate-300 accent-slate-950"
                          />
                        </td>
                        <td className="px-3 py-4">
                          <span className="brand-latin font-bold text-slate-950">
                            #{order._id.slice(-6).toUpperCase()}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <p className="font-bold text-slate-900">
                            {info.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {info.phone}
                          </p>
                        </td>
                        <td className="px-3 py-4 text-slate-600">
                          {new Date(order.createdAt).toLocaleDateString(
                            "en-GB",
                          )}
                        </td>
                        <td className="max-w-40 px-3 py-4 text-slate-600">
                          <span className="block truncate">
                            {order.formId?.title || "Direct order"}
                          </span>
                        </td>
                        <td className="px-3 py-4 font-semibold text-slate-700">
                          {order.quantity || 1}
                        </td>
                        <td className="px-3 py-4">
                          <span className="text-xs font-bold text-slate-600">
                            {order.paymentMethod || "COD"}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <span className="brand-latin font-bold text-slate-950">
                            ৳
                            {(
                              (order.totalAmount || 0) +
                              (order.deliveryCharge || 0)
                            ).toLocaleString()}
                          </span>
                        </td>
                        <td
                          className="px-3 py-4"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <select
                            value={order.status}
                            onChange={(event) =>
                              updateStatus(order._id, event.target.value)
                            }
                            className={`h-9 rounded-md border px-3 text-xs font-bold outline-none ${getStatusColor(order.status)}`}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td
                          className="px-5 py-4"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => downloadInvoice(order)}
                              className="grid h-9 w-9 place-items-center rounded-md border border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
                              title="Download invoice"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-3 md:hidden">
              {paginatedOrders.map((order) => {
                const info = extractInfo(order.customerData);
                return (
                  <div
                    key={order._id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedOrders.includes(order._id)}
                          onChange={() => toggleSelectOrder(order._id)}
                          className="mt-1 h-4 w-4 accent-slate-950"
                        />
                        <div>
                          <button
                            onClick={() => setSelectedOrderForModal(order)}
                            className="font-bold text-slate-950"
                          >
                            {info.name}
                          </button>
                          <p className="mt-1 text-xs text-slate-500">
                            #{order._id.slice(-6).toUpperCase()} · {info.phone}
                          </p>
                        </div>
                      </div>
                      <span className="brand-latin font-bold text-slate-950">
                        ৳
                        {(
                          (order.totalAmount || 0) + (order.deliveryCharge || 0)
                        ).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-semibold text-slate-500">
                      Quantity: {order.quantity || 1}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <select
                        value={order.status}
                        onChange={(event) =>
                          updateStatus(order._id, event.target.value)
                        }
                        className={`h-9 rounded-md border px-3 text-xs font-bold ${getStatusColor(order.status)}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        onClick={() => setSelectedOrderForModal(order)}
                        className="inline-flex h-9 items-center gap-1 text-xs font-bold text-slate-600"
                      >
                        Details <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-12 pb-10">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                className="p-3 bg-white border border-slate-200 rounded-2xl disabled:opacity-30 hover:bg-slate-50 transition-all"
              >
                <ChevronRight className="w-5 h-5 rotate-180" />
              </button>

              <div className="flex gap-2">
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-10 h-10 rounded-xl font-black text-sm transition-all ${
                      currentPage === i + 1
                        ? "bg-slate-950 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                className="p-3 bg-white border border-slate-200 rounded-2xl disabled:opacity-30 hover:bg-slate-50 transition-all"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {selectedOrderForModal && (
          <OrderDetailsModal
            order={selectedOrderForModal}
            onClose={() => setSelectedOrderForModal(null)}
            downloadInvoice={downloadInvoice}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-slate-200 rounded-2xl w-1/4" />
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="h-32 bg-slate-200 rounded-3xl md:col-span-3" />
              <div className="h-32 bg-slate-200 rounded-3xl" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-64 bg-slate-100 rounded-3xl" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
