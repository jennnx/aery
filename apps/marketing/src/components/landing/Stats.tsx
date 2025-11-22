export function Stats() {
  return (
    <section className="py-20 bg-white border-b border-slate-100">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="p-6">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">+52.6%</div>
            <p className="text-slate-500 font-medium">Engagement vs. static forms</p>
          </div>
          <div className="p-6">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">40.1%</div>
            <p className="text-slate-500 font-medium">Of quiz starters become leads</p>
          </div>
          <div className="p-6">
            <div className="text-4xl md:text-5xl font-bold text-primary mb-2">+80%</div>
            <p className="text-slate-500 font-medium">Conversion from personalized CTAs</p>
          </div>
        </div>
      </div>
    </section>
  );
}
