import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-100 p-4">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="text-slate-600">Page not found</p>
      <Link to="/" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">
        Go Home
      </Link>
    </div>
  );
}
