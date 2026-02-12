import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { aiApi } from "../services/api/aiApi";
import { patientApi } from "../services/api/patientApi";
import { reportApi } from "../services/api/reportApi";

const emptyReportForm = {
  diagnosis: "",
  treatmentNotes: "",
  prescription: "",
  reportType: "Consultation"
};

const emptyDemographics = {
  age: "",
  gender: "",
  bloodType: "",
  phone: "",
  address: ""
};

const mapAiToDemographics = (patientDetails = {}) => ({
  age: patientDetails.age ?? "",
  gender: patientDetails.gender || "",
  bloodType: patientDetails.blood_type || "",
  phone: patientDetails.phone || "",
  address: patientDetails.address || ""
});

export default function PatientDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [file, setFile] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [form, setForm] = useState(emptyReportForm);
  const [demographics, setDemographics] = useState(emptyDemographics);

  const load = async () => {
    const res = await patientApi.detail(id);
    setData(res.data);
    setDemographics({
      age: res.data?.profile?.demographics?.age ?? "",
      gender: res.data?.profile?.demographics?.gender || "",
      bloodType: res.data?.profile?.demographics?.bloodType || "",
      phone: res.data?.profile?.demographics?.phone || "",
      address: res.data?.profile?.demographics?.address || ""
    });
  };

  useEffect(() => {
    load();
  }, [id]);

  const onSubmitReport = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("patientId", id);
    fd.append("diagnosis", form.diagnosis);
    fd.append("treatmentNotes", form.treatmentNotes);
    fd.append("prescription", form.prescription);
    fd.append("reportType", form.reportType);
    if (file) fd.append("file", file);

    const createRes = await reportApi.createByDoctor(fd);
    if (createRes.ai?.summary) {
      setAiResult(createRes.ai.summary);
    }
    setForm(emptyReportForm);
    setFile(null);
    await load();
  };

  const onSavePatientDetails = async () => {
    setSavingProfile(true);
    try {
      await patientApi.update(id, {
        demographics: {
          age: demographics.age === "" ? undefined : Number(demographics.age),
          gender: demographics.gender,
          bloodType: demographics.bloodType,
          phone: demographics.phone,
          address: demographics.address
        }
      });
      await load();
    } finally {
      setSavingProfile(false);
    }
  };

  const onGenerateAi = async () => {
    const fd = new FormData();
    fd.append("text", [form.diagnosis, form.treatmentNotes, form.prescription].join("\n"));
    fd.append("patientId", id);
    fd.append("applyAutoFill", "true");
    if (file) fd.append("file", file);

    const res = await aiApi.analyze(fd);
    const aiData = res.data;
    setAiResult(aiData);

    const extracted = aiData?.extracted_report_fields || {};
    setForm((prev) => ({
      diagnosis: extracted.diagnosis || prev.diagnosis,
      treatmentNotes: extracted.treatment_notes || prev.treatmentNotes,
      prescription: extracted.prescription || prev.prescription,
      reportType: extracted.report_type || prev.reportType
    }));

    if (aiData?.patient_details) {
      setDemographics((prev) => ({
        ...prev,
        ...mapAiToDemographics(aiData.patient_details)
      }));
    }

    if (aiData?.auto_fill?.patient_profile_updated) {
      await load();
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="rounded-2xl bg-white p-5 shadow-panel lg:col-span-2">
        <h2 className="text-lg font-semibold text-slate-900">Patient Timeline: {data?.user?.name}</h2>
        <div className="mt-4 space-y-3">
          {(data?.reports || []).map((r) => (
            <article key={r._id} className="rounded-xl border border-slate-200 p-4">
              <p className="font-semibold">{r.reportType}</p>
              <p className="text-sm text-slate-600">{new Date(r.createdAt).toLocaleString()}</p>
              <p className="mt-2 text-sm"><strong>Diagnosis:</strong> {r.diagnosis || "Pending"}</p>
              <p className="text-sm"><strong>Treatment:</strong> {r.treatmentNotes || "Pending"}</p>
              <p className="text-sm"><strong>Prescription:</strong> {r.prescription || "Pending"}</p>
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
        <h2 className="text-lg font-semibold text-admin-700">Patient Details (Auto-Fill Ready)</h2>
        <div className="mt-4 grid gap-3">
          <input
            type="number"
            min="0"
            placeholder="Age"
            value={demographics.age}
            onChange={(e) => setDemographics((prev) => ({ ...prev, age: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Gender"
            value={demographics.gender}
            onChange={(e) => setDemographics((prev) => ({ ...prev, gender: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Blood Type"
            value={demographics.bloodType}
            onChange={(e) => setDemographics((prev) => ({ ...prev, bloodType: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Phone"
            value={demographics.phone}
            onChange={(e) => setDemographics((prev) => ({ ...prev, phone: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Address"
            value={demographics.address}
            onChange={(e) => setDemographics((prev) => ({ ...prev, address: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={onSavePatientDetails}
            disabled={savingProfile}
            className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {savingProfile ? "Saving..." : "Save Patient Details"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-panel lg:col-span-3">
        <h2 className="text-lg font-semibold text-admin-700">Add Clinical Report + AI Assisted Auto-Fill</h2>
        <form onSubmit={onSubmitReport} className="mt-4 grid gap-3 lg:grid-cols-2">
          <input
            placeholder="Report Type"
            value={form.reportType}
            onChange={(e) => setForm((p) => ({ ...p, reportType: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm lg:col-span-2"
          />
          <textarea
            rows={4}
            placeholder="Diagnosis"
            value={form.diagnosis}
            onChange={(e) => setForm((p) => ({ ...p, diagnosis: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            placeholder="Treatment Notes"
            value={form.treatmentNotes}
            onChange={(e) => setForm((p) => ({ ...p, treatmentNotes: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Prescription"
            value={form.prescription}
            onChange={(e) => setForm((p) => ({ ...p, prescription: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm lg:col-span-2"
          />
          <input
            type="file"
            accept=".pdf,.txt,image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-sm lg:col-span-2"
          />
          <button
            type="button"
            onClick={onGenerateAi}
            className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white lg:col-span-1"
          >
            Analyze File + Auto-Fill
          </button>
          <button className="w-full rounded-lg bg-admin-500 px-3 py-2 text-sm font-semibold text-white hover:bg-admin-700 lg:col-span-1">
            Save Report
          </button>
        </form>

        {aiResult ? (
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
            <p><strong>Clinical Summary:</strong> {aiResult.clinical_summary}</p>
            <p className="mt-2"><strong>Patient-Friendly:</strong> {aiResult.patient_friendly_summary}</p>
            <p className="mt-2"><strong>Risk Flags:</strong> {(aiResult.risk_flags || []).join(", ") || "None"}</p>
            <p className="mt-2"><strong>Recommended Follow-up:</strong> {aiResult.recommended_followup}</p>
            <p className="mt-2"><strong>Extracted Diagnosis:</strong> {aiResult.extracted_report_fields?.diagnosis || "-"}</p>
            <p><strong>Extracted Treatment:</strong> {aiResult.extracted_report_fields?.treatment_notes || "-"}</p>
            <p><strong>Extracted Prescription:</strong> {aiResult.extracted_report_fields?.prescription || "-"}</p>
            {aiResult.gp_note_text ? (
              <div className="mt-3">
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
