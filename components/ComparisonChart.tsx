import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { ScenarioResult } from '../types';

interface ComparisonChartProps {
  results: ScenarioResult;
}

export const ComparisonChart: React.FC<ComparisonChartProps> = ({ results }) => {
  const [chartMode, setChartMode] = useState<'bars' | 'curve'>('bars');

  const barData = [
    {
      name: 'Scenario 1 (S-Corp SEHI)',
      netCost: Math.round(results.scenario1.netCost),
      taxSavings: Math.round(results.scenario1.taxSavings),
      subsidy: 0,
    },
    {
      name: 'Scenario 2 (ACA Path)',
      netCost: Math.round(results.scenario2.netCost),
      taxSavings: Math.round(results.scenario2.acaSehiTaxSavings),
      subsidy: Math.round(results.scenario2.subsidy),
    },
  ];

  const cliffMagi = results.scenario2.povertyLevel * 4;
  const currentMagi = results.scenario2.magi;

  return (
    <div className="w-full bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">
            {chartMode === 'bars'
              ? '2027 Net Premium Cost Breakdown'
              : 'MAGI Sensitivity & 400% FPL Cliff Curve'}
          </h3>
          <p className="text-xs text-slate-500">
            {chartMode === 'bars'
              ? 'Stacked comparison of net out-of-pocket premium vs. tax & subsidy savings'
              : 'How household MAGI impacts Net Annual Premium Cost across income levels'}
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setChartMode('bars')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              chartMode === 'bars'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
            <span>Bar Comparison</span>
          </button>
          <button
            type="button"
            onClick={() => setChartMode('curve')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              chartMode === 'curve'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
            <span>MAGI Cliff Curve</span>
          </button>
        </div>
      </div>

      <div className="h-64 w-full">
        {chartMode === 'bars' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{
                top: 12,
                right: 24,
                left: 12,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(value) => `$${Number(value ?? 0).toLocaleString()}`}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="netCost" name="Net Premium Cost" stackId="a" fill="#3b82f6">
                {barData.map((entry, index) => {
                  const isWinner =
                    results.winner !== 'Equal' &&
                    ((index === 0 && results.winner === 'Scenario 1') ||
                      (index === 1 && results.winner === 'Scenario 2'));
                  return (
                    <Cell
                      key={`cell-${index}`}
                      fill={isWinner ? '#16a34a' : index === 0 ? '#3b82f6' : '#9333ea'}
                    />
                  );
                })}
              </Bar>
              <Bar dataKey="taxSavings" name="SEHI Tax Savings" stackId="a" fill="#94a3b8" />
              <Bar dataKey="subsidy" name="ACA Subsidy (PTC)" stackId="a" fill="#c084fc" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={results.magiCurve}
              margin={{
                top: 16,
                right: 24,
                left: 12,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="magi"
                type="number"
                domain={['dataMin', 'dataMax']}
                tickFormatter={(val) => `$${Math.round(val / 1000)}k`}
                tick={{ fontSize: 11 }}
              />
              <YAxis tickFormatter={(val) => `$${val.toLocaleString()}`} tick={{ fontSize: 11 }} />
              <Tooltip
                labelFormatter={(label) =>
                  `Household MAGI: $${Math.round(Number(label ?? 0)).toLocaleString()} (${(
                    (Number(label ?? 0) / results.scenario2.povertyLevel) *
                    100
                  ).toFixed(0)}% FPL)`
                }
                formatter={(value, name) => [
                  `$${Math.round(Number(value ?? 0)).toLocaleString()}`,
                  String(name ?? ''),
                ]}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {results.scenario2.subsidyScenario === 'strict_cliff' && (
                <ReferenceLine
                  x={cliffMagi}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  label={{
                    value: `400% Cliff ($${Math.round(cliffMagi / 1000)}k)`,
                    position: 'top',
                    fill: '#dc2626',
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                />
              )}
              <ReferenceLine
                x={currentMagi}
                stroke="#0f172a"
                strokeWidth={2}
                label={{
                  value: `Your MAGI ($${Math.round(currentMagi / 1000)}k)`,
                  position: 'insideTopRight',
                  fill: '#0f172a',
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
              <Line
                type="monotone"
                dataKey="scen1NetCost"
                name="Scenario 1 Net Cost (S-Corp)"
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="stepAfter"
                dataKey="scen2NetCost"
                name="Scenario 2 Net Cost (ACA)"
                stroke="#9333ea"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="text-xs text-center text-slate-500 mt-3 pt-2 border-t border-slate-100">
        {chartMode === 'bars'
          ? '*Green bar highlights the lower net premium cost strategy.'
          : `*Vertical lines mark your current MAGI ($${Math.round(currentMagi).toLocaleString()}) and the 400% FPL cliff ($${cliffMagi.toLocaleString()}).`}
      </p>
    </div>
  );
};