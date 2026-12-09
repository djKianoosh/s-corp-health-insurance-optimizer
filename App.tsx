import React, { useState, useMemo } from 'react';
import {
  Calculator,
  ArrowRight,
  DollarSign,
  TrendingDown,
  Info,
  AlertTriangle,
  Shield,
  HelpCircle,
  Sliders,
  Layers,
  Zap,
  Scale,
  Upload,
  Download,
  FileCode2,
  FileJson,
  X,
} from 'lucide-react';
import {
  FinancialInputs,
  InputDocumentMetadata,
  ScenarioResult,
  PayStubData,
  UsageScenarioCost,
  FPL_2027_STATES,
  FplStateRegion,
  HSA_2027_SELF_LIMIT,
  HSA_2027_FAMILY_LIMIT,
  HDHP_2027_SELF_OOP_MAX,
  HDHP_2027_FAMILY_OOP_MAX,
  HDHP_2027_SELF_MIN_DEDUCTIBLE,
  HDHP_2027_FAMILY_MIN_DEDUCTIBLE,
  ELECTIVE_401K_2027_LIMIT,
  DEFINED_CONTRIBUTION_2027_LIMIT,
  CAPITAL_LOSS_LIMIT,
  MagiCurvePoint,
} from './types';
import { InputGroup } from './components/InputGroup';
import { PayStubInput } from './components/PayStubInput';
import { ComparisonChart } from './components/ComparisonChart';
import { AIAdvisor } from './components/AIAdvisor';
import { UsageScenarioTable } from './components/UsageScenarioTable';
import { AboutPanel } from './components/AboutPanel';
import { InputJsonModal, JsonModalTab } from './components/InputJsonModal';
import { DEFAULT_FINANCIAL_INPUTS, ValidationIssue } from './services/inputSchema';

/**
 * Form 8962 Applicable Percentage Calculator
 * Computes the expected household contribution as a % of MAGI based on FPL%
 */
function getApplicablePercentage(
  fplPercent: number,
  mode: 'strict_cliff' | 'enhanced_extension'
): number {
  if (fplPercent <= 0) return 0;

  if (mode === 'enhanced_extension') {
    // IRA Enhanced Schedule (0% to 8.5% cap, no 400% cliff)
    if (fplPercent <= 150) return 0;
    if (fplPercent <= 200) return ((fplPercent - 150) / 50) * 2.0;
    if (fplPercent <= 250) return 2.0 + ((fplPercent - 200) / 50) * 2.0;
    if (fplPercent <= 300) return 4.0 + ((fplPercent - 250) / 50) * 2.0;
    if (fplPercent <= 400) return 6.0 + ((fplPercent - 300) / 100) * 2.5;
    return 8.5;
  }

  // Standard Statutory Schedule (Strict 400% FPL Cliff)
  if (fplPercent < 133) return 2.1;
  if (fplPercent <= 150) return 3.14 + ((fplPercent - 133) / 17) * (4.19 - 3.14);
  if (fplPercent <= 200) return 4.19 + ((fplPercent - 150) / 50) * (6.6 - 4.19);
  if (fplPercent <= 250) return 6.6 + ((fplPercent - 200) / 50) * (8.44 - 6.6);
  if (fplPercent <= 300) return 8.44 + ((fplPercent - 250) / 50) * (9.96 - 8.44);
  if (fplPercent <= 400) return 9.96;
  return 100; // Disqualified above 400% FPL
}

const App: React.FC = () => {
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [jsonModalState, setJsonModalState] = useState<{ open: boolean; tab: JsonModalTab }>({
    open: false,
    tab: 'import',
  });
  const [loadedProfile, setLoadedProfile] = useState<{
    metadata?: InputDocumentMetadata;
    warnings: ValidationIssue[];
    defaultedFields: string[];
  } | null>(null);
  const [inputs, setInputs] = useState<FinancialInputs>(DEFAULT_FINANCIAL_INPUTS);

  const handleInputChange = <K extends keyof FinancialInputs>(field: K, value: FinancialInputs[K]) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handlePayStubChange = (role: 'sCorpOwner' | 'spouse', data: PayStubData) => {
    setInputs((prev) => ({ ...prev, [role]: data }));
  };

  const applyPlanPreset = (type: 'individual' | 'family') => {
    if (type === 'individual') {
      setInputs((prev) => ({
        ...prev,
        householdSize: 1,
        planDeductible: HDHP_2027_SELF_MIN_DEDUCTIBLE,
        planOOPMax: HDHP_2027_SELF_OOP_MAX,
        annualPremium: 8200,
        benchmarkSilverPremium: 9400,
      }));
    } else {
      setInputs((prev) => ({
        ...prev,
        householdSize: Math.max(2, prev.householdSize),
        planDeductible: HDHP_2027_FAMILY_MIN_DEDUCTIBLE,
        planOOPMax: HDHP_2027_FAMILY_OOP_MAX,
        annualPremium: 16500,
        benchmarkSilverPremium: 18200,
      }));
    }
  };

  const results: ScenarioResult = useMemo(() => {
    const {
      sCorpOwner,
      spouse,
      sCorpK1Profit,
      sCorpEmployer401k,
      spouseEmployerType,
      spouseHasEsiOffer,
      annualPremium,
      otherIncome,
      taxExemptInterest,
      nonTaxableSocialSecurity,
      capitalLosses,
      marginalTaxRate,
      stateTaxRate,
      includeQBI,
      estimatedSubsidy,
      benchmarkSilverPremium,
      subsidyCalcMode,
      fplRegion,
      householdSize,
      planDeductible,
      planOOPMax,
      planCoinsurance,
      useSeparateAcaPlan,
      acaPlan,
      subsidyScenario,
      applySehiToAca,
    } = inputs;

    // 1. Statutory Retirement & HSA Caps
    const effectiveOwner401k = Math.min(
      sCorpOwner.grossPay,
      sCorpOwner.preTax401k,
      ELECTIVE_401K_2027_LIMIT
    );
    const effectiveSpouse401k = Math.min(
      spouse.grossPay,
      spouse.preTax401k,
      ELECTIVE_401K_2027_LIMIT
    );

    const maxEmployer401k = Math.min(
      Math.floor(sCorpOwner.grossPay * 0.25),
      Math.max(0, DEFINED_CONTRIBUTION_2027_LIMIT - effectiveOwner401k)
    );
    const effectiveEmployer401k = Math.min(sCorpEmployer401k, maxEmployer401k);

    // HDHP & HSA Statutory Checks (IRC § 223)
    const isFamilyCoverage = householdSize > 1;
    const minHdhpDeductible = isFamilyCoverage
      ? HDHP_2027_FAMILY_MIN_DEDUCTIBLE
      : HDHP_2027_SELF_MIN_DEDUCTIBLE;
    const maxHdhpOop = isFamilyCoverage ? HDHP_2027_FAMILY_OOP_MAX : HDHP_2027_SELF_OOP_MAX;
    const hsaMaxAllowed = isFamilyCoverage ? HSA_2027_FAMILY_LIMIT : HSA_2027_SELF_LIMIT;

    const scen2Plan = useSeparateAcaPlan
      ? acaPlan
      : { annualPremium, planDeductible, planOOPMax, planCoinsurance };

    const isHdhpEligibleScen1 =
      planDeductible >= minHdhpDeductible && planOOPMax <= maxHdhpOop;
    const isHdhpEligibleScen2 =
      scen2Plan.planDeductible >= minHdhpDeductible && scen2Plan.planOOPMax <= maxHdhpOop;

    const requestedHsaTotal = sCorpOwner.hsaNonTaxable + spouse.hsaNonTaxable;
    const hsaOverLimit = requestedHsaTotal > hsaMaxAllowed;
    const hsaExcessAmount = Math.max(0, requestedHsaTotal - hsaMaxAllowed);

    const effectiveOwnerHsa = Math.min(sCorpOwner.hsaNonTaxable, hsaMaxAllowed);
    const effectiveSpouseHsa = Math.min(
      spouse.hsaNonTaxable,
      Math.max(0, hsaMaxAllowed - effectiveOwnerHsa)
    );
    const effectiveHsaDeduction = effectiveOwnerHsa + effectiveSpouseHsa;

    // 2. W-2 Box 1 Wages & Above-the-Line HSA Split
    // S-Corp Owner (>2% shareholder): Cannot deduct HSA via Sec 125 payroll; deducted above-the-line on Form 8889.
    const sCorpBox1Wages = Math.max(0, sCorpOwner.grossPay - effectiveOwner401k);

    // Spouse: If employed by outside employer, HSA is deducted pre-tax via Sec 125 payroll.
    // If employed by S-Corp, IRC § 318 attributes >2% ownership, so HSA is deducted on Form 8889 instead.
    const spouseIsSec125 = spouseEmployerType === 'outside';
    const spouseBox1Wages = Math.max(
      0,
      spouse.grossPay - effectiveSpouse401k - (spouseIsSec125 ? effectiveSpouseHsa : 0)
    );
    const form8889HsaDeduction =
      effectiveOwnerHsa + (spouseIsSec125 ? 0 : effectiveSpouseHsa);

    const capitalLossDeduction = Math.min(capitalLosses, CAPITAL_LOSS_LIMIT);

    // 3. Effective Marginal Tax Rate for SEHI (Federal + State - optional 20% IRC § 199A QBI drag)
    const effectiveTaxRateForSehi =
      marginalTaxRate * (includeQBI ? 0.8 : 1.0) + stateTaxRate;

    // 4. Scenario 1: S-Corp SEHI Deduction Path (Notice 2008-1 & Form 7206)
    // S-Corp pays `annualPremium`:
    // - Added to Owner W-2 Box 1 (+annualPremium)
    // - Deducted by S-Corp on Form 1120-S, reducing Schedule K-1 Box 1 business profit (-annualPremium)
    const sCorpW2Scenario1 = sCorpBox1Wages + annualPremium;
    const netK1Scenario1 = sCorpK1Profit - effectiveEmployer401k - annualPremium;

    const initialAGIScenario1 =
      sCorpW2Scenario1 +
      netK1Scenario1 +
      spouseBox1Wages +
      otherIncome -
      form8889HsaDeduction -
      capitalLossDeduction;

    // Statutory SEHI Limit (IRC § 162(l)(5) & Form 7206):
    // Limited to S-Corp Medicare wages (W-2 Box 5 = grossPay) minus S-Corp employer retirement contributions.
    // Disqualified if eligible for spouse's employer-sponsored plan (IRC § 162(l)(2)(B)).
    const medicareWages = sCorpOwner.grossPay;
    const netEarnedIncomeForSehi = Math.max(0, medicareWages - effectiveEmployer401k);
    const deductibleSEHI = spouseHasEsiOffer
      ? 0
      : Math.min(annualPremium, netEarnedIncomeForSehi);

    const finalAGIScenario1 = initialAGIScenario1 - deductibleSEHI;

    const federalTaxSavings = deductibleSEHI * (marginalTaxRate / 100);
    const stateTaxSavings = deductibleSEHI * (stateTaxRate / 100);
    const qbiTaxDrag = includeQBI ? deductibleSEHI * 0.2 * (marginalTaxRate / 100) : 0;
    const taxSavings = deductibleSEHI * (effectiveTaxRateForSehi / 100);
    const netCostScen1 = annualPremium - taxSavings;

    // 5. Scenario 2: ACA Marketplace Subsidies Path (Form 8962 + optional Rev. Proc. 2014-41)
    const netK1Scenario2 = sCorpK1Profit - effectiveEmployer401k;
    const initialAGIScenario2 =
      sCorpBox1Wages +
      netK1Scenario2 +
      spouseBox1Wages +
      otherIncome -
      form8889HsaDeduction -
      capitalLossDeduction;

    const magiBeforeSehi = Math.max(
      0,
      initialAGIScenario2 + taxExemptInterest + nonTaxableSocialSecurity
    );

    const fplConfig = FPL_2027_STATES[fplRegion];
    const povertyLevel =
      fplConfig.base + fplConfig.perPerson * Math.max(0, householdSize - 1);

    // Helper to compute PTC for any candidate MAGI
    const computePtcForMagi = (candidateMagi: number) => {
      const fplPct = povertyLevel > 0 ? (candidateMagi / povertyLevel) * 100 : 0;
      const isOver400 = fplPct > 400;
      const cliffHit = subsidyScenario === 'strict_cliff' && isOver400;

      if (spouseHasEsiOffer || cliffHit) {
        return {
          fplPct,
          cliffHit,
          expectedPct: cliffHit ? 100 : 0,
          expectedContrib: candidateMagi,
          ptc: 0,
        };
      }

      const expectedPct = getApplicablePercentage(fplPct, subsidyScenario);
      const expectedContrib = candidateMagi * (expectedPct / 100);

      let ptc = 0;
      if (subsidyCalcMode === 'auto') {
        ptc = Math.max(
          0,
          Math.min(scen2Plan.annualPremium, benchmarkSilverPremium - expectedContrib)
        );
      } else {
        // Manual mode: respect 8.5% cap in extended mode if above 400% FPL
        if (subsidyScenario === 'enhanced_extension' && isOver400) {
          const maxExtendedPtc = Math.max(0, benchmarkSilverPremium - expectedContrib);
          ptc = Math.min(scen2Plan.annualPremium, estimatedSubsidy, maxExtendedPtc);
        } else {
          ptc = Math.min(scen2Plan.annualPremium, estimatedSubsidy);
        }
      }

      return {
        fplPct,
        cliffHit: false,
        expectedPct,
        expectedContrib,
        ptc,
      };
    };

    // Solve Scenario 2 (including Rev. Proc. 2014-41 iterative circular solver if applySehiToAca is enabled)
    let finalMAGI = magiBeforeSehi;
    let acaDeductibleSEHI = 0;
    let ptcEval = computePtcForMagi(finalMAGI);
    const targetMagi = 4.0 * povertyLevel;
    let cliffGap = 0;

    if (applySehiToAca && !spouseHasEsiOffer && netEarnedIncomeForSehi > 0) {
      // Fixed-point iteration per Rev. Proc. 2014-41 Section 4
      let converged = false;
      let minOscillatingOverCliffMagi = Infinity;

      for (let i = 0; i < 20; i++) {
        const prevMagi = finalMAGI;
        const prevPtc = ptcEval.ptc;
        const netPrem = Math.max(0, scen2Plan.annualPremium - prevPtc);
        acaDeductibleSEHI = Math.min(netPrem, netEarnedIncomeForSehi);
        finalMAGI = Math.max(0, magiBeforeSehi - acaDeductibleSEHI);
        ptcEval = computePtcForMagi(finalMAGI);

        if (ptcEval.cliffHit && finalMAGI > targetMagi) {
          minOscillatingOverCliffMagi = Math.min(minOscillatingOverCliffMagi, finalMAGI);
        }

        if (Math.abs(finalMAGI - prevMagi) < 0.5 && Math.abs(ptcEval.ptc - prevPtc) < 0.5) {
          converged = true;
          break;
        }
      }

      if (!converged) {
        // Oscillated across the 400% FPL cliff: no simultaneous PTC + SEHI fixed point exists.
        // Fall back to $0 PTC with full eligible SEHI deduction so AGI/MAGI reconcile accurately.
        acaDeductibleSEHI = Math.min(scen2Plan.annualPremium, netEarnedIncomeForSehi);
        finalMAGI = Math.max(0, magiBeforeSehi - acaDeductibleSEHI);
        ptcEval = {
          fplPct: povertyLevel > 0 ? (finalMAGI / povertyLevel) * 100 : 0,
          cliffHit: true,
          expectedPct: 100,
          expectedContrib: finalMAGI,
          ptc: 0,
        };
        if (Number.isFinite(minOscillatingOverCliffMagi) && minOscillatingOverCliffMagi > targetMagi) {
          cliffGap = Math.ceil(minOscillatingOverCliffMagi - targetMagi);
        }
      }
    }

    const subsidy = ptcEval.ptc;
    const hitCliff = ptcEval.cliffHit;
    const fplPercentage = ptcEval.fplPct;
    if (hitCliff && cliffGap === 0 && finalMAGI > targetMagi) {
      cliffGap = Math.ceil(finalMAGI - targetMagi);
    }

    const netPremiumAfterSubsidy = Math.max(0, scen2Plan.annualPremium - subsidy);
    if (!applySehiToAca || spouseHasEsiOffer || netEarnedIncomeForSehi <= 0) {
      acaDeductibleSEHI = 0;
    }

    const acaSehiTaxSavings = acaDeductibleSEHI * (effectiveTaxRateForSehi / 100);
    const netCostScen2 = Math.max(0, netPremiumAfterSubsidy - acaSehiTaxSavings);

    // 6. Winner & Savings
    const diff = netCostScen1 - netCostScen2;
    let winner: 'Scenario 1' | 'Scenario 2' | 'Equal' = 'Equal';
    if (Math.abs(diff) >= 1) {
      winner = diff > 0 ? 'Scenario 2' : 'Scenario 1';
    }

    // 7. Medical Usage Scenarios (Total Cost of Ownership)
    const calculateOOP = (
      billedAmount: number,
      deductible: number,
      oopMax: number,
      coinsurance: number
    ) => {
      if (billedAmount <= deductible) return billedAmount;
      const remaining = billedAmount - deductible;
      const coinsuranceAmt = remaining * (coinsurance / 100);
      return Math.min(oopMax, deductible + coinsuranceAmt);
    };

    const createUsageScenario = (label: string, billed: number): UsageScenarioCost => {
      const oopCostScen1 = calculateOOP(
        billed,
        planDeductible,
        planOOPMax,
        planCoinsurance
      );
      const oopCostScen2 = calculateOOP(
        billed,
        scen2Plan.planDeductible,
        scen2Plan.planOOPMax,
        scen2Plan.planCoinsurance
      );
      return {
        label,
        billedAmount: billed,
        oopCostScen1,
        oopCostScen2,
        totalCostScen1: netCostScen1 + oopCostScen1,
        totalCostScen2: netCostScen2 + oopCostScen2,
      };
    };

    const low = createUsageScenario('Low', 1000);
    const medium = createUsageScenario('Medium', 10000);
    const high = createUsageScenario('High', 75000);

    // 8. MAGI Sensitivity Curve Data (covers user MAGI and 150% to 520% FPL)
    const magiPointMap = new Map<number, MagiCurvePoint>();
    const minCurveMagi = Math.min(
      Math.round(povertyLevel * 1.5),
      Math.max(0, Math.round(finalMAGI * 0.85))
    );
    const maxCurveMagi = Math.max(
      Math.round(povertyLevel * 5.2),
      Math.round(finalMAGI * 1.15)
    );
    const step = Math.max(1000, Math.round((maxCurveMagi - minCurveMagi) / 36));

    const addCurvePoint = (m: number, isCurrent = false) => {
      const roundedM = Math.round(m);
      const evalPoint = computePtcForMagi(roundedM);
      const netPremAfterSub = Math.max(0, scen2Plan.annualPremium - evalPoint.ptc);
      const pointSehi =
        applySehiToAca && !spouseHasEsiOffer
          ? Math.min(netPremAfterSub, netEarnedIncomeForSehi)
          : 0;
      const pointSehiTaxSavings = pointSehi * (effectiveTaxRateForSehi / 100);
      magiPointMap.set(roundedM, {
        magi: roundedM,
        fplPercent: evalPoint.fplPct,
        scen1NetCost: netCostScen1,
        scen2NetCost: Math.max(0, netPremAfterSub - pointSehiTaxSavings),
        subsidy: evalPoint.ptc,
        isCurrent,
      });
    };

    for (let m = minCurveMagi; m <= maxCurveMagi; m += step) {
      addCurvePoint(m);
    }

    // Add exact points around 400% cliff so step drop is crisp
    const cliffThreshold = Math.floor(povertyLevel * 4);
    [cliffThreshold - 50, cliffThreshold + 50, finalMAGI].forEach((specialMagi) => {
      if (specialMagi >= minCurveMagi && specialMagi <= maxCurveMagi) {
        addCurvePoint(specialMagi, specialMagi === finalMAGI);
      }
    });
    const magiCurve: MagiCurvePoint[] = Array.from(magiPointMap.values()).sort(
      (a, b) => a.magi - b.magi
    );

    // 9. Available Pre-Tax Levers to Reduce MAGI (respecting IRC § 415(c) $72k combined limit & HDHP eligibility)
    const owner401kRoom = Math.max(
      0,
      Math.min(sCorpOwner.grossPay, ELECTIVE_401K_2027_LIMIT) - effectiveOwner401k
    );
    const maxEmployerAfterFullEmployee401k = Math.min(
      Math.floor(sCorpOwner.grossPay * 0.25),
      Math.max(0, DEFINED_CONTRIBUTION_2027_LIMIT - (effectiveOwner401k + owner401kRoom))
    );
    const employer401kRoom = Math.max(0, maxEmployerAfterFullEmployee401k - effectiveEmployer401k);
    const spouse401kRoom =
      spouse.grossPay > 0
        ? Math.max(
            0,
            Math.min(spouse.grossPay, ELECTIVE_401K_2027_LIMIT) - effectiveSpouse401k
          )
        : 0;
    const hsaRoom = isHdhpEligibleScen2
      ? Math.max(0, hsaMaxAllowed - effectiveHsaDeduction)
      : 0;
    const capitalLossRoom = Math.max(0, CAPITAL_LOSS_LIMIT - capitalLossDeduction);
    const totalAvailableRoom =
      owner401kRoom + employer401kRoom + spouse401kRoom + hsaRoom + capitalLossRoom;

    return {
      effectiveTaxRateForSehi,
      effectiveHsaDeduction,
      effectiveOwnerHsa,
      effectiveSpouseHsa,
      netK1Scenario1,
      netK1Scenario2,
      scenario1: {
        totalW2: sCorpW2Scenario1,
        medicareWages,
        netEarnedIncomeForSehi,
        initialAGI: initialAGIScenario1,
        deductibleSEHI,
        finalAGI: finalAGIScenario1,
        federalTaxSavings,
        stateTaxSavings,
        qbiTaxDrag,
        taxSavings,
        netCost: netCostScen1,
      },
      scenario2: {
        annualPremium: scen2Plan.annualPremium,
        initialAGI: initialAGIScenario2 - acaDeductibleSEHI,
        magiBeforeSehi,
        magi: finalMAGI,
        expectedContributionPct: ptcEval.expectedPct,
        expectedHouseholdContribution: ptcEval.expectedContrib,
        subsidy,
        netPremiumAfterSubsidy,
        acaDeductibleSEHI,
        acaSehiTaxSavings,
        netCost: netCostScen2,
        hitCliff,
        cliffGap,
        povertyLevel,
        fplPercentage,
        subsidyScenario,
      },
      usageScenarios: { low, medium, high },
      magiCurve,
      levers: {
        owner401kRoom,
        employer401kRoom,
        spouse401kRoom,
        hsaRoom,
        capitalLossRoom,
        totalAvailableRoom,
        canEliminateCliff: cliffGap > 0 && totalAvailableRoom >= cliffGap,
      },
      warnings: {
        hsaOverLimit,
        hsaExcessAmount,
        hsaMaxAllowed,
        isHdhpEligibleScen1,
        isHdhpEligibleScen2,
        sehiCappedByWages: netEarnedIncomeForSehi < annualPremium,
        spouseAttributedToScorp: spouseEmployerType === 'scorp',
        esiDisqualifiesSehiAndPtc: spouseHasEsiOffer,
        owner401kOverLimit:
          sCorpOwner.preTax401k > ELECTIVE_401K_2027_LIMIT ||
          sCorpOwner.preTax401k > sCorpOwner.grossPay,
        spouse401kOverLimit:
          spouse.preTax401k > ELECTIVE_401K_2027_LIMIT ||
          spouse.preTax401k > spouse.grossPay,
        employer401kOverLimit: sCorpEmployer401k > maxEmployer401k,
      },
      winner,
      savings: Math.abs(diff),
    };
  }, [inputs]);

  /**
   * One-Click MAGI Cliff Optimizer:
   * Automatically allocates the exact required `cliffGap` (+$100 safety buffer)
   * across HSA room -> Owner 401(k) -> Employer 401(k) Profit Sharing -> Spouse 401(k) -> Capital Losses.
   */
  const handleAutoOptimizeMagi = () => {
    let remainingToCut = results.scenario2.cliffGap + 100;
    if (remainingToCut <= 100) return;

    const { levers } = results;
    const addOwnerHsa = Math.min(remainingToCut, levers.hsaRoom);
    remainingToCut -= addOwnerHsa;

    const addOwner401k = Math.min(remainingToCut, levers.owner401kRoom);
    remainingToCut -= addOwner401k;

    const effectiveOwner401kAfter = Math.min(
      inputs.sCorpOwner.grossPay,
      inputs.sCorpOwner.preTax401k + addOwner401k,
      ELECTIVE_401K_2027_LIMIT
    );
    const maxEmployerAfter = Math.min(
      Math.floor(inputs.sCorpOwner.grossPay * 0.25),
      Math.max(0, DEFINED_CONTRIBUTION_2027_LIMIT - effectiveOwner401kAfter)
    );
    const safeEmployer401kRoom = Math.max(0, maxEmployerAfter - inputs.sCorpEmployer401k);
    const addEmployer401k = Math.min(remainingToCut, safeEmployer401kRoom);
    remainingToCut -= addEmployer401k;

    const addSpouse401k = Math.min(remainingToCut, levers.spouse401kRoom);
    remainingToCut -= addSpouse401k;

    const addCapLoss = Math.min(remainingToCut, levers.capitalLossRoom);

    setInputs((prev) => ({
      ...prev,
      sCorpOwner: {
        ...prev.sCorpOwner,
        hsaNonTaxable: prev.sCorpOwner.hsaNonTaxable + addOwnerHsa,
        preTax401k: prev.sCorpOwner.preTax401k + addOwner401k,
      },
      sCorpEmployer401k: prev.sCorpEmployer401k + addEmployer401k,
      spouse: {
        ...prev.spouse,
        preTax401k: prev.spouse.preTax401k + addSpouse401k,
      },
      capitalLosses: prev.capitalLosses + addCapLoss,
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-8 text-center relative">
          <button
            onClick={() => setIsAboutOpen(true)}
            className="absolute right-0 top-0 p-2 text-slate-400 hover:text-blue-600 hover:bg-white rounded-full transition-all border border-transparent hover:border-slate-200"
            title="About 2027 tax rules & methodology"
          >
            <HelpCircle className="w-6 h-6" />
          </button>

          <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-full shadow-lg mb-3">
            <Calculator className="w-8 h-8 text-white" />
          </div>

          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="text-xs font-semibold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full">
              2027 Open Enrollment
            </span>
            <span className="text-xs text-slate-500">
              Notice 2008-1 • Form 7206 • Form 8962 • Rev. Proc. 2014-41
            </span>
          </div>

          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            S-Corp Health Insurance Optimizer
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-2xl mx-auto">
            Compare the <span className="font-semibold text-blue-600">SEHI Deduction</span> vs.{' '}
            <span className="font-semibold text-purple-600">ACA Subsidy Optimization</span> under
            2027 statutory rules, including K-1 pass-through profit, QBI, and 400% FPL cliff modeling.
          </p>
        </header>

        <AboutPanel isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
        <InputJsonModal
          isOpen={jsonModalState.open}
          initialTab={jsonModalState.tab}
          currentInputs={inputs}
          currentMetadata={loadedProfile?.metadata}
          onImport={(imported) => {
            setInputs(imported.inputs);
            setLoadedProfile({
              metadata: imported.metadata,
              warnings: imported.warnings,
              defaultedFields: imported.defaultedFields,
            });
          }}
          onClose={() => setJsonModalState((prev) => ({ ...prev, open: false }))}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: User Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
                  <h2 className="text-xl font-semibold text-slate-800">Financial &amp; Tax Inputs</h2>
                </div>
                <span className="text-xs font-medium text-slate-500">2027 Standards</span>
              </div>

              {/* JSON Profile Toolbar */}
              <div className="mb-5 p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileJson className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {loadedProfile?.metadata?.label
                      ? `Loaded: ${loadedProfile.metadata.label}`
                      : 'JSON Profile'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    id="btn-open-import-json"
                    type="button"
                    onClick={() => setJsonModalState({ open: true, tab: 'import' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-xs"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Import</span>
                  </button>
                  <button
                    id="btn-open-export-json"
                    type="button"
                    onClick={() => setJsonModalState({ open: true, tab: 'export' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>Export</span>
                  </button>
                  <button
                    id="btn-open-schema-json"
                    type="button"
                    onClick={() => setJsonModalState({ open: true, tab: 'schema' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
                  >
                    <FileCode2 className="w-3 h-3" />
                    <span>Schema</span>
                  </button>
                </div>
              </div>

              {/* Dismissible Loaded Profile Notice / Warnings Strip */}
              {loadedProfile &&
                (loadedProfile.metadata?.notes || loadedProfile.warnings.length > 0) && (
                  <div
                    className={`mb-5 p-3 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                      loadedProfile.warnings.length > 0
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-blue-50/70 border-blue-200 text-blue-900'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      {loadedProfile.metadata?.notes && (
                        <p className="leading-snug">
                          <span className="font-semibold">Notes:</span>{' '}
                          {loadedProfile.metadata.notes}
                        </p>
                      )}
                      {loadedProfile.warnings.length > 0 && (
                        <ul className="space-y-0.5 text-[11px] list-disc pl-4">
                          {loadedProfile.warnings.map((w, idx) => (
                            <li key={`${w.path}-${idx}`}>
                              <span className="font-mono font-semibold">{w.path}:</span>{' '}
                              {w.message}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setLoadedProfile(null)}
                      aria-label="Dismiss profile notice"
                      className="p-0.5 rounded hover:bg-black/5 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

              <div className="space-y-5">
                <PayStubInput
                  title="S-Corp Owner Pay & K-1 (2027)"
                  data={inputs.sCorpOwner}
                  onChange={(d) => handlePayStubChange('sCorpOwner', d)}
                  colorClass="text-blue-600"
                  isOwner={true}
                  sCorpK1Profit={inputs.sCorpK1Profit}
                  onK1ProfitChange={(v) => handleInputChange('sCorpK1Profit', v)}
                  sCorpEmployer401k={inputs.sCorpEmployer401k}
                  onEmployer401kChange={(v) => handleInputChange('sCorpEmployer401k', v)}
                  hsaMaxAllowed={results.warnings.hsaMaxAllowed}
                />

                <PayStubInput
                  title="Spouse Pay & Employment (2027)"
                  data={inputs.spouse}
                  onChange={(d) => handlePayStubChange('spouse', d)}
                  colorClass="text-slate-600"
                  spouseEmployerType={inputs.spouseEmployerType}
                  onSpouseEmployerTypeChange={(t) => handleInputChange('spouseEmployerType', t)}
                  spouseHasEsiOffer={inputs.spouseHasEsiOffer}
                  onSpouseEsiOfferChange={(v) => handleInputChange('spouseHasEsiOffer', v)}
                  hsaMaxAllowed={results.warnings.hsaMaxAllowed}
                />

                {/* Household HSA Excess Warning */}
                {results.warnings.hsaOverLimit && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">IRC § 223(b)(5) Combined HSA Limit Exceeded:</span>{' '}
                      Spouses share a single ${results.warnings.hsaMaxAllowed.toLocaleString()} limit.
                      Your combined entry (${(inputs.sCorpOwner.hsaNonTaxable + inputs.spouse.hsaNonTaxable).toLocaleString()})
                      exceeds the statutory cap by ${results.warnings.hsaExcessAmount.toLocaleString()} and has been capped at
                      ${results.warnings.hsaMaxAllowed.toLocaleString()} in AGI/MAGI calculations.
                    </div>
                  </div>
                )}
              </div>

              <div className="my-6 border-t border-slate-100"></div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                <InputGroup
                  label="Other Taxable Income"
                  tooltip="Taxable interest, ordinary dividends, rental income, etc. (Note: S-Corp non-wage cash distributions are generally tax-free up to basis; enter S-Corp Schedule K-1 Box 1 net profit above)."
                  value={inputs.otherIncome}
                  onChange={(v) => handleInputChange('otherIncome', v)}
                />

                <InputGroup
                  label="Capital Losses Harvested"
                  tooltip="Tax-loss harvesting: Up to $3,000 net capital loss offsets ordinary income (IRC § 1211(b)), reducing both AGI and ACA MAGI dollar-for-dollar."
                  value={inputs.capitalLosses}
                  onChange={(v) => handleInputChange('capitalLosses', v)}
                />

                <InputGroup
                  label="Tax-Exempt Interest"
                  tooltip="Municipal bond interest. Excluded from regular AGI, but added back to MAGI for ACA subsidies on Form 8962."
                  value={inputs.taxExemptInterest}
                  onChange={(v) => handleInputChange('taxExemptInterest', v)}
                />

                <InputGroup
                  label="Non-Taxable Soc. Sec."
                  tooltip="Non-taxable portion of Social Security benefits. Statutory add-back to MAGI under IRC § 36B."
                  value={inputs.nonTaxableSocialSecurity}
                  onChange={(v) => handleInputChange('nonTaxableSocialSecurity', v)}
                />
              </div>

              <div className="my-4 pt-4 border-t border-slate-100">
                <div className="grid grid-cols-2 gap-4">
                  <InputGroup
                    label="Federal Marginal Rate"
                    prefix=""
                    suffix="%"
                    step={1}
                    tooltip="Your 2027 federal marginal income tax bracket (e.g., 22%, 24%, 32%, 35%)."
                    value={inputs.marginalTaxRate}
                    onChange={(v) => handleInputChange('marginalTaxRate', v)}
                  />
                  <InputGroup
                    label="State Marginal Rate"
                    prefix=""
                    suffix="%"
                    step={0.5}
                    tooltip="Your state marginal income tax rate (most states conform to federal AGI and allow the above-the-line SEHI deduction)."
                    value={inputs.stateTaxRate}
                    onChange={(v) => handleInputChange('stateTaxRate', v)}
                  />
                </div>

                <label className="flex items-start gap-2.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputs.includeQBI}
                    onChange={(e) => handleInputChange('includeQBI', e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div className="text-xs text-slate-700 leading-snug">
                    <span className="font-semibold">
                      Model 20% Section 199A (QBI) Deduction Interaction
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      Under Treas. Reg. § 1.199A-3(b)(1)(vi), SEHI reduces QBI, lowering the federal tax rate benefit of SEHI by 20% (Effective SEHI Tax Rate:{' '}
                      <strong className="font-mono text-slate-700">
                        {results.effectiveTaxRateForSehi.toFixed(1)}%
                      </strong>
                      ).
                    </span>
                  </div>
                </label>
              </div>

              {/* Health Plan Details Card */}
              <div className="bg-indigo-50/60 p-4 rounded-lg border border-indigo-100 mt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-indigo-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-600" />
                    2027 Health Plan Details
                  </h3>
                </div>

                {/* 2027 Presets Buttons */}
                <div className="mb-4">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    <span>2027 Statutory HDHP Presets</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyPlanPreset('individual')}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-indigo-200 bg-white hover:bg-indigo-100/60 text-indigo-800 transition-colors text-left"
                    >
                      <div className="font-semibold">Individual HDHP</div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                        $1,750 ded · $8,700 max
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPlanPreset('family')}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-indigo-200 bg-white hover:bg-indigo-100/60 text-indigo-800 transition-colors text-left"
                    >
                      <div className="font-semibold">Family HDHP</div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                        $3,500 ded · $17,400 max
                      </div>
                    </button>
                  </div>
                </div>

                <InputGroup
                  label={
                    inputs.useSeparateAcaPlan
                      ? 'Scenario 1 Annual Premium (S-Corp Plan)'
                      : 'Annual Health Premium (Unsubsidized)'
                  }
                  tooltip="Total unsubsidized annual premium for the policy."
                  value={inputs.annualPremium}
                  onChange={(v) => handleInputChange('annualPremium', v)}
                />

                <div className="grid grid-cols-3 gap-3">
                  <InputGroup
                    label="Deductible"
                    tooltip="2027 minimum HDHP deductible is $1,750 (self-only) or $3,500 (family)."
                    value={inputs.planDeductible}
                    onChange={(v) => handleInputChange('planDeductible', v)}
                  />
                  <InputGroup
                    label="OOP Max"
                    tooltip="2027 maximum HDHP out-of-pocket is $8,700 (self-only) or $17,400 (family)."
                    value={inputs.planOOPMax}
                    onChange={(v) => handleInputChange('planOOPMax', v)}
                  />
                  <InputGroup
                    label="Coinsurance"
                    tooltip="Percentage you pay after deductible until OOP Max (e.g. 20%)."
                    value={inputs.planCoinsurance}
                    onChange={(v) => handleInputChange('planCoinsurance', v)}
                    prefix=""
                    suffix="%"
                    step={5}
                  />
                </div>

                {!results.warnings.isHdhpEligibleScen1 &&
                  results.effectiveHsaDeduction > 0 && (
                    <div className="mb-3 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        Plan deductible/OOP max does not meet 2027 statutory HDHP rules (Min deductible: $
                        {inputs.householdSize > 1 ? '3,500' : '1,750'}, Max OOP: $
                        {inputs.householdSize > 1 ? '17,400' : '8,700'}) required for HSA contributions.
                      </span>
                    </div>
                  )}

                {/* Option to compare a separate ACA Marketplace plan */}
                <label className="mt-1 pt-2 border-t border-indigo-200/60 flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputs.useSeparateAcaPlan}
                    onChange={(e) => handleInputChange('useSeparateAcaPlan', e.target.checked)}
                    className="rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-medium text-indigo-900">
                    Use different plan premium/deductible for Scenario 2 (ACA Marketplace)
                  </span>
                </label>

                {inputs.useSeparateAcaPlan && (
                  <div className="mt-3 pt-3 border-t border-indigo-200/60 space-y-2 bg-white/80 p-3 rounded-md">
                    <div className="text-xs font-semibold text-purple-900 mb-2">
                      Scenario 2 (ACA Marketplace) Plan Specs
                    </div>
                    <InputGroup
                      label="ACA Plan Unsubsidized Annual Premium"
                      value={inputs.acaPlan.annualPremium}
                      onChange={(v) =>
                        handleInputChange('acaPlan', { ...inputs.acaPlan, annualPremium: v })
                      }
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <InputGroup
                        label="Deductible"
                        value={inputs.acaPlan.planDeductible}
                        onChange={(v) =>
                          handleInputChange('acaPlan', { ...inputs.acaPlan, planDeductible: v })
                        }
                      />
                      <InputGroup
                        label="OOP Max"
                        value={inputs.acaPlan.planOOPMax}
                        onChange={(v) =>
                          handleInputChange('acaPlan', { ...inputs.acaPlan, planOOPMax: v })
                        }
                      />
                      <InputGroup
                        label="Coins %"
                        prefix=""
                        suffix="%"
                        value={inputs.acaPlan.planCoinsurance}
                        onChange={(v) =>
                          handleInputChange('acaPlan', {
                            ...inputs.acaPlan,
                            planCoinsurance: v,
                          })
                        }
                      />
                    </div>
                    {!results.warnings.isHdhpEligibleScen2 &&
                      results.effectiveHsaDeduction > 0 && (
                        <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            ACA plan deductible/OOP max does not meet 2027 statutory HDHP rules (Min deductible: $
                            {inputs.householdSize > 1 ? '3,500' : '1,750'}, Max OOP: $
                            {inputs.householdSize > 1 ? '17,400' : '8,700'}) required for HSA contributions.
                          </span>
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* ACA Optimization Card */}
              <div className="bg-purple-50/60 p-4 rounded-lg border border-purple-100 mt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-purple-900 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-purple-600" />
                    2027 ACA &amp; Rev. Proc. 2014-41 Settings
                  </h3>
                </div>

                {/* 2027 Subsidy Policy Scenario Toggle */}
                <div className="mb-4 bg-white p-3 rounded-lg border border-purple-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-purple-900 flex items-center gap-1">
                      <Sliders className="w-3 h-3 text-purple-600" />
                      2027 Subsidy Policy Rule
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                      FPL: {results.scenario2.fplPercentage.toFixed(1)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1 p-1 bg-purple-100/60 rounded-md">
                    <button
                      type="button"
                      onClick={() => handleInputChange('subsidyScenario', 'strict_cliff')}
                      className={`px-2 py-1.5 text-xs font-medium rounded transition-all ${
                        inputs.subsidyScenario === 'strict_cliff'
                          ? 'bg-white text-purple-900 shadow-sm font-semibold'
                          : 'text-purple-700 hover:text-purple-900'
                      }`}
                    >
                      Strict 400% Cliff
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('subsidyScenario', 'enhanced_extension')}
                      className={`px-2 py-1.5 text-xs font-medium rounded transition-all ${
                        inputs.subsidyScenario === 'enhanced_extension'
                          ? 'bg-white text-purple-900 shadow-sm font-semibold'
                          : 'text-purple-700 hover:text-purple-900'
                      }`}
                    >
                      Extended Subsidies
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 mt-2 leading-tight">
                    {inputs.subsidyScenario === 'strict_cliff'
                      ? 'Standard 2027 baseline: Taxpayers above 400% FPL receive $0 subsidy (Form 8962 strict cliff).'
                      : 'Legislative extension scenario: Subsidies phase out smoothly with required contribution capped at 8.5% of MAGI.'}
                  </p>
                </div>

                {/* Household Size & State Region */}
                <div className="grid grid-cols-2 gap-3 mb-2">
                  <InputGroup
                    label="Household Size"
                    tooltip="Total tax household members on Form 1040."
                    value={inputs.householdSize}
                    onChange={(v) => handleInputChange('householdSize', Math.max(1, Math.round(v)))}
                    prefix=""
                    step={1}
                  />
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      FPL Region
                    </label>
                    <select
                      value={inputs.fplRegion}
                      onChange={(e) =>
                        handleInputChange('fplRegion', e.target.value as FplStateRegion)
                      }
                      className="block w-full rounded-md border-slate-300 bg-white py-2 px-2.5 text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-purple-600 sm:text-sm"
                    >
                      <option value="contiguous">48 States &amp; D.C.</option>
                      <option value="alaska">Alaska</option>
                      <option value="hawaii">Hawaii</option>
                    </select>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 font-mono tabular-nums mb-4">
                  100% FPL: ${results.scenario2.povertyLevel.toLocaleString()} · 400% Cliff: $
                  {(results.scenario2.povertyLevel * 4).toLocaleString()}
                </div>

                {/* Auto Form 8962 vs Manual PTC Mode */}
                <div className="mb-3 bg-white p-3 rounded-lg border border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-purple-900">
                      PTC Calculation Method (Form 8962)
                    </span>
                    <div className="inline-flex rounded bg-purple-100 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => handleInputChange('subsidyCalcMode', 'auto')}
                        className={`px-2 py-0.5 rounded font-medium ${
                          inputs.subsidyCalcMode === 'auto'
                            ? 'bg-white text-purple-900 shadow-sm font-semibold'
                            : 'text-purple-700'
                        }`}
                      >
                        Dynamic (SLCSP)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInputChange('subsidyCalcMode', 'manual')}
                        className={`px-2 py-0.5 rounded font-medium ${
                          inputs.subsidyCalcMode === 'manual'
                            ? 'bg-white text-purple-900 shadow-sm font-semibold'
                            : 'text-purple-700'
                        }`}
                      >
                        Manual Override
                      </button>
                    </div>
                  </div>

                  {inputs.subsidyCalcMode === 'auto' ? (
                    <>
                      <InputGroup
                        label="Benchmark Silver Plan (Annual SLCSP)"
                        tooltip="Annual premium of the Second Lowest Cost Silver Plan (SLCSP) for your household age/county. Form 8962 computes PTC = SLCSP - (MAGI × Applicable %)."
                        value={inputs.benchmarkSilverPremium}
                        onChange={(v) => handleInputChange('benchmarkSilverPremium', v)}
                      />
                      <div className="text-[11px] text-slate-600 flex justify-between font-mono tabular-nums bg-slate-50 p-2 rounded border border-slate-200">
                        <span>
                          Expected Share ({results.scenario2.expectedContributionPct.toFixed(2)}%):
                        </span>
                        <span className="font-semibold">
                          ${Math.round(results.scenario2.expectedHouseholdContribution).toLocaleString()}/yr
                        </span>
                      </div>
                    </>
                  ) : (
                    <InputGroup
                      label="Manual Estimated ACA Subsidy (PTC)"
                      tooltip="Manual annual subsidy amount. Zeroed if MAGI > 400% FPL under strict cliff."
                      value={inputs.estimatedSubsidy}
                      onChange={(v) => handleInputChange('estimatedSubsidy', v)}
                    />
                  )}
                </div>

                {/* Rev. Proc. 2014-41 Combined SEHI + ACA Toggle */}
                <label className="flex items-start gap-2.5 p-3 bg-white rounded-lg border border-purple-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputs.applySehiToAca}
                    onChange={(e) => handleInputChange('applySehiToAca', e.target.checked)}
                    className="mt-0.5 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                  />
                  <div className="text-xs text-slate-700 leading-snug">
                    <span className="font-semibold text-purple-950">
                      Apply SEHI Deduction to Net ACA Premium (IRS Rev. Proc. 2014-41)
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      When the S-Corp reimburses an individual ACA policy under Notice 2008-1, you can claim{' '}
                      <em>both</em> the PTC and the Schedule 1 SEHI deduction on the net unsubsidized premium!
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Results & Analysis */}
          <div className="lg:col-span-7 space-y-6">
            {/* Statutory Disqualification / Limitation Banner if applicable */}
            {results.warnings.esiDisqualifiesSehiAndPtc && (
              <div className="p-4 bg-red-50 border-2 border-red-300 rounded-xl text-xs text-red-900 flex items-start gap-3 shadow-sm">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-red-950">
                    Spouse Employer Coverage (ESI) Firewall Active (IRC § 162(l)(2)(B) &amp; § 36B)
                  </h4>
                  <p className="mt-1 leading-relaxed">
                    Because your spouse is eligible for an affordable employer-sponsored health plan, you are
                    statutorily barred from claiming the <strong>S-Corp SEHI deduction ($0 allowed)</strong> for any month
                    eligible, and disqualified from receiving <strong>ACA Premium Tax Credits ($0 allowed)</strong>.
                  </p>
                </div>
              </div>
            )}

            {results.warnings.sehiCappedByWages && !results.warnings.esiDisqualifiesSehiAndPtc && (
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                <Scale className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Form 7206 Medicare Wage Limitation Active:</span> Your S-Corp net earned income
                  for SEHI (${results.scenario1.netEarnedIncomeForSehi.toLocaleString()}) is less than the annual premium ($
                  {inputs.annualPremium.toLocaleString()}). Under IRC § 162(l)(5), your deductible SEHI is capped at{' '}
                  <strong className="font-mono">${results.scenario1.deductibleSEHI.toLocaleString()}</strong>.
                </div>
              </div>
            )}

            {/* Top Cards: The Numbers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Scenario 1 Card */}
              <div
                className={`rounded-xl p-6 border-2 transition-all duration-300 ${
                  results.winner === 'Scenario 1'
                    ? 'bg-blue-50/70 border-blue-500 shadow-md'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Scenario 1: S-Corp Path</h3>
                    <p className="text-xs text-slate-500">Notice 2008-1 &amp; Form 7206 SEHI Deduction</p>
                  </div>
                  {results.winner === 'Scenario 1' && (
                    <span className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded-full font-bold shadow-sm">
                      WINNER
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Unsubsidized Premium</span>
                    <span className="font-mono tabular-nums">
                      ${inputs.annualPremium.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500 text-xs">
                    <span>Deductible SEHI (Form 7206 Cap)</span>
                    <span className="font-mono tabular-nums">
                      ${results.scenario1.deductibleSEHI.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>
                      SEHI Tax Savings ({results.effectiveTaxRateForSehi.toFixed(1)}%)
                    </span>
                    <span className="font-mono tabular-nums">
                      - $
                      {Math.round(results.scenario1.taxSavings).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 text-[11px] font-mono tabular-nums">
                    <span>
                      Fed: ${Math.round(results.scenario1.federalTaxSavings).toLocaleString()} · State: $
                      {Math.round(results.scenario1.stateTaxSavings).toLocaleString()}
                      {inputs.includeQBI
                        ? ` · QBI Drag: -$${Math.round(results.scenario1.qbiTaxDrag).toLocaleString()}`
                        : ''}
                    </span>
                    <span>AGI: ${Math.round(results.scenario1.finalAGI).toLocaleString()}</span>
                  </div>
                  <div className="pt-3 mt-3 border-t border-slate-200 flex justify-between items-center">
                    <span className="font-semibold text-slate-700">Net Premium Cost</span>
                    <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      ${Math.round(results.scenario1.netCost).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scenario 2 Card */}
              <div
                className={`rounded-xl p-6 border-2 transition-all duration-300 relative overflow-hidden ${
                  results.winner === 'Scenario 2'
                    ? 'bg-purple-50/70 border-purple-500 shadow-md'
                    : 'bg-white border-slate-200'
                }`}
              >
                {results.scenario2.hitCliff && (
                  <div className="absolute -right-8 top-6 bg-red-600 text-white text-[10px] font-bold py-1 px-8 rotate-45 shadow-sm z-10 uppercase tracking-wider">
                    CLIFF HIT
                  </div>
                )}

                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Scenario 2: ACA Path</h3>
                    <p className="text-xs text-slate-500">
                      Form 8962 PTC {inputs.applySehiToAca ? '+ Rev. Proc. 2014-41 SEHI' : 'Only'}
                    </p>
                  </div>
                  {results.winner === 'Scenario 2' && (
                    <span className="bg-purple-600 text-white text-xs px-2.5 py-1 rounded-full font-bold shadow-sm">
                      WINNER
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Unsubsidized Premium</span>
                    <span className="font-mono tabular-nums">
                      ${results.scenario2.annualPremium.toLocaleString()}
                    </span>
                  </div>

                  <div
                    className={`flex justify-between font-medium ${
                      results.scenario2.hitCliff
                        ? 'text-slate-400 line-through'
                        : 'text-purple-600'
                    }`}
                  >
                    <span>ACA Subsidy (PTC)</span>
                    <span className="font-mono tabular-nums">
                      - ${Math.round(results.scenario2.subsidy).toLocaleString()}
                    </span>
                  </div>

                  {inputs.applySehiToAca && (
                    <div className="flex justify-between text-emerald-600 font-medium text-xs">
                      <span>
                        + SEHI Tax Savings on Net Premium ({results.effectiveTaxRateForSehi.toFixed(1)}%)
                      </span>
                      <span className="font-mono tabular-nums">
                        - ${Math.round(results.scenario2.acaSehiTaxSavings).toLocaleString()}
                      </span>
                    </div>
                  )}

                  {results.scenario2.hitCliff && (
                    <div className="flex justify-between text-red-600 font-medium text-xs bg-red-50 p-1.5 rounded">
                      <span>Subsidy Clawback (&gt;400% FPL)</span>
                      <span className="font-mono tabular-nums">$0 allowed</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-500 text-xs">
                    <span>2027 FPL Standing (MAGI: ${Math.round(results.scenario2.magi).toLocaleString()})</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {results.scenario2.fplPercentage.toFixed(1)}% of FPL
                    </span>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200 flex justify-between items-center">
                    <span className="font-semibold text-slate-700">Net Premium Cost</span>
                    <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                      ${Math.round(results.scenario2.netCost).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive MAGI Cliff Optimizer Card (when 400% FPL cliff is hit) */}
            {results.scenario2.hitCliff && (
              <div className="bg-gradient-to-r from-red-50 via-amber-50 to-orange-50 rounded-xl p-5 border border-red-200 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>
                        400% FPL Subsidy Cliff Exceeded by $
                        {results.scenario2.cliffGap.toLocaleString()} ({results.scenario2.fplPercentage.toFixed(1)}% FPL)
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Your household MAGI (
                      <strong className="font-mono">${Math.round(results.scenario2.magi).toLocaleString()}</strong>) is $
                      {results.scenario2.cliffGap.toLocaleString()} above the 400% FPL cap (
                      <strong className="font-mono">
                        ${(results.scenario2.povertyLevel * 4).toLocaleString()}
                      </strong>
                      ). You have{' '}
                      <strong className="font-mono text-emerald-700">
                        ${results.levers.totalAvailableRoom.toLocaleString()}
                      </strong>{' '}
                      in remaining 2027 pre-tax contribution room to recapture the ACA subsidy:
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono">
                      {results.levers.hsaRoom > 0 && (
                        <span className="px-2 py-0.5 bg-white rounded border border-slate-200 text-slate-700">
                          HSA Room: +${results.levers.hsaRoom.toLocaleString()}
                        </span>
                      )}
                      {results.levers.owner401kRoom > 0 && (
                        <span className="px-2 py-0.5 bg-white rounded border border-slate-200 text-slate-700">
                          Owner 401(k): +${results.levers.owner401kRoom.toLocaleString()}
                        </span>
                      )}
                      {results.levers.employer401kRoom > 0 && (
                        <span className="px-2 py-0.5 bg-white rounded border border-slate-200 text-slate-700">
                          Employer 401(k): +${results.levers.employer401kRoom.toLocaleString()}
                        </span>
                      )}
                      {results.levers.spouse401kRoom > 0 && (
                        <span className="px-2 py-0.5 bg-white rounded border border-slate-200 text-slate-700">
                          Spouse 401(k): +${results.levers.spouse401kRoom.toLocaleString()}
                        </span>
                      )}
                      {results.levers.capitalLossRoom > 0 && (
                        <span className="px-2 py-0.5 bg-white rounded border border-slate-200 text-slate-700">
                          Cap Loss: +${results.levers.capitalLossRoom.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {results.levers.canEliminateCliff && (
                    <button
                      type="button"
                      onClick={handleAutoOptimizeMagi}
                      className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
                    >
                      <Zap className="w-4 h-4" />
                      <span>Auto-Optimize MAGI Below 400% FPL</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Recommendation Banner */}
            <div className="bg-slate-900 rounded-xl p-4 text-white flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-lg">
                    {results.winner === 'Equal'
                      ? 'Both options result in equal net premium cost'
                      : `${results.winner} saves more on 2027 net premiums`}
                  </h4>
                  <p className="text-slate-300 text-sm">
                    Estimated annual difference:{' '}
                    <span className="text-emerald-400 font-bold font-mono tabular-nums">
                      ${Math.round(results.savings).toLocaleString()}
                    </span>
                    {results.scenario2.hitCliff && results.winner === 'Scenario 1' && (
                      <span className="text-amber-300 ml-1 text-xs">
                        (Driven by 400% FPL subsidy cliff expiration)
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-6 h-6 text-slate-400 hidden sm:block" />
            </div>

            {/* Chart (with Bar Comparison & MAGI Cliff Curve Tabs) */}
            <ComparisonChart results={results} />

            {/* Total Healthcare Liability Table */}
            <UsageScenarioTable results={results} />

            {/* Detailed Tax & AGI Breakdown Table (100% Reconciled) */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mt-6">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-slate-500" />
                  <h3 className="font-semibold text-slate-800">
                    2027 Tax Calculation &amp; MAGI Reconciliation
                  </h3>
                </div>
                <span className="text-xs text-slate-500">
                  Notice 2008-1 &amp; Form 7206 vs. Form 8962
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3 text-left">Form 1040 / 8962 Line Item</th>
                      <th className="px-4 py-3 text-right text-blue-600">Scenario 1 (S-Corp)</th>
                      <th className="px-4 py-3 text-right text-purple-600">Scenario 2 (ACA)</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        S-Corp Owner Cash Wages (W-2 Box 1 Base)
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        $
                        {Math.max(
                          0,
                          inputs.sCorpOwner.grossPay -
                            Math.min(
                              inputs.sCorpOwner.grossPay,
                              inputs.sCorpOwner.preTax401k,
                              ELECTIVE_401K_2027_LIMIT
                            )
                        ).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        $
                        {Math.max(
                          0,
                          inputs.sCorpOwner.grossPay -
                            Math.min(
                              inputs.sCorpOwner.grossPay,
                              inputs.sCorpOwner.preTax401k,
                              ELECTIVE_401K_2027_LIMIT
                            )
                        ).toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Add: Health Premium Included in Owner W-2 (Notice 2008-1)
                      </td>
                      <td className="px-4 py-2 text-right text-blue-600 font-mono tabular-nums">
                        + ${inputs.annualPremium.toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right text-purple-600 font-mono tabular-nums">
                        {results.scenario2.acaDeductibleSEHI > 0
                          ? `+ $${Math.round(results.scenario2.netPremiumAfterSubsidy).toLocaleString()}`
                          : '$0'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        S-Corp Schedule K-1 Box 1 Net Business Income
                        <span className="block text-[11px] text-slate-400 font-normal">
                          After deducting S-Corp employer 401(k) &amp; W-2 health insurance expense
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        ${Math.round(results.netK1Scenario1).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        $
                        {Math.round(
                          results.scenario2.acaDeductibleSEHI > 0
                            ? results.netK1Scenario2 - results.scenario2.netPremiumAfterSubsidy
                            : results.netK1Scenario2
                        ).toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Spouse Wages (W-2 Box 1)
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        $
                        {Math.max(
                          0,
                          inputs.spouse.grossPay -
                            Math.min(
                              inputs.spouse.grossPay,
                              inputs.spouse.preTax401k,
                              ELECTIVE_401K_2027_LIMIT
                            ) -
                            (inputs.spouseEmployerType === 'outside'
                              ? results.effectiveSpouseHsa
                              : 0)
                        ).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        $
                        {Math.max(
                          0,
                          inputs.spouse.grossPay -
                            Math.min(
                              inputs.spouse.grossPay,
                              inputs.spouse.preTax401k,
                              ELECTIVE_401K_2027_LIMIT
                            ) -
                            (inputs.spouseEmployerType === 'outside'
                              ? results.effectiveSpouseHsa
                              : 0)
                        ).toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Other Taxable Income (Interest, Dividends, etc.)
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        + ${inputs.otherIncome.toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">
                        + ${inputs.otherIncome.toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Deduct: Above-the-Line HSA (Form 8889)
                      </td>
                      <td className="px-4 py-2 text-right text-red-500 font-mono tabular-nums">
                        ($
                        {(
                          results.effectiveOwnerHsa +
                          (inputs.spouseEmployerType === 'scorp'
                            ? results.effectiveSpouseHsa
                            : 0)
                        ).toLocaleString()}
                        )
                      </td>
                      <td className="px-4 py-2 text-right text-red-500 font-mono tabular-nums">
                        ($
                        {(
                          results.effectiveOwnerHsa +
                          (inputs.spouseEmployerType === 'scorp'
                            ? results.effectiveSpouseHsa
                            : 0)
                        ).toLocaleString()}
                        )
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Deduct: Capital Loss Harvesting (Statutory $3k Max)
                      </td>
                      <td className="px-4 py-2 text-right text-red-500 font-mono tabular-nums">
                        (${Math.min(inputs.capitalLosses, CAPITAL_LOSS_LIMIT).toLocaleString()})
                      </td>
                      <td className="px-4 py-2 text-right text-red-500 font-mono tabular-nums">
                        (${Math.min(inputs.capitalLosses, CAPITAL_LOSS_LIMIT).toLocaleString()})
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Deduct: SEHI Deduction (Schedule 1 Line 17 / Form 7206)
                      </td>
                      <td className="px-4 py-2 text-right text-red-500 font-mono tabular-nums">
                        (${Math.round(results.scenario1.deductibleSEHI).toLocaleString()})
                      </td>
                      <td className="px-4 py-2 text-right text-red-500 font-mono tabular-nums">
                        {results.scenario2.acaDeductibleSEHI > 0
                          ? `($${Math.round(results.scenario2.acaDeductibleSEHI).toLocaleString()})`
                          : '$0'}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/80 font-semibold">
                      <td className="px-4 py-2 text-slate-800">
                        Form 1040 Adjusted Gross Income (AGI)
                      </td>
                      <td className="px-4 py-2 text-right text-blue-900 font-mono tabular-nums">
                        ${Math.round(results.scenario1.finalAGI).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right text-purple-900 font-mono tabular-nums">
                        ${Math.round(results.scenario2.initialAGI).toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2 font-medium text-slate-700">
                        Add: Tax-Exempt Interest + Non-Taxable SS (Form 8962 Add-Backs)
                      </td>
                      <td className="px-4 py-2 text-right text-slate-400 font-mono tabular-nums">
                        $0 (Not in AGI)
                      </td>
                      <td className="px-4 py-2 text-right text-purple-700 font-mono tabular-nums">
                        + ${(inputs.taxExemptInterest + inputs.nonTaxableSocialSecurity).toLocaleString()}
                      </td>
                    </tr>
                    <tr className="bg-slate-50 font-bold">
                      <td className="px-4 py-2.5 text-slate-800">
                        Final Adjusted Income (Scenario 1 AGI vs. Scenario 2 MAGI)
                      </td>
                      <td className="px-4 py-2.5 text-right text-blue-900 font-mono tabular-nums">
                        ${Math.round(results.scenario1.finalAGI).toLocaleString()}{' '}
                        <span className="text-xs text-slate-500 font-normal">(AGI)</span>
                      </td>
                      <td className="px-4 py-2.5 text-right text-purple-900 font-mono tabular-nums">
                        ${Math.round(results.scenario2.magi).toLocaleString()}{' '}
                        <span className="text-xs text-slate-500 font-normal">(MAGI)</span>
                      </td>
                    </tr>
                    <tr className="bg-slate-100 font-bold">
                      <td className="px-4 py-3 text-slate-900">2027 Net Annual Premium Cost</td>
                      <td className="px-4 py-3 text-right text-blue-900 font-mono tabular-nums text-base">
                        ${Math.round(results.scenario1.netCost).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right text-purple-900 font-mono tabular-nums text-base">
                        ${Math.round(results.scenario2.netCost).toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* AI Advisor Section */}
            <AIAdvisor inputs={inputs} results={results} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
