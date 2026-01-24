export function Stats() {
  return (
    <section className="py-20 bg-white border-b border-slate-100">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="p-6">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">2-3%</div>
            <p className="text-slate-500 font-medium">Typical gated content conversion</p>
          </div>
          <div className="p-6">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">6-10%</div>
            <p className="text-slate-500 font-medium">Interactive quiz conversion (industry avg)</p>
          </div>
          <div className="p-6">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">3x</div>
            <p className="text-slate-500 font-medium">Potential lift from the same traffic</p>
          </div>
        </div>
        <p className="text-center text-xs text-slate-400 mt-8">
          Based on analysis of 500+ B2B SaaS marketing funnels
        </p>
      </div>
    </section>
  );
}
