"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Edit, Trash2, ExternalLink, Copy, Loader } from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

export default function MyFormsPage() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const { data: session, status } = useSession(); 

  useEffect(() => {
    fetchForms();
  }, []);

  const fetchForms = async () => {
    try {
      const res = await fetch('/api/forms');
      const data = await res.json();
      setForms(data.forms || []);
    } catch (error) {
      console.error('Failed to fetch forms:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteForm = async (id) => {
    if (!confirm('If you delete this form, all its orders and data will be permanently deleted.')) return;

    try {
      const res = await fetch(`/api/forms/${id}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        setForms(forms.filter(f => f._id !== id));
        toast.success('Form deleted successfully');
      } else {
        toast.error('Failed to delete form');
      }
    } catch (error) {
      toast.error('Something went wrong');
    }
  };

  const copyLink = (slug) => {
    const link = `${window.location.origin}/${session?.user?.shopName}/order/${slug}`;
    navigator.clipboard.writeText(link);
    toast.success('Link copied to clipboard!');
  };

  if (loading || status === 'loading') {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">My Forms</h1>
          <p className="text-slate-600">Manage your order forms</p>
        </div>
        <Link
          href="/dashboard/form/create"
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
        >
          + Create New Form
        </Link>
      </div>

      {forms.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">📝</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">No forms yet</h3>
          <p className="text-slate-600 mb-6">Create your first form to start collecting orders</p>
          <Link
            href="/dashboard/form/create"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors w-full sm:w-auto"
          >
            Create Your First Form
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {forms.map((form, index) => (
            <motion.div
              key={form._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-xl transition-all group"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                  {form.title}
                </h3>
                {!form.isEnabled && (
                  <span className="px-2 py-1 bg-red-100 text-red-600 text-[10px] font-black uppercase rounded-lg border border-red-200 shrink-0">
                    Disabled
                  </span>
                )}
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Fields:</span>
                  <span className="font-semibold text-slate-900">{form.fields?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-600">Product:</span>
                  {form.productId ? (
                    <Link
                      href={`/dashboard/products?product=${typeof form.productId === "object" ? form.productId._id : form.productId}`}
                      className="max-w-[180px] truncate font-bold text-blue-600 hover:text-blue-700 hover:underline"
                      title={form.productName || "Open product"}
                    >
                      {form.productName || "View product"}
                    </Link>
                  ) : (
                    <span className="font-semibold text-slate-900">{form.productName || "Not connected"}</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Total Orders:</span>
                  <span className="font-bold text-blue-600 px-2 py-0.5 bg-blue-50 rounded-lg">{form.orderCount || 0}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Conversion:</span>
                  <span className="font-bold text-emerald-600 px-2 py-0.5 bg-emerald-50 rounded-lg">
                    {form.views > 0 ? ((form.orderCount / form.views) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Created:</span>
                  <span className="font-semibold text-slate-900">
                    {new Date(form.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={`${window.location.origin}/${session?.user?.shopName}/order/${form.slug}`}
                      readOnly
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-600"
                    />
                    <button
                      onClick={() => copyLink(form.slug)}
                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Copy link"
                    >
                      <Copy className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  href={`/${session?.user?.shopName}/order/${form.slug}`}
                  target="_blank"
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Go
                </Link>
                <Link
                  href={`/dashboard/form/edit/${form._id}`}
                  className="p-2.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
                  title="Edit form"
                >
                  <Edit className="w-5 h-5" />
                </Link>
                <button
                  onClick={() => deleteForm(form._id)}
                  className="p-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                  title="Delete form"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
