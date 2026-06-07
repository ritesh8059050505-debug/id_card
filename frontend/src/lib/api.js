import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  headers: { "Content-Type": "application/json" },
});

export const STUDENT_FIELDS = [
  { key: "name", label: "Name" },
  { key: "roll_no", label: "Roll No" },
  { key: "class_name", label: "Class" },
  { key: "dob", label: "DOB" },
  { key: "blood_group", label: "Blood Group" },
  { key: "address", label: "Address" },
  { key: "phone", label: "Phone" },
];

export const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
