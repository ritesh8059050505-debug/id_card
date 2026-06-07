import { useEffect, useRef, useState } from "react";
import { api, fileToBase64, STUDENT_FIELDS } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Plus, Upload, Trash2, Pencil, Search, ImageUp, Download } from "lucide-react";
import { toast } from "sonner";

const empty = {
  name: "",
  roll_no: "",
  class_name: "",
  dob: "",
  blood_group: "",
  address: "",
  phone: "",
  photo: "",
};

export default function Students() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const fileRef = useRef(null);
  const photoRef = useRef(null);

  const load = async () => {
    const r = await api.get("/students");
    setStudents(r.data);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm(empty);
    setEditingId(null);
    setOpen(true);
  };

  const openEdit = (s) => {
    setForm({ ...empty, ...s });
    setEditingId(s.id);
    setOpen(true);
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    try {
      if (editingId) {
        await api.put(`/students/${editingId}`, form);
        toast.success("Student updated");
      } else {
        await api.post("/students", form);
        toast.success("Student added");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error("Failed to save");
    }
  };

  const remove = async (id) => {
    await api.delete(`/students/${id}`);
    toast.success("Deleted");
    load();
  };

  const onUploadCSV = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    try {
      const r = await api.post("/students/bulk", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`Imported ${r.data.inserted} students`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to import");
    }
    e.target.value = "";
  };

  const onPhotoChange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const b64 = await fileToBase64(f);
    setForm((p) => ({ ...p, photo: b64 }));
    e.target.value = "";
  };

  const downloadSampleCSV = () => {
    const headers = "name,roll_no,class_name,dob,blood_group,address,phone";
    const sample = [
      "Aarav Sharma,R001,Grade 8-A,2012-03-14,O+,12 Park Lane Mumbai,9876543210",
      "Priya Patel,R002,Grade 8-A,2012-07-22,B+,45 Lake Road Pune,9123456789",
      "Rahul Mehta,R003,Grade 8-B,2012-01-09,A-,7 Hill View Delhi,9988776655",
    ].join("\n");
    const blob = new Blob([headers + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students_sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = students.filter((s) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return [s.name, s.roll_no, s.class_name, s.phone]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="p-10">
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="label-tiny mb-2">Database</div>
          <h1 className="font-heading text-4xl font-bold tracking-tight" data-testid="students-title">
            Students
          </h1>
          <p className="text-zinc-600 mt-1">{students.length} records in your database</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadSampleCSV} data-testid="btn-sample-csv">
            <Download className="w-4 h-4 mr-1.5" />
            Sample CSV
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={onUploadCSV}
            data-testid="input-csv"
          />
          <Button
            variant="outline"
            onClick={() => fileRef.current?.click()}
            data-testid="btn-upload-csv"
          >
            <Upload className="w-4 h-4 mr-1.5" />
            Bulk Upload
          </Button>
          <Button
            className="bg-[#0055FF] hover:bg-[#0044CC]"
            onClick={openCreate}
            data-testid="btn-add-student"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
        <Input
          placeholder="Search by name, roll no, class..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
          data-testid="input-search-students"
        />
      </div>

      {/* Table */}
      <div className="border border-zinc-200 rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200">
            <tr>
              <th className="text-left px-4 py-3 label-tiny">Photo</th>
              <th className="text-left px-4 py-3 label-tiny">Name</th>
              <th className="text-left px-4 py-3 label-tiny">Roll No</th>
              <th className="text-left px-4 py-3 label-tiny">Class</th>
              <th className="text-left px-4 py-3 label-tiny">DOB</th>
              <th className="text-left px-4 py-3 label-tiny">Blood</th>
              <th className="text-left px-4 py-3 label-tiny">Phone</th>
              <th className="text-right px-4 py-3 label-tiny">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-16 text-zinc-500">
                  No students yet. Click <span className="font-medium">Add Student</span> or upload a CSV.
                </td>
              </tr>
            )}
            {filtered.map((s) => (
              <tr key={s.id} className="border-b border-zinc-100 hover:bg-zinc-50" data-testid={`student-row-${s.id}`}>
                <td className="px-4 py-3">
                  {s.photo ? (
                    <img src={s.photo} alt="" className="w-9 h-9 rounded-full object-cover" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-zinc-200 flex items-center justify-center text-xs font-medium text-zinc-600">
                      {(s.name || "?").slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 font-mono-ui text-xs">{s.roll_no}</td>
                <td className="px-4 py-3">{s.class_name}</td>
                <td className="px-4 py-3 text-zinc-600">{s.dob}</td>
                <td className="px-4 py-3">{s.blood_group}</td>
                <td className="px-4 py-3 font-mono-ui text-xs">{s.phone}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEdit(s)}
                      data-testid={`btn-edit-${s.id}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="icon" variant="ghost" data-testid={`btn-delete-${s.id}`}>
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete student?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will remove {s.name} from your database.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-red-500 hover:bg-red-600"
                            onClick={() => remove(s.id)}
                            data-testid="confirm-delete-student"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editingId ? "Edit student" : "Add student"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 flex items-center gap-4">
              {form.photo ? (
                <img src={form.photo} alt="" className="w-16 h-16 rounded-md object-cover border" />
              ) : (
                <div className="w-16 h-16 rounded-md bg-zinc-100 border flex items-center justify-center text-zinc-400">
                  <ImageUp className="w-5 h-5" />
                </div>
              )}
              <div>
                <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={onPhotoChange} data-testid="input-photo" />
                <Button variant="outline" size="sm" onClick={() => photoRef.current?.click()} data-testid="btn-upload-photo">
                  Upload Photo
                </Button>
                {form.photo && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm((p) => ({ ...p, photo: "" }))}
                    className="ml-2 text-red-500"
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
            {STUDENT_FIELDS.map((f) => (
              <div key={f.key} className={f.key === "address" ? "col-span-2" : ""}>
                <Label className="text-xs font-medium text-zinc-600 mb-1.5 block">{f.label}</Label>
                <Input
                  value={form[f.key] || ""}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  data-testid={`input-${f.key}`}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="bg-[#0055FF] hover:bg-[#0044CC]" onClick={submit} data-testid="btn-save-student">
              {editingId ? "Save changes" : "Add student"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
