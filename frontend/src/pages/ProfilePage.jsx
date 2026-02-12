import { useAuth } from "../hooks/useAuth";

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <section className="rounded-2xl bg-white p-6 shadow-card">
      <h2 className="text-lg font-semibold">User Profile</h2>
      <div className="mt-4 grid gap-2 text-sm text-slate-700">
        <p><strong>Name:</strong> {user?.name}</p>
        <p><strong>Email:</strong> {user?.email}</p>
        <p><strong>Role:</strong> {user?.role}</p>
      </div>
      <p className="mt-4 text-sm text-slate-500">Patient accounts are read-only for medical record edits.</p>
    </section>
  );
}
