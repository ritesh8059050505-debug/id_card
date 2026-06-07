import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Plus, Copy, Trash2, Pencil, Printer, LayoutTemplate } from "lucide-react";
import { toast } from "sonner";

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const navigate = useNavigate();

  const load = async () => {
    const r = await api.get("/templates");
    setTemplates(r.data);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    const finalName = name.trim() || "Untitled Template";
    const defaultElements = [
      {
        id: crypto.randomUUID(),
        type: "text",
        x: 130,
        y: 30,
        width: 360,
        height: 32,
        text: "School Name",
        field: "",
        font_size: 18,
        font_weight: "700",
        color: "#09090B",
        align: "left",
        font_family: "Outfit",
        rotation: 0,
      },
      {
        id: crypto.randomUUID(),
        type: "logo",
        x: 16,
        y: 16,
        width: 90,
        height: 90,
        image_url: "",
        rotation: 0,
      },
      {
        id: crypto.randomUUID(),
        type: "photo",
        x: 16,
        y: 120,
        width: 110,
        height: 130,
        rotation: 0,
      },
      {
        id: crypto.randomUUID(),
        type: "text",
        x: 140,
        y: 120,
        width: 340,
        height: 28,
        text: "",
        field: "name",
        font_size: 18,
        font_weight: "600",
        color: "#09090B",
        align: "left",
        font_family: "Outfit",
        rotation: 0,
      },
      {
        id: crypto.randomUUID(),
        type: "text",
        x: 140,
        y: 150,
        width: 340,
        height: 22,
        text: "Roll: ",
        field: "roll_no",
        font_size: 12,
        font_weight: "500",
        color: "#71717A",
        align: "left",
        font_family: "Manrope",
        rotation: 0,
      },
      {
        id: crypto.randomUUID(),
        type: "text",
        x: 140,
        y: 172,
        width: 340,
        height: 22,
        text: "Class: ",
        field: "class_name",
        font_size: 12,
        font_weight: "500",
        color: "#71717A",
        align: "left",
        font_family: "Manrope",
        rotation: 0,
      },
      {
        id: crypto.randomUUID(),
        type: "text",
        x: 140,
        y: 194,
        width: 340,
        height: 22,
        text: "Blood: ",
        field: "blood_group",
        font_size: 12,
        font_weight: "500",
        color: "#71717A",
        align: "left",
        font_family: "Manrope",
        rotation: 0,
      },
    ];
    const r = await api.post("/templates", { name: finalName, elements: defaultElements });
    setOpen(false);
    setName("");
    toast.success("Template created");
    navigate(`/editor/${r.data.id}`);
  };

  const duplicate = async (id) => {
    await api.post(`/templates/${id}/duplicate`);
    toast.success("Duplicated");
    load();
  };

  const remove = async (id) => {
    await api.delete(`/templates/${id}`);
    toast.success("Deleted");
    load();
  };

  return (
    <div className="p-10">
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="label-tiny mb-2">Library</div>
          <h1 className="font-heading text-4xl font-bold tracking-tight" data-testid="templates-title">
            Templates
          </h1>
          <p className="text-zinc-600 mt-1">{templates.length} card designs</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#0055FF] hover:bg-[#0044CC]" data-testid="btn-new-template">
              <Plus className="w-4 h-4 mr-1.5" />
              New Template
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-heading">Create new template</DialogTitle>
            </DialogHeader>
            <div>
              <Label className="text-xs font-medium text-zinc-600 mb-1.5 block">Template Name</Label>
              <Input
                placeholder="e.g. Grade 8 ID Card 2026"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                data-testid="input-template-name"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button className="bg-[#0055FF] hover:bg-[#0044CC]" onClick={create} data-testid="btn-create-template">
                Create & Open Editor
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {templates.length === 0 ? (
        <div className="border border-dashed border-zinc-300 rounded-md p-16 text-center">
          <LayoutTemplate className="w-10 h-10 mx-auto text-zinc-400 mb-4" />
          <h3 className="font-heading text-xl font-semibold mb-1">No templates yet</h3>
          <p className="text-sm text-zinc-600 mb-5">Create your first ID card design to get started.</p>
          <Button className="bg-[#0055FF] hover:bg-[#0044CC]" onClick={() => setOpen(true)} data-testid="btn-empty-create">
            <Plus className="w-4 h-4 mr-1.5" /> New Template
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((t) => (
            <div
              key={t.id}
              className="border border-zinc-200 rounded-md overflow-hidden hover:border-zinc-900 transition-colors group"
              data-testid={`template-card-${t.id}`}
            >
              <Link to={`/editor/${t.id}`} className="block">
                <div className="aspect-[3.375/2.125] bg-zinc-50 relative overflow-hidden border-b border-zinc-200">
                  <TemplateThumb template={t} />
                </div>
              </Link>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{t.name}</div>
                  <div className="text-xs text-zinc-500">{(t.elements || []).length} elements</div>
                </div>
                <div className="flex gap-0.5 shrink-0">
                  <Link to={`/editor/${t.id}`}>
                    <Button size="icon" variant="ghost" data-testid={`btn-template-edit-${t.id}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link to={`/print/${t.id}`}>
                    <Button size="icon" variant="ghost" data-testid={`btn-template-print-${t.id}`}>
                      <Printer className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button size="icon" variant="ghost" onClick={() => duplicate(t.id)} data-testid={`btn-template-dup-${t.id}`}>
                    <Copy className="w-4 h-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="icon" variant="ghost" data-testid={`btn-template-del-${t.id}`}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete template?</AlertDialogTitle>
                        <AlertDialogDescription>This will permanently remove "{t.name}".</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => remove(t.id)} data-testid="confirm-delete-template">
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TemplateThumb({ template }) {
  // Mini preview at 0.5 scale
  const scale = 0.5;
  return (
    <div
      className="absolute"
      style={{
        left: "50%",
        top: "50%",
        transform: `translate(-50%, -50%) scale(${scale})`,
        width: template.width,
        height: template.height,
        backgroundColor: template.background_color || "#fff",
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      }}
    >
      {(template.elements || []).map((el) => (
        <div
          key={el.id}
          className="absolute"
          style={{
            left: el.x,
            top: el.y,
            width: el.width,
            height: el.height,
            transform: `rotate(${el.rotation || 0}deg)`,
          }}
        >
          {el.type === "text" && (
            <div
              style={{
                fontFamily: el.font_family || "Manrope",
                fontSize: el.font_size,
                fontWeight: el.font_weight,
                color: el.color,
                textAlign: el.align,
                width: "100%",
                height: "100%",
                overflow: "hidden",
                lineHeight: 1.2,
              }}
            >
              {el.text || `[${el.field || "text"}]`}
            </div>
          )}
          {el.type === "photo" && (
            <div className="w-full h-full bg-zinc-200 border border-zinc-300 flex items-center justify-center text-[10px] text-zinc-500">
              PHOTO
            </div>
          )}
          {el.type === "logo" && (
            el.image_url ? (
              <img src={el.image_url} alt="" className="w-full h-full object-contain" />
            ) : (
              <div className="w-full h-full bg-zinc-100 border border-dashed border-zinc-300 flex items-center justify-center text-[10px] text-zinc-500">
                LOGO
              </div>
            )
          )}
        </div>
      ))}
    </div>
  );
}
