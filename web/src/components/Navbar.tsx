import { FileLock2 } from "lucide-react";

function Navbar() {
  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-2 text-white">
            <FileLock2 size={20} />
          </div>

          <div>
            <h1 className="font-bold text-slate-900">PrivateDocs AI</h1>
            <p className="text-xs text-slate-500">
              Privacy-first document intelligence
            </p>
          </div>
        </div>

        <button className="rounded-lg border px-4 py-2 text-sm">
          View Receipts
        </button>
      </div>
    </nav>
  );
}

export default Navbar;