import { useState } from "react";
import axios from "axios";
import { generatePdf } from "../api/pdfApi";

export default function TaskForm() {
  const today = new Date().toISOString().split("T")[0];

  const [form, setForm] = useState({
    department: "",
    category: "",                 // ✅ NEW
    submission_date: today,
    submission_time: "",
    submission_ampm: "AM",
    end_time: "01:00 PM",
    task: "",
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ================= HANDLE CHANGE =================
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // ================= CLEAR FORM =================
  const handleClear = () => {
    setForm({
      department: "",
      category: "",
      submission_date: today,
      submission_time: "",
      submission_ampm: "AM",
      end_time: "01:00 PM",
      task: "",
    });

    setError("");
    setSuccess("");
  };

  // ================= VALIDATION =================
  const validateForm = () => {
    if (
      !form.department ||
      !form.category ||              // ✅
      !form.submission_date ||
      !form.submission_time ||
      !form.task
    ) {
      setError("Please fill all the details");
      return false;
    }

    const timeRegex =
      /^([01]?[0-9]|2[0-3]):[0-5][0-9](\s?(AM|PM))?$/i;

    if (!timeRegex.test(form.submission_time)) {
      setError("Time must be HH:MM AM/PM format");
      return false;
    }

    return true;
  };

  // ================= BUILD FINAL TIME =================
  const buildSubmissionTime = () => {
    const t = form.submission_time.trim().toUpperCase();
    if (t.includes("AM") || t.includes("PM")) return t;
    return `${form.submission_time} ${form.submission_ampm}`;
  };

  // ================= SAVE =================
  const handleOk = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const submissionTimeFinal = buildSubmissionTime();

      await axios.post("http://localhost:8001/api/save-task", {
        department: form.department,
        category: form.category,          // ✅
        date: form.submission_date,
        start_time: submissionTimeFinal,
        end_time: form.end_time,
        task: form.task,
      });

      setSuccess("✅ Task saved successfully");
    } catch (err) {
      console.error(err);
      setError("❌ Failed to save task");
    } finally {
      setSaving(false);
    }
  };

  // ================= GENERATE PDF =================
  const handleGeneratePdf = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const submissionTimeFinal = buildSubmissionTime();

      const res = await generatePdf({
        department: form.department,
        category: form.category,        // ✅
        date: form.submission_date,
        start_time: submissionTimeFinal,
        end_time: form.end_time,
        task: form.task,
      });

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Task_Completion_Pass.pdf";
      a.click();
      URL.revokeObjectURL(url);

      setSuccess("📄 PDF generated successfully");
    } catch (err) {
      console.error(err);
      setError("❌ PDF generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container form-container">
        <h2>Task Completion Pass</h2>

        {error && <p className="error-text">{error}</p>}
        {success && (
          <p style={{ color: "#15803d", fontSize: "13px", marginBottom: "14px" }}>
            {success}
          </p>
        )}

        {/* Department */}
        <div className="form-group">
          <label>Department</label>
          <input
            name="department"
            value={form.department}
            onChange={handleChange}
            placeholder="Department"
          />
        </div>

        {/* Category */}
        <div className="form-group">
          <label>Category</label>
          <input
            name="category"
            value={form.category}
            onChange={handleChange}
            placeholder=" Category "
          />
        </div>

        {/* Date */}
        <div className="form-group">
          <label>Submission Date</label>
          <input
            type="date"
            name="submission_date"
            value={form.submission_date}
            onChange={handleChange}
          />
        </div>

        {/* Time */}
        <div className="form-group">
          <label>Submission Time</label>
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              name="submission_time"
              value={form.submission_time}
              onChange={handleChange}
              placeholder="HH:MM AM/PM"
              style={{ flex: 1 }}
            />
            <select
              name="submission_ampm"
              value={form.submission_ampm}
              onChange={handleChange}
            >
              <option value="AM">AM</option>
              <option value="PM">PM</option>
            </select>
          </div>
        </div>

        {/* Deadline */}
        <div className="form-group">
          <label>Deadline</label>
          <input
            value={`Ends at ${form.end_time}`}
            readOnly
            className="readonly-input"
          />
        </div>

        {/* Task */}
        <div className="form-group">
          <label>Task Description</label>
          <textarea
            name="task"
            value={form.task}
            onChange={handleChange}
            placeholder="Enter task details clearly"
          />
        </div>

        {/* Buttons */}
        <div className="button-row">
          <button type="button" className="btn-secondary" onClick={handleClear}>
            Clear
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleOk}
            disabled={saving}
          >
            {saving ? "Saving..." : "OK (Save)"}
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={handleGeneratePdf}
            disabled={loading}
          >
            {loading ? "Generating..." : "Generate PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
