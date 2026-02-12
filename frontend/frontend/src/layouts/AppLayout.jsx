import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const isPatient = user?.role === "patient";

  return (
    <div className={`min-h-screen ${isPatient ? "bg-gradient-to-br from-med-50 via-white to-emerald-100" : "bg-gradient-to-br from-slate-100 via-white to-admin-100"}`}>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-8">
        <header className="rounded-2xl bg-white/95 p-4 shadow-panel md:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Secure AI Hospital E-Report System</h1>
              <p className="text-sm text-slate-600">
                {isPatient ? "Patient Health Portal" : "Hospital Administration & Clinical Operations"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${isPatient ? "bg-med-100 text-med-700" : "bg-admin-100 text-admin-700"}`}>
                {user?.role}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                Logout
              </button>
            </div>
          </div>
          <nav className="mt-4 flex flex-wrap gap-3">
            {isPatient ? (
              <NavLink
                to="/patient"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-med-500 text-white" : "bg-slate-100 text-slate-700"}`
                }
              >
                Patient Dashboard
              </NavLink>
            ) : (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-admin-500 text-white" : "bg-slate-100 text-slate-700"}`
                }
              >
                Hospital Dashboard
              </NavLink>
            )}
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-700"}`
              }
            >
              Profile
            </NavLink>
          </nav>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
