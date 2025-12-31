import { useState, useEffect, useCallback } from "react";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8001";

/* ======================================
   🔥 TIME FORMATTER (24H → AM/PM)
====================================== */
function formatTimeToAmPm(time24) {
  if (!time24) return "";

  if (time24.includes("AM") || time24.includes("PM")) {
    return time24;
  }

  const [h, m] = time24.split(":").map(Number);
  let hour = h % 12 || 12;
  const ampm = h >= 12 ? "PM" : "AM";

  return `${hour.toString().padStart(2, "0")}:${m
    .toString()
    .padStart(2, "0")} ${ampm}`;
}

export default function HistoryPage() {
  const [department, setDepartment] = useState("");
  const [date, setDate] = useState("");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [genLoadingId, setGenLoadingId] = useState(null);
  const [message, setMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  /* ================= SEARCH HISTORY ================= */
  const searchHistory = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const params = {};
      if (department.trim()) params.department = department.trim();
      if (date) params.date = date;

      const res = await axios.get(
        `${API_BASE}/tasks/history/filter`,
        { params }
      );

      setData(res.data);
    } catch (err) {
      console.error("History fetch error 👉", err.message);
      setMessage("Failed to fetch history");
    } finally {
      setLoading(false);
    }
  }, [department, date]);

  /* 🔥 AUTO LOAD */
  useEffect(() => {
    searchHistory();
  }, [searchHistory]);

  /* ================= GENERATE PDF ================= */
  const handleGenerateFromHistory = async (row) => {
    try {
      setGenLoadingId(row.id);
      setMessage("");

      const res = await axios.post(
        `${API_BASE}/api/generate-pdf`,
        {
          department: row.department,
          category: row.category,          // ✅ PASS CATEGORY
          date: row.date,
          start_time: row.start_time,
          end_time: row.end_time,
          task: row.task,
        },
        { responseType: "blob" }
      );

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `Task_${row.date}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setMessage("PDF generation failed");
    } finally {
      setGenLoadingId(null);
    }
  };

  /* ================= DELETE ================= */
  const confirmDelete = async () => {
    try {
      await axios.delete(`${API_BASE}/tasks/${confirmDeleteId}`);
      setMessage("Record deleted successfully");
      setConfirmDeleteId(null);
      searchHistory();
    } catch {
      setMessage("Delete failed");
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container history-container">
        <h2>Task History</h2>

        {message && <p className="info-text">{message}</p>}

        {/* FILTER BAR */}
        <div className="filter-bar">
          <input
            placeholder="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <button onClick={searchHistory} disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        {/* TABLE */}
        <table className="history-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Department</th>
              <th>Category</th> {/* ✅ NEW */}
              <th>Submission</th>
              <th>Deadline</th>
              <th>Task</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" align="center">Loading...</td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan="7" align="center">No records</td>
              </tr>
            ) : (
              data.map((r) => (
                <>
                  <tr key={r.id}>
                    <td className="nowrap">{r.date}</td>
                    <td>{r.department}</td>
                    <td>{r.category}</td> {/* ✅ SHOW CATEGORY */}
                    <td className="nowrap">
                      {formatTimeToAmPm(r.start_time)}
                    </td>
                    <td className="nowrap">{r.end_time}</td>
                    <td>{r.task}</td>

                    <td style={{ display: "flex", gap: "8px" }}>
                      <button
                        className="btn-generate"
                        onClick={() => handleGenerateFromHistory(r)}
                        disabled={genLoadingId === r.id}
                      >
                        {genLoadingId === r.id
                          ? "Generating..."
                          : "Generate"}
                      </button>

                      <button
                        className="btn-delete"
                        onClick={() => setConfirmDeleteId(r.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>

                  {/* DELETE CONFIRM */}
                  {confirmDeleteId === r.id && (
                    <tr>
                      <td colSpan="7">
                        <div
                          style={{
                            background: "#fee2e2",
                            padding: "10px",
                            borderRadius: "8px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span style={{ color: "#991b1b", fontWeight: 600 }}>
                            Are you sure you want to delete this record?
                          </span>

                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              className="btn-delete"
                              onClick={confirmDelete}
                            >
                              Yes, Delete
                            </button>

                            <button
                              className="btn-secondary"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
