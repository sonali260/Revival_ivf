"use client";

import { useState, ReactNode } from "react";
import {
  BarChart3,
  Bell,
  CalendarClock,
  Columns,
  FileText,
  GitCommitHorizontal,
  HeartPulse,
  ImageIcon,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Users,
  Video,
  X,
  Activity,
  Clock,
} from "lucide-react";

const NAV_GROUPS = [
  {
    title: "Overview & Care",
    items: [
      { label: "Dashboard", href: "/doctor/dashboard", icon: BarChart3 },
      { label: "Patients", href: "/doctor/patients", icon: Users },
      { label: "Treatments", href: "/doctor/treatments", icon: Activity },
      { label: "Follow-ups", href: "/doctor/followups", icon: CalendarClock },
      { label: "Video Telehealth", href: "/doctor/telehealth", icon: Video },
    ],
  },
  {
    title: "AI Embryology Lab",
    items: [
      { label: "AI Analysis", href: "/doctor/patients/analysis", icon: Sparkles },
      { label: "Embryo Gallery", href: "/doctor/gallery", icon: ImageIcon },
      { label: "Compare Embryos", href: "/doctor/compare", icon: Columns },
      { label: "Dev Timeline", href: "/doctor/timeline", icon: GitCommitHorizontal },
      { label: "Time-Lapse Lab", href: "/doctor/timelapse", icon: Clock },
    ],
  },
  {
    title: "Records & Insights",
    items: [
      { label: "Doctor Notes", href: "/doctor/notes", icon: NotebookPen },
      { label: "AI Analytics", href: "/doctor/analytics", icon: TrendingUp },
      { label: "PDF Reports", href: "/doctor/reports", icon: FileText },
      { label: "Settings & Security", href: "/doctor/settings", icon: Settings },
    ],
  },
];

interface DoctorShellProps {
  activePath: string;
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  notificationCount?: number;
  notificationHref?: string;
  children: ReactNode;
}

export default function DoctorShell({
  activePath,
  title,
  subtitle = "Revival IVF • Doctor Portal",
  headerRight,
  notificationCount = 0,
  notificationHref = "/doctor/followups",
  children,
}: DoctorShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function logout() {
    const keys = [
      "doctor_token",
      "doctor_id",
      "doctor_first_name",
      "doctor_last_name",
      "doctor_email",
      "doctor_role",
    ];
    keys.forEach((k) => {
      try {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      } catch {
        // ignore
      }
    });
    window.location.href = "/doctor/login";
  }

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/25 lg:hidden print:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 w-[268px] border-r border-[#e6e3e1] bg-white transition-transform duration-300 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-[80px] items-center justify-between border-b border-[#eeecea] px-6 shrink-0">
            <a href="/doctor/dashboard" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#302a52] text-white shadow-xs">
                <HeartPulse size={21} />
              </div>
              <div>
                <p className="text-[14px] font-bold tracking-[0.08em] text-[#302a52]">
                  REVIVAL IVF
                </p>
                <p className="text-[11px] text-[#8f8a92]">Doctor Portal</p>
              </div>
            </a>
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-[#77737a] hover:bg-[#f5f4f3] lg:hidden"
            >
              <X size={19} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a09ba3]">
                  {group.title}
                </p>
                <nav className="mt-2 space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePath === item.href;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition ${
                          isActive
                            ? "bg-[#302a52] text-white shadow-xs font-semibold"
                            : "text-[#5f5a63] hover:bg-[#f4f2f7] hover:text-[#302a52]"
                        }`}
                      >
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          <div className="border-t border-[#eeecea] p-4 shrink-0 space-y-2.5">
            <div className="rounded-xl border border-[#e7e4e2] bg-[#fafaf9] p-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-[#6d6486] shrink-0" />
                <span className="text-[11px] font-bold text-[#302a52]">
                  Decision-Support AI
                </span>
              </div>
              <p className="mt-1 text-[10px] leading-4 text-[#77737a]">
                Final embryo selection and treatment decisions remain with the doctor.
              </p>
            </div>
            <button
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-medium text-[#77737a] hover:bg-rose-50 hover:text-rose-700 transition"
            >
              <LogOut size={17} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className="lg:pl-[268px] print:pl-0">
        <header className="sticky top-0 z-30 flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-[#e6e3e1] bg-white/95 px-5 py-3 backdrop-blur-md sm:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-[#555159] hover:bg-[#f4f3f2] lg:hidden"
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#969197]">
                {subtitle}
              </p>
              <h1 className="text-lg sm:text-xl font-bold text-[#302a52]">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {headerRight}
            <a
              href={notificationHref}
              aria-label="Follow-up reminders"
              className="relative rounded-xl p-2 text-[#6b6670] hover:bg-[#f5f4f3]"
            >
              <Bell size={19} />
              {notificationCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#b86b72] text-[10px] font-bold text-white">
                  {notificationCount > 9 ? "9+" : notificationCount}
                </span>
              )}
            </a>
            <a
              href="/doctor/settings"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-[#e9e6ef] text-[#302a52] hover:bg-[#ddd7e8]"
              title="Doctor Profile & Settings"
            >
              <Stethoscope size={18} />
            </a>
          </div>
        </header>

        <main className="mx-auto max-w-[1480px] px-5 py-7 sm:px-8 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
