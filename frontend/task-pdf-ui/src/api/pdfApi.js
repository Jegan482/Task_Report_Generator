import axios from "axios";

export const generatePdf = (data) => {
  return axios.post(
    "http://127.0.0.1:8001/api/generate-pdf", // 🔥 PORT 8001
    data,
    { responseType: "blob" }
  );
};
