export function EmptyState() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="max-w-2xl rounded-3xl border border-dashed border-slate-300 bg-white/80 p-12 text-center shadow-inner">
        <p className="text-lg font-semibold text-slate-800">Add a question to preview</p>
        <p className="mt-2 text-sm text-slate-500">
          Theme tweaks still render here so you can fine tune the look and feel.
        </p>
      </div>
    </div>
  );
}
