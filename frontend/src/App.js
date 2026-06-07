import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Students from "@/pages/Students";
import Templates from "@/pages/Templates";
import Editor from "@/pages/Editor";
import PrintPreview from "@/pages/PrintPreview";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/templates" element={<Templates />} />
        </Route>
        <Route path="/editor/:id" element={<Editor />} />
        <Route path="/print/:id" element={<PrintPreview />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="bottom-right" richColors duration={2500} />
    </BrowserRouter>
  );
}

export default App;
