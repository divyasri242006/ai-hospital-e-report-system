import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { patientApi } from "../services/api/patientApi";
import { reportApi } from "../services/api/reportApi";
import { aiApi } from "../services/api/aiApi";

export default function PatientDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [form, setForm] = useState({ diagnosis: "", treatmentNotes: "", prescription: "", reportType: "Consultation" });
  const [file, setFile] = useState(null);

  const load = async () => {
    const res = await patientApi.detail(id);
    setData(res.data);
  };

  useEffect(() => {
    load();
  }, [id]);

  const submitReport = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("patientId", id);
    fd.append("diagnosis", form.diagnosis);
    fd.append("treatmentNotes", form.treatmentNotes);
    fd.append("prescription", form.prescription);
    fd.append("reportType", form.reportType);
    if (file) fd.append("file", file);

    await reportApi.createByDoctor(fd);
    setForm({ diagnosis: "", treatmentNotes: "", prescription: "", reportType: "Consultation" });
    setFile(null);
    await load();
  };

  const generateAi = async () => {
    const formData = new FormData();
    formData.append("text", [form.diagnosis, form.treatmentNotes, form.prescription].join("\n"));
    const res = await aiApi.analyze(formData);
    setAiResult(res.data);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="rounded-2xl bg-white p-5 shadow-card lg:col-span-2">
        <h2 className="text-lg font-semibold">Patient Timeline: {data?.user?.name}</h2>
        <div className="mt-4 space-y-3">
          {(data?.reports || []).map((r) => (
            <article key={r._id} className="rounded-xl border border-slate-200 p-4">
              <p className="font-semibold">{r.reportType}</p>
              <p className="text-sm text-slate-600">{new Date(r.createdAt).toLocaleString()}</p>
              <p className="mt-2 text-sm"><strong>Diagnosis:</strong> {r.diagnosis || "Pending"}</p>
              <p className="text-sm"><strong>Treatment:</strong> {r.treatmentNotes || "Pending"}</p>
              <p className="text-sm"><strong>Prescription:</strong> {r.prescription || "Pending"}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="text-lg font-semibold">Add Medical Report</h2>
        <form onSubmit={submitReport} className="mt-4 space-y-3">
          <input
            placeholder="Report Type"
            value={form.reportType}
            onChange={(e) => setForm((p) => ({ ...p, reportType: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            placeholder="Diagnosis"
            value={form.diagnosis}
            onChange={(e) => setForm((p) => ({ ...p, diagnosis: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            rows={3}
          />
          <textarea
            placeholder="Treatment notes"
            value={form.treatmentNotes}
            onChange={(e) => setForm((p) => ({ ...p, treatmentNotes: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            rows={3}
          />
          <textarea
            placeholder="Prescription"
            value={form.prescription}
            onChange={(e) => setForm((p) => ({ ...p, prescription: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            rows={2}
          />
          <input type="file" accept=".pdf,.txt,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />

          <button type="button" onClick={generateAi} className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white">
            Generate AI Assisted Summary
          </button>
          <button className="w-full rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white">Save Report</button>
        </form>

        {aiResult ? (
          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
            <p><strong>Clinical:</strong> {aiResult.clinical_summary}</p>
            <p className="mt-2"><strong>Patient Friendly:</strong> {aiResult.patient_friendly_summary}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
