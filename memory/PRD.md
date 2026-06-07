# CardForge — ID Card Template Maker (PRD)

## Original Problem Statement
"create a id card template maker with drag and drop option .....field of id card template connect with database .....i want create template then bulk print with student database"

## User Choices (Feb 2026)
- Student source: Manual add + CSV/Excel bulk upload
- Fields: Photo, Name, Roll No, Class, DOB, Blood Group, Address, Phone (+ School Logo, QR planned)
- Editor elements: text fields, photo, logo (minimal set)
- Export: PDF (multi-card per A4)
- Auth: None

## Architecture
- Backend: FastAPI + MongoDB (motor)
- Frontend: React 19 + react-router 7 + Tailwind + Shadcn UI
- PDF generation: jspdf + html2canvas (client-side, WYSIWYG)
- CSV/Excel parsing: pandas + openpyxl

## Data Model
- `students`: id, name, roll_no, class_name, dob, blood_group, address, phone, photo (base64), created_at
- `templates`: id, name, width, height, background_color, background_image, elements[], created_at, updated_at
  - elements: { id, type: text|photo|logo, x, y, width, height, rotation, ...type-specific }

## API
- GET/POST/PUT/DELETE `/api/students`, POST `/api/students/bulk` (CSV/Excel)
- GET/POST/PUT/DELETE `/api/templates`, POST `/api/templates/{id}/duplicate`
- GET `/api/stats`

## What's Implemented (Feb 2026)
- Dashboard with stats + recent templates
- Students DB: manual add, edit, delete, photo upload (base64), CSV/Excel bulk import, sample CSV download, search
- Template library: create, duplicate, delete, thumbnail preview
- Editor: 3-panel layout, drag-to-move, resize handle, keyboard nudging, field binding, font/size/color/align/rotation, logo upload
- Print Preview: A4 sheet layout, student multi-select, configurable cols, PDF export (CR80 cards), browser print

## P1 Backlog
- QR code element (per-student URL/data)
- Background image upload for template
- Front/back card support
- Object-storage migration for photos (currently base64 in MongoDB)
- Undo/redo in editor, snapping & guides

## P2 Backlog
- Auth (admin login)
- Multi-school workspaces
- Custom card sizes
- Export to PNG (single + zip)
