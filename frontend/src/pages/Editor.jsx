import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, STUDENT_FIELDS, fileToBase64 } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft,
  Type,
  Image as ImageIcon,
  User,
  Save,
  Printer,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Layers,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

const SAMPLE = {
  name: "Aarav Sharma",
  roll_no: "R001",
  class_name: "Grade 8-A",
  dob: "2012-03-14",
  blood_group: "O+",
  address: "12 Park Lane, Mumbai",
  phone: "9876543210",
};

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState(null);
  const [side, setSide] = useState("front"); // 'front' | 'back'
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef(null);
  const logoInputRef = useRef(null);
  const bgInputRef = useRef(null);

  const elementsKey = side === "back" ? "back_elements" : "elements";
  const bgColorKey = side === "back" ? "back_background_color" : "background_color";
  const bgImageKey = side === "back" ? "back_background_image" : "background_image";

  const currentElements = (template?.[elementsKey] || []);
  const currentBgColor = template?.[bgColorKey] || "#FFFFFF";
  const currentBgImage = template?.[bgImageKey] || "";
  const selected = currentElements.find((e) => e.id === selectedId) || null;

  const load = async () => {
    const r = await api.get(`/templates/${id}`);
    setTemplate(r.data);
  };

  useEffect(() => {
    load();
  }, [id]);

  const updateTemplate = (partial) => setTemplate((p) => ({ ...p, ...partial }));

  const updateElement = (elId, patch) => {
    setTemplate((p) => ({
      ...p,
      [elementsKey]: (p[elementsKey] || []).map((el) => (el.id === elId ? { ...el, ...patch } : el)),
    }));
  };

  const addElement = (type) => {
    const base = {
      id: crypto.randomUUID(),
      type,
      x: 40,
      y: 40,
      rotation: 0,
    };
    if (type === "text") {
      Object.assign(base, {
        width: 200,
        height: 28,
        text: "New Text",
        field: "",
        font_size: 14,
        font_weight: "500",
        color: "#09090B",
        align: "left",
        font_family: "Manrope",
      });
    }
    if (type === "photo") Object.assign(base, { width: 100, height: 120 });
    if (type === "logo") Object.assign(base, { width: 80, height: 80, image_url: "" });
    setTemplate((p) => ({ ...p, [elementsKey]: [...(p[elementsKey] || []), base] }));
    setSelectedId(base.id);
  };

  const addBoundText = (field, label) => {
    const el = {
      id: crypto.randomUUID(),
      type: "text",
      x: 140,
      y: 220 + Math.floor(Math.random() * 30),
      width: 280,
      height: 22,
      text: "",
      field,
      font_size: 12,
      font_weight: "500",
      color: "#09090B",
      align: "left",
      font_family: "Manrope",
      rotation: 0,
    };
    setTemplate((p) => ({ ...p, [elementsKey]: [...(p[elementsKey] || []), el] }));
    setSelectedId(el.id);
    toast.success(`Added ${label} field`);
  };

  const removeElement = (elId) => {
    setTemplate((p) => ({ ...p, [elementsKey]: (p[elementsKey] || []).filter((e) => e.id !== elId) }));
    if (selectedId === elId) setSelectedId(null);
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.put(`/templates/${id}`, {
        name: template.name,
        width: template.width,
        height: template.height,
        background_color: template.background_color,
        background_image: template.background_image,
        elements: template.elements,
        back_enabled: template.back_enabled,
        back_background_color: template.back_background_color,
        back_background_image: template.back_background_image,
        back_elements: template.back_elements,
      });
      toast.success("Template saved");
    } catch (e) {
      toast.error("Failed to save");
    }
    setSaving(false);
  };

  // Drag and resize handlers
  const dragState = useRef(null);

  const onMouseDownElement = (e, el) => {
    e.stopPropagation();
    setSelectedId(el.id);
    const rect = canvasRef.current.getBoundingClientRect();
    dragState.current = {
      mode: "move",
      elId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      canvasRect: rect,
    };
  };

  const onMouseDownResize = (e, el) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(el.id);
    dragState.current = {
      mode: "resize",
      elId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origW: el.width,
      origH: el.height,
    };
  };

  useEffect(() => {
    const onMove = (e) => {
      const s = dragState.current;
      if (!s) return;
      const dx = e.clientX - s.startX;
      const dy = e.clientY - s.startY;
      if (s.mode === "move") {
        setTemplate((p) => ({
          ...p,
          [elementsKey]: (p[elementsKey] || []).map((el) =>
            el.id === s.elId
              ? { ...el, x: Math.max(0, s.origX + dx), y: Math.max(0, s.origY + dy) }
              : el
          ),
        }));
      } else if (s.mode === "resize") {
        setTemplate((p) => ({
          ...p,
          [elementsKey]: (p[elementsKey] || []).map((el) =>
            el.id === s.elId
              ? {
                  ...el,
                  width: Math.max(20, s.origW + dx),
                  height: Math.max(16, s.origH + dy),
                }
              : el
          ),
        }));
      }
    };
    const onUp = () => {
      dragState.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [elementsKey]);

  // Keyboard delete & arrow nudge
  const handleKey = useCallback(
    (e) => {
      if (!selectedId || !template) return;
      const target = e.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        removeElement(selectedId);
        e.preventDefault();
      } else if (e.key.startsWith("Arrow")) {
        const delta = e.shiftKey ? 10 : 1;
        const el = currentElements.find((x) => x.id === selectedId);
        if (!el) return;
        const patch = {};
        if (e.key === "ArrowLeft") patch.x = Math.max(0, el.x - delta);
        if (e.key === "ArrowRight") patch.x = el.x + delta;
        if (e.key === "ArrowUp") patch.y = Math.max(0, el.y - delta);
        if (e.key === "ArrowDown") patch.y = el.y + delta;
        updateElement(selectedId, patch);
        e.preventDefault();
      }
    },
    [selectedId, template]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const onUploadLogo = async (e) => {
    const f = e.target.files?.[0];
    if (!f || !selected) return;
    const b64 = await fileToBase64(f);
    updateElement(selected.id, { image_url: b64 });
    e.target.value = "";
  };

  const onUploadBackground = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const b64 = await fileToBase64(f);
    setTemplate((p) => ({ ...p, [bgImageKey]: b64 }));
    e.target.value = "";
    toast.success(`Background set for ${side}`);
  };

  const clearBackground = () => {
    setTemplate((p) => ({ ...p, [bgImageKey]: "" }));
  };

  const applyPreset = (preset) => {
    const map = {
      "cr80": { width: 506, height: 318 },
      "cr80-portrait": { width: 318, height: 506 },
      "cr79": { width: 484, height: 305 },
      "badge": { width: 600, height: 400 },
      "square": { width: 400, height: 400 },
    };
    if (map[preset]) updateTemplate(map[preset]);
  };

  const toggleBack = () => {
    setTemplate((p) => {
      const next = !p.back_enabled;
      const patch = { back_enabled: next };
      if (next && (!p.back_elements || p.back_elements.length === 0)) {
        patch.back_elements = [];
        patch.back_background_color = p.back_background_color || "#FFFFFF";
      }
      return { ...p, ...patch };
    });
    if (template?.back_enabled) {
      // turning off — go back to front
      setSide("front");
    }
  };

  if (!template) {
    return (
      <div className="h-screen flex items-center justify-center text-zinc-500">Loading editor…</div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-white">
      {/* Header */}
      <header className="h-14 border-b border-zinc-200 flex items-center justify-between px-4 shrink-0 relative">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/templates")} data-testid="btn-back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <Input
            value={template.name}
            onChange={(e) => updateTemplate({ name: e.target.value })}
            className="w-64 h-8 text-sm font-medium border-transparent hover:border-zinc-200 focus:border-zinc-300"
            data-testid="input-editor-name"
          />
          <span className="label-tiny">{template.width} × {template.height}</span>
        </div>

        {/* Center: Side switcher */}
        {template.back_enabled && (
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1 bg-zinc-100 rounded-md p-1">
            <button
              onClick={() => { setSide("front"); setSelectedId(null); }}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${side === "front" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600"}`}
              data-testid="btn-side-front"
            >
              Front
            </button>
            <button
              onClick={() => { setSide("back"); setSelectedId(null); }}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${side === "back" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600"}`}
              data-testid="btn-side-back"
            >
              Back
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={save} disabled={saving} data-testid="btn-save">
            <Save className="w-4 h-4 mr-1.5" /> {saving ? "Saving…" : "Save"}
          </Button>
          <Link to={`/print/${id}`}>
            <Button size="sm" className="bg-[#0055FF] hover:bg-[#0044CC]" data-testid="btn-go-print">
              <Printer className="w-4 h-4 mr-1.5" /> Preview & Print
            </Button>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <aside className="w-72 border-r border-zinc-200 bg-white overflow-y-auto flex flex-col shrink-0">
          <Tabs defaultValue="elements" className="flex flex-col flex-1">
            <TabsList className="m-3 grid grid-cols-2">
              <TabsTrigger value="elements" data-testid="tab-elements">Elements</TabsTrigger>
              <TabsTrigger value="layers" data-testid="tab-layers">Layers</TabsTrigger>
            </TabsList>

            <TabsContent value="elements" className="px-4 pb-6 space-y-5 mt-0">
              <div>
                <div className="label-tiny mb-2">Add</div>
                <div className="grid grid-cols-3 gap-2">
                  <ToolButton icon={Type} label="Text" onClick={() => addElement("text")} testId="add-text" />
                  <ToolButton icon={User} label="Photo" onClick={() => addElement("photo")} testId="add-photo" />
                  <ToolButton icon={ImageIcon} label="Logo" onClick={() => addElement("logo")} testId="add-logo" />
                </div>
              </div>

              <Separator />

              <div>
                <div className="label-tiny mb-2">Bind Database Field</div>
                <div className="space-y-1.5">
                  {STUDENT_FIELDS.map((f) => (
                    <button
                      key={f.key}
                      onClick={() => addBoundText(f.key, f.label)}
                      className="w-full text-left px-3 py-2 text-sm rounded-md border border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50 transition-colors flex items-center justify-between"
                      data-testid={`field-${f.key}`}
                    >
                      <span className="font-medium">{f.label}</span>
                      <span className="font-mono-ui text-[10px] text-zinc-500">{f.key}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Separator />

              <div>
                <div className="label-tiny mb-2">Card Size</div>
                <Select onValueChange={applyPreset}>
                  <SelectTrigger className="mb-2" data-testid="select-preset">
                    <SelectValue placeholder="Choose preset…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cr80">CR80 Landscape (3.375 × 2.125 in)</SelectItem>
                    <SelectItem value="cr80-portrait">CR80 Portrait</SelectItem>
                    <SelectItem value="cr79">CR79 Small</SelectItem>
                    <SelectItem value="badge">Conference Badge</SelectItem>
                    <SelectItem value="square">Square</SelectItem>
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-[10px] text-zinc-500 mb-1 block uppercase tracking-widest">Width</Label>
                    <Input
                      type="number"
                      min={100}
                      max={1200}
                      value={template.width}
                      onChange={(e) => updateTemplate({ width: parseInt(e.target.value || "100", 10) })}
                      className="h-8 text-xs"
                      data-testid="input-card-width"
                    />
                  </div>
                  <div>
                    <Label className="text-[10px] text-zinc-500 mb-1 block uppercase tracking-widest">Height</Label>
                    <Input
                      type="number"
                      min={100}
                      max={1200}
                      value={template.height}
                      onChange={(e) => updateTemplate({ height: parseInt(e.target.value || "100", 10) })}
                      className="h-8 text-xs"
                      data-testid="input-card-height"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <div className="label-tiny mb-2">Background · {side}</div>
                <Label className="text-xs text-zinc-600 mb-1.5 block">Color</Label>
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="color"
                    value={currentBgColor}
                    onChange={(e) => setTemplate((p) => ({ ...p, [bgColorKey]: e.target.value }))}
                    className="w-9 h-9 border border-zinc-200 rounded-md cursor-pointer"
                    data-testid="input-canvas-bg"
                  />
                  <Input
                    value={currentBgColor}
                    onChange={(e) => setTemplate((p) => ({ ...p, [bgColorKey]: e.target.value }))}
                    className="h-9"
                  />
                </div>
                <Label className="text-xs text-zinc-600 mb-1.5 block">Image</Label>
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onUploadBackground}
                  data-testid="input-bg-file"
                />
                {currentBgImage ? (
                  <div className="space-y-2">
                    <div className="relative">
                      <img src={currentBgImage} alt="" className="w-full h-20 object-cover rounded-md border border-zinc-200" />
                      <button
                        onClick={clearBackground}
                        className="absolute top-1 right-1 bg-white/90 hover:bg-white border border-zinc-200 rounded-full p-1 shadow-sm"
                        data-testid="btn-clear-bg"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => bgInputRef.current?.click()}>
                      Replace
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => bgInputRef.current?.click()}
                    data-testid="btn-upload-bg"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1.5" /> Upload background
                  </Button>
                )}
              </div>

              <Separator />

              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="label-tiny">Back side</div>
                  <Switch
                    checked={!!template.back_enabled}
                    onCheckedChange={toggleBack}
                    data-testid="switch-back-enabled"
                  />
                </div>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Enable a second side for the card. Backs are printed on separate sheets for duplex printing.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="layers" className="px-4 pb-6 mt-0">
              <div className="label-tiny mb-2">Elements · {side}</div>
              <div className="space-y-1">
                {currentElements.length === 0 && (
                  <div className="text-xs text-zinc-500 p-3 border border-dashed rounded-md text-center">
                    <Layers className="w-4 h-4 mx-auto mb-1 text-zinc-400" />
                    Empty canvas
                  </div>
                )}
                {currentElements.map((el, idx) => (
                  <div
                    key={el.id}
                    onClick={() => setSelectedId(el.id)}
                    className={`px-3 py-2 rounded-md cursor-pointer text-sm flex items-center justify-between ${
                      selectedId === el.id ? "bg-zinc-900 text-white" : "hover:bg-zinc-100"
                    }`}
                    data-testid={`layer-${el.id}`}
                  >
                    <span className="truncate">
                      {el.type === "text" ? (el.field ? `[${el.field}]` : el.text || "Text") : el.type.toUpperCase()}
                    </span>
                    <span className="text-[10px] opacity-60">#{idx + 1}</span>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </aside>

        {/* Canvas area */}
        <div className="flex-1 bg-zinc-100/60 relative overflow-auto flex items-center justify-center p-8" onClick={() => setSelectedId(null)}>
          <div
            ref={canvasRef}
            className="canvas-shadow relative"
            style={{
              width: template.width,
              height: template.height,
              backgroundColor: currentBgColor,
              backgroundImage: currentBgImage ? `url(${currentBgImage})` : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
            onClick={(e) => e.stopPropagation()}
            data-testid="canvas"
          >
            {currentElements.map((el) => (
              <ElementRender
                key={el.id}
                el={el}
                selected={selectedId === el.id}
                sample={SAMPLE}
                onMouseDown={(e) => onMouseDownElement(e, el)}
                onMouseDownResize={(e) => onMouseDownResize(e, el)}
              />
            ))}
          </div>
        </div>

        {/* Right sidebar */}
        <aside className="w-72 border-l border-zinc-200 bg-white overflow-y-auto flex flex-col p-4 shrink-0">
          {!selected ? (
            <div className="text-center text-sm text-zinc-500 py-12">
              <div className="label-tiny mb-3">Inspector</div>
              Select an element to edit its properties.
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="label-tiny mb-2">Element · {selected.type}</div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 w-full"
                  onClick={() => removeElement(selected.id)}
                  data-testid="btn-delete-element"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete element
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <NumberField label="X" value={selected.x} onChange={(v) => updateElement(selected.id, { x: v })} />
                <NumberField label="Y" value={selected.y} onChange={(v) => updateElement(selected.id, { y: v })} />
                <NumberField label="W" value={selected.width} onChange={(v) => updateElement(selected.id, { width: v })} />
                <NumberField label="H" value={selected.height} onChange={(v) => updateElement(selected.id, { height: v })} />
              </div>

              <div>
                <Label className="text-xs text-zinc-600 mb-1.5 block">Rotation ({selected.rotation || 0}°)</Label>
                <Slider
                  value={[selected.rotation || 0]}
                  min={-180}
                  max={180}
                  step={1}
                  onValueChange={(v) => updateElement(selected.id, { rotation: v[0] })}
                />
              </div>

              {selected.type === "text" && (
                <>
                  <Separator />
                  <div>
                    <Label className="text-xs text-zinc-600 mb-1.5 block">Bound field</Label>
                    <Select
                      value={selected.field || "__none__"}
                      onValueChange={(v) => updateElement(selected.id, { field: v === "__none__" ? "" : v })}
                    >
                      <SelectTrigger data-testid="select-field-binding">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None (static)</SelectItem>
                        {STUDENT_FIELDS.map((f) => (
                          <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-xs text-zinc-600 mb-1.5 block">Prefix / Static text</Label>
                    <Input
                      value={selected.text || ""}
                      onChange={(e) => updateElement(selected.id, { text: e.target.value })}
                      placeholder='e.g. "Roll: "'
                      data-testid="input-element-text"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs text-zinc-600 mb-1.5 block">Font size</Label>
                      <Input
                        type="number"
                        value={selected.font_size}
                        onChange={(e) => updateElement(selected.id, { font_size: parseInt(e.target.value || "12", 10) })}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-zinc-600 mb-1.5 block">Color</Label>
                      <input
                        type="color"
                        value={selected.color}
                        onChange={(e) => updateElement(selected.id, { color: e.target.value })}
                        className="w-full h-9 rounded-md border border-zinc-200"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs text-zinc-600 mb-1.5 block">Font family</Label>
                    <Select
                      value={selected.font_family || "Manrope"}
                      onValueChange={(v) => updateElement(selected.id, { font_family: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Manrope">Manrope</SelectItem>
                        <SelectItem value="Outfit">Outfit</SelectItem>
                        <SelectItem value="JetBrains Mono">JetBrains Mono</SelectItem>
                        <SelectItem value="serif">Serif</SelectItem>
                        <SelectItem value="sans-serif">Sans Serif</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-1">
                    <ToggleBtn active={selected.font_weight === "700" || selected.font_weight === "bold"} onClick={() => updateElement(selected.id, { font_weight: selected.font_weight === "700" ? "400" : "700" })}>
                      <Bold className="w-3.5 h-3.5" />
                    </ToggleBtn>
                    <ToggleBtn active={selected.align === "left"} onClick={() => updateElement(selected.id, { align: "left" })}>
                      <AlignLeft className="w-3.5 h-3.5" />
                    </ToggleBtn>
                    <ToggleBtn active={selected.align === "center"} onClick={() => updateElement(selected.id, { align: "center" })}>
                      <AlignCenter className="w-3.5 h-3.5" />
                    </ToggleBtn>
                    <ToggleBtn active={selected.align === "right"} onClick={() => updateElement(selected.id, { align: "right" })}>
                      <AlignRight className="w-3.5 h-3.5" />
                    </ToggleBtn>
                  </div>
                </>
              )}

              {selected.type === "logo" && (
                <>
                  <Separator />
                  <div>
                    <Label className="text-xs text-zinc-600 mb-1.5 block">Logo image</Label>
                    <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={onUploadLogo} data-testid="input-logo-file" />
                    <Button variant="outline" size="sm" className="w-full" onClick={() => logoInputRef.current?.click()} data-testid="btn-upload-logo">
                      {selected.image_url ? "Replace image" : "Upload image"}
                    </Button>
                    {selected.image_url && (
                      <img src={selected.image_url} alt="" className="w-full mt-2 rounded-md border border-zinc-200 max-h-32 object-contain bg-zinc-50" />
                    )}
                  </div>
                </>
              )}

              {selected.type === "photo" && (
                <div className="text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-md p-3">
                  This placeholder will be filled with each student's uploaded photo when you print.
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function ElementRender({ el, selected, onMouseDown, onMouseDownResize, sample }) {
  const renderInner = () => {
    if (el.type === "text") {
      const bound = el.field ? sample[el.field] || "" : "";
      const display = (el.text || "") + bound || `[${el.field || "text"}]`;
      return (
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
      return (
        <div className="w-full h-full bg-zinc-200/70 border border-dashed border-zinc-400 flex flex-col items-center justify-center text-zinc-500">
          <User className="w-6 h-6 mb-1" />
          <span className="text-[9px] uppercase tracking-widest">Photo</span>
        </div>
      );
    }
    if (el.type === "logo") {
      return el.image_url ? (
        <img src={el.image_url} alt="" className="w-full h-full object-contain" draggable={false} />
      ) : (
        <div className="w-full h-full bg-zinc-100 border border-dashed border-zinc-400 flex flex-col items-center justify-center text-zinc-500">
          <ImageIcon className="w-6 h-6 mb-1" />
          <span className="text-[9px] uppercase tracking-widest">Logo</span>
        </div>
      );
    }
  };

  return (
    <div
      onMouseDown={onMouseDown}
      className={`absolute cursor-move ${selected ? "ring-2 ring-[#0055FF]" : "hover:ring-1 hover:ring-[#0055FF]/50"}`}
      style={{
        left: el.x,
        top: el.y,
        width: el.width,
        height: el.height,
        transform: `rotate(${el.rotation || 0}deg)`,
      }}
      data-testid={`element-${el.id}`}
    >
      {renderInner()}
      {selected && (
        <>
          <div
            onMouseDown={onMouseDownResize}
            className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-[#0055FF] rounded-sm cursor-se-resize"
            data-testid="resize-handle"
          />
        </>
      )}
    </div>
  );
}

function ToolButton({ icon: Icon, label, onClick, testId }) {
  return (
    <button
      onClick={onClick}
      className="border border-zinc-200 rounded-md p-3 flex flex-col items-center gap-1.5 hover:border-zinc-900 hover:bg-zinc-50 transition-colors active:scale-95"
      data-testid={testId}
    >
      <Icon className="w-4 h-4" />
      <span className="text-[11px] font-medium">{label}</span>
    </button>
  );
}

function NumberField({ label, value, onChange }) {
  return (
    <div>
      <Label className="text-[10px] text-zinc-500 mb-1 block uppercase tracking-widest">{label}</Label>
      <Input
        type="number"
        value={Math.round(value)}
        onChange={(e) => onChange(parseInt(e.target.value || "0", 10))}
        className="h-8 text-xs"
      />
    </div>
  );
}

function ToggleBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 h-8 rounded-md border flex items-center justify-center transition-colors ${
        active ? "bg-zinc-900 text-white border-zinc-900" : "border-zinc-200 hover:bg-zinc-50"
      }`}
    >
      {children}
    </button>
  );
}
