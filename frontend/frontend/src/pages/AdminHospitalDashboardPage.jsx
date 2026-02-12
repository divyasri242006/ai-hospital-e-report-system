import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { patientApi } from "../services/api/patientApi";
import { reportApi } from "../services/api/reportApi";

export default function AdminHospitalDashboardPage() {
  const [patients, setPatients] = useState([]);
  const [reports, setReports] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [deletingId, setDeletingId] = useState("");

  const load = async () => {
    const [patientRes, reportRes] = await Promise.all([patientApi.list(), reportApi.list()]);
    setPatients(patientRes.data || []);
    setReports(reportRes.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const onCreatePatient = async (e) => {
    e.preventDefault();
    await patientApi.create(form);
    setForm({ name: "", email: "", password: "" });
    await load();
  };

  const onDeletePatient = async (patient) => {
    const ok = window.confirm(`Delete patient "${patient.name}" and all related reports?`);
    if (!ok) return;
    setDeletingId(patient._id);
    try {
      await patientApi.remove(patient._id);
      await load();
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="rounded-2xl bg-white p-5 shadow-panel lg:col-span-2">
        <h2 className="text-lg font-semibold text-slate-900">Hospital Patient Directory</h2>
        <p className="mt-1 text-sm text-slate-500">Admin/Doctor control panel for patient management.</p>
        <div className="mt-4 space-y-3">
          {patients.map((patient) => (
            <div key={patient._id} className="rounded-xl border border-slate-200 p-3">
              <Link to={`/admin/patients/${patient._id}`} className="block hover:text-admin-700">
                <p className="font-medium text-slate-800">{patient.name}</p>
                <p className="text-sm text-slate-500">{patient.email}</p>
              </Link>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => onDeletePatient(patient)}
                  disabled={deletingId === patient._id}
                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deletingId === patient._id ? "Deleting..." : "Delete Patient"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-panel">
        <h2 className="text-lg font-semibold text-admin-700">Add New Patient</h2>
        <form onSubmit={onCreatePatient} className="mt-4 space-y-3">
          <input
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            placeholder="Temporary Password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            minLength={8}
            required
          />
          <button className="w-full rounded-lg bg-admin-500 px-3 py-2 text-sm font-semibold text-white hover:bg-admin-700">
            Create Patient
          </button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-panel lg:col-span-3">
        <h2 className="text-lg font-semibold text-slate-900">Recent Hospital Reports</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="py-2">Patient</th>
                <th className="py-2">Type</th>
                <th className="py-2">Diagnosis</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r._id} className="border-t border-slate-100">
                  <td className="py-2">{r.patient?.name || "N/A"}</td>
                  <td className="py-2">{r.reportType}</td>
                  <td className="py-2">{r.diagnosis || "Pending"}</td>
                  <td className="py-2">{new Date(r.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

