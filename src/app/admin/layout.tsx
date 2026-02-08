"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Trophy,
  BarChart3,
  Settings,
  ChevronLeft,
} from "lucide-react";
import { Bricolage_Grotesque, Press_Start_2P } from "next/font/google";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/pools", label: "Pools", icon: Trophy },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});

const pressStart = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pressstart",
});

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();

  return (
    <div
      className={`${bricolage.variable} ${pressStart.variable} min-h-screen bg-[#08080d] text-white flex font-bricolage`}
    >
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-gradient-to-b from-[#0b0b16] via-[#0a0a12] to-[#090910] flex flex-col">
        {/* Logo */}
        <div className="p-5 border-b border-white/5">
          <Link
            href="/"
            className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="text-[10px] font-pressstart">Back to Game</span>
          </Link>
          <div className="flex items-center gap-3 mt-4">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.35)]">
              <span className="text-lg">🎭</span>
            </div>
            <div>
              <h1 className="font-pressstart text-[11px]">WhoSaid</h1>
              <p className="text-[10px] text-white/40 uppercase tracking-[0.2em]">
                Admin Panel
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                  transition-all duration-200
                  ${
                    isActive
                      ? "bg-gradient-to-r from-violet-600/25 to-purple-600/10 text-white border border-violet-400/30 shadow-[0_0_18px_rgba(139,92,246,0.25)]"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  }
                `}
              >
                <Icon
                  className={`w-4 h-4 ${isActive ? "text-violet-300" : ""}`}
                />
                <span className="font-pressstart text-[10px]">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-white/5">
          <div className="rounded-xl p-3 border border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] text-white/50 font-pressstart">
                Agent Status
              </span>
            </div>
            <p className="text-xs text-emerald-300 font-medium">Running</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
