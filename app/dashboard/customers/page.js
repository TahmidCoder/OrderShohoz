"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  Loader,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

const emptyForm = { name: "", phone: "", email: "", address: "" };

const formatMoney = (amount = 0) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-BD", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Never";

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/customers");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to fetch customers");
      setCustomers(data.customers || []);
    } catch (error) {
      toast.error(error.message || "Failed to fetch customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.phone, customer.email, customer.address]
        .some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [customers, search]);

  const openAddForm = () => {
    setEditingCustomer(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (customer) => {
    setEditingCustomer(customer);
    setShowForm(true);
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
    });
  };

  const saveCustomer = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(
        editingCustomer ? `/api/customers/${editingCustomer._id}` : "/api/customers",
        {
          method: editingCustomer ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save customer");
      toast.success(editingCustomer ? "Customer updated" : "Customer added");
      setEditingCustomer(null);
      setShowForm(false);
      setForm(emptyForm);
      await fetchCustomers();
    } catch (error) {
      toast.error(error.message || "Failed to save customer");
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = async (customer) => {
    if (!window.confirm(`Delete ${customer.name}?`)) return;
    try {
      const response = await fetch(`/api/customers/${customer._id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to delete customer");
      setCustomers((current) =>
        current.filter((item) => item._id !== customer._id),
      );
      if (viewingCustomer?._id === customer._id) setViewingCustomer(null);
      toast.success("Customer deleted");
    } catch (error) {
      toast.error(error.message || "Failed to delete customer");
    }
  };

  return (
    <div className="mx-auto max-w-7xl pb-12">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Customers</h1>
          <p className="mt-1 text-slate-600">
            Manage customer details and order history.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:w-96">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, phone, email..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <span className="text-sm font-medium text-slate-500">
          {filteredCustomers.length} customer{filteredCustomers.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Phone</th>
                <th className="px-5 py-4">Total Orders</th>
                <th className="px-5 py-4">Total Spent</th>
                <th className="px-5 py-4">Last Order</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center text-slate-500">
                    <Loader className="mx-auto mb-2 h-5 w-5 animate-spin" />
                    Loading customers...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-16 text-center">
                    <UsersRound className="mx-auto mb-3 h-9 w-9 text-slate-300" />
                    <p className="font-semibold text-slate-700">
                      {search ? "No matching customers" : "No customers yet"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Customers will also be added automatically when an order is placed.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{customer.name}</div>
                      {customer.email && (
                        <div className="mt-0.5 text-xs text-slate-500">{customer.email}</div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {customer.phone || "—"}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {customer.totalOrders || 0}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {formatMoney(customer.totalSpent)}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(customer.lastOrderAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          title="View customer details"
                          onClick={() => setViewingCustomer(customer)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Edit customer"
                          onClick={() => openEditForm(customer)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Delete customer"
                          onClick={() => deleteCustomer(customer)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={saveCustomer}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                {editingCustomer ? "Edit Customer" : "Add Customer"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingCustomer(null);
                  setShowForm(false);
                  setForm(emptyForm);
                }}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              {[
                ["name", "Name", true],
                ["phone", "Phone", false],
                ["email", "Email", false],
                ["address", "Address", false],
              ].map(([key, label, required]) => (
                <label key={key} className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                    {label}{required ? " *" : ""}
                  </span>
                  <input
                    type={key === "email" ? "email" : "text"}
                    required={required}
                    value={form[key]}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, [key]: event.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </label>
              ))}
              <p className="text-xs text-slate-500">
                Provide at least a phone number or email address.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingCustomer(null);
                  setShowForm(false);
                  setForm(emptyForm);
                }}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingCustomer && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
          <section className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{viewingCustomer.name}</h2>
                <p className="mt-1 text-sm text-slate-500">Customer details</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Phone", viewingCustomer.phone || "—"],
                ["Email", viewingCustomer.email || "—"],
                ["Address", viewingCustomer.address || "—"],
                ["Total orders", viewingCustomer.totalOrders || 0],
                ["Total spent", formatMoney(viewingCustomer.totalSpent)],
                ["Last order", formatDate(viewingCustomer.lastOrderAt)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <div className="text-xs font-semibold uppercase text-slate-500">{label}</div>
                  <div className="mt-1 break-words text-sm font-semibold text-slate-900">
                    {value}
                  </div>
                </div>
              ))}
            </div>
            {viewingCustomer.details && Object.keys(viewingCustomer.details).length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-bold text-slate-800">Order details</h3>
                <div className="max-h-48 space-y-2 overflow-auto rounded-xl border border-slate-200 p-3">
                  {Object.entries(viewingCustomer.details).map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 text-sm">
                      <span className="text-slate-500">{label}</span>
                      <span className="text-right font-medium text-slate-800">
                        {Array.isArray(value) ? value.join(", ") : String(value ?? "—")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
