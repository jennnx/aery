import { Button } from '../ui/button';

export function Footer() {
  return (
    <footer className="bg-slate-50 pt-20 pb-10 border-t border-slate-200">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <img src="/logo.svg" alt="Aery Logo" className="w-8 h-8" />
              <span className="text-xl font-bold text-slate-900">Aery</span>
            </div>
            <p className="text-slate-500 max-w-xs mb-6">
              Get more qualified leads with AI-powered interactive quizzes. The second door for your
              traffic.
            </p>
            <div className="flex gap-4">{/* Socials would go here */}</div>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-6">Product</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li>
                <a href="/#features" className="hover:text-primary">
                  Features
                </a>
              </li>
              <li>
                <a href="/#pricing" className="hover:text-primary">
                  Pricing
                </a>
              </li>
              <li>
                <a href="/#demo-quiz" className="hover:text-primary">
                  Live Demo
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-6">Resources</h4>
            <ul className="space-y-4 text-sm text-slate-500">
              <li>
                <a href="/investors" className="hover:text-primary">
                  Investors
                </a>
              </li>
              <li>
                <a href="/terms" className="hover:text-primary">
                  Terms
                </a>
              </li>
              <li>
                <a href="/privacy" className="hover:text-primary">
                  Privacy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-slate-500">© 2025 Aery CO. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a
              href="mailto:hello@tryaery.com"
              className="text-sm text-slate-500 hover:text-primary"
            >
              hello@tryaery.com
            </a>
            <Button size="sm" variant="outline" asChild>
              <a href="https://gifted-cherry-14.authkit.app/sign-up">Start free trial</a>
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
