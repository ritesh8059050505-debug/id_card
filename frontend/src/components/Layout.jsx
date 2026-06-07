import { NavLink, Outlet, useLocation } from "react-router-dom";
import { LayoutDashboard, Users, LayoutTemplate, IdCard } from "lucide-react";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, testId: "nav-dashboard" },
  { to: "/students", label: "Students", icon: Users, testId: "nav-students" },
  { to: "/templates", label: "Templates", icon: LayoutTemplate, testId: "nav-templates" },
];

export default function Layout() {
  const location = useLocation();
  return (
    <div className="min-h-screen flex bg-white">
      {/* Sidebar */}
      <aside className="w-60 border-r border-zinc-200 bg-white flex flex-col shrink-0">
        <div className="h-14 flex items-center px-5 border-b border-zinc-200">
          <div className="w-7 h-7 rounded-md bg-[#0055FF] flex items-center justify-center mr-2.5">
            <IdCard className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-heading font-bold text-[15px] tracking-tight" data-testid="brand-name">
            CardForge
          </span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                data-testid={item.testId}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="p-4 border-t border-zinc-200 text-[11px] text-zinc-500 font-mono-ui">
          v1.0 • bulk print ready
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
