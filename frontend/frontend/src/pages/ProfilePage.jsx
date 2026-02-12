import { useAuth } from "../hooks/useAuth";

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <section className="rounded-2xl bg-white p-6 shadow-panel">
      <h2 className="text-lg font-semibold">Profile</h2>
      <div className="mt-4 grid gap-2 text-sm text-slate-700">
        <p><strong>Name:</strong> {user?.name}</p>
        <p><strong>Email:</strong> {user?.email}</p>
        <p><strong>Role:</strong> {user?.role}</p>
      </div>
      {user?.role === "patient" ? (
        <p className="mt-4 text-sm text-slate-500">Patient access is read-only for treatment records.</p>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Administrative role can manage patient records and reports.</p>
      )}
    </section>
  );
}
