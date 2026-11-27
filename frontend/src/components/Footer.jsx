export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-7 h-7 rounded-lg bg-brand-600 text-white grid place-items-center font-bold text-xs">
              LF
            </span>
            <span className="font-bold text-white">LocalFix</span>
          </div>
          <p className="leading-relaxed">
            Smart Local Service Finder. Connect with trusted electricians, plumbers,
            AC technicians, cleaners, carpenters and painters near you.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Services</h4>
          <ul className="space-y-2">
            <li>Electrician</li>
            <li>Plumber</li>
            <li>AC Repair</li>
            <li>Home Cleaning</li>
            <li>Carpenter</li>
            <li>Painting</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Contact</h4>
          <ul className="space-y-2">
            <li>Ahmedabad, Gujarat</li>
            <li>support@localfix.example</li>
            <li>+91 98765 43210</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs">
        © {new Date().getFullYear()} LocalFix. All rights reserved.
      </div>
    </footer>
  );
}
