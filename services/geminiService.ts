import { GoogleGenAI } from '@google/genai';
import { FinancialInputs, ScenarioResult, AIAnalysisResult } from '../types';

const GEMINI_API_KEY = process.env.API_KEY || '';

export const getAIAnalysis = async (
  inputs: FinancialInputs,
  results: ScenarioResult
): Promise<AIAnalysisResult> => {
  if (!GEMINI_API_KEY) {
    return {
      analysis: 'API Key is missing. Please configure `GEMINI_API_KEY` in your `.env.local` file.',
      sources: [],
    };
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

  const prompt = `
    You are an expert CPA and tax strategist specialized in US tax law for S-Corporation owners (>2% shareholders) for Tax Year 2027.
    
    Use Google Search to verify the latest IRS guidelines regarding S-Corp 2% Shareholder health insurance (Notice 2008-1, IRC Section 162(l), Form 7206), combining the SEHI deduction with the ACA Premium Tax Credit under Rev. Proc. 2014-41 (Publication 974 / Form 8962), IRC Section 318 family attribution for spouses, IRC Section 199A QBI interactions, and 2027 HHS Federal Poverty Guidelines.

    Analyze the following comparison between two health insurance funding strategies for a >2% S-Corp shareholder under 2027 rules:

    **Detailed 2027 Financial Inputs:**
    - Household Size: ${inputs.householdSize} (${inputs.fplRegion})
    - 2027 FPL Benchmark: $${results.scenario2.povertyLevel.toLocaleString()} (400% FPL = $${(results.scenario2.povertyLevel * 4).toLocaleString()})
    - Policy Scenario Mode: ${inputs.subsidyScenario === 'strict_cliff' ? 'Strict 400% FPL Cliff (Standard 2027 Rule)' : 'Enhanced Subsidies (Policy Extension Scenario)'}
    - S-Corp Owner W-2 Gross Salary (Box 5): $${inputs.sCorpOwner.grossPay.toLocaleString()}
    - S-Corp Schedule K-1 Box 1 Business Profit: $${inputs.sCorpK1Profit.toLocaleString()}
    - S-Corp Employer 401(k) Profit Sharing: $${inputs.sCorpEmployer401k.toLocaleString()}
    - Spouse Gross Pay: $${inputs.spouse.grossPay.toLocaleString()} (${inputs.spouseEmployerType === 'scorp' ? 'Employed by S-Corp - IRC § 318 Attributed' : 'Outside Employer'})
    - Spouse Employer Health Coverage (ESI) Offer: ${inputs.spouseHasEsiOffer ? 'YES (Triggers IRC § 162(l)(2)(B) & ACA § 36B Firewall)' : 'NO'}
    - Scenario 1 Health Premium: $${inputs.annualPremium.toLocaleString()} (Deductible: $${inputs.planDeductible.toLocaleString()}, OOP Max: $${inputs.planOOPMax.toLocaleString()})
    - Scenario 2 Health Premium: $${results.scenario2.annualPremium.toLocaleString()}
    - Federal Marginal Tax Rate: ${inputs.marginalTaxRate}% | State Tax Rate: ${inputs.stateTaxRate}% | QBI 20% Adjustment Included: ${inputs.includeQBI ? 'Yes' : 'No'} (Effective SEHI Tax Rate: ${results.effectiveTaxRateForSehi.toFixed(1)}%)
    - Combined Household HSA Deduction: $${results.effectiveHsaDeduction.toLocaleString()}
    - Rev. Proc. 2014-41 Applied on ACA Path (SEHI on Net Premium): ${inputs.applySehiToAca ? 'YES' : 'NO'}

    **Calculated 2027 Results:**
    - Scenario 1 (S-Corp SEHI Deduction Path) Net Premium Cost: $${Math.round(results.scenario1.netCost).toLocaleString()}
      - Deductible SEHI (Form 7206): $${Math.round(results.scenario1.deductibleSEHI).toLocaleString()}
      - Total Income Tax Savings (Fed + State - QBI drag): $${Math.round(results.scenario1.taxSavings).toLocaleString()}
      - Final Form 1040 AGI: $${Math.round(results.scenario1.finalAGI).toLocaleString()}
    
    - Scenario 2 (ACA Subsidies Path) Net Premium Cost: $${Math.round(results.scenario2.netCost).toLocaleString()}
      - Final ACA MAGI (Form 8962): $${Math.round(results.scenario2.magi).toLocaleString()} (${results.scenario2.fplPercentage.toFixed(1)}% of FPL)
      - ACA Premium Tax Credit (PTC): $${Math.round(results.scenario2.subsidy).toLocaleString()}
      - Additional SEHI Tax Savings on Net ACA Premium (Rev. Proc. 2014-41): $${Math.round(results.scenario2.acaSehiTaxSavings).toLocaleString()}
      - Hit 400% Cliff: ${results.scenario2.hitCliff ? `YES (Cliff Gap: $${results.scenario2.cliffGap.toLocaleString()} over 400% FPL)` : 'NO'}

    **Total Liability Scenarios (Premium + Est. Medical OOP):**
    - High Usage (Catastrophic): Scen 1 Total = $${Math.round(results.usageScenarios.high.totalCostScen1).toLocaleString()} vs Scen 2 Total = $${Math.round(results.usageScenarios.high.totalCostScen2).toLocaleString()}
    
    **Winner:** ${results.winner} saves approximately $${Math.round(results.savings).toLocaleString()} per year on net premiums.

    **Task:**
    Provide a concise strategic analysis (max 250 words):
    1. Confirm the winning strategy based on Net Premium Cost and Total Cost of Ownership under 2027 rules.
    2. Discuss how Notice 2008-1, Form 7206, and Rev. Proc. 2014-41 (combining PTC with SEHI on net premiums) apply to this household.
    3. Discuss the impact of pre-tax levers (Employee 401(k), S-Corp 25% Employer 401(k) profit sharing, and HSA) on ACA MAGI and Section 199A QBI.
    ${results.scenario2.hitCliff ? `4. **CRITICAL**: The household exceeded the 400% FPL cliff by $${results.scenario2.cliffGap.toLocaleString()}. Specify exact pre-tax contribution adjustments (from the $${results.levers.totalAvailableRoom.toLocaleString()} in remaining statutory room) to drop MAGI below 400% FPL.` : '4. Advise on maintaining a safe MAGI buffer below the 400% FPL cliff.'}
    5. Cite relevant IRS forms and authorities (Notice 2008-1, Form 7206, Form 8962, Rev. Proc. 2014-41, Form 8889).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const analysis = response.text || 'Unable to generate analysis.';

    const sources: Array<{ title: string; uri: string }> = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;

    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web) {
          sources.push({
            title: chunk.web.title || 'Source',
            uri: chunk.web.uri,
          });
        }
      });
    }

    return { analysis, sources };
  } catch (error) {
    console.error('Gemini API Error:', error);
    return {
      analysis:
        'An error occurred while contacting the Gemini AI Financial Advisor. Please verify your `GEMINI_API_KEY` and try again.',
      sources: [],
    };
  }
};
