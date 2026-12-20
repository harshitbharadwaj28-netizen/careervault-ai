"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UserCircle,
  Briefcase,
  Sparkles,
  FileSpreadsheet,
  Settings,
  ShieldCheck,
  Menu,
  X,
  Plus,
} from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
import { ToastProvider } from "@/components/ui/ToastProvider";

interface AppShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: "USER" | "ADMIN";
  };
  children: React.ReactNode;
}

const BASE_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/profile", label: "Master Profile", icon: UserCircle },
  { href: "/vault", label: "Career Vault", icon: Briefcase },
  { href: "/tailor", label: "Tailor Resume", icon: Sparkles },
  { href: "/applications", label: "Applications", icon: FileSpreadsheet },
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Full-viewport Builder uses its own dedicated chrome & top bar
  const isBuilderRoute = pathname.startsWith("/builder/");
  if (isBuilderRoute) {
    return <ToastProvider>{children}</ToastProvider>;
  }

  const navItems =
    user.role === "ADMIN"
      ? [
          ...BASE_NAV,
          { href: "/admin/settings", label: "Admin Settings", icon: Settings },
        ]
      : BASE_NAV;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-50 flex">
        {/* Mobile backdrop */}
        {drawerOpen && (
          <div
            className="no-print fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`no-print fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform lg:translate-x-0 ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-bold text-slate-900"
            >
              <span className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span>CareerVault AI</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1 text-slate-500 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center justify-center shrink-0">
                {initials || "U"}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <LogoutButton className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition" />
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="no-print sticky top-0 z-20 h-16 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                Signed in as{" "}
                <span className="font-semibold text-slate-800">{user.role}</span>
              </span>
            </div>

            <Link
              href="/tailor"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              <Plus className="w-4 h-4" />
              New Tailored Resume
            </Link>
          </header>

          <main className="flex-1">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
