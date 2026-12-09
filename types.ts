// 2027 Statutory Constants
export const FPL_2027_BASE = 15960;
export const FPL_2027_PER_PERSON = 5680;

export const FPL_2027_STATES = {
  contiguous: { base: 15960, perPerson: 5680, label: '48 Contiguous States & D.C.' },
  alaska: { base: 19950, perPerson: 7100, label: 'Alaska' },
  hawaii: { base: 18360, perPerson: 6530, label: 'Hawaii' },
} as const;

export type FplStateRegion = keyof typeof FPL_2027_STATES;

export const HSA_2027_SELF_LIMIT = 4500;
export const HSA_2027_FAMILY_LIMIT = 9000;
export const HDHP_2027_SELF_OOP_MAX = 8700;
export const HDHP_2027_FAMILY_OOP_MAX = 17400;
export const HDHP_2027_SELF_MIN_DEDUCTIBLE = 1750;
export const HDHP_2027_FAMILY_MIN_DEDUCTIBLE = 3500;

export const ELECTIVE_401K_2027_LIMIT = 24500;
export const DEFINED_CONTRIBUTION_2027_LIMIT = 72000;
export const SS_WAGE_BASE_2027 = 184500;
export const CAPITAL_LOSS_LIMIT = 3000;

export type SubsidyScenarioMode = 'strict_cliff' | 'enhanced_extension';
export type SubsidyCalcMode = 'auto' | 'manual';
export type SpouseEmployerType = 'outside' | 'scorp';

export interface PayStubData {
  grossPay: number;
  preTax401k: number;
  hsaNonTaxable: number;
}

export interface PlanDetails {
  annualPremium: number;
  planDeductible: number;
  planOOPMax: number;
  planCoinsurance: number;
}

export interface FinancialInputs {
  sCorpOwner: PayStubData;
  spouse: PayStubData;
  // S-Corp Business & Retirement Inputs
  sCorpK1Profit: number; // S-Corp Schedule K-1 Box 1 ordinary business income (before owner health insurance & employer 401k)
  sCorpEmployer401k: number; // Employer profit-sharing contribution (up to 25% of W-2 gross wages)
  // Spouse Employment & ESI Status
  spouseEmployerType: SpouseEmployerType; // 'outside' vs 'scorp' (IRC § 318 attribution)
  spouseHasEsiOffer: boolean; // Eligible for affordable employer-sponsored health plan (IRC § 162(l)(2)(B) & § 36B)
  // Other Income & Adjustments
  otherIncome: number; // Interest, ordinary dividends, rental income, etc.
  taxExemptInterest: number;
  nonTaxableSocialSecurity: number;
  capitalLosses: number;
  // Tax Rates & QBI
  marginalTaxRate: number; // Federal marginal rate % (e.g., 24)
  stateTaxRate: number; // State marginal rate % (e.g., 5)
  includeQBI: boolean; // Model 20% IRC § 199A QBI deduction reduction on SEHI
  // Primary Health Plan (Scenario 1 & Default Scenario 2)
  annualPremium: number;
  planDeductible: number;
  planOOPMax: number;
  planCoinsurance: number;
  // Optional Separate ACA Plan (Scenario 2)
  useSeparateAcaPlan: boolean;
  acaPlan: PlanDetails;
  // ACA & Subsidy Settings
  fplRegion: FplStateRegion;
  householdSize: number;
  subsidyScenario: SubsidyScenarioMode;
  subsidyCalcMode: SubsidyCalcMode;
  benchmarkSilverPremium: number; // Annual SLCSP benchmark premium for Form 8962 auto-calc
  estimatedSubsidy: number; // Manual override PTC
  applySehiToAca: boolean; // Rev. Proc. 2014-41: Claim SEHI deduction on net unsubsidized ACA premium
}

export interface UsageScenarioCost {
  label: string;
  billedAmount: number;
  oopCostScen1: number;
  oopCostScen2: number;
  totalCostScen1: number;
  totalCostScen2: number;
}

export interface MagiCurvePoint {
  magi: number;
  fplPercent: number;
  scen1NetCost: number;
  scen2NetCost: number;
  subsidy: number;
  isCurrent?: boolean;
}

export interface OptimizationLevers {
  owner401kRoom: number;
  employer401kRoom: number;
  spouse401kRoom: number;
  hsaRoom: number;
  capitalLossRoom: number;
  totalAvailableRoom: number;
  canEliminateCliff: boolean;
}

export interface ValidationWarnings {
  hsaOverLimit: boolean;
  hsaExcessAmount: number;
  hsaMaxAllowed: number;
  isHdhpEligibleScen1: boolean;
  isHdhpEligibleScen2: boolean;
  sehiCappedByWages: boolean;
  spouseAttributedToScorp: boolean;
  esiDisqualifiesSehiAndPtc: boolean;
  owner401kOverLimit: boolean;
  spouse401kOverLimit: boolean;
  employer401kOverLimit: boolean;
}

export interface ScenarioResult {
  effectiveTaxRateForSehi: number;
  effectiveHsaDeduction: number;
  effectiveOwnerHsa: number;
  effectiveSpouseHsa: number;
  netK1Scenario1: number;
  netK1Scenario2: number;
  scenario1: {
    totalW2: number;
    medicareWages: number;
    netEarnedIncomeForSehi: number;
    initialAGI: number;
    deductibleSEHI: number;
    finalAGI: number;
    federalTaxSavings: number;
    stateTaxSavings: number;
    qbiTaxDrag: number;
    taxSavings: number;
    netCost: number;
  };
  scenario2: {
    annualPremium: number;
    initialAGI: number;
    magiBeforeSehi: number;
    magi: number;
    expectedContributionPct: number;
    expectedHouseholdContribution: number;
    subsidy: number;
    netPremiumAfterSubsidy: number;
    acaDeductibleSEHI: number;
    acaSehiTaxSavings: number;
    netCost: number;
    hitCliff: boolean;
    cliffGap: number;
    povertyLevel: number;
    fplPercentage: number;
    subsidyScenario: SubsidyScenarioMode;
  };
  usageScenarios: {
    low: UsageScenarioCost;
    medium: UsageScenarioCost;
    high: UsageScenarioCost;
  };
  magiCurve: MagiCurvePoint[];
  levers: OptimizationLevers;
  warnings: ValidationWarnings;
  winner: 'Scenario 1' | 'Scenario 2' | 'Equal';
  savings: number;
}

export interface AIAnalysisResult {
  analysis: string;
  sources: Array<{
    title: string;
    uri: string;
  }>;
}

export const INPUT_SCHEMA_VERSION = '1.0' as const;
export const SUPPORTED_TAX_YEAR = 2027 as const;
export const INPUT_SCHEMA_URI =
  'https://raw.githubusercontent.com/djKianoosh/s-corp-health-insurance-optimizer/main/schemas/financial-inputs.v1.schema.json' as const;

export interface InputDocumentMetadata {
  label?: string;
  notes?: string;
  exportedAt?: string;
}

export interface FinancialInputsDocument {
  $schema?: string;
  $comment?: string;
  schemaVersion: typeof INPUT_SCHEMA_VERSION;
  taxYear?: number;
  metadata?: InputDocumentMetadata;
  inputs: FinancialInputs;
}
