import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { patientApi } from "../services/api/patientApi";
import { reportApi } from "../services/api/reportApi";

export default function DoctorDashboardPage() {
  const [patients, setPatients] = useState([]);
  const [reports, setReports] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const load = async () => {
    const [patientsRes, reportsRes] = await Promise.all([patientApi.list(), reportApi.list()]);
    setPatients(patientsRes.data || []);
    setReports(reportsRes.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const createPatient = async (e) => {
    e.preventDefault();
    await patientApi.create(form);
    setForm({ name: "", email: "", password: "" });
    await load();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="rounded-2xl bg-white p-5 shadow-card lg:col-span-2">
        <h2 className="text-lg font-semibold">Patient Directory</h2>
        <div className="mt-4 space-y-3">
          {patients.map((patient) => (
            <Link
              key={patient._id}
              to={`/doctor/patients/${patient._id}`}
              className="block rounded-xl border border-slate-200 p-3 hover:border-brand-400"
            >
              <p className="font-medium text-slate-800">{patient.name}</p>
              <p className="text-sm text-slate-500">{patient.email}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="text-lg font-semibold">Add Patient</h2>
        <form onSubmit={createPatient} className="mt-4 space-y-3">
          <input
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            placeholder="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            placeholder="Temporary password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            minLength={8}
            required
          />
          <button className="w-full rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white">Create</button>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card lg:col-span-3">
        <h2 className="text-lg font-semibold">Recent Medical Reports</h2>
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
