import React, { useCallback, useState } from "react";
import "./UploadPage.css";

const TYPES = [
  { value: "exercise", label: "Exercise" },
  { value: "meal", label: "Meal" },
  { value: "blood_sugar", label: "Blood sugar" },
  { value: "weight", label: "Weight" },
];

const COMPANIES = [
  { value: "lingo", label: "Lingo" },
  { value: "abbott", label: "Abbott" },
];

export default function UploadPage() {
  const [type, setType] = useState("");
  const [company, setCompany] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState({ kind: "idle", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  }, []);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback(() => setDragOver(false), []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!type || !company || !date) {
      setStatus({ kind: "error", message: "Please fill in type, company, and date." });
      return;
    }
    if (!file) {
      setStatus({ kind: "error", message: "Please choose a file to upload." });
      return;
    }

    setSubmitting(true);
    setStatus({ kind: "idle", message: "" });
    try {
      const body = new FormData();
      body.append("type", type);
      body.append("company", company);
      body.append("date", date);
      body.append("notes", notes);
      body.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || res.statusText || "Upload failed");
      }
      setStatus({ kind: "success", message: `Saved to data/uploads as ${data.filename}` });
      setFile(null);
      setNotes("");
      setType("");
      setCompany("");
      setDate("");
    } catch (err) {
      setStatus({
        kind: "error",
        message:
          err.message ||
          "Could not reach upload server. From the project folder run: npm run dev  (or in two terminals: npm run server and npm start)",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="upload-page">
      <header className="upload-page__header">
        <h1 className="upload-page__title">Upload</h1>
        <button type="button" className="upload-page__link">
          Add description
        </button>
      </header>

      <form className="upload-form" onSubmit={handleSubmit} noValidate>
        <div className="upload-form__grid">
          <div className="upload-field">
            <label className="upload-field__label" htmlFor="upload-type">
              Type <span className="upload-field__req">*</span>
            </label>
            <select
              id="upload-type"
              className="upload-field__control"
              value={type}
              onChange={(ev) => setType(ev.target.value)}
              required
            >
              <option value="">Select type</option>
              {TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="upload-field">
            <label className="upload-field__label" htmlFor="upload-company">
              Company <span className="upload-field__req">*</span>
            </label>
            <select
              id="upload-company"
              className="upload-field__control"
              value={company}
              onChange={(ev) => setCompany(ev.target.value)}
              required
            >
              <option value="">Select company</option>
              {COMPANIES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="upload-field upload-field--full">
            <label className="upload-field__label" htmlFor="upload-date">
              Date <span className="upload-field__req">*</span>
            </label>
            <input
              id="upload-date"
              type="date"
              className="upload-field__control"
              value={date}
              onChange={(ev) => setDate(ev.target.value)}
              required
            />
          </div>

          <div className="upload-field upload-field--full">
            <span className="upload-field__label">
              Upload file <span className="upload-field__req">*</span>
            </span>
            <div
              className={`upload-drop${dragOver ? " upload-drop--active" : ""}${file ? " upload-drop--has-file" : ""}`}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
            >
              <input
                type="file"
                className="upload-drop__input"
                onChange={(ev) => setFile(ev.target.files?.[0] || null)}
                aria-label="Choose file"
              />
              <p className="upload-drop__hint">
                {file ? (
                  <>
                    <strong>{file.name}</strong>
                    <span className="upload-drop__sub"> — click or drop to replace</span>
                  </>
                ) : (
                  <>
                    Drag and drop a file here, or <span className="upload-drop__browse">browse</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="upload-field upload-field--full">
            <label className="upload-field__label" htmlFor="upload-notes">
              Notes
            </label>
            <textarea
              id="upload-notes"
              className="upload-field__control upload-field__textarea"
              rows={5}
              value={notes}
              onChange={(ev) => setNotes(ev.target.value)}
              placeholder="Optional notes"
            />
          </div>
        </div>

        {status.message ? (
          <p className={`upload-form__status upload-form__status--${status.kind}`} role="alert">
            {status.message}
          </p>
        ) : null}

        <div className="upload-form__actions">
          <button type="submit" className="upload-form__submit" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit"}
          </button>
        </div>
      </form>
    </div>
  );
}
