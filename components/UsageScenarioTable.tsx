import React from 'react';
import { Activity, Stethoscope, Ambulance, ShieldCheck } from 'lucide-react';
import { ScenarioResult, UsageScenarioCost } from '../types';

interface UsageScenarioTableProps {
  results: ScenarioResult;
}

export const UsageScenarioTable: React.FC<UsageScenarioTableProps> = ({ results }) => {
  const { low, medium, high } = results.usageScenarios;

  const Row = ({
    icon: Icon,
    title,
    desc,
    data,
  }: {
    icon: any;
    title: string;
    desc: string;
    data: UsageScenarioCost;
  }) => {
    const scen1Wins = data.totalCostScen1 < data.totalCostScen2;
    const scen2Wins = data.totalCostScen2 < data.totalCostScen1;

    return (
      <tr className="hover:bg-slate-50 transition-colors">
        <td className="px-6 py-4">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-2 bg-slate-100 rounded-lg">
              <Icon className="h-5 w-5 text-slate-600" />
            </div>
            <div className="ml-4">
              <div className="text-sm font-medium text-slate-900">{title}</div>
              <div className="text-xs text-slate-500">{desc}</div>
            </div>
          </div>
        </td>
        <td className={`px-6 py-4 text-right ${scen1Wins ? 'bg-blue-50/40' : ''}`}>
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-end gap-1.5">
            {scen1Wins && (
              <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded uppercase">
                Lowest TCO
              </span>
            )}
            <span>Total est. annual cost</span>
          </div>
          <div className="text-sm font-bold text-blue-900 font-mono tabular-nums">
            ${Math.round(data.totalCostScen1).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 font-mono tabular-nums">
            (${Math.round(results.scenario1.netCost).toLocaleString()} Net Prem + $
            {Math.round(data.oopCostScen1).toLocaleString()} OOP)
          </div>
        </td>
        <td className={`px-6 py-4 text-right ${scen2Wins ? 'bg-purple-50/40' : 'bg-slate-50/50'}`}>
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-end gap-1.5">
            {scen2Wins && (
              <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded uppercase">
                Lowest TCO
              </span>
            )}
            <span>Total est. annual cost</span>
          </div>
          <div className="text-sm font-bold text-purple-900 font-mono tabular-nums">
            ${Math.round(data.totalCostScen2).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 font-mono tabular-nums">
            (${Math.round(results.scenario2.netCost).toLocaleString()} Net Prem + $
            {Math.round(data.oopCostScen2).toLocaleString()} OOP)
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-slate-500" />
        <div>
          <h3 className="font-semibold text-slate-800">Total Estimated Healthcare Liability (TCO)</h3>
          <p className="text-xs text-slate-500">
            Combined Net Premium + Estimated Out-of-Pocket Medical Costs across utilization tiers
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider"
              >
                Usage Scenario
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-right text-xs font-medium text-blue-600 uppercase tracking-wider"
              >
                Scenario 1 (S-Corp)
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-right text-xs font-medium text-purple-600 uppercase tracking-wider"
              >
                Scenario 2 (ACA)
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            <Row
              icon={Activity}
              title="Low Usage"
              desc="Routine checkups, minimal Rx (Est. $1k billed)"
              data={low}
            />
            <Row
              icon={Stethoscope}
              title="Medium Usage"
              desc="Minor surgery or chronic mgmt (Est. $10k billed)"
              data={medium}
            />
            <Row
              icon={Ambulance}
              title="High Usage"
              desc="Major event / Hospitalization (Est. $75k billed)"
              data={high}
            />
          </tbody>
        </table>
      </div>
    </div>
  );
};