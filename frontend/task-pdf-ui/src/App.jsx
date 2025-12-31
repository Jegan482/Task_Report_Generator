import { useState } from "react";
import TaskForm from "./pages/TaskForm";
import HistoryPage from "./pages/HistoryPage";

export default function App() {
  const [tab, setTab] = useState("generate");

  return (
    <div>
      {/* 🟦 TOP BAR */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "72px",          // 🔥 BIG height
          background: "#6d6af6",
        }}
      >
        {/* CENTER BUTTONS */}
        <div style={{ display: "flex", gap: "20px" }}>
          <button
            onClick={() => setTab("generate")}
            style={{
              background: tab === "generate" ? "#1d4ed8" : "#ffffff",
              color: tab === "generate" ? "#fff" : "#000",
              padding: "14px 30px",  // 🔥 BIG padding
              border: "none",
              borderRadius: "12px",  // 🔥 rounded
              fontSize: "18px",      // 🔥 BIG text
              fontWeight: "700",
              cursor: "pointer",
            }}
          >
            Generate PDF
          </button>

          <button
            onClick={() => setTab("history")}
            style={{
              background: tab === "history" ? "#1d4ed8" : "#ffffff",
              color: tab === "history" ? "#fff" : "#000",
              padding: "14px 30px",
              border: "none",
              borderRadius: "12px",
              fontSize: "18px",
              fontWeight: "700",
              cursor: "pointer",
            }}
          >
            History
          </button>
        </div>
      </div>

      {/* 🟨 PAGE CONTENT */}
      <div style={{ padding: "24px" }}>
        {tab === "generate" && <TaskForm />}
        {tab === "history" && <HistoryPage />}
      </div>
    </div>
  );
}
