import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setError("");
      const [healthRes, notesRes] = await Promise.all([
        fetch(`${API_BASE}/api/health`),
        fetch(`${API_BASE}/api/notes`),
      ]);
      const health = await healthRes.json();
      setStatus(health);

      if (!notesRes.ok) {
        const errData = await notesRes.json();
        throw new Error(errData.error || "Failed to fetch notes");
      }
      setNotes(await notesRes.json());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function addNote(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      setError("");
      const res = await fetch(`${API_BASE}/api/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add note");
      setNotes((prev) => [data, ...prev]);
      setText("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteNote(id) {
    try {
      setError("");
      const res = await fetch(`${API_BASE}/api/notes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete note");
      setNotes((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="container">
      <header>
        <h1>MERN Notes</h1>
        <span className={`badge ${status?.dbConnected ? "ok" : "warn"}`}>
          {status === null
            ? "Connecting..."
            : status.dbConnected
            ? "API + DB Connected"
            : "API Up (DB Disconnected)"}
        </span>
      </header>

      <form onSubmit={addNote} className="row">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a note..."
        />
        <button type="submit">Add</button>
      </form>

      {error && <p className="error">{error}</p>}

      <ul className="list">
        {notes.length === 0 && !error && <li className="empty">No notes yet.</li>}
        {notes.map((note) => (
          <li key={note._id} className="item">
            <span>{note.text}</span>
            <button onClick={() => deleteNote(note._id)} className="del">
              Delete
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
