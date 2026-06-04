"use client";

import Link from "next/link";

export type AdminSection = "visa" | "ops";

export default function AdminShell({
  section,
  title,
  subtitle,
  children,
}: {
  section: AdminSection;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <img src="/images/Tripora-logo.png" alt="Tripora" className="h-9 w-auto" />
            <div>
              <div className="text-xl font-bold tracking-tight">Tripora</div>
              <div className="text-xs font-medium text-slate-500">Admin</div>
            </div>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/travel-visa/admin"
              className={
                section === "visa"
                  ? "font-bold text-violet-600"
                  : "text-slate-500 hover:text-violet-600"
              }
            >
              Visa data
            </Link>
            <Link
              href="/admin/ops"
              className={
                section === "ops"
                  ? "font-bold text-violet-600"
                  : "text-slate-500 hover:text-violet-600"
              }
            >
              Operations
            </Link>
            <Link href="/travel-visa" className="text-slate-500 hover:text-violet-600">
              Visa checker
            </Link>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                section === "ops" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
              }`}
            >
              {section === "ops" ? "Ops" : "Visa"}
            </span>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        {children}
      </div>
    </main>
  );
}
