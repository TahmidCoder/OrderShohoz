"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Check,
  Image as ImageIcon,
  Loader,
  LockKeyhole,
  LogOut,
  Palette,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { compressImage } from "@/lib/compressImage";
import { hasFeatureAccess } from "@/lib/planRestrictions";

export default function StandaloneSettingsPage() {
  const { data: session, update } = useSession();
  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [userPlan, setUserPlan] = useState("free");
  const [profile, setProfile] = useState({
    name: "",
    shopName: "",
    lowStockThreshold: 20,
  });
  const [branding, setBranding] = useState({
    businessName: "",
    logo: "",
    primaryColor: "#047857",
  });

  useEffect(() => {
    const localData = require("@/lib/userStorage").getUserData();
    fetch("/api/user/plan-status")
      .then((response) => response.ok ? response.json() : null)
      .then((status) => {
        setUserPlan(status?.trialActive || status?.paidActive ? "pro" : status?.plan || localData?.plan || session?.user?.plan || "free");
      })
      .catch(() => {
        setUserPlan(localData?.plan || session?.user?.plan || "free");
      });

    if (localData) {
      setProfile({
        name: localData.name || "",
        shopName: localData.shopName || "",
        lowStockThreshold: localData.lowStockThreshold || 20,
      });
      setBranding({
        businessName: localData.branding?.businessName || "",
        logo: localData.branding?.logo || "",
        primaryColor: localData.branding?.primaryColor || "#047857",
      });
    } else if (session?.user) {
      setProfile({
        name: session.user.name || "",
        shopName: session.user.shopName || "",
        lowStockThreshold: session.user.lowStockThreshold || 20,
      });
    }
  }, [session]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Profile update failed");

      const storage = require("@/lib/userStorage");
      storage.saveUserData({ ...storage.getUserData(), ...data.user });
      await update({
        ...session,
        user: {
          ...session?.user,
          name: data.user.name,
          shopName: data.user.shopName,
        },
      });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const saveBranding = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/user/branding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(branding),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Branding update failed");

      const storage = require("@/lib/userStorage");
      storage.saveUserData({
        ...storage.getUserData(),
        branding: data.branding,
      });
      await update({
        ...session,
        user: { ...session?.user, branding: data.branding },
      });
      toast.success("Branding updated");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const uploadLogo = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      let uploadFile = file;
      try {
        uploadFile = await compressImage(file, {
          maxWidth: 1200,
          quality: 0.7,
        });
      } catch {}
      const formData = new FormData();
      formData.append("file", uploadFile);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Logo upload failed");
      setBranding((current) => ({ ...current, logo: data.url }));
      toast.success("Logo uploaded");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const signOutAccount = async () => {
    require("@/lib/userStorage").clearUserData();
    await signOut({ callbackUrl: "/login" });
  };

  const deleteAccount = async () => {
    const confirmation = prompt(
      "Type DELETE MY ACCOUNT to permanently remove this account:",
    );
    if (confirmation !== "DELETE MY ACCOUNT") return;
    setLoading(true);
    try {
      const response = await fetch("/api/user/delete-account", {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Account deletion failed");
      toast.success("Account deleted");
      await signOutAccount();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "branding", label: "Branding", icon: Palette },
    { id: "security", label: "Security", icon: LockKeyhole },
  ];

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-semibold text-slate-500 sm:block">
              {session?.user?.email}
            </span>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-950 text-sm font-bold text-white">
              {(session?.user?.name || "U").charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 sm:py-12">
        <div className="mb-8">
          <p className="text-sm font-bold text-emerald-700">
            Account workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Settings</h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside>
            <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-3 lg:block lg:border-b-0 lg:pb-0">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm font-bold transition lg:w-full ${activeTab === tab.id ? "bg-white text-slate-950 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:bg-white hover:text-slate-950"}`}
                >
                  <tab.icon className="h-4 w-4" /> {tab.label}
                </button>
              ))}
            </nav>
          </aside>

          <div className="min-w-0">
            {activeTab === "profile" && (
              <form
                onSubmit={saveProfile}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <div className="border-b border-slate-200 px-6 py-5">
                  <h2 className="text-lg font-bold">Personal information</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Update the details shown across your account.
                  </p>
                </div>
                <div className="grid gap-6 px-6 py-6 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-700">
                      Full name
                    </span>
                    <input
                      value={profile.name}
                      onChange={(event) =>
                        setProfile({ ...profile, name: event.target.value })
                      }
                      className="h-12 w-full rounded-md border border-slate-300 px-4 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-700">
                      Email address
                    </span>
                    <input
                      value={session?.user?.email || ""}
                      disabled
                      className="h-12 w-full rounded-md border border-slate-200 bg-slate-50 px-4 text-slate-500"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-700">
                      Shop name
                    </span>
                    <input
                      value={profile.shopName}
                      onChange={(event) =>
                        setProfile({
                          ...profile,
                          shopName: event.target.value
                            .toLowerCase()
                            .replace(/\s+/g, "-"),
                        })
                      }
                      className="h-12 w-full rounded-md border border-slate-300 px-4 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-slate-700">
                      Low stock alert
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={profile.lowStockThreshold}
                      onChange={(event) =>
                        setProfile({
                          ...profile,
                          lowStockThreshold: Number(event.target.value),
                        })
                      }
                      className="h-12 w-full rounded-md border border-slate-300 px-4 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10"
                    />
                  </label>
                </div>
                <div className="flex justify-end border-t border-slate-200 px-6 py-4">
                  <button
                    disabled={loading}
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-950 px-5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}{" "}
                    Save changes
                  </button>
                </div>
              </form>
            )}

            {activeTab === "branding" && (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-6 py-5">
                  <h2 className="text-lg font-bold">Store branding</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Control how your public order experience is presented.
                  </p>
                </div>
                <div className="p-6">
                  {!hasFeatureAccess(userPlan, "customBranding") ? (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-6">
                      <ShieldCheck className="h-6 w-6 text-emerald-700" />
                      <h3 className="mt-4 font-bold">
                        Custom branding is available on Pro
                      </h3>
                      <p className="mt-1 max-w-lg text-sm leading-6 text-slate-600">
                        Upgrade to use a custom logo, business name, and brand
                        color across your order forms.
                      </p>
                      <Link
                        href="/dashboard/upgrade"
                        className="mt-5 inline-flex h-10 items-center rounded-md bg-slate-950 px-4 text-sm font-bold text-white"
                      >
                        View plans
                      </Link>
                    </div>
                  ) : (
                    <div className="grid gap-8 md:grid-cols-2">
                      <div className="space-y-5">
                        <label className="block">
                          <span className="mb-2 block text-sm font-bold text-slate-700">
                            Business name
                          </span>
                          <div className="relative">
                            <Building2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              value={branding.businessName}
                              onChange={(event) =>
                                setBranding({
                                  ...branding,
                                  businessName: event.target.value,
                                })
                              }
                              className="h-12 w-full rounded-md border border-slate-300 pl-11 pr-4 outline-none focus:border-emerald-700"
                            />
                          </div>
                        </label>
                        <label className="block">
                          <span className="mb-2 block text-sm font-bold text-slate-700">
                            Primary brand color
                          </span>
                          <div className="flex items-center gap-3">
                            <input
                              type="color"
                              value={branding.primaryColor}
                              onChange={(event) =>
                                setBranding({
                                  ...branding,
                                  primaryColor: event.target.value,
                                })
                              }
                              className="h-12 w-14 cursor-pointer rounded-md border border-slate-300 p-1"
                            />
                            <input
                              value={branding.primaryColor}
                              onChange={(event) =>
                                setBranding({
                                  ...branding,
                                  primaryColor: event.target.value,
                                })
                              }
                              className="h-12 min-w-0 flex-1 rounded-md border border-slate-300 px-4 font-mono outline-none focus:border-emerald-700"
                            />
                          </div>
                        </label>
                      </div>
                      <div>
                        <span className="mb-2 block text-sm font-bold text-slate-700">
                          Business logo
                        </span>
                        <label className="grid aspect-[16/10] cursor-pointer place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 transition hover:border-emerald-700">
                          {branding.logo ? (
                            <img
                              src={branding.logo}
                              alt="Business logo"
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-center">
                              {uploading ? (
                                <Loader className="mx-auto h-6 w-6 animate-spin text-emerald-700" />
                              ) : (
                                <ImageIcon className="mx-auto h-6 w-6 text-slate-400" />
                              )}
                              <span className="mt-3 block text-sm font-bold text-slate-600">
                                Upload logo
                              </span>
                            </span>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={uploadLogo}
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
                {hasFeatureAccess(userPlan, "customBranding") && (
                  <div className="flex justify-end border-t border-slate-200 px-6 py-4">
                    <button
                      onClick={saveBranding}
                      disabled={loading}
                      className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-950 px-5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {loading ? (
                        <Loader className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}{" "}
                      Save branding
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === "security" && (
              <div className="space-y-5">
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-bold">Session</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Sign out from this browser.
                  </p>
                  <button
                    onClick={signOutAccount}
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:border-slate-950 hover:text-slate-950"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
                <div className="rounded-lg border border-red-200 bg-white p-6">
                  <h2 className="text-lg font-bold text-red-700">
                    Delete account
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    This permanently removes your account, forms, orders, and
                    settings.
                  </p>
                  <button
                    onClick={deleteAccount}
                    disabled={loading}
                    className="mt-5 inline-flex h-11 items-center gap-2 rounded-md border border-red-300 px-4 text-sm font-bold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" /> Delete account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
