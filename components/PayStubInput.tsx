import React from 'react';
import {
  PayStubData,
  SpouseEmployerType,
  ELECTIVE_401K_2027_LIMIT,
  DEFINED_CONTRIBUTION_2027_LIMIT,
  SS_WAGE_BASE_2027,
  HSA_2027_FAMILY_LIMIT,
} from '../types';
import { HelpCircle, DollarSign, Building2, AlertTriangle, Briefcase } from 'lucide-react';

interface PayStubInputProps {
  title: string;
  data: PayStubData;
  onChange: (data: PayStubData) => void;
  colorClass?: string;
  isOwner?: boolean;
  // Owner-specific S-Corp business inputs
  sCorpK1Profit?: number;
  onK1ProfitChange?: (val: number) => void;
  sCorpEmployer401k?: number;
  onEmployer401kChange?: (val: number) => void;
  // Spouse-specific employment inputs
  spouseEmployerType?: SpouseEmployerType;
  onSpouseEmployerTypeChange?: (type: SpouseEmployerType) => void;
  spouseHasEsiOffer?: boolean;
  onSpouseEsiOfferChange?: (hasOffer: boolean) => void;
  // Household HSA context for validation display
  hsaMaxAllowed?: number;
}

interface InputFieldProps {
  label: string;
  sublabel?: string;
  value: number;
  onChange: (val: number) => void;
  tooltip?: string;
  warning?: boolean;
}

const InputField: React.FC<InputFieldProps> = ({
  label,
  sublabel,
  value,
  onChange,
  tooltip,
  warning = false,
}) => (
  <div className="relative">
    <div className="flex justify-between items-center mb-1">
      <label className="text-xs font-medium text-slate-700 flex items-center gap-1">
        {label}
        {tooltip && (
          <div className="group relative">
            <HelpCircle className="w-3.5 h-3.5 text-slate-400 cursor-help" />
            <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block w-56 p-2 bg-slate-800 text-white text-[11px] leading-relaxed rounded-md shadow-lg z-20">
              {tooltip}
            </div>
          </div>
        )}
      </label>
      {sublabel && (
        <span className={`text-[10px] font-mono tabular-nums ${warning ? 'text-amber-700 font-semibold' : 'text-slate-400'}`}>
          {sublabel}
        </span>
      )}
    </div>
    <div className="relative rounded-md shadow-sm">
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5">
        <span className="text-slate-400 text-xs">$</span>
      </div>
      <input
        type="number"
        min="0"
        step={500}
        value={value === 0 ? '' : value}
        onChange={(e) => onChange(Math.max(0, parseFloat(e.target.value) || 0))}
        className={`block w-full rounded-md bg-white py-1.5 pl-6 pr-2 text-slate-900 text-sm ring-1 ring-inset placeholder:text-slate-300 focus:ring-2 focus:ring-inset font-mono tabular-nums ${
          warning
            ? 'ring-amber-400 focus:ring-amber-600 bg-amber-50/30'
            : 'ring-slate-200 focus:ring-blue-600'
        }`}
        placeholder="0"
      />
    </div>
  </div>
);

export const PayStubInput: React.FC<PayStubInputProps> = ({
  title,
  data,
  onChange,
  colorClass = 'text-slate-800',
  isOwner = false,
  sCorpK1Profit = 0,
  onK1ProfitChange,
  sCorpEmployer401k = 0,
  onEmployer401kChange,
  spouseEmployerType = 'outside',
  onSpouseEmployerTypeChange,
  spouseHasEsiOffer = false,
  onSpouseEsiOfferChange,
  hsaMaxAllowed = HSA_2027_FAMILY_LIMIT,
}) => {
  const handleChange = (field: keyof PayStubData, value: number) => {
    onChange({ ...data, [field]: value });
  };

  // Auto-calculate statutory FICA taxes (Social Security 6.2% up to wage base + Medicare 1.45%)
  // Note: For an outside employee taking Sec 125 HSA, HSA is exempt from FICA.
  // For an S-Corp 2% owner (or attributed spouse), HSA is not Sec 125 exempt.
  const isSec125Hsa = !isOwner && spouseEmployerType === 'outside';
  const ficaWages = Math.max(0, data.grossPay - (isSec125Hsa ? data.hsaNonTaxable : 0));
  const autoSocialSecurity = Math.round(Math.min(ficaWages, SS_WAGE_BASE_2027) * 0.062);
  const autoMedicare = Math.round(ficaWages * 0.0145);
  const totalFica = autoSocialSecurity + autoMedicare;

  // Statutory employer 401(k) profit sharing limit: 25% of W-2 gross wages, combined max $72,000
  const maxEmployer401k = Math.min(
    Math.floor(data.grossPay * 0.25),
    Math.max(0, DEFINED_CONTRIBUTION_2027_LIMIT - data.preTax401k)
  );

  const is401kOver = data.preTax401k > ELECTIVE_401K_2027_LIMIT || data.preTax401k > data.grossPay;
  const isEmployer401kOver = sCorpEmployer401k > maxEmployer401k;

  const w2Box1Preview = Math.max(
    0,
    data.grossPay - data.preTax401k - (isSec125Hsa ? data.hsaNonTaxable : 0)
  );

  return (
    <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-white rounded border border-slate-200 shadow-sm">
            <DollarSign className={`w-4 h-4 ${colorClass}`} />
          </div>
          <h3 className={`font-semibold text-sm ${colorClass}`}>{title}</h3>
        </div>
        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
          {isOwner
            ? '>2% Shareholder (Notice 2008-1)'
            : spouseEmployerType === 'scorp'
            ? 'IRC § 318 Attributed Owner'
            : 'W-2 Employee (Sec 125)'}
        </span>
      </div>

      {/* Spouse Employment Type Selector */}
      {!isOwner && onSpouseEmployerTypeChange && (
        <div className="mb-3 bg-white p-2.5 rounded-md border border-slate-200">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
              <Briefcase className="w-3 h-3 text-slate-500" />
              Spouse Employer Type
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded">
            <button
              type="button"
              onClick={() => onSpouseEmployerTypeChange('outside')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-all ${
                spouseEmployerType === 'outside'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Outside Employer
            </button>
            <button
              type="button"
              onClick={() => {
                onSpouseEmployerTypeChange('scorp');
                if (onSpouseEsiOfferChange) onSpouseEsiOfferChange(false);
              }}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-all ${
                spouseEmployerType === 'scorp'
                  ? 'bg-white text-blue-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Employed by S-Corp
            </button>
          </div>

          {spouseEmployerType === 'scorp' ? (
            <p className="text-[10px] text-blue-700 mt-1.5 leading-snug">
              Under <strong>IRC § 318 family attribution</strong>, a spouse employed by the S-Corp is treated as a &gt;2% shareholder. HSA contributions are deducted above-the-line on Form 8889 rather than Section 125 pre-tax payroll.
            </p>
          ) : (
            onSpouseEsiOfferChange && (
              <label className="mt-2 pt-2 border-t border-slate-100 flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spouseHasEsiOffer}
                  onChange={(e) => onSpouseEsiOfferChange(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-[11px] text-slate-600 leading-tight">
                  Spouse&apos;s employer offers affordable family health coverage (ESI)
                  <span className="block text-[10px] text-slate-400">
                    Triggers IRC § 162(l)(2)(B) SEHI bar &amp; ACA § 36B subsidy firewall
                  </span>
                </span>
              </label>
            )
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-x-3 gap-y-3">
        <div className={isOwner ? 'col-span-1' : 'col-span-2'}>
          <InputField
            label="W-2 Gross Salary"
            sublabel="Box 5 Base"
            value={data.grossPay}
            onChange={(v) => handleChange('grossPay', v)}
            tooltip={
              isOwner
                ? 'Annual reasonable W-2 base salary (Box 5 Medicare wages) before health insurance inclusion. Sets the statutory cap for the SEHI deduction (IRC § 162(l)(5)) and 25% employer 401(k) profit sharing.'
                : 'Annual W-2 gross salary.'
            }
          />
        </div>

        {isOwner && onK1ProfitChange && (
          <div className="col-span-1">
            <InputField
              label="S-Corp K-1 Profit"
              sublabel="Box 1 Pass-Through"
              value={sCorpK1Profit}
              onChange={onK1ProfitChange}
              tooltip="Schedule K-1 (Form 1120-S) Box 1 Ordinary Business Income before deducting owner health insurance or employer 401(k) contributions. Note: Taxable on Form 1040 regardless of cash distributions (exempt from FICA)."
            />
          </div>
        )}

        <div className="col-span-2 pt-2 border-t border-slate-200/80">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center justify-between">
            <span>Pre-Tax Retirement &amp; HSA Deductions</span>
            <span className="font-mono font-normal text-slate-400">2027 Statutory Limits</span>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Employee 401(k)"
              sublabel={`Max $${(ELECTIVE_401K_2027_LIMIT / 1000).toFixed(1)}k`}
              value={data.preTax401k}
              onChange={(v) => handleChange('preTax401k', v)}
              warning={is401kOver}
              tooltip={`Traditional pre-tax 401(k) elective deferral (2027 limit: $${ELECTIVE_401K_2027_LIMIT.toLocaleString()}). Directly reduces W-2 Box 1 wages, AGI, and ACA MAGI.`}
            />
            <InputField
              label="HSA Contribution"
              sublabel={`Shared Max $${(hsaMaxAllowed / 1000).toFixed(1)}k`}
              value={data.hsaNonTaxable}
              onChange={(v) => handleChange('hsaNonTaxable', v)}
              tooltip={
                isOwner || spouseEmployerType === 'scorp'
                  ? '2% Shareholder Rule: Reported in W-2 Box 1 and deducted above-the-line on Form 1040 Schedule 1 (Form 8889). Married couples share a single $9,000 family limit.'
                  : 'Outside W-2 Employee: Pre-tax Section 125 cafeteria plan payroll deduction (exempt from Federal, State, and FICA taxes). Married couples share a single $9,000 family limit.'
              }
            />
          </div>
        </div>

        {isOwner && onEmployer401kChange && (
          <div className="col-span-2 pt-1">
            <InputField
              label="S-Corp Employer 401(k) Profit Sharing"
              sublabel={`25% W-2 Cap: $${maxEmployer401k.toLocaleString()}`}
              value={sCorpEmployer401k}
              onChange={onEmployer401kChange}
              warning={isEmployer401kOver}
              tooltip={`S-Corp employer profit-sharing contribution (up to 25% of W-2 Gross Salary, max $${maxEmployer401k.toLocaleString()}). Deducted by the S-Corp on Form 1120-S, reducing K-1 Box 1 taxable profit and ACA MAGI dollar-for-dollar without FICA tax! Also reduces net earned income available for SEHI on Form 7206.`}
            />
          </div>
        )}

        {(is401kOver || isEmployer401kOver) && (
          <div className="col-span-2 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              {is401kOver && (
                <div>
                  Employee 401(k) exceeds the ${Math.min(data.grossPay, ELECTIVE_401K_2027_LIMIT).toLocaleString()} statutory/wage limit (capped in calculations).
                </div>
              )}
              {isEmployer401kOver && (
                <div>
                  Employer 401(k) exceeds 25% of W-2 wages (${maxEmployer401k.toLocaleString()} max allowed in calculations).
                </div>
              )}
            </div>
          </div>
        )}

        <div className="col-span-2 mt-1 bg-white rounded-md p-2.5 border border-slate-200 flex justify-between items-center text-xs">
          <div>
            <span className="font-semibold text-slate-600">W-2 Box 1 Taxable Base: </span>
            <span className="font-bold text-slate-900 font-mono tabular-nums">
              ${w2Box1Preview.toLocaleString()}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums" title="Auto-calculated Social Security (6.2%) + Medicare (1.45%)">
            Auto FICA: ${totalFica.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
};