import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Users, LayoutTemplate, Plus, ArrowUpRight, Printer, Layers } from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState({ students: 0, templates: 0 });
  const [templates, setTemplates] = useState([]);

  const load = async () => {
    const [s, t] = await Promise.all([api.get("/stats"), api.get("/templates")]);
    setStats(s.data);
    setTemplates(t.data.slice(0, 4));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="p-10 max-w-[1200px]">
      {/* Hero */}
      <div className="mb-10">
        <div className="label-tiny mb-3">Workspace</div>
        <h1 className="font-heading text-5xl font-bold leading-[1.05] tracking-tight" data-testid="dashboard-title">
          Design, batch, print.
          <br />
          <span className="text-zinc-400">ID cards in minutes.</span>
        </h1>
        <p className="mt-4 text-zinc-600 max-w-xl">
          Build pixel-perfect ID templates, bind fields to your student database, and export
          print-ready A4 sheets for the whole class.
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/templates">
            <Button data-testid="cta-new-template" className="bg-[#0055FF] hover:bg-[#0044CC] h-10 px-5">
              <Plus className="w-4 h-4 mr-1.5" /> New Template
            </Button>
          </Link>
          <Link to="/students">
            <Button data-testid="cta-add-students" variant="outline" className="h-10 px-5">
              <Users className="w-4 h-4 mr-1.5" /> Manage Students
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        <StatCard
          testId="stat-students"
          label="Students"
          value={stats.students}
          icon={Users}
          to="/students"
        />
        <StatCard
          testId="stat-templates"
          label="Templates"
          value={stats.templates}
          icon={LayoutTemplate}
          to="/templates"
        />
        <StatCard
          testId="stat-ready"
          label="Print Ready"
          value={stats.templates > 0 && stats.students > 0 ? "Yes" : "Setup"}
          icon={Printer}
          to="/templates"
        />
      </div>

      {/* Recent templates */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-semibold">Recent templates</h2>
          <Link to="/templates" className="text-sm text-zinc-600 hover:text-[#0055FF] flex items-center gap-1" data-testid="link-all-templates">
            View all <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {templates.length === 0 ? (
          <div className="border border-dashed border-zinc-300 rounded-md p-12 text-center">
            <Layers className="w-8 h-8 mx-auto text-zinc-400 mb-3" />
            <p className="text-sm text-zinc-600 mb-4">No templates yet — start with a blank canvas.</p>
            <Link to="/templates">
              <Button data-testid="empty-create-template" className="bg-[#0055FF] hover:bg-[#0044CC]">
                <Plus className="w-4 h-4 mr-1.5" /> Create Template
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {templates.map((t) => (
              <Link
                key={t.id}
                to={`/editor/${t.id}`}
                data-testid={`recent-template-${t.id}`}
                className="group border border-zinc-200 rounded-md p-4 hover:border-zinc-900 transition-colors"
              >
                <div className="aspect-[3.375/2.125] bg-zinc-100 rounded-sm mb-3 flex items-center justify-center">
                  <LayoutTemplate className="w-6 h-6 text-zinc-400" />
                </div>
                <div className="font-medium text-sm truncate">{t.name}</div>
                <div className="text-xs text-zinc-500 mt-0.5">{(t.elements || []).length} elements</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, to, testId }) {
  return (
    <Link
      to={to}
      data-testid={testId}
      className="border border-zinc-200 rounded-md p-6 hover:border-zinc-900 transition-colors block"
    >
      <div className="flex items-center justify-between mb-6">
        <Icon className="w-5 h-5 text-zinc-700" />
        <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900" />
      </div>
      <div className="label-tiny mb-1">{label}</div>
      <div className="font-heading text-4xl font-bold tracking-tight">{value}</div>
    </Link>
  );
}
