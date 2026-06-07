import { useEffect, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Download, Printer, User, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// A4 in mm: 210 x 297. CR80 card: 85.6 x 54 mm
const A4_W = 210;
const A4_H = 297;
const CARD_W_MM = 85.6;
const CARD_H_MM = 54;

export default function PrintPreview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState(null);
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState({}); // map id -> true
  const [cols, setCols] = useState(2);
  const [exporting, setExporting] = useState(false);
  const cardsContainerRef = useRef(null);

  useEffect(() => {
    (async () => {
      const [t, s] = await Promise.all([api.get(`/templates/${id}`), api.get("/students")]);
      setTemplate(t.data);
      setStudents(s.data);
      const map = {};
      s.data.forEach((st) => (map[st.id] = true));
      setSelected(map);
    })();
  }, [id]);

  if (!template) {
    return <div className="h-screen flex items-center justify-center text-zinc-500">Loading…</div>;
  }

  const chosen = students.filter((s) => selected[s.id]);
  const allSelected = students.length > 0 && chosen.length === students.length;

  const toggleAll = () => {
    if (allSelected) setSelected({});
    else {
      const map = {};
      students.forEach((s) => (map[s.id] = true));
      setSelected(map);
    }
  };

  const exportPDF = async () => {
    if (chosen.length === 0) {
      toast.error("Select at least one student");
      return;
    }
    setExporting(true);
    try {
      const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
      const marginX = 10;
      const marginY = 12;
      const gapX = 5;
      const gapY = 5;
      // Compute physical card size from template aspect, keeping width = CR80 (85.6mm)
      const cardW = CARD_W_MM;
      const cardH = (template.height / template.width) * cardW;
      const rows = Math.max(1, Math.floor((A4_H - marginY * 2 + gapY) / (cardH + gapY)));
      const perPage = cols * rows;

      const renderNodes = async (nodes, isFirstPass) => {
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i];
          const canvas = await html2canvas(node, {
            backgroundColor: "#ffffff",
            scale: 2,
            useCORS: true,
            logging: false,
          });
          const img = canvas.toDataURL("image/png");
          const inPage = i % perPage;
          const col = inPage % cols;
          const row = Math.floor(inPage / cols);
          if (i === 0 && !isFirstPass) pdf.addPage();
          else if (i > 0 && inPage === 0) pdf.addPage();
          const x = marginX + col * (cardW + gapX);
          const y = marginY + row * (cardH + gapY);
          pdf.addImage(img, "PNG", x, y, cardW, cardH);
        }
      };

      const frontNodes = cardsContainerRef.current.querySelectorAll("[data-card-side='front']");
      const backNodes = cardsContainerRef.current.querySelectorAll("[data-card-side='back']");

      await renderNodes(frontNodes, true);
      if (template.back_enabled && backNodes.length > 0) {
        await renderNodes(backNodes, false);
      }

      pdf.save(`${template.name.replace(/\s+/g, "_")}_cards.pdf`);
      const totalCards = chosen.length * (template.back_enabled ? 2 : 1);
      toast.success(`Exported ${totalCards} cards${template.back_enabled ? " (front + back)" : ""}`);
    } catch (e) {
      console.error(e);
      toast.error("Export failed");
    }
    setExporting(false);
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-white">
      <header className="h-14 border-b border-zinc-200 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/editor/${id}`)} data-testid="btn-back-editor">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="label-tiny">Preview & Print</div>
            <div className="font-medium text-sm" data-testid="print-template-name">{template.name}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Label className="text-xs text-zinc-600">Cards per row</Label>
          <Select value={String(cols)} onValueChange={(v) => setCols(parseInt(v, 10))}>
            <SelectTrigger className="w-20 h-9" data-testid="select-cols">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => window.print()} data-testid="btn-browser-print">
            <Printer className="w-4 h-4 mr-1.5" /> Print
          </Button>
          <Button size="sm" className="bg-[#0055FF] hover:bg-[#0044CC]" onClick={exportPDF} disabled={exporting} data-testid="btn-export-pdf">
            <Download className="w-4 h-4 mr-1.5" /> {exporting ? "Exporting…" : "Export PDF"}
          </Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: student selector */}
        <aside className="w-72 border-r border-zinc-200 bg-white overflow-y-auto p-4 shrink-0 no-print">
          <div className="flex items-center justify-between mb-3">
            <div className="label-tiny">Students ({chosen.length}/{students.length})</div>
            <button onClick={toggleAll} className="text-xs text-[#0055FF] hover:underline" data-testid="btn-toggle-all">
              {allSelected ? "Deselect all" : "Select all"}
            </button>
          </div>
          {students.length === 0 && (
            <div className="text-sm text-zinc-500 p-4 border border-dashed rounded-md">
              No students. <Link to="/students" className="text-[#0055FF] underline">Add some</Link>.
            </div>
          )}
          <div className="space-y-1">
            {students.map((s) => (
              <label
                key={s.id}
                className="flex items-center gap-3 p-2 rounded-md hover:bg-zinc-50 cursor-pointer"
                data-testid={`student-toggle-${s.id}`}
              >
                <Checkbox
                  checked={!!selected[s.id]}
                  onCheckedChange={(c) => setSelected((p) => ({ ...p, [s.id]: !!c }))}
                />
                {s.photo ? (
                  <img src={s.photo} alt="" className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-medium text-zinc-600">
                    {(s.name || "?").slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{s.name}</div>
                  <div className="text-[10px] text-zinc-500 font-mono-ui">{s.roll_no} · {s.class_name}</div>
                </div>
              </label>
            ))}
          </div>
        </aside>

        {/* Right: print sheet preview */}
        <div className="flex-1 overflow-auto bg-zinc-100 p-10">
          <div className="mx-auto" style={{ width: 800 }}>
            <div className="label-tiny mb-3">A4 PREVIEW · {chosen.length} {chosen.length === 1 ? "card" : "cards"}{template.back_enabled ? " × 2 sides" : ""}</div>
            <div ref={cardsContainerRef}>
              {/* Front sheet */}
              <div className="mb-6">
                {template.back_enabled && (
                  <div className="label-tiny mb-2 text-[#0055FF]">Front</div>
                )}
                <div
                  className="bg-white shadow-md mx-auto p-6"
                  style={{ aspectRatio: `${A4_W}/${A4_H}`, width: 700 }}
                  data-testid="a4-sheet"
                >
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
                    {chosen.map((s) => (
                      <CardPreview key={`f-${s.id}`} template={template} student={s} side="front" />
                    ))}
                    {chosen.length === 0 && (
                      <div className="col-span-full text-center text-zinc-400 py-16">
                        Select students from the left panel to preview cards.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Back sheet */}
              {template.back_enabled && chosen.length > 0 && (
                <div>
                  <div className="label-tiny mb-2 text-[#0055FF]">Back</div>
                  <div
                    className="bg-white shadow-md mx-auto p-6"
                    style={{ aspectRatio: `${A4_W}/${A4_H}`, width: 700 }}
                    data-testid="a4-sheet-back"
                  >
                    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
                      {chosen.map((s) => (
                        <CardPreview key={`b-${s.id}`} template={template} student={s} side="back" />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="text-xs text-zinc-500 text-center mt-4">
              Card: {template.width} × {template.height} px ({(85.6).toFixed(1)} × {((template.height/template.width)*85.6).toFixed(1)} mm) · Sheet: A4
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardPreview({ template, student, side = "front" }) {
  // Display scale: render at template native size, but constrain to grid cell.
  // We let CSS auto-scale via container width.
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  const elements = side === "back" ? (template.back_elements || []) : (template.elements || []);
  const bgColor = side === "back" ? (template.back_background_color || "#fff") : (template.background_color || "#fff");
  const bgImage = side === "back" ? template.back_background_image : template.background_image;

  useEffect(() => {
    const onResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.offsetWidth;
      setScale(w / template.width);
    };
    onResize();
    const ro = new ResizeObserver(onResize);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [template.width]);

  return (
    <div ref={containerRef} className="relative" style={{ aspectRatio: `${template.width}/${template.height}` }}>
      <div
        data-card-node
        data-card-side={side}
        className="absolute top-0 left-0 origin-top-left bg-white"
        style={{
          width: template.width,
          height: template.height,
          transform: `scale(${scale})`,
          backgroundColor: bgColor,
          backgroundImage: bgImage ? `url(${bgImage})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {elements.map((el) => (
          <RenderElement key={el.id} el={el} student={student} />
        ))}
      </div>
    </div>
  );
}

function RenderElement({ el, student }) {
  const style = {
    position: "absolute",
    left: el.x,
    top: el.y,
    width: el.width,
    height: el.height,
    transform: `rotate(${el.rotation || 0}deg)`,
  };

  if (el.type === "text") {
    const bound = el.field ? student[el.field] || "" : "";
    const display = `${el.text || ""}${bound}`;
    return (
      <div
        style={{
          ...style,
          fontFamily: el.font_family || "Manrope",
          fontSize: el.font_size,
          fontWeight: el.font_weight,
          color: el.color,
          textAlign: el.align,
          overflow: "hidden",
          lineHeight: 1.2,
          display: "flex",
          alignItems: "center",
          justifyContent: el.align === "center" ? "center" : el.align === "right" ? "flex-end" : "flex-start",
          whiteSpace: "nowrap",
        }}
      >
        {display}
      </div>
    );
  }
  if (el.type === "photo") {
    return student.photo ? (
      <img src={student.photo} alt="" style={{ ...style, objectFit: "cover" }} />
    ) : (
      <div style={{ ...style, background: "#e4e4e7", display: "flex", alignItems: "center", justifyContent: "center", color: "#71717a", fontSize: 10 }}>
        <User style={{ width: 20, height: 20 }} />
      </div>
    );
  }
  if (el.type === "logo") {
    return el.image_url ? (
      <img src={el.image_url} alt="" style={{ ...style, objectFit: "contain" }} />
    ) : (
      <div style={{ ...style, background: "#f4f4f5", display: "flex", alignItems: "center", justifyContent: "center", color: "#a1a1aa", fontSize: 10, border: "1px dashed #d4d4d8" }}>
        <ImageIcon style={{ width: 18, height: 18 }} />
      </div>
    );
  }
  return null;
}
