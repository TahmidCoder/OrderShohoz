"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CheckCircle2, 
  Download, 
  ChevronRight, 
  Maximize2,
  ShoppingBag
} from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// Helper to extract customer info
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

export default function PublicOrderForm({ form, user }) {
  const [formData, setFormData] = useState({});
  const [deliveryType, setDeliveryType] = useState('insideCity');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomImage, setZoomImage] = useState(null);

  const isPro = user.plan === 'pro';
  const branding = (isPro && user.branding) ? user.branding : {
    businessName: 'OrderSohoj',
    logo: null,
    primaryColor: '#2563eb'
  };
  const primaryColor = branding.primaryColor || '#2563eb';
  const invoiceRef = useRef(null);

  const handleInputChange = (label, value) => {
    setFormData(prev => ({ ...prev, [label]: value }));
  };

  const handleCheckboxChange = (label, option, checked) => {
    setFormData(prev => {
      const currentValues = Array.isArray(prev[label]) ? prev[label] : [];
      if (checked) {
        return { ...prev, [label]: [...currentValues, option] };
      } else {
        return { ...prev, [label]: currentValues.filter(v => v !== option) };
      }
    });
  };

  const calculateTotal = () => {
    const basePrice = form.price || 0;
    const charge = form.deliveryCharges?.[deliveryType] || 0;
    return basePrice + charge;
  };

  const generateInvoiceHTML = (order) => {
    const customer = extractInfo(order.customerData);
    const charge = order.deliveryCharge || 0;
    const total = (order.totalAmount || 0) + charge;
    
    return `
      <div style="font-family: sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; line-height: 1.5;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 30px; margin-bottom: 40px;">
          <div>
            <div style="font-size: 24px; font-weight: 800; color: ${primaryColor}; display: flex; align-items: center; gap: 10px;">
              ${branding.logo ? `<img src="${branding.logo}" style="height: 40px; width: auto;" />` : ''}
              <span>${branding.businessName}</span>
            </div>
          </div>
          <h1 style="font-size: 32px; font-weight: 800; color: #0f172a; margin: 0;">INVOICE</h1>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px;">
          <div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px;">Billed To</div>
            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #f1f5f9;">
              <strong style="font-size: 16px; color: #0f172a;">${customer.name}</strong><br>
              <span style="color: #64748b; font-size: 14px;">${customer.phone}</span><br>
              <span style="color: #64748b; font-size: 14px;">${customer.address}</span>
            </div>
          </div>
          <div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 8px;">Order Info</div>
            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #f1f5f9;">
              <div style="display: flex; justify-content: space-between;"><span>Order ID:</span> <strong>#${order._id.slice(-6).toUpperCase()}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span>Date:</span> <strong>${new Date(order.createdAt).toLocaleDateString()}</strong></div>
            </div>
          </div>
        </div>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 2px solid #f1f5f9;">
              <th style="text-align: left; padding: 12px; color: #64748b; font-size: 11px; text-transform: uppercase;">Description</th>
              <th style="text-align: right; padding: 12px; color: #64748b; font-size: 11px; text-transform: uppercase;">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 16px 12px; border-bottom: 1px solid #f1f5f9;">
                <strong style="color: #0f172a;">${form.productName || form.title}</strong>
              </td>
              <td style="padding: 16px 12px; border-bottom: 1px solid #f1f5f9; text-align: right; font-weight: 700;">৳${order.totalAmount?.toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 16px 12px; color: #64748b;">Delivery Charge</td>
              <td style="padding: 16px 12px; text-align: right; font-weight: 600;">৳${charge.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
        <div style="display: flex; flex-direction: column; align-items: flex-end; margin-top: 30px; gap: 8px;">
          <div style="display: flex; justify-content: space-between; width: 240px; font-size: 18px; font-weight: 800; color: ${primaryColor}; border-top: 2px solid #f1f5f9; padding-top: 8px;">
            <span>Total</span>
            <span>৳${total.toLocaleString()}</span>
          </div>
        </div>
      </div>
    `;
  };

  const downloadInvoice = async () => {
    if (!orderComplete) return;
    
    const toastId = toast.loading("Generating PDF...");
    
    try {
      // Create a temporary container for the invoice
      const element = document.createElement('div');
      element.style.position = 'absolute';
      element.style.left = '-9999px';
      element.style.top = '0';
      element.innerHTML = generateInvoiceHTML(orderComplete);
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
      pdf.save(`Invoice-${orderComplete._id.slice(-6).toUpperCase()}.pdf`);
      
      document.body.removeChild(element);
      toast.success("Invoice downloaded!", { id: toastId });
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF", { id: toastId });
    }
  };

  const printInvoice = () => {
    const invoiceWindow = window.open('', '_blank');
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
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formId: form._id,
          customerData: formData,
          paymentMethod,
          deliveryCharge: form.deliveryCharges?.[deliveryType] || 0
        })
      });
      const data = await res.json();
      if (res.ok) {
        setOrderComplete(data.order);
        toast.success("Order placed successfully!");
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        toast.error(data.error || 'Failed to place order');
      }
    } catch (error) {
      toast.error('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderComplete) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4 flex items-center justify-center font-sans">
        <div className="max-w-md w-full bg-white rounded-xl p-8 text-center shadow-sm border border-slate-200">
           <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
             <CheckCircle2 className="w-8 h-8 text-green-600" />
           </div>
           <h1 className="text-2xl font-bold text-slate-900 mb-2">Order Confirmed!</h1>
           <p className="text-slate-500 mb-6 text-sm">Order ID: <span className="font-bold text-slate-900">#{orderComplete._id.slice(-6).toUpperCase()}</span></p>
           
           <div className="space-y-3">
             {form.settings?.invoice?.enabled && (
                <button 
                  onClick={downloadInvoice} 
                  className="w-full py-3 bg-slate-900 text-white font-bold rounded shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Download size={18} />
                  Download Invoice
                </button>
             )}

             <button 
                onClick={() => window.location.reload()} 
                className="w-full py-3 text-white font-bold rounded shadow-sm transition-all active:scale-95"
                style={{ backgroundColor: primaryColor }}
             >
                Place Another Order
             </button>
           </div>
           <p className="mt-4 text-[10px] uppercase tracking-widest text-slate-400 font-bold">Powered by OrderSohoj</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] py-8 md:py-16 px-4 font-sans text-slate-900">
      <div className="max-w-5xl mx-auto">
        
        {/* Top Branding Section */}
        <div className="flex items-center justify-between mb-8 px-2">
          <div className="flex items-center gap-2">
            {branding.logo ? (
              <img src={branding.logo} alt="Logo" className="h-8 w-auto object-contain" />
            ) : (
              <div className="w-8 h-8 rounded flex items-center justify-center text-white" style={{ backgroundColor: primaryColor }}>
                <ShoppingBag size={18} />
              </div>
            )}
            <span className="text-xl font-black tracking-tighter">
              {branding.businessName === 'OrderSohoj' ? (
                <>Order<span style={{ color: primaryColor }}>Sohoj</span></>
              ) : (
                branding.businessName
              )}
            </span>
          </div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Official Checkout</div>
        </div>

        <div className="grid md:grid-cols-12 gap-8 items-start">
          
          {/* Left Side: Product Details - Height Auto */}
          <div className="md:col-span-5 space-y-6">
            <div className="bg-white p-6 border border-slate-200 shadow-sm rounded-sm h-auto">
                {form.images?.length > 0 && (
                  <div className="mb-6 space-y-3">
                    <div className="relative aspect-square bg-slate-50 border border-slate-100 overflow-hidden group">
                      <img src={form.images[activeImage]} alt="Product" className="w-full h-full object-cover" />
                      <button onClick={() => setZoomImage(form.images[activeImage])} className="absolute top-2 right-2 p-1.5 bg-white shadow-md rounded opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 size={16} className="text-slate-600" />
                      </button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                      {form.images.map((img, i) => (
                        <button 
                          key={i} 
                          onClick={() => setActiveImage(i)} 
                          className="w-14 h-14 border-2 flex-shrink-0 transition-all"
                          style={{ borderColor: activeImage === i ? primaryColor : 'transparent' }}
                        >
                          <img src={img} className="w-full h-full object-cover" alt="" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                <h3 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: primaryColor }}>Item Details</h3>
                <h1 className="text-xl font-bold text-slate-900 mb-1 leading-tight">{form.productName || form.title}</h1>
                <div className="text-2xl font-black text-slate-900 mb-4">৳{form.price?.toLocaleString()}</div>
                <div className="text-sm text-slate-500 leading-relaxed border-t border-slate-50 pt-4">
                    {form.productDescription || "High quality product available for immediate shipping."}
                </div>
            </div>

            {/* Total Summary Card (Mobile Friendly) */}
            <div className="p-6 rounded-sm text-white shadow-lg shadow-blue-100/20" style={{ backgroundColor: primaryColor }}>
               <div className="flex justify-between items-center">
                 <span className="text-sm font-medium opacity-80">Total Amount Payable</span>
                 <span className="text-2xl font-black">৳{calculateTotal().toLocaleString()}</span>
               </div>
            </div>
          </div>

          {/* Right Side: Form (Like the Image) */}
          <div className="md:col-span-7 bg-white p-8 md:p-10 border border-slate-200 shadow-sm rounded-sm">
            <header className="mb-8 border-b border-slate-100 pb-6">
              <h2 className="text-2xl font-bold text-slate-900">{form.title || "Order & Shipping Form"}</h2>
              <p className="text-slate-500 text-sm mt-2">{form.description || "Please fill out the form below to complete your order."}</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {form.fields.sort((a,b) => a.order - b.order).map((field) => (
                  <div key={field.id || field._id} className={field.type === 'textarea' || field.label.toLowerCase().includes('address') ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                      {field.label} {field.required && <span className="text-red-500">*</span>}
                    </label>
                    
                    {field.type === 'textarea' ? (
                      <textarea
                        required={field.required}
                        value={formData[field.label] || ''}
                        onChange={(e) => handleInputChange(field.label, e.target.value)}
                        placeholder={field.placeholder || "Enter your full address"}
                        rows={2}
                        className="w-full px-3 py-2.5 bg-white border border-slate-300 focus:ring-1 outline-none transition-all text-sm rounded-none"
                        style={{ '--tw-ring-color': primaryColor, borderColor: formData[field.label] ? primaryColor : '#cbd5e1' }}
                      />
                    ) : field.type === 'dropdown' ? (
                      <select
                        required={field.required}
                        value={formData[field.label] || ''}
                        onChange={(e) => handleInputChange(field.label, e.target.value)}
                        className="w-full px-3 py-2.5 bg-white border border-slate-300 focus:ring-1 outline-none transition-all text-sm rounded-none appearance-none"
                        style={{ '--tw-ring-color': primaryColor, borderColor: formData[field.label] ? primaryColor : '#cbd5e1' }}
                      >
                        <option value="">Select {field.label}</option>
                        {field.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    ) : field.type === 'checkbox' ? (
                       <div className="grid grid-cols-1 gap-2">
                          {field.options?.map((opt, i) => (
                            <label key={i} className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-all">
                              <input
                                type="checkbox"
                                checked={(formData[field.label] || []).includes(opt)}
                                onChange={(e) => handleCheckboxChange(field.label, opt, e.target.checked)}
                                className="w-4 h-4 transition-colors"
                                style={{ accentColor: primaryColor }}
                              />
                              <span className="text-sm font-bold text-slate-800">{opt}</span>
                            </label>
                          ))}
                       </div>
                    ) : (
                      <input 
                        type={field.type === 'number' ? 'number' : 'text'}
                        required={field.required}
                        value={formData[field.label] || ''}
                        onChange={(e) => handleInputChange(field.label, e.target.value)}
                        placeholder={field.placeholder || `Enter ${field.label}`}
                        className="w-full px-3 py-2.5 bg-white border border-slate-300 focus:ring-1 outline-none transition-all text-sm rounded-none"
                        style={{ '--tw-ring-color': primaryColor, borderColor: formData[field.label] ? primaryColor : '#cbd5e1' }}
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Delivery Zone */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-3">Delivery Zone</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button" 
                    onClick={() => setDeliveryType('insideCity')}
                    className={`py-3 px-4 border text-sm font-bold transition-all ${deliveryType === 'insideCity' ? 'text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'}`}
                    style={{ backgroundColor: deliveryType === 'insideCity' ? primaryColor : 'white', borderColor: deliveryType === 'insideCity' ? primaryColor : '#e2e8f0' }}
                  >
                    Inside City (৳{form.deliveryCharges?.insideCity || 0})
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setDeliveryType('outsideCity')}
                    className={`py-3 px-4 border text-sm font-bold transition-all ${deliveryType === 'outsideCity' ? 'text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'}`}
                    style={{ backgroundColor: deliveryType === 'outsideCity' ? primaryColor : 'white', borderColor: deliveryType === 'outsideCity' ? primaryColor : '#e2e8f0' }}
                  >
                    Outside City (৳{form.deliveryCharges?.outsideCity || 0})
                  </button>
                </div>
              </div>

              {/* Payment Selection */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-3">Payment Method</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border cursor-pointer transition-all" style={{ borderColor: paymentMethod === 'cod' ? primaryColor : '#e2e8f0', backgroundColor: paymentMethod === 'cod' ? `${primaryColor}10` : 'white' }}>
                    <input type="radio" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="w-4 h-4" style={{ accentColor: primaryColor }} />
                    <span className="text-sm font-bold">Cash on Delivery</span>
                  </label>
                  {form.settings?.paymentMethods?.bkash?.enabled && (
                    <label className="flex items-center justify-between p-3 border cursor-pointer transition-all" style={{ borderColor: paymentMethod === 'bkash' ? '#D12053' : '#e2e8f0', backgroundColor: paymentMethod === 'bkash' ? '#D1205310' : 'white' }}>
                      <div className="flex items-center gap-3">
                        <input type="radio" checked={paymentMethod === 'bkash'} onChange={() => setPaymentMethod('bkash')} className="w-4 h-4" style={{ accentColor: '#D12053' }} />
                        <span className="text-sm font-bold">bKash (Manual)</span>
                      </div>
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/BKash_Logo.svg/512px-BKash_Logo.svg.png" className="h-4 w-auto" alt="bKash" />
                    </label>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 text-white font-black text-lg shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {isSubmitting ? 'Processing...' : (
                    <>CONFIRM ORDER <ChevronRight size={20} /></>
                  )}
                </button>
                <p className="text-center text-[10px] text-slate-400 mt-4 font-bold uppercase tracking-widest">Secure Checkout Powered by OrderSohoj</p>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {zoomImage && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoomImage(null)} className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 cursor-zoom-out">
            <motion.img initial={{ scale: 0.9 }} animate={{ scale: 1 }} src={zoomImage} className="max-h-full max-w-full shadow-2xl" />
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        input, select, textarea { border-radius: 0px !important; }
        
        .focus\:ring-1:focus {
           box-shadow: 0 0 0 1px var(--tw-ring-color);
        }
      `}</style>
    </div>
  );
}