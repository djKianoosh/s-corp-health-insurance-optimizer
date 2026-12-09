import assert from 'node:assert/strict';
import test from 'node:test';
import exampleProfile from '../schemas/financial-inputs.example.json';
import inputSchema from '../schemas/financial-inputs.v1.schema.json';
import {
  BLANK_FINANCIAL_INPUTS,
  DEFAULT_FINANCIAL_INPUTS,
  buildExportFilename,
  exportInputsToDocument,
  getBlankTemplateDocument,
  parseAndValidateInputsJson,
  serializeInputsDocument,
} from './inputSchema';
import { FinancialInputs } from '../types';

test('JSON Schema properties stay 1:1 with TypeScript FinancialInputs, PayStubData, and PlanDetails', () => {
  const schemaFinancialKeys = Object.keys(
    inputSchema.$defs.FinancialInputs.properties
  ).sort();
  const tsFinancialKeys = Object.keys(DEFAULT_FINANCIAL_INPUTS).sort();
  assert.deepEqual(schemaFinancialKeys, tsFinancialKeys);

  const schemaPayStubKeys = Object.keys(inputSchema.$defs.PayStubData.properties).sort();
  const tsPayStubKeys = Object.keys(DEFAULT_FINANCIAL_INPUTS.sCorpOwner).sort();
  assert.deepEqual(schemaPayStubKeys, tsPayStubKeys);

  const schemaPlanKeys = Object.keys(inputSchema.$defs.PlanDetails.properties).sort();
  const tsPlanKeys = Object.keys(DEFAULT_FINANCIAL_INPUTS.acaPlan).sort();
  assert.deepEqual(schemaPlanKeys, tsPlanKeys);
});

test('example profile validates cleanly with zero errors, warnings, or defaulted fields', () => {
  const result = parseAndValidateInputsJson(JSON.stringify(exampleProfile));
  assert.equal(result.ok, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.defaultedFields.length, 0);
  assert.deepEqual(result.inputs, DEFAULT_FINANCIAL_INPUTS);
  assert.equal(result.taxYear, 2027);
  assert.equal(result.metadata?.label, exampleProfile.metadata.label);
});

test('export -> import round-trip preserves all 26 FinancialInputs fields and metadata', () => {
  const customInputs: FinancialInputs = {
    sCorpOwner: {
      grossPay: 112000,
      preTax401k: 24500,
      hsaNonTaxable: 4500,
    },
    spouse: {
      grossPay: 64000,
      preTax401k: 8000,
      hsaNonTaxable: 2500,
    },
    sCorpK1Profit: 55000,
    sCorpEmployer401k: 18000,
    spouseEmployerType: 'outside',
    spouseHasEsiOffer: false,
    otherIncome: 3200,
    taxExemptInterest: 750,
    nonTaxableSocialSecurity: 0,
    capitalLosses: 3000,
    marginalTaxRate: 22,
    stateTaxRate: 6.5,
    includeQBI: true,
    annualPremium: 14800,
    planDeductible: 4000,
    planOOPMax: 16000,
    planCoinsurance: 25,
    useSeparateAcaPlan: true,
    acaPlan: {
      annualPremium: 15200,
      planDeductible: 5000,
      planOOPMax: 17000,
      planCoinsurance: 30,
    },
    fplRegion: 'alaska',
    householdSize: 4,
    subsidyScenario: 'enhanced_extension',
    subsidyCalcMode: 'manual',
    benchmarkSilverPremium: 21000,
    estimatedSubsidy: 6200,
    applySehiToAca: true,
  };

  const json = serializeInputsDocument(customInputs, {
    label: 'Alaska Q4 Review',
    notes: 'S-Corp + separate ACA Silver comparison',
  });
  const imported = parseAndValidateInputsJson(json);

  assert.equal(imported.ok, true);
  assert.equal(imported.errors.length, 0);
  assert.equal(imported.warnings.length, 0);
  assert.equal(imported.defaultedFields.length, 0);
  assert.deepEqual(imported.inputs, customInputs);
  assert.equal(imported.metadata?.label, 'Alaska Q4 Review');
  assert.equal(imported.metadata?.notes, 'S-Corp + separate ACA Silver comparison');
  assert.ok(imported.metadata?.exportedAt);
});

test('blank template document validates with zero errors', () => {
  const templateJson = JSON.stringify(getBlankTemplateDocument());
  const result = parseAndValidateInputsJson(templateJson);
  assert.equal(result.ok, true);
  assert.equal(result.errors.length, 0);
  assert.deepEqual(result.inputs, BLANK_FINANCIAL_INPUTS);
});

test('minimal partial input defaults omitted optional fields to zero-safe values and mirrors primary plan into acaPlan', () => {
  const minimal = JSON.stringify({
    schemaVersion: '1.0',
    inputs: {
      sCorpOwner: { grossPay: 90000 },
      marginalTaxRate: 24,
      annualPremium: 12000,
      householdSize: 2,
      planDeductible: 3500,
      planOOPMax: 14000,
      benchmarkSilverPremium: 15000,
    },
  });

  const result = parseAndValidateInputsJson(minimal);
  assert.equal(result.ok, true);
  assert.equal(result.errors.length, 0);
  assert.ok(result.inputs);
  // Must use BLANK_FINANCIAL_INPUTS (0), never demo defaults ($48k / $20k)
  assert.equal(result.inputs.spouse.grossPay, 0);
  assert.equal(result.inputs.sCorpK1Profit, 0);
  assert.equal(result.inputs.sCorpOwner.preTax401k, 0);
  assert.equal(result.inputs.sCorpOwner.hsaNonTaxable, 0);
  assert.equal(result.inputs.stateTaxRate, 0);
  assert.equal(result.inputs.acaPlan.annualPremium, 12000);
  assert.equal(result.inputs.acaPlan.planDeductible, 3500);
  assert.equal(result.inputs.acaPlan.planOOPMax, 14000);
  assert.equal(result.inputs.acaPlan.planCoinsurance, 20);
  assert.ok(result.defaultedFields.includes('spouse'));
  assert.ok(result.defaultedFields.includes('acaPlan'));
  assert.ok(result.defaultedFields.includes('sCorpK1Profit'));
});

test('unwrapped flat FinancialInputs JSON imports cleanly with envelope warning', () => {
  const flatJson = JSON.stringify(DEFAULT_FINANCIAL_INPUTS);
  const result = parseAndValidateInputsJson(flatJson);
  assert.equal(result.ok, true);
  assert.deepEqual(result.inputs, DEFAULT_FINANCIAL_INPUTS);
  assert.ok(
    result.warnings.some((w) => w.path === '$' && w.message.includes('v1.0 envelope'))
  );
});

test('rejects invalid JSON, unsupported schemaVersion, unknown keys with typo hint, and invalid types/bounds', () => {
  // 1. Invalid JSON syntax
  const badSyntax = parseAndValidateInputsJson('{ bad json');
  assert.equal(badSyntax.ok, false);
  assert.equal(badSyntax.errors[0]?.path, '$');

  // 2. Wrong schemaVersion
  const wrongVersion = parseAndValidateInputsJson(
    JSON.stringify({ schemaVersion: '2.0', inputs: DEFAULT_FINANCIAL_INPUTS })
  );
  assert.equal(wrongVersion.ok, false);
  assert.ok(wrongVersion.errors.some((e) => e.path === '$.schemaVersion'));

  // 3. Unknown key typo suggestion
  const typo = parseAndValidateInputsJson(
    JSON.stringify({
      schemaVersion: '1.0',
      inputs: {
        sCorpOwner: { grossPay: 80000 },
        k1Profit: 10000,
        marginalTaxRate: 24,
        annualPremium: 12000,
        householdSize: 2,
      },
    })
  );
  assert.equal(typo.ok, false);
  assert.ok(
    typo.errors.some(
      (e) => e.path === '$.inputs.k1Profit' && e.message.includes('sCorpK1Profit')
    )
  );

  // 4. Negative currency, >100%, non-integer householdSize, invalid enum, string-typed number, non-boolean
  const badValues = parseAndValidateInputsJson(
    JSON.stringify({
      schemaVersion: '1.0',
      inputs: {
        sCorpOwner: { grossPay: -100, preTax401k: '6000' },
        marginalTaxRate: 110,
        annualPremium: 12000,
        householdSize: 2.5,
        fplRegion: 'texas',
        includeQBI: 'yes',
      },
    })
  );
  assert.equal(badValues.ok, false);
  assert.ok(badValues.errors.some((e) => e.path === '$.inputs.sCorpOwner.grossPay'));
  assert.ok(badValues.errors.some((e) => e.path === '$.inputs.sCorpOwner.preTax401k'));
  assert.ok(badValues.errors.some((e) => e.path === '$.inputs.marginalTaxRate'));
  assert.ok(badValues.errors.some((e) => e.path === '$.inputs.householdSize'));
  assert.ok(badValues.errors.some((e) => e.path === '$.inputs.fplRegion'));
  assert.ok(badValues.errors.some((e) => e.path === '$.inputs.includeQBI'));

  // 5. householdSize === 0
  const zeroHousehold = parseAndValidateInputsJson(
    JSON.stringify({
      schemaVersion: '1.0',
      inputs: {
        sCorpOwner: { grossPay: 80000 },
        marginalTaxRate: 24,
        annualPremium: 12000,
        householdSize: 0,
      },
    })
  );
  assert.equal(zeroHousehold.ok, false);
  assert.ok(zeroHousehold.errors.some((e) => e.path === '$.inputs.householdSize'));

  // 6. useSeparateAcaPlan: true without acaPlan
  const missingAcaPlan = parseAndValidateInputsJson(
    JSON.stringify({
      schemaVersion: '1.0',
      inputs: {
        sCorpOwner: { grossPay: 80000 },
        marginalTaxRate: 24,
        annualPremium: 12000,
        householdSize: 2,
        useSeparateAcaPlan: true,
      },
    })
  );
  assert.equal(missingAcaPlan.ok, false);
  assert.ok(missingAcaPlan.errors.some((e) => e.path === '$.inputs.acaPlan'));
});

test('emits semantic warnings and normalizes S-Corp spouse ESI offer flag', () => {
  const payload = JSON.stringify({
    schemaVersion: '1.0',
    taxYear: 2026,
    inputs: {
      sCorpOwner: { grossPay: 90000 },
      spouse: { grossPay: 45000 },
      spouseEmployerType: 'scorp',
      spouseHasEsiOffer: true,
      marginalTaxRate: 24,
      annualPremium: 14000,
      planDeductible: 6000,
      planOOPMax: 4000,
      householdSize: 1,
      subsidyCalcMode: 'auto',
      benchmarkSilverPremium: 0,
    },
  });

  const result = parseAndValidateInputsJson(payload);
  assert.equal(result.ok, true);
  assert.ok(result.inputs);
  assert.equal(result.inputs.spouseHasEsiOffer, false);

  const warningPaths = result.warnings.map((w) => w.path);
  assert.ok(warningPaths.includes('$.taxYear'));
  assert.ok(warningPaths.includes('$.inputs.spouseHasEsiOffer'));
  assert.ok(warningPaths.includes('$.inputs.planOOPMax'));
  assert.ok(warningPaths.includes('$.inputs.benchmarkSilverPremium'));
  assert.ok(warningPaths.includes('$.inputs.householdSize'));

  // Export also normalizes spouseHasEsiOffer when spouseEmployerType === 'scorp'
  const exported = exportInputsToDocument({
    ...DEFAULT_FINANCIAL_INPUTS,
    spouseEmployerType: 'scorp',
    spouseHasEsiOffer: true,
  });
  assert.equal(exported.inputs.spouseHasEsiOffer, false);
  assert.match(buildExportFilename('2027 Q3 Review!'), /^scorp-optimizer-2027-2027-q3-review-\d{4}-\d{2}-\d{2}\.json$/);
});
