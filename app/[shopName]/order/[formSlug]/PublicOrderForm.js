"use client";

import { useState, useRef , useEffect } from "react";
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
import { hasFeatureAccess } from "@/lib/planRestrictions";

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
  const [paymentDetails, setPaymentDetails] = useState({ trxId: '', phoneNumber: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomImage, setZoomImage] = useState(null);
  const [yourOrders, setYourOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [viewMode, setViewMode] = useState('loading'); // 'loading' | 'form' | 'dashboard'
  const [isEditing, setIsEditing] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);

  const isManualPayment = ['bkash', 'nogod', 'rocket'].includes(paymentMethod);

  const isFormValid = () => {
    // Check required form fields
    const requiredFields = form.fields.filter(f => f.required);
    for (const field of requiredFields) {
      if (!formData[field.label] || (Array.isArray(formData[field.label]) && formData[field.label].length === 0)) {
        return false;
      }
    }

    // Check payment details if manual
    if (isManualPayment) {
      if (!paymentDetails.trxId.trim()) return false;
    }

    return true;
  };

  const getPaymentButtonColor = (method) => {
    switch(method) {
      case 'bkash': return '#D12053';
      case 'nogod': return '#F7941E';
      case 'rocket': return '#8C3494';
      default: return primaryColor;
    }
  };

  const getPaymentLogo = (method) => {
    switch(method) {
      case 'bkash': return "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/BKash_Logo.svg/512px-BKash_Logo.svg.png";
      case 'nogod': return "https://www.tbsnews.net/sites/default/files/styles/infographic/public/images/2021/04/01/nagad-logo.png";
      case 'rocket': return "https://seeklogo.com/images/D/dutch-bangla-rocket-logo-B4D1CC458D-seeklogo.com.png";
      default: return null;
    }
  };

  const lastTrackedFormId = useRef(null);

  useEffect(() => {
    // Prevent double tallying in StrictMode or if effect re-runs
    if (lastTrackedFormId.current === form._id) return;
    lastTrackedFormId.current = form._id;

    const trackView = async () => {
      try {
        const uniqueViewedKey = `os_uv_${form._id}`;
        const lastViewKey = `os_v_${form._id}`;

        const getCookie = (name) => {
          const value = `; ${document.cookie}`;
          const parts = value.split(`; ${name}=`);
          if (parts.length === 2) return parts.pop().split(';').shift();
        };

        const setCookie = (name, value, hours) => {
          let expires = "";
          if (hours) {
            const date = new Date();
            date.setTime(date.getTime() + (hours * 60 * 60 * 1000));
            expires = "; expires=" + date.toUTCString();
          }
          document.cookie = name + "=" + (value || "") + expires + "; path=/";
        };

        // Check if unique visitor (Lifetime cookie)
        const hasUniquelyViewed = getCookie(uniqueViewedKey);
        let isUniqueView = false;
        
        if (!hasUniquelyViewed) {
          isUniqueView = true;
          // New Unique Viewer - Lifetime cookie (10 years)
          // Fire and forget to avoid blocking
          fetch('/api/forms/stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ formId: form._id, type: 'uniqueView' })
          }).catch(e => console.error('Unique view stats error', e));
          
          setCookie(uniqueViewedKey, 'true', 24 * 365 * 10); 
        }

        // Check view cooldown (24h cookie)
        const hasViewedIn24h = getCookie(lastViewKey);
        
        if (!hasViewedIn24h) {
           // New View (or returning after 24h)
           // Only send 'view' payload if we haven't already counted it as 'uniqueView'
           // (Since 'uniqueView' already increments 'views' on the server)
           if (!isUniqueView) {
             fetch('/api/forms/stats', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ formId: form._id, type: 'view' })
            }).catch(e => console.error('View stats error', e));
           }

          setCookie(lastViewKey, 'true', 24);
        }

      } catch (error) {
        console.error('Tracking failed', error);
      }
    };

    trackView();
  }, [form._id]);

  // Order History Logic
  const fetchYourOrders = async () => {
      const shopKey = `os_shop_orders_${user.shopName?.toLowerCase()}`;
      const stored = localStorage.getItem(shopKey);
      if (!stored) return;
      
      const orderIds = JSON.parse(stored);
      if (!Array.isArray(orderIds) || orderIds.length === 0) return;

      setIsLoadingOrders(true);
      try {
          const res = await fetch('/api/public/orders/batch', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orderIds })
          });
          const data = await res.json();
          if (data.orders) setYourOrders(data.orders);
      } catch (e) {
          console.error('Failed to load history');
      } finally {
          setIsLoadingOrders(false);
      }
  };

  const handleEditOrder = (order) => {
    if (order.status !== 'pending') {
        toast.error("Cannot edit this order after confirmation.");
        return;
    }
    
    // Populate form data
    setFormData(order.customerData || {});
    setPaymentMethod(order.paymentMethod);
    setPaymentDetails(order.paymentDetails || { trxId: '', phoneNumber: '' });
    
    // Determine delivery type based on charge
    const insideCharge = form.deliveryCharges?.insideCity || 0;
    const outsideCharge = form.deliveryCharges?.outsideCity || 0;
    // Simple heuristic: match charge. If matches inside, use inside. Else default to outside or keep current if 0.
    if (order.deliveryCharge === insideCharge) setDeliveryType('insideCity');
    else if (order.deliveryCharge === outsideCharge) setDeliveryType('outsideCity');

    setEditingOrderId(order._id);
    setIsEditing(true);
    setViewMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const handleCancelOrder = async (orderId) => {
    if (!confirm("Are you sure you want to cancel this order? This action cannot be undone.")) return;
    
    setIsLoadingOrders(true);
    try {
        const res = await fetch('/api/public/orders/cancel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId })
        });
        const data = await res.json();
        if (res.ok) {
            toast.success("Order cancelled successfully");
            fetchYourOrders(); // Refresh list to show updated status
            // If the current order view is the dashboard for this order, refresh that too
            if (orderComplete && orderComplete._id === orderId) {
                setOrderComplete({...orderComplete, status: 'cancelled'});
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
          const orderIds = JSON.parse(stored);
         if (orderIds.length > 0) {
            // Fetch orders to check status
            setIsLoadingOrders(true);
            fetch('/api/public/orders/batch', {
               method: 'POST',
               headers: {'Content-Type': 'application/json'},
               body: JSON.stringify({ orderIds })
            })
            .then(res => res.json())
            .then(data => {
               if (data.orders) {
                   setYourOrders(data.orders);
                   // Check for any active order
                   const activeOrder = data.orders.find(o => ['pending', 'confirmed'].includes(o.status));
                   
                   // If URL forces edit mode? No, relying on state.
                   // If active order exists, SHOW DASHBOARD. Even if they want to order, they can't until it's done.
                   // If NO active order, they can see form (unless they click edit later).
                   
                   if (activeOrder) {
                       setViewMode('dashboard');
                       // Set orderComplete to active order so it shows in the main card
                       setOrderComplete(activeOrder); 
                   } else {
                       setViewMode('form');
                   }
               } else {
                   setViewMode('form');
               }
            })
            .catch(() => setViewMode('form'))
            .finally(() => setIsLoadingOrders(false));
         } else {
             setViewMode('form');
         }
     } else {
         setViewMode('form');
     }
  }, []);

   const saveOrderLocally = (orderId) => {
       const shopKey = `os_shop_orders_${user.shopName?.toLowerCase()}`;
       const stored = localStorage.getItem(shopKey);
       let orderIds = stored ? JSON.parse(stored) : [];
       if (!orderIds.includes(orderId)) {
           orderIds = [orderId, ...orderIds]; 
           localStorage.setItem(shopKey, JSON.stringify(orderIds));
       }
       fetchYourOrders();
   };



  const userPlan = user?.plan || 'free';
  const canUseCustomBranding = hasFeatureAccess(userPlan, 'customBranding');
  const showShohojBranding = hasFeatureAccess(userPlan, 'brandedInvoice');

  const branding = (canUseCustomBranding && user.branding) ? user.branding : {
    businessName: 'OrderShohoj',
    logo: '/logo.jpg',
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
    const productName = order.formId?.productName || order.formId?.title || form.productName || form.title;
    
   return `
<div style="font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; line-height: 1.2;">
  
  <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; margin-bottom: 40px;">
    
    <div style="display: flex; align-items: center; gap: 12px;">
      ${branding.logo ? `<img src="${branding.logo}" style="height: 40px; width: auto; object-fit: contain; display: block;" />` : ''}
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
    if (!isFormValid()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    
    // Track click effort
    fetch('/api/forms/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formId: form._id, type: 'click' })
    }).catch(err => console.error('Click tracking failed'));

    try {
      let res;
      if (isEditing && editingOrderId) {
         // UPDATE EXISTING ORDER
         res = await fetch('/api/public/orders/update', {
            method: 'POST', // Using POST for update route as per convention in Next.js App Router for custom actions usually
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: editingOrderId,
              customerData: formData,
              paymentMethod,
              paymentDetails: isManualPayment ? paymentDetails : null,
              deliveryType: deliveryType // Passing type so backend can calculate charge
            })
         });
      } else {
         // NEW ORDER
         res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              formId: form._id,
              customerData: formData,
              paymentMethod,
              paymentDetails: isManualPayment ? paymentDetails : null,
              deliveryCharge: form.deliveryCharges?.[deliveryType] || 0
            })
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
            saveOrderLocally(data.order._id);
            toast.success("Order placed successfully!");
        }
        setViewMode('dashboard');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        fetchYourOrders(); // Refresh list
      } else {
        toast.error(data.error || 'Failed to place order');
      }
    } catch (error) {
      toast.error('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (viewMode === 'loading') {
    return <div className="min-h-screen bg-white flex items-center justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  if (viewMode === 'dashboard') {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4 font-sans">
        <div className="max-w-3xl mx-auto space-y-8">
            
            {/* Header */}
            <div className="flex items-center justify-center mb-8">
                <div className="flex items-center gap-2">
                    {branding.logo ? (
                        <img src={branding.logo} alt="Logo" className="h-10 w-auto object-contain" />
                    ) : (
                        <div className="w-10 h-10 rounded flex items-center justify-center text-white" style={{ backgroundColor: primaryColor }}>
                            <ShoppingBag size={20} />
                        </div>
                    )}
                    <span className="text-2xl font-black tracking-tighter text-slate-900">
                        {branding.businessName === 'OrderShohoj' ? (
                            <>Order<span style={{ color: primaryColor }}>Shohoj</span></>
                        ) : (
                            branding.businessName
                        )}
                    </span>
                </div>
            </div>

            {/* Important Notice - Top Priority */}
            <div className="bg-amber-50 border-l-4 border-amber-500 p-6 rounded-r-xl shadow-sm">
                <div className="flex items-start gap-4">
                    <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
                        <CheckCircle2 className="w-6 h-6" /> 
                    </div>
                    <div>
                        <h3 className="text-amber-900 font-black uppercase text-xs tracking-widest mb-2">Notice from Shop</h3>
                        <div 
                          className="text-sm font-medium text-amber-800 prose prose-sm max-w-none break-words whitespace-pre-wrap"
                          dangerouslySetInnerHTML={{ __html: form.settings?.importantNote || 'Our representative will call you within 24 hours to confirm your order. Please ensure to pick up the call, or the order may be cancelled.' }}
                        />
                    </div>
                </div>
            </div>

            {/* Success Card (Only if Just Placed) */}
            {orderComplete && (
               <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 animate-in slide-in-from-top-4 duration-500">
                   <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-6 mb-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center border-2 border-green-100">
                                <CheckCircle2 className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-slate-900">Order Successful!</h2>
                                <p className="text-slate-500 text-sm">Order #{orderComplete._id.slice(-6).toUpperCase()}</p>
                            </div>
                        </div>
                        {form.settings?.invoice?.enabled && (
                            <button 
                              onClick={() => downloadInvoice(orderComplete)} 
                              className="px-6 py-3 bg-slate-900 text-white font-bold rounded-xl shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all active:scale-95 flex items-center gap-2 text-sm"
                            >
                              <Download size={16} />
                              Download Invoice
                            </button>
                        )}
                   </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <span className="block text-slate-400 font-bold text-xs uppercase mb-1">Total Amount</span>
                            <span className="block text-slate-900 font-black text-lg">৳{((orderComplete.totalAmount || 0) + (orderComplete.deliveryCharge || 0)).toLocaleString()}</span>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <span className="block text-slate-400 font-bold text-xs uppercase mb-1">Order Status</span>
                            <span className="block text-slate-900 font-black text-lg capitalize">{orderComplete.status}</span>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl hidden sm:block">
                            <span className="block text-slate-400 font-bold text-xs uppercase mb-1">Payment Method</span>
                            <span className="block text-slate-900 font-black text-lg">{orderComplete.paymentMethod === 'cod' ? 'COD' : orderComplete.paymentMethod.toUpperCase()}</span>
                        </div>
                   </div>
                   
                   {orderComplete.status === 'pending' && (
                       <button 
                         onClick={() => handleCancelOrder(orderComplete._id)}
                         className="mt-6 w-full py-3 bg-red-50 text-red-600 font-bold rounded-xl border border-red-100 hover:bg-red-100 transition-all active:scale-[0.98] text-sm uppercase tracking-wider"
                       >
                         Cancel Order
                       </button>
                   )}
               </div>
            )}

            {/* Recent Orders List */}
            <div>
                <div className="flex items-center justify-between mb-4 px-2">
                    <h3 className="text-lg font-black text-slate-900">Your Orders</h3>
                    <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">{yourOrders.length} total</span>
                </div>
                
                {!isLoadingOrders && yourOrders.length > 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                        <div className="divide-y divide-slate-100">
                            {yourOrders.map(order => {
                                const info = extractInfo(order.customerData);
                                return (
                                <div key={order._id} className="p-5 hover:bg-slate-50 transition-colors group">
                                    <div className="flex flex-col md:flex-row gap-5">
                                        
                                        {/* Status Indicator Bar */}
                                        <div className={`hidden md:block w-1 self-stretch rounded-full flex-shrink-0 ${
                                            order.status === 'delivered' ? 'bg-emerald-500' :
                                            order.status === 'confirmed' ? 'bg-blue-500' :
                                            order.status === 'cancelled' ? 'bg-red-500' :
                                            'bg-orange-500'
                                        }`} />

                                        <div className="flex-grow space-y-3">
                                            {/* Header: ID, Status, Date */}
                                            <div className="flex flex-wrap items-center gap-3">
                                                <span className={`md:hidden inline-block w-2 H-2 rounded-full ${
                                                    order.status === 'delivered' ? 'bg-emerald-500' :
                                                    order.status === 'confirmed' ? 'bg-blue-500' :
                                                    order.status === 'cancelled' ? 'bg-red-500' :
                                                    'bg-orange-500'
                                                }`} />
                                                <span className="font-mono font-bold text-slate-500 text-xs bg-slate-100 px-2 py-1 rounded">#{order._id.slice(-6).toUpperCase()}</span>
                                                <div className={`
                                            inline-flex items-center justify-center px-6 py-2 rounded-xl text-sm font-black uppercase tracking-widest border-2 shadow-sm
                                            ${order.status === 'delivered' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                              order.status === 'confirmed' ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                                              order.status === 'cancelled' ? 'bg-red-50 text-red-600 border-red-100' : 
                                              'bg-orange-50 text-orange-600 border-orange-100'}
                                        `}>
                                            {order.status}
                                        </div>
                                                {order.isEdited && (
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-700">
                                                        Edited
                                                    </span>
                                                )}
                                                <span className="text-xs text-slate-400 font-medium ml-auto md:ml-0">
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>

                                            {/* Product & Amount */}
                                            <div className="flex justify-between items-start">
                                                <h4 className="font-black text-slate-900 text-base">{order.formId?.productName || order.formId?.title || 'Product'}</h4>
                                                <span className="font-black text-slate-900">৳{((order.totalAmount||0) + (order.deliveryCharge||0)).toLocaleString()}</span>
                                            </div>

                                            {/* Customer Details Grid */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50/50 p-3 rounded-lg border border-slate-100 mt-2">
                                                <div className="flex items-center gap-3">
                                            <span style={{ backgroundColor: primaryColor }} className="text-white text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                                                ID: #{order._id.slice(-6).toUpperCase()}
                                            </span>
                                            {order.isEdited && (
                                                <span className="bg-purple-100 text-purple-700 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider border border-purple-200">
                                                    Edited
                                                </span>
                                            )}
                                        </div>
                                                {Object.entries(order.customerData || {}).map(([key, val]) => (
                                                   <div key={key} className="flex items-start gap-2">
                                                       <span className="font-bold text-slate-400 uppercase text-[10px] mt-0.5 shrink-0">{key}:</span> 
                                                       <span className="leading-tight">{val?.toString()}</span>
                                                   </div>
                                                ))}
                                                {order.paymentMethod && (
                                                    <div className="flex items-center gap-2 sm:col-span-2 border-t border-slate-100 pt-2 mt-1">
                                                        <span className="font-bold text-slate-400 uppercase text-[10px]">Payment:</span> 
                                                        <span className="uppercase font-bold text-xs bg-white border border-slate-200 px-1.5 rounded">{order.paymentMethod}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex md:flex-col items-center md:items-center justify-end gap-2 mt-2 md:mt-0 md:min-w-[140px] border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-4">

                                            {order.status === 'pending' && (
                                                <button 
                                                    onClick={() => handleEditOrder(order)}
                                                    className="px-4 py-2 w-full bg-slate-900 text-white text-xs font-black uppercase tracking-wide rounded-lg border border-slate-900 hover:bg-slate-800 transition-all shadow-sm"
                                                >
                                                    Edit Order
                                                </button>
                                            )}
                                            {order.status === 'pending' && (
                                                <button 
                                                    onClick={() => handleCancelOrder(order._id)}
                                                    className="px-4 py-2 w-full bg-red-50 text-red-600 text-xs font-black uppercase tracking-wide rounded-lg border border-red-100 hover:bg-red-100 transition-all shadow-sm"
                                                >
                                                    Cancel Order
                                                </button>
                                            )}
                                            {form.settings?.invoice?.enabled && (
                                                <button 
                                                    onClick={() => downloadInvoice(order)}
                                                    className="px-4 py-2 w-full bg-white text-slate-700 text-xs font-bold rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors shadow-sm flex items-center justify-center gap-2"
                                                >
                                                    <Download size={14} />
                                                    Invoice
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                        <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                        <p className="text-slate-400 text-sm font-medium">No previous orders found on this device.</p>
                    </div>
                )}
            </div>

            {/* Place New Order Action */}
            <div className="pt-4 pb-8">
                 <button 
                    disabled={true} 
                    className="w-full py-4 text-slate-400 bg-slate-100 font-bold text-lg rounded-2xl cursor-not-allowed flex items-center justify-center gap-2"
                 >
                    <ShoppingBag className="w-5 h-5" />
                    Pending Order Exists
                 </button>
            </div>
            
            {showShohojBranding && <p className="text-center text-[10px] uppercase tracking-widest text-slate-400 font-bold">Powered by OrderShohoj</p>}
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
              {branding.businessName === 'OrderShohoj' ? (
                <>Order<span style={{ color: primaryColor }}>Shohoj</span></>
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
              <h2 className="text-2xl font-bold text-slate-900">{isEditing ? `Edit Order #${editingOrderId?.slice(-6).toUpperCase()}` : (form.title || "Order & Shipping Form")}</h2>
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
                    ) : (field.type === 'dropdown' || field.type === 'quantity') ? (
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
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {field.options?.map((opt, i) => {
                            const isChecked = (formData[field.label] || []).includes(opt);
                            return (
                              <label 
                                key={i} 
                                className={`flex items-center gap-3 p-4 border cursor-pointer transition-all active:scale-[0.98] ${
                                  isChecked ? 'bg-slate-50 border-blue-500 ring-4 ring-blue-500/5' : 'bg-white border-slate-200 hover:border-slate-300'
                                }`}
                                style={{ borderColor: isChecked ? primaryColor : '#e2e8f0', backgroundColor: isChecked ? `${primaryColor}05` : 'white' }}
                              >
                                <div 
                                    className={`w-5 h-5 border-2 flex items-center justify-center transition-all ${isChecked ? 'bg-blue-600 border-blue-600' : 'bg-white border-slate-300'}`}
                                    style={{ backgroundColor: isChecked ? primaryColor : 'white', borderColor: isChecked ? primaryColor : '#cbd5e1' }}
                                >
                                    {isChecked && <CheckCircle2 size={12} className="text-white" />}
                                </div>
                                <input
                                  type="checkbox"
                                  className="hidden"
                                  checked={isChecked}
                                  onChange={(e) => handleCheckboxChange(field.label, opt, e.target.checked)}
                                />
                                <span className={`text-sm font-bold ${isChecked ? 'text-slate-900' : 'text-slate-600'}`}>{opt}</span>
                              </label>
                            );
                          })}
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
                <div className="space-y-3">
                  <label className="flex items-center gap-3 p-4 border cursor-pointer transition-all" style={{ borderColor: paymentMethod === 'cod' ? primaryColor : '#e2e8f0', backgroundColor: paymentMethod === 'cod' ? `${primaryColor}05` : 'white' }}>
                    <input type="radio" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="w-4 h-4" style={{ accentColor: primaryColor }} />
                    <span className="text-sm font-bold">Cash on Delivery</span>
                  </label>
                  
                  {['bkash', 'nogod', 'rocket'].map(pm => {
                    if (!form.settings?.paymentMethods?.[pm]?.enabled) return null;
                    const isSelected = paymentMethod === pm;
                    const methodColor = getPaymentButtonColor(pm);
                    const methodLabel = pm === 'nogod' ? 'Nagad' : (pm === 'bkash' ? 'bKash' : 'Rocket');
                    
                    return (
                      <div key={pm} className="space-y-2">
                        <label 
                          className="flex items-center justify-between p-4 border cursor-pointer transition-all" 
                          style={{ borderColor: isSelected ? methodColor : '#e2e8f0', backgroundColor: isSelected ? `${methodColor}05` : 'white' }}
                        >
                          <div className="flex items-center gap-3">
                            <input type="radio" checked={isSelected} onChange={() => setPaymentMethod(pm)} className="w-4 h-4" style={{ accentColor: methodColor }} />
                            <span className="text-sm font-bold">{methodLabel} (Manual)</span>
                          </div>
                          {getPaymentLogo(pm) && <img src={getPaymentLogo(pm)} className="h-4 w-auto" alt={pm} />}
                        </label>

                        {isSelected && (
                          <motion.div 
                            initial={{ opacity: 0, y: -10 }} 
                            animate={{ opacity: 1, y: 0 }}
                            className="p-4 bg-slate-50 border border-slate-200 space-y-4"
                          >
                             <div className="space-y-1">
                                <p className="text-xs font-bold text-slate-500 uppercase">Payment Info</p>
                                <p className="text-sm font-black text-slate-900">Number: {form.settings.paymentMethods[pm].number}</p>
                                {form.settings.paymentMethods[pm].description && (
                                  <p className="text-xs font-medium text-slate-600 bg-white p-2 border border-slate-100 italic">
                                    {form.settings.paymentMethods[pm].description}
                                  </p>
                                )}
                             </div>

                             <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-700 uppercase">Transaction ID <span className="text-red-500">*</span></label>
                                <input 
                                  type="text" 
                                  value={paymentDetails.trxId}
                                  onChange={(e) => setPaymentDetails({ ...paymentDetails, trxId: e.target.value })}
                                  placeholder="Enter 8-10 digit Transaction ID"
                                  className="w-full px-3 py-2.5 bg-white border border-slate-300 focus:ring-1 outline-none text-sm"
                                  style={{ '--tw-ring-color': methodColor, borderColor: paymentDetails.trxId ? methodColor : '#cbd5e1' }}
                                />
                             </div>
                             
                             <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-700 uppercase">Sender Number (Optional)</label>
                                <input 
                                  type="text" 
                                  value={paymentDetails.phoneNumber}
                                  onChange={(e) => setPaymentDetails({ ...paymentDetails, phoneNumber: e.target.value })}
                                  placeholder="Enter your payment number"
                                  className="w-full px-3 py-2.5 bg-white border border-slate-300 focus:ring-1 outline-none text-sm"
                                  style={{ '--tw-ring-color': methodColor, borderColor: paymentDetails.phoneNumber ? methodColor : '#cbd5e1' }}
                                />
                             </div>
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6">
                <button
                  type="submit"
                  disabled={isSubmitting || !isFormValid()}
                  className="w-full py-4 text-white font-black text-lg shadow-lg transition-all active:scale-[0.98] disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor }}
                >
                  {isSubmitting ? 'Processing...' : (
                    <>CONFIRM ORDER <ChevronRight size={20} /></>
                  )}
                </button>
                {showShohojBranding && <p className="text-center text-[10px] text-slate-400 mt-4 font-bold uppercase tracking-widest">Secure Checkout Powered by OrderShohoj</p>}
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
      
      {/* WhatsApp Button */}
      {form.settings?.whatsapp?.enabled && hasFeatureAccess(userPlan, 'whatsappButton') && (
        <a
          href={`https://wa.me/${form.settings.whatsapp.number.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-6 right-6 z-[90] w-14 h-14 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-2xl transition-all hover:scale-110 active:scale-95 group"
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