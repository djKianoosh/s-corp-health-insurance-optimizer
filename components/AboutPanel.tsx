import React from 'react';
import { X, ExternalLink, BookOpen, Scale, FileText, Github, ShieldAlert } from 'lucide-react';

interface AboutPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutPanel: React.FC<AboutPanelProps> = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`fixed top-0 right-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-800">About This Tool &amp; Tax Rules</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section 1: Purpose */}
          <section>
            <div className="flex items-center gap-2 mb-2 text-blue-600">
              <BookOpen className="w-5 h-5" />
              <h3 className="font-semibold text-base">Goal</h3>
            </div>
            <p className="text-slate-600 text-xs leading-relaxed">
              For S-Corporation owners (&gt;2% shareholders), structuring health insurance requires balancing
              <strong> IRS Notice 2008-1 (SEHI Deduction)</strong>, <strong>Form 8962 (ACA Premium Tax Credits)</strong>,
              <strong> Rev. Proc. 2014-41</strong>, and <strong>IRC § 199A (QBI)</strong>. This engine models the net after-tax
              premium and total cost of ownership across both strategies.
            </p>
          </section>

          {/* Section 2: Scenarios */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 mb-2 text-slate-800">
              <Scale className="w-5 h-5" />
              <h3 className="font-semibold text-base">The Two Optimization Paths</h3>
            </div>

            <div className="bg-blue-50 p-3.5 rounded-lg border border-blue-100">
              <h4 className="font-bold text-blue-900 text-xs mb-1.5">
                Scenario 1: S-Corp SEHI Deduction Path (Notice 2008-1 &amp; Form 7206)
              </h4>
              <p className="text-xs text-blue-800 mb-2 leading-relaxed">
                The S-Corp pays or reimburses the policy premium. The S-Corp deducts the expense on Form 1120-S (reducing
                Schedule K-1 Box 1 profit) and reports it in Box 1 of the owner&apos;s Form W-2 (exempt from FICA/Medicare in
                Boxes 3 &amp; 5). The shareholder then claims an above-the-line SEHI deduction on Form 1040 Schedule 1 Line 17,
                capped at net S-Corp Medicare wages (W-2 Box 5 less employer retirement contributions).
              </p>
              <div className="text-[10px] font-semibold text-blue-700 uppercase tracking-wide">Primary Benefit</div>
              <p className="text-xs text-slate-600">
                Deducts premiums against Federal and State income taxes regardless of household MAGI or the 400% FPL cliff.
              </p>
            </div>

            <div className="bg-purple-50 p-3.5 rounded-lg border border-purple-100">
              <h4 className="font-bold text-purple-900 text-xs mb-1.5">
                Scenario 2: ACA Marketplace Subsidies (Form 8962 + Rev. Proc. 2014-41)
              </h4>
              <p className="text-xs text-purple-800 mb-2 leading-relaxed">
                You enroll in an ACA Marketplace plan and qualify for the Premium Tax Credit (PTC) based on household MAGI
                relative to the Benchmark Silver Plan (SLCSP). Furthermore, under <strong>IRS Rev. Proc. 2014-41</strong>, if
                the S-Corp reimburses the policy and reports it on W-2 Box 1, you can claim <em>both</em> the PTC and the SEHI
                deduction on your net out-of-pocket premium!
              </p>
              <div className="text-[10px] font-semibold text-purple-700 uppercase tracking-wide">Primary Benefit</div>
              <p className="text-xs text-slate-600">
                Substantial premium subsidies when household MAGI is kept below 400% FPL via 401(k), employer profit-sharing,
                and HSA contributions.
              </p>
            </div>
          </section>

          {/* Section 2b: Critical Statutory Nuances */}
          <section className="bg-amber-50/70 p-3.5 rounded-lg border border-amber-200 space-y-2">
            <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Key Tax Law Traps Modeled</span>
            </div>
            <ul className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <li>
                • <strong>IRC § 318 Spouse Attribution:</strong> A spouse employed by the S-Corp is constructively a &gt;2%
                shareholder and cannot take Section 125 pre-tax payroll HSA deductions (must deduct on Form 8889 instead).
              </li>
              <li>
                • <strong>IRC § 162(l)(2)(B) &amp; § 36B ESI Firewall:</strong> If a spouse&apos;s outside employer offers
                affordable family health coverage, the household is disqualified from both the SEHI deduction and ACA subsidies.
              </li>
              <li>
                • <strong>IRC § 199A QBI Interaction:</strong> Under Treas. Reg. § 1.199A-3(b)(1)(vi), the SEHI deduction
                reduces Qualified Business Income, which can reduce the 20% QBI deduction by 20% of the SEHI amount.
              </li>
            </ul>
          </section>

          {/* Section 2c: 2027 Statutory Baselines */}
          <section className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <h4 className="font-bold text-slate-800 text-xs mb-2">2027 Statutory Baselines</h4>
            <ul className="text-xs text-slate-600 space-y-1">
              <li>• <strong>2027 Contiguous US FPL:</strong> $15,960 base + $5,680 per additional person.</li>
              <li>• <strong>2027 401(k) Limits:</strong> $24,500 elective deferral / $72,000 total defined contribution.</li>
              <li>• <strong>2027 HSA Limits:</strong> $4,500 self-only / $9,000 combined family limit (IRC § 223(b)(5)).</li>
              <li>• <strong>2027 HDHP Thresholds:</strong> Min deductible $1,750/$3,500; Max OOP $8,700/$17,400.</li>
            </ul>
          </section>

          {/* Section 3: Official Sources */}
          <section>
            <div className="flex items-center gap-2 mb-2 text-slate-800">
              <FileText className="w-5 h-5" />
              <h3 className="font-semibold text-base">Official IRS &amp; HHS Sources</h3>
            </div>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://www.irs.gov/businesses/small-businesses-self-employed/s-corporation-compensation-and-medical-insurance-issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-2 hover:bg-slate-50 p-2 rounded transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600" />
                  <div>
                    <div className="text-xs font-medium text-slate-700 group-hover:text-blue-600">
                      IRS: S-Corp Compensation &amp; Medical Insurance
                    </div>
                    <div className="text-[11px] text-slate-500">Notice 2008-1, IRC § 162(l), and Form 7206 rules</div>
                  </div>
                </a>
              </li>
              <li>
                <a
                  href="https://www.irs.gov/pub/irs-drop/rp-14-41.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-2 hover:bg-slate-50 p-2 rounded transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600" />
                  <div>
                    <div className="text-xs font-medium text-slate-700 group-hover:text-blue-600">
                      IRS Rev. Proc. 2014-41 &amp; Pub. 974
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Iterative calculation for taxpayers claiming both IRC § 162(l) SEHI and IRC § 36B PTC
                    </div>
                  </div>
                </a>
              </li>
              <li>
                <a
                  href="https://www.irs.gov/instructions/i8962"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-2 hover:bg-slate-50 p-2 rounded transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-slate-400 mt-0.5 group-hover:text-blue-600" />
                  <div>
                    <div className="text-xs font-medium text-slate-700 group-hover:text-blue-600">
                      IRS Form 8962 Instructions
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Premium Tax Credit, MAGI add-backs, and 400% FPL Cliff Guidelines
                    </div>
                  </div>
                </a>
              </li>
            </ul>
          </section>

          {/* Section 4: Open Source */}
          <section>
            <div className="flex items-center gap-2 mb-2 text-slate-800">
              <Github className="w-5 h-5" />
              <h3 className="font-semibold text-base">Open Source</h3>
            </div>
            <a
              href="https://github.com/djKianoosh/s-corp-health-insurance-optimizer"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-full gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Github className="w-4 h-4" />
              View on GitHub
            </a>
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 text-center">
          <p>Version 2.1 • Updated for 2027 Tax &amp; ACA Guidelines</p>
        </div>
      </div>
    </>
  );
};