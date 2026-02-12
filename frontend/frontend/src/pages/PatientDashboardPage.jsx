import { useEffect, useState } from "react";
import { aiApi } from "../services/api/aiApi";
import { patientApi } from "../services/api/patientApi";
import { reportApi } from "../services/api/reportApi";

const mapAiToDemographics = (patientDetails = {}) => ({
  age: patientDetails.age ?? "",
  gender: patientDetails.gender || "",
  bloodType: patientDetails.blood_type || "",
  phone: patientDetails.phone || "",
  address: patientDetails.address || ""
});

export default function PatientDashboardPage() {
  const [profileData, setProfileData] = useState(null);
  const [reportFile, setReportFile] = useState(null);
  const [aiText, setAiText] = useState("");
  const [aiResult, setAiResult] = useState(null);
  const [demographicsPreview, setDemographicsPreview] = useState(null);

  const load = async () => {
    const res = await patientApi.myProfile();
    setProfileData(res.data);
    setDemographicsPreview(res.data?.profile?.demographics || null);
  };

  useEffect(() => {
    load();
  }, []);

  const onUpload = async (e) => {
    e.preventDefault();
    if (!reportFile) return;

    const fd = new FormData();
    fd.append("file", reportFile);
    const uploadRes = await reportApi.createByPatient(fd);
    if (uploadRes.ai?.summary) {
      setAiResult(uploadRes.ai.summary);
      setDemographicsPreview(mapAiToDemographics(uploadRes.ai.summary?.patient_details || {}));
    }

    setReportFile(null);
    await load();
  };

  const onAnalyze = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("text", aiText);
    fd.append("applyAutoFill", "true");
    const res = await aiApi.analyze(fd);
    setAiResult(res.data);

    if (res.data?.patient_details) {
      setDemographicsPreview((prev) => ({
        ...(prev || {}),
        ...mapAiToDemographics(res.data.patient_details)
      }));
    }

    if (res.data?.auto_fill?.patient_profile_updated) {
      await load();
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="rounded-2xl bg-white p-5 shadow-panel lg:col-span-2">
        <h2 className="text-lg font-semibold text-med-700">My Medical History</h2>
        <p className="mt-1 text-sm text-slate-500">Read-only timeline of diagnosis, treatment, and prescriptions.</p>
        <div className="mt-4 space-y-3">
          {(profileData?.reports || []).map((r) => (
            <article key={r._id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-col justify-between gap-2 md:flex-row">
                <div>
                  <p className="font-semibold text-slate-800">{r.reportType}</p>
                  <p className="text-sm text-slate-500">{new Date(r.createdAt).toLocaleString()}</p>
                </div>
                <p className="text-sm text-slate-600">Doctor: {r.doctor?.name || "Not assigned"}</p>
              </div>
              <p className="mt-2 text-sm"><strong>Diagnosis:</strong> {r.diagnosis || "Not available"}</p>
              <p className="text-sm"><strong>Prescription:</strong> {r.prescription || "Not available"}</p>
              {r.aiSummary?.gp_note_text ? (
                <details className="mt-3 rounded-lg bg-slate-50 p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-700">
                    GP Structured Report
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap text-xs text-slate-700">{r.aiSummary.gp_note_text}</pre>
                </details>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-panel">
        <h2 className="text-lg font-semibold text-med-700">Auto-Filled Patient Details</h2>
        <div className="mt-4 grid gap-2 text-sm text-slate-700">
          <p><strong>Age:</strong> {demographicsPreview?.age || "-"}</p>
          <p><strong>Gender:</strong> {demographicsPreview?.gender || "-"}</p>
          <p><strong>Blood Type:</strong> {demographicsPreview?.bloodType || demographicsPreview?.blood_type || "-"}</p>
          <p><strong>Phone:</strong> {demographicsPreview?.phone || "-"}</p>
          <p><strong>Address:</strong> {demographicsPreview?.address || "-"}</p>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-panel">
        <h2 className="text-lg font-semibold text-med-700">Upload Scan / PDF</h2>
        <form onSubmit={onUpload} className="mt-4 space-y-3">
          <input
            type="file"
            accept=".pdf,.txt,image/*"
            onChange={(e) => setReportFile(e.target.files?.[0] || null)}
            className="w-full text-sm"
            required
          />
          <button className="w-full rounded-lg bg-med-500 px-3 py-2 text-sm font-semibold text-white hover:bg-med-700">
            Upload + Analyze File
          </button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-panel lg:col-span-3">
        <h2 className="text-lg font-semibold text-med-700">AI Report Interpreter</h2>
        <form onSubmit={onAnalyze} className="mt-4 space-y-3">
          <textarea
            rows={5}
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            placeholder="Paste medical text here for AI summary"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
          />
          <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Analyze Text</button>
        </form>

        {aiResult ? (
          <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <p><strong>Clinical Summary:</strong> {aiResult.clinical_summary}</p>
            <p><strong>Patient-Friendly:</strong> {aiResult.patient_friendly_summary}</p>
            <p><strong>Risk Flags:</strong> {(aiResult.risk_flags || []).join(", ") || "None"}</p>
            <p><strong>Recommended Follow-up:</strong> {aiResult.recommended_followup}</p>
            <p><strong>Extracted Diagnosis:</strong> {aiResult.extracted_report_fields?.diagnosis || "-"}</p>
            <p><strong>Extracted Treatment:</strong> {aiResult.extracted_report_fields?.treatment_notes || "-"}</p>
            <p><strong>Extracted Prescription:</strong> {aiResult.extracted_report_fields?.prescription || "-"}</p>
            {aiResult.gp_note_text ? (
              <div>
                <p><strong>GP Note Template:</strong></p>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white p-3 text-xs">{aiResult.gp_note_text}</pre>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
