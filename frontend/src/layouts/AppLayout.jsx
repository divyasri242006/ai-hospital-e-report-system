import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-brand-50">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-8">
        <header className="rounded-2xl bg-white/90 p-4 shadow-card backdrop-blur md:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Secure AI Hospital E-Report System</h1>
              <p className="text-sm text-slate-600">HIPAA-style privacy-aware digital care workspace</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700">
                {user?.role}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
              >
                Logout
              </button>
            </div>
          </div>
          <nav className="mt-4 flex gap-3">
            {user?.role === "patient" ? (
              <NavLink
                to="/patient"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`
                }
              >
                Patient Dashboard
              </NavLink>
            ) : (
              <NavLink
                to="/doctor"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`
                }
              >
                Doctor Dashboard
              </NavLink>
            )}
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`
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
