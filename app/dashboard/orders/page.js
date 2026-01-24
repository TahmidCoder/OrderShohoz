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
  Printer,
  User,
  Phone,
  MapPin,
  CreditCard,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  RefreshCw,
  FileDown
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
      keywords.some(k => key.toLowerCase().includes(k))
    );
    return match ? match[1] : null;
  };

  return {
    name: findValue(['name', 'customer', 'full name', 'fullname']) || 'Valued Customer',
    phone: findValue(['phone', 'mobile', 'contact', 'number', 'whatsapp']) || 'N/A',
    address: findValue(['address', 'location', 'area', 'city']) || 'N/A'
  };
};

function OrdersContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ 
    formId: '', 
    status: '', 
    dateRange: 'all', // all, today, week, month
    search: ''
  });
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [selectedOrderForModal, setSelectedOrderForModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const [hiddenOrdersCount, setHiddenOrdersCount] = useState(0);

  // Read status from URL parameters
  useEffect(() => {
    const statusParam = searchParams.get('status');
    if (statusParam) {
      setFilter(prev => ({ ...prev, status: statusParam }));
    }
  }, [searchParams]);

  useEffect(() => {
    fetchForms();
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    let result = [...orders];

    if (filter.formId) {
      result = result.filter(o => o.formId?._id === filter.formId);
    }

    if (filter.status) {
      if (filter.status === 'edited') {
        result = result.filter(o => o.isEdited);
      } else {
        result = result.filter(o => o.status === filter.status);
      }
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(o => {
        const info = extractInfo(o.customerData);
        return info.name.toLowerCase().includes(q) ||
        info.phone.toString().includes(q) ||
        o._id.slice(-6).includes(q);
      });
    }

    const now = new Date();
    if (filter.dateRange === 'today') {
      result = result.filter(o => new Date(o.createdAt).toDateString() === now.toDateString());
    } else if (filter.dateRange === 'week') {
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      result = result.filter(o => new Date(o.createdAt) >= oneWeekAgo);
    } else if (filter.dateRange === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      result = result.filter(o => new Date(o.createdAt) >= monthStart);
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
      const res = await fetch('/api/forms');
      const data = await res.json();
      setForms(data.forms || []);
    } catch (error) {
      console.error('Failed to fetch forms:', error);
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
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
        if (selectedOrderForModal && selectedOrderForModal._id === orderId) {
            setSelectedOrderForModal(prev => ({ ...prev, status: newStatus }));
        }
        toast.success(`Order status updated to ${newStatus}`);
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleBulkStatusUpdate = async (newStatus) => {
    if (!confirm(`Update ${selectedOrders.length} orders to ${newStatus}?`)) return;
    
    for (const id of selectedOrders) {
      await updateStatus(id, newStatus);
    }
    setSelectedOrders([]);
  };

  const toggleSelectOrder = (id) => {
    if (selectedOrders.includes(id)) {
      setSelectedOrders(prev => prev.filter(o => o !== id));
    } else {
      setSelectedOrders(prev => [...prev, id]);
    }
  };

  const selectAll = () => {
    if (selectedOrders.length === filteredOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(filteredOrders.map(o => o._id));
    }
  };

  const generateInvoiceHTML = (order) => {
    const customer = extractInfo(order.customerData);
    const charge = order.deliveryCharge || 0;
    const total = (order.totalAmount || 0) + charge;
    
    const userPlan = session?.user?.plan || 'free';
    const canUseCustomBranding = hasFeatureAccess(userPlan, 'customBranding');
    
    const branding = (canUseCustomBranding && session?.user?.branding) ? session.user.branding : {
      businessName: 'OrderShohoj',
      logo: '/logo.jpg',
      primaryColor: '#2563eb'
    };
    const primaryColor = branding.primaryColor || '#2563eb';

    return `
      <div class="invoice-container" style="font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; page-break-after: always; line-height: 1.5;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 30px; margin-bottom: 40px;">
          <div>
            <div style="font-size: 24px; font-weight: 800; color: ${primaryColor}; letter-spacing: -1px; display: flex; align-items: center; gap: 10px;">
              ${branding.logo ? `<img src="${branding.logo}" style="height: 40px; width: auto;" />` : ''}
              <span>${branding.businessName}</span>
            </div>
            <p style="margin: 4px 0 0 0; font-size: 13px; font-weight: 500; color: #64748b;">${isPro ? 'Official Invoice' : 'Premium E-commerce Partner'}</p>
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
                <strong style="color: #0f172a; font-size: 15px;">${order.formId?.productName || order.formId?.title || 'Form Product'}</strong><br>
                <span style="font-size: 12px; color: #94a3b8;">${order.formId?.title || ''}</span>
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

  const printInvoice = (order) => {
    const invoiceWindow = window.open('', '_blank');
    invoiceWindow.document.write(`
      <html>
        <head>
          <title>OrderShohoj Invoice #${order._id.slice(-6).toUpperCase()}</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>@page { margin: 0; }</style>
        </head>
        <body style="margin: 0; background: #f8fafc;">
          ${generateInvoiceHTML(order)}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    invoiceWindow.document.close();
  };

  const downloadInvoice = async (order) => {
    const toastId = toast.loading("Generating PDF...");
    try {
      const element = document.createElement('div');
      element.style.position = 'absolute';
      element.style.left = '-9999px';
      element.style.top = '0';
      element.innerHTML = generateInvoiceHTML(order); 
      document.body.appendChild(element);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice-${order._id.slice(-6).toUpperCase()}.pdf`);
      
      document.body.removeChild(element);
      toast.success("Invoice downloaded!", { id: toastId });
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF", { id: toastId });
    }
  };

  const handleBulkInvoice = () => {
    const ordersToPrint = orders.filter(o => selectedOrders.includes(o._id));
    const invoiceWindow = window.open('', '_blank');
    invoiceWindow.document.write(`
      <html>
        <head>
          <title>Bulk Invoices - OrderShohoj</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
          <style>@page { margin: 0; }</style>
        </head>
        <body style="margin: 0; background: #f8fafc;">
          ${ordersToPrint.map(order => generateInvoiceHTML(order)).join('')}
          <script>
            window.onload = () => {
              setTimeout(() => {
                window.print();
              }, 800);
            };
          </script>
        </body>
      </html>
    `);
    invoiceWindow.document.close();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'confirmed': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'delivered': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const OrderSummaryCard = ({ order, isSelected, toggleSelect, updateStatus, printInvoice, downloadInvoice, openModal }) => {
     const info = extractInfo(order.customerData);
     return (
        <motion.div
            className={`relative bg-white rounded-2xl border transition-all hover:shadow-xl ${isSelected ? 'border-blue-500 ring-4 ring-blue-500/10 bg-blue-50/5' : 'border-slate-200'} flex flex-col group`}
        >
            <div className="absolute top-4 left-4 z-10">
                <input 
                    type="checkbox" 
                    checked={isSelected}
                    onChange={() => toggleSelect(order._id)}
                    className="w-5 h-5 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition-all" 
                />
            </div>
            
            <div className="p-5 pl-12 flex-1 cursor-pointer" onClick={() => openModal(order)}>
                <div className="flex justify-between items-start mb-3">
                    <span className="px-2 py-0.5 bg-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                        ID: #{order._id.slice(-6).toUpperCase()}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${getStatusColor(order.status)}`}>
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
                     <span className="text-sm font-black text-blue-600">৳{(order.totalAmount + order.deliveryCharge).toLocaleString()}</span>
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
                    onClick={(e) => { e.stopPropagation(); printInvoice(order); }}
                    className="p-2 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 rounded-xl transition-all shadow-sm"
                    title="Print Invoice"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); downloadInvoice(order); }}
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

  const OrderDetailsModal = ({ order, onClose, printInvoice, downloadInvoice }) => {
      if (!order) return null;
      const customer = order.customerData || {};
      const info = extractInfo(customer);
      
      return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 md:p-8">
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 40 }}
                className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden relative z-10 flex flex-col border border-slate-100"
            >
                {/* Modal Header */}
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                            <Package className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-black text-xl text-slate-900 leading-tight">Order Details</h3>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Order ID: #{order._id.toUpperCase()}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-3 bg-white border border-slate-200 hover:bg-slate-100 rounded-2xl transition-all active:scale-90 shadow-sm">
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-8 overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                        <div className="space-y-6">
                            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Current Status</span>
                                <div className={`inline-flex px-4 py-1.5 rounded-full text-xs font-black border uppercase tracking-tighter ${getStatusColor(order.status)}`}>
                                    {order.status}
                                </div>
                                <div className="mt-6 space-y-3">
                                    <div className="flex items-center gap-3 text-slate-600">
                                        <Calendar className="w-4 h-4" />
                                        <span className="text-sm font-bold">{new Date(order.createdAt).toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-slate-600">
                                        <Truck className="w-4 h-4" />
                                        <span className="text-sm font-bold capitalize">{order.formId?.title || 'Unknown Source'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 bg-blue-600 rounded-3xl text-white shadow-xl shadow-blue-500/20">
                                <span className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-4 block">Payment Summary</span>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="font-bold opacity-80">Method</span>
                                        <span className="font-black capitalize">{order.paymentMethod}</span>
                                    </div>
                                    {order.paymentDetails?.trxId && (
                                        <div className="p-3 bg-white/20 rounded-xl space-y-2 mt-2">
                                            <div className="flex justify-between items-center text-[10px] uppercase font-black">
                                                <span className="opacity-70 text-blue-100">Transaction ID</span>
                                                <span className="tracking-tighter">{order.paymentDetails.trxId}</span>
                                            </div>
                                            {order.paymentDetails.phoneNumber && (
                                                <div className="flex justify-between items-center text-[10px] uppercase font-black">
                                                    <span className="opacity-70 text-blue-100">Sender Number</span>
                                                    <span>{order.paymentDetails.phoneNumber}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="font-bold opacity-80">Delivery</span>
                                        <span className="font-black">৳{order.deliveryCharge}</span>
                                    </div>
                                    <div className="pt-4 border-t border-white/20 flex justify-between items-center">
                                        <span className="font-black">Total Paid</span>
                                        <span className="text-2xl font-black">৳{(order.totalAmount + order.deliveryCharge).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <h4 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2 uppercase tracking-widest">
                                    <User className="w-4 h-4 text-blue-600" /> Primary Customer Info
                                </h4>
                                <div className="grid grid-cols-1 gap-3">
                                    <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                        <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest block mb-1">Customer Name</span>
                                        <span className="text-base font-black text-slate-900">{info.name}</span>
                                    </div>
                                    <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                        <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest block mb-1">Phone Number</span>
                                        <span className="text-base font-black text-slate-900">{info.phone}</span>
                                    </div>
                                    <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                                        <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest block mb-1">Shipping Address</span>
                                        <span className="text-base font-black text-slate-900">{info.address}</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2 uppercase tracking-widest">
                                    <Package className="w-4 h-4 text-slate-400" /> Full Submission Data
                                </h4>
                                <div className="space-y-2">
                                    {Object.entries(customer).map(([key, value]) => (
                                        <div key={key} className="flex justify-between items-center py-2 px-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">{key}:</span>
                                            <span className="text-xs font-bold text-slate-700">{value?.toString() || 'N/A'}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Modal Footer */}
                 <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row gap-3 shrink-0">
                    <div className="flex-1 flex flex-col gap-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Change Order Status</span>
                        <select
                            value={order.status}
                            onChange={(e) => updateStatus(order._id, e.target.value)}
                            className="w-full py-3 px-4 bg-white border border-slate-200 text-slate-900 font-black rounded-2xl shadow-sm hover:bg-slate-50 transition-all outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500"
                        >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                    <div className="flex-1 flex flex-col gap-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Documents</span>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => printInvoice(order)}
                                className="flex-1 py-3 bg-white border border-slate-200 text-slate-900 font-black rounded-2xl shadow-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                            >
                                <Printer className="w-4 h-4" /> Print
                            </button>
                            <button 
                                onClick={() => downloadInvoice(order)}
                                className="flex-1 py-3 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                            >
                                <Download className="w-4 h-4" /> PDF
                            </button>
                        </div>
                    </div>
                    <div className="sm:w-24 flex flex-col gap-2">
                         <span className="text-[10px] font-black text-white uppercase tracking-widest">.</span>
                         <button 
                            onClick={onClose}
                            className="py-3 bg-slate-100 text-slate-500 font-bold rounded-2xl hover:bg-slate-200 transition-all active:scale-[0.98] w-full"
                        >
                            Close
                        </button>
                    </div>
                 </div>
            </motion.div>
        </div>
      );
  };

  return (
    <div className="max-w-7xl mx-auto pb-20 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black text-slate-900 mb-2 tracking-tight">Order Management</h1>
          <p className="text-slate-500 font-medium">Track and fulfill your incoming customer orders</p>
        </div>
        
        <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <button 
                onClick={fetchOrders}
                className="px-4 py-2 hover:bg-slate-50 rounded-xl transition-all text-xs font-black text-slate-600 flex items-center gap-2"
            >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                Refresh Data
            </button>
        </div>
      </div>

       {hiddenOrdersCount > 0 && (
        <div className="mb-8 p-6 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-3xl text-white shadow-xl shadow-indigo-500/20 flex flex-col sm:flex-row items-center justify-between gap-6">
           <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                 <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                 <h3 className="text-lg font-black leading-tight">You have {hiddenOrdersCount} more hidden orders</h3>
                 <p className="text-indigo-100 font-medium text-sm">Upgrade your plan to unlock and view these orders.</p>
              </div>
           </div>
           <button 
             onClick={() => window.location.href = '/dashboard/upgrade'}
             className="px-6 py-3 bg-white text-indigo-600 font-black rounded-xl hover:bg-indigo-50 transition-colors shadow-lg whitespace-nowrap"
           >
              Upgrade Plan
           </button>
        </div>
      )}

      {/* Modern Filter Bar */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 mb-8">
        <div className="xl:col-span-3 bg-white rounded-3xl p-3 border border-slate-200 shadow-sm flex flex-col md:flex-row gap-2">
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
                        onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                        className="bg-transparent text-xs font-black text-slate-700 outline-none cursor-pointer"
                    >
                        <option value="">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="delivered">Delivered</option>
                        <option value="edited">Edited Only</option>
                    </select>
                </div>

                <div className="px-3 py-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <select
                        value={filter.dateRange}
                        onChange={(e) => setFilter({ ...filter, dateRange: e.target.value })}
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
                        onChange={(e) => setFilter({ ...filter, formId: e.target.value })}
                        className="bg-transparent text-xs font-black text-slate-700 outline-none cursor-pointer max-w-[120px]"
                    >
                        <option value="">All Sources</option>
                        {forms.map(f => <option key={f._id} value={f._id}>{f.title}</option>)}
                    </select>
                </div>
            </div>
        </div>
        
        <div className="bg-blue-600 rounded-3xl p-3 flex items-center gap-4 text-white shadow-xl shadow-blue-500/20">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Package className="w-5 h-5" />
            </div>
            <div>
                <div className="text-[10px] font-black uppercase tracking-widest opacity-70">Total Found</div>
                <div className="text-xl font-black">{filteredOrders.length} Orders</div>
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
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-xl text-white px-8 py-4 rounded-[2rem] shadow-2xl z-50 flex flex-wrap items-center gap-6 border border-white/10"
          >
            <div className="flex items-center gap-4 border-r border-slate-700 pr-8">
              <span className="w-10 h-10 bg-blue-600 flex items-center justify-center rounded-2xl text-base font-black">
                {selectedOrders.length}
              </span>
              <div>
                 <span className="text-sm font-black block leading-none">Selected</span>
                 <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Orders</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={() => handleBulkStatusUpdate('confirmed')}
                className="bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white px-5 py-2.5 rounded-2xl transition-all text-xs font-black md:block hidden"
              >
                Confirm All
              </button>
              <button 
                onClick={() => handleBulkStatusUpdate('delivered')}
                className="bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white px-5 py-2.5 rounded-2xl transition-all text-xs font-black flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Confirm Delivery
              </button>
              <button 
                onClick={handleBulkInvoice} 
                className="bg-white/10 hover:bg-white text-white hover:text-slate-900 px-5 py-2.5 rounded-2xl transition-all text-xs font-black flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> Print Invoices
              </button>
              <button 
                onClick={async () => {
                  for (const id of selectedOrders) {
                    const order = orders.find(o => o._id === id);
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

      {/* Orders Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
                <div key={i} className="h-64 bg-slate-100 rounded-3xl animate-pulse" />
            ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-[3rem] p-24 text-center border-4 border-dashed border-slate-100">
          <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8">
            <Package className="w-12 h-12 text-slate-200" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 mb-2 italic">Nothing found, yet!</h3>
          <p className="text-slate-400 font-bold max-w-xs mx-auto">Try adjusting your filters or wait for new orders to arrive.</p>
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
              {selectedOrders.length === filteredOrders.length ? 'Reset Selection' : 'Select All'}
            </button>
          </div>
          
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
             {paginatedOrders.map((order) => (
                <OrderSummaryCard 
                    key={order._id}
                    order={order} 
                    isSelected={selectedOrders.includes(order._id)}
                    toggleSelect={toggleSelectOrder}
                    updateStatus={updateStatus}
                    printInvoice={printInvoice}
                    downloadInvoice={downloadInvoice}
                    openModal={setSelectedOrderForModal}
                />
             ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-12 pb-10">
                <button 
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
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
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>

                <button 
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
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
                 printInvoice={printInvoice}
                 downloadInvoice={downloadInvoice}
             />
         )}
      </AnimatePresence>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={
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
    }>
      <OrdersContent />
    </Suspense>
  );
}

