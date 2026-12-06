import { useState } from "react";
import { FileSpreadsheet, Receipt, Sparkles } from "lucide-react";

export default function ImportView({ api, onImported }) {
  const [csvFile, setCsvFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [mapping, setMapping] = useState({
    date: "date",
    description: "description",
    amount: "amount",
    type: "type",
    currency: "currency",
  });
  const [csvStatus, setCsvStatus] = useState("");
  const [ocrResult, setOcrResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleCsvPick(e) {
    const file = e.target.files?.[0];
    setCsvFile(file || null);
    setCsvStatus("");
    if (!file) {
      setHeaders([]);
      return;
    }
    const text = await file.slice(0, 2048).text();
    const firstLine = text.split(/\r?\n/)[0] || "";
    const cols = firstLine
      .split(",")
      .map((c) => c.trim().replace(/^"|"$/g, ""))
      .filter(Boolean);
    setHeaders(cols);
    if (cols.length > 0) {
      setMapping({
        date: cols.find((c) => /date/i.test(c)) || cols[0],
        description: cols.find((c) => /desc|memo|narr/i.test(c)) || cols[0],
        amount: cols.find((c) => /amount|amt|value/i.test(c)) || cols[0],
        type: cols.find((c) => /type|dr|cr/i.test(c)) || "",
        currency: cols.find((c) => /curr/i.test(c)) || "",
      });
    }
  }

  async function handleCsvUpload(e) {
    e.preventDefault();
    if (!csvFile) return;
    setBusy(true);
    setCsvStatus("");
    try {
      const form = new FormData();
      form.append("file", csvFile);
      form.append("mapping", JSON.stringify(mapping));
      const res = await api("/import/csv", { method: "POST", body: form });
      setCsvStatus(`Imported ${res.imported} transactions (skipped ${res.skipped}).`);
      onImported();
    } catch (err) {
      setCsvStatus(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleOcrUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await api("/import/ocr", { method: "POST", body: form });
      setOcrResult(res);
    } finally {
      setBusy(false);
    }
  }

  async function saveOcrSuggested() {
    if (!ocrResult?.suggestedTransaction) return;
    setBusy(true);
    try {
      await api("/transactions", {
        method: "POST",
        body: ocrResult.suggestedTransaction,
      });
      setOcrResult(null);
      setCsvStatus("Saved OCR receipt transaction.");
      onImported();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form onSubmit={handleCsvUpload} className="card space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-blue-600" />
          <h3 className="text-base font-semibold text-slate-900">CSV Bank Statement Import</h3>
        </div>
        <p className="text-xs text-slate-500">
          Upload a CSV file and map columns for Date, Description, Amount, and Type. Transactions
          are auto-categorized on import.
        </p>

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={handleCsvPick}
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
        />

        {headers.length > 0 && (
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
            {["date", "description", "amount", "type", "currency"].map((field) => (
              <div key={field}>
                <label className="mb-1 block text-xs font-medium capitalize text-slate-600">
                  {field} column
                </label>
                <select
                  className="input"
                  value={mapping[field]}
                  onChange={(e) => setMapping((m) => ({ ...m, [field]: e.target.value }))}
                >
                  <option value="">(auto/none)</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        <button className="btn w-full" type="submit" disabled={!csvFile || busy}>
          {busy ? "Importing..." : "Import CSV Transactions"}
        </button>

        {csvStatus && (
          <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
            {csvStatus}
          </div>
        )}
      </form>

      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-semibold text-slate-900">Receipt OCR Stub</h3>
        </div>
        <p className="text-xs text-slate-500">
          Upload a receipt image to preview extracted text lines and save the parsed transaction.
        </p>

        <input
          type="file"
          accept="image/*"
          onChange={handleOcrUpload}
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
        />

        {ocrResult && (
          <div className="space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
              <Sparkles className="h-4 w-4" />
              Extracted Lines ({ocrResult.filename})
            </div>
            <ul className="space-y-1 font-mono text-xs text-slate-700">
              {ocrResult.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <button type="button" onClick={saveOcrSuggested} className="btn w-full" disabled={busy}>
              Save Parsed Receipt ({ocrResult.suggestedTransaction?.amount}{" "}
              {ocrResult.suggestedTransaction?.currency})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
