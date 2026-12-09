import inputSchemaJson from '../schemas/financial-inputs.v1.schema.json';
import {
  FinancialInputs,
  FinancialInputsDocument,
  FplStateRegion,
  INPUT_SCHEMA_URI,
  INPUT_SCHEMA_VERSION,
  InputDocumentMetadata,
  PayStubData,
  PlanDetails,
  SUPPORTED_TAX_YEAR,
  SpouseEmployerType,
  SubsidyCalcMode,
  SubsidyScenarioMode,
} from '../types';

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface InputImportResult {
  ok: boolean;
  inputs?: FinancialInputs;
  metadata?: InputDocumentMetadata;
  taxYear?: number;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  defaultedFields: string[];
}

// Compile-time exhaustive key maps so TypeScript catches any schema/type drift
const PAYSTUB_KEY_MAP: Record<keyof PayStubData, true> = {
  grossPay: true,
  preTax401k: true,
  hsaNonTaxable: true,
};

const PLAN_DETAILS_KEY_MAP: Record<keyof PlanDetails, true> = {
  annualPremium: true,
  planDeductible: true,
  planOOPMax: true,
  planCoinsurance: true,
};

const FINANCIAL_INPUT_KEY_MAP: Record<keyof FinancialInputs, true> = {
  sCorpOwner: true,
  spouse: true,
  sCorpK1Profit: true,
  sCorpEmployer401k: true,
  spouseEmployerType: true,
  spouseHasEsiOffer: true,
  otherIncome: true,
  taxExemptInterest: true,
  nonTaxableSocialSecurity: true,
  capitalLosses: true,
  marginalTaxRate: true,
  stateTaxRate: true,
  includeQBI: true,
  annualPremium: true,
  planDeductible: true,
  planOOPMax: true,
  planCoinsurance: true,
  useSeparateAcaPlan: true,
  acaPlan: true,
  fplRegion: true,
  householdSize: true,
  subsidyScenario: true,
  subsidyCalcMode: true,
  benchmarkSilverPremium: true,
  estimatedSubsidy: true,
  applySehiToAca: true,
};

const METADATA_KEY_MAP: Record<keyof InputDocumentMetadata, true> = {
  label: true,
  notes: true,
  exportedAt: true,
};

const ROOT_KEY_MAP: Record<keyof FinancialInputsDocument, true> = {
  $schema: true,
  $comment: true,
  schemaVersion: true,
  taxYear: true,
  metadata: true,
  inputs: true,
};

const PAYSTUB_KEYS = Object.keys(PAYSTUB_KEY_MAP);
const PLAN_DETAILS_KEYS = Object.keys(PLAN_DETAILS_KEY_MAP);
const FINANCIAL_INPUT_KEYS = Object.keys(FINANCIAL_INPUT_KEY_MAP);
const METADATA_KEYS = Object.keys(METADATA_KEY_MAP);
const ROOT_KEYS = Object.keys(ROOT_KEY_MAP);

const SPOUSE_EMPLOYER_TYPES: readonly SpouseEmployerType[] = ['outside', 'scorp'];
const FPL_REGIONS: readonly FplStateRegion[] = ['contiguous', 'alaska', 'hawaii'];
const SUBSIDY_SCENARIOS: readonly SubsidyScenarioMode[] = ['strict_cliff', 'enhanced_extension'];
const SUBSIDY_CALC_MODES: readonly SubsidyCalcMode[] = ['auto', 'manual'];

export const DEFAULT_FINANCIAL_INPUTS: FinancialInputs = {
  sCorpOwner: {
    grossPay: 85000,
    preTax401k: 6000,
    hsaNonTaxable: 3500,
  },
  spouse: {
    grossPay: 48000,
    preTax401k: 3000,
    hsaNonTaxable: 1500,
  },
  sCorpK1Profit: 20000,
  sCorpEmployer401k: 0,
  spouseEmployerType: 'outside',
  spouseHasEsiOffer: false,
  otherIncome: 5000,
  taxExemptInterest: 0,
  nonTaxableSocialSecurity: 0,
  capitalLosses: 0,
  marginalTaxRate: 24,
  stateTaxRate: 5,
  includeQBI: false,
  annualPremium: 16500,
  planDeductible: 3500,
  planOOPMax: 17400,
  planCoinsurance: 20,
  useSeparateAcaPlan: false,
  acaPlan: {
    annualPremium: 16500,
    planDeductible: 3500,
    planOOPMax: 17400,
    planCoinsurance: 20,
  },
  fplRegion: 'contiguous',
  householdSize: 3,
  subsidyScenario: 'strict_cliff',
  subsidyCalcMode: 'auto',
  benchmarkSilverPremium: 18200,
  estimatedSubsidy: 8400,
  applySehiToAca: false,
};

export const BLANK_FINANCIAL_INPUTS: FinancialInputs = {
  sCorpOwner: {
    grossPay: 0,
    preTax401k: 0,
    hsaNonTaxable: 0,
  },
  spouse: {
    grossPay: 0,
    preTax401k: 0,
    hsaNonTaxable: 0,
  },
  sCorpK1Profit: 0,
  sCorpEmployer401k: 0,
  spouseEmployerType: 'outside',
  spouseHasEsiOffer: false,
  otherIncome: 0,
  taxExemptInterest: 0,
  nonTaxableSocialSecurity: 0,
  capitalLosses: 0,
  marginalTaxRate: 0,
  stateTaxRate: 0,
  includeQBI: false,
  annualPremium: 0,
  planDeductible: 0,
  planOOPMax: 0,
  planCoinsurance: 20,
  useSeparateAcaPlan: false,
  acaPlan: {
    annualPremium: 0,
    planDeductible: 0,
    planOOPMax: 0,
    planCoinsurance: 20,
  },
  fplRegion: 'contiguous',
  householdSize: 1,
  subsidyScenario: 'strict_cliff',
  subsidyCalcMode: 'auto',
  benchmarkSilverPremium: 0,
  estimatedSubsidy: 0,
  applySehiToAca: false,
};

export const FINANCIAL_INPUTS_SCHEMA = inputSchemaJson;

export function getInputSchemaJson(): string {
  return JSON.stringify(FINANCIAL_INPUTS_SCHEMA, null, 2) + '\n';
}

function cloneFinancialInputs(inputs: FinancialInputs): FinancialInputs {
  return {
    ...inputs,
    sCorpOwner: { ...inputs.sCorpOwner },
    spouse: { ...inputs.spouse },
    acaPlan: { ...inputs.acaPlan },
  };
}

export function getBlankTemplateDocument(): FinancialInputsDocument {
  return {
    $schema: INPUT_SCHEMA_URI,
    $comment:
      'Replace placeholder zeros with figures from your W-2s, Form 1120-S Schedule K-1, 1099s, and ACA Marketplace quote.',
    schemaVersion: INPUT_SCHEMA_VERSION,
    taxYear: SUPPORTED_TAX_YEAR,
    metadata: {
      label: '2027 Financial Inputs Template',
      notes: 'Prepared from offline financial review.',
    },
    inputs: cloneFinancialInputs(BLANK_FINANCIAL_INPUTS),
  };
}

export function exportInputsToDocument(
  inputs: FinancialInputs,
  metadata?: Omit<InputDocumentMetadata, 'exportedAt'>
): FinancialInputsDocument {
  const normalizedInputs = cloneFinancialInputs(inputs);
  if (normalizedInputs.spouseEmployerType === 'scorp') {
    normalizedInputs.spouseHasEsiOffer = false;
  }

  const cleanedMeta: InputDocumentMetadata = {
    exportedAt: new Date().toISOString(),
  };

  const trimmedLabel = metadata?.label?.trim();
  const trimmedNotes = metadata?.notes?.trim();
  if (trimmedLabel) {
    cleanedMeta.label = trimmedLabel.slice(0, 120);
  }
  if (trimmedNotes) {
    cleanedMeta.notes = trimmedNotes.slice(0, 2000);
  }

  return {
    $schema: INPUT_SCHEMA_URI,
    schemaVersion: INPUT_SCHEMA_VERSION,
    taxYear: SUPPORTED_TAX_YEAR,
    metadata: cleanedMeta,
    inputs: normalizedInputs,
  };
}

export function serializeInputsDocument(
  inputs: FinancialInputs,
  metadata?: Omit<InputDocumentMetadata, 'exportedAt'>
): string {
  return JSON.stringify(exportInputsToDocument(inputs, metadata), null, 2) + '\n';
}

export function buildExportFilename(label?: string): string {
  const datePart = new Date().toISOString().slice(0, 10);
  const slug = (label ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return slug
    ? `scorp-optimizer-${SUPPORTED_TAX_YEAR}-${slug}-${datePart}.json`
    : `scorp-optimizer-${SUPPORTED_TAX_YEAR}-inputs-${datePart}.json`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function findClosestKey(unknownKey: string, allowedKeys: readonly string[]): string | undefined {
  const lowerUnknown = unknownKey.toLowerCase();
  let bestKey: string | undefined;
  let bestScore = Infinity;

  for (const candidate of allowedKeys) {
    const lowerCandidate = candidate.toLowerCase();
    if (lowerCandidate === lowerUnknown) {
      return candidate;
    }
    if (lowerCandidate.includes(lowerUnknown) || lowerUnknown.includes(lowerCandidate)) {
      return candidate;
    }
    const dist = levenshtein(lowerUnknown, lowerCandidate);
    if (dist <= 3 && dist < bestScore) {
      bestScore = dist;
      bestKey = candidate;
    }
  }

  return bestKey;
}

function checkUnknownKeys(
  obj: Record<string, unknown>,
  allowedKeys: readonly string[],
  basePath: string,
  errors: ValidationIssue[]
): void {
  const allowedSet = new Set(allowedKeys);
  for (const key of Object.keys(obj)) {
    if (!allowedSet.has(key)) {
      const suggestion = findClosestKey(key, allowedKeys);
      errors.push({
        path: `${basePath}.${key}`,
        message: suggestion
          ? `Unknown property "${key}" (did you mean "${suggestion}"?).`
          : `Unknown property "${key}".`,
      });
    }
  }
}

function readNumber(
  obj: Record<string, unknown>,
  key: string,
  basePath: string,
  options: {
    required?: boolean;
    defaultValue?: number;
    min?: number;
    max?: number;
    integer?: boolean;
    defaultedFields?: string[];
    defaultLabel?: string;
  },
  errors: ValidationIssue[]
): number {
  const path = `${basePath}.${key}`;
  const raw = obj[key];

  if (raw === undefined) {
    if (options.required) {
      errors.push({ path, message: `Missing required property "${key}".` });
      return options.defaultValue ?? 0;
    }
    if (options.defaultedFields) {
      options.defaultedFields.push(options.defaultLabel ?? key);
    }
    return options.defaultValue ?? 0;
  }

  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    errors.push({ path, message: `"${key}" must be a finite number.` });
    return options.defaultValue ?? 0;
  }

  if (options.integer && !Number.isInteger(raw)) {
    errors.push({ path, message: `"${key}" must be an integer.` });
    return options.defaultValue ?? 0;
  }

  if (options.min !== undefined && raw < options.min) {
    errors.push({ path, message: `"${key}" must be >= ${options.min}.` });
    return options.defaultValue ?? 0;
  }

  if (options.max !== undefined && raw > options.max) {
    errors.push({ path, message: `"${key}" must be <= ${options.max}.` });
    return options.defaultValue ?? 0;
  }

  return raw;
}

function readBoolean(
  obj: Record<string, unknown>,
  key: string,
  basePath: string,
  defaultValue: boolean,
  defaultedFields: string[],
  errors: ValidationIssue[]
): boolean {
  const path = `${basePath}.${key}`;
  const raw = obj[key];
  if (raw === undefined) {
    defaultedFields.push(key);
    return defaultValue;
  }
  if (typeof raw !== 'boolean') {
    errors.push({ path, message: `"${key}" must be a boolean (true or false).` });
    return defaultValue;
  }
  return raw;
}

function readEnum<T extends string>(
  obj: Record<string, unknown>,
  key: string,
  basePath: string,
  allowed: readonly T[],
  defaultValue: T,
  defaultedFields: string[],
  errors: ValidationIssue[]
): T {
  const path = `${basePath}.${key}`;
  const raw = obj[key];
  if (raw === undefined) {
    defaultedFields.push(key);
    return defaultValue;
  }
  if (typeof raw !== 'string' || !allowed.includes(raw as T)) {
    errors.push({
      path,
      message: `"${key}" must be one of: ${allowed.map((v) => `"${v}"`).join(', ')}.`,
    });
    return defaultValue;
  }
  return raw as T;
}

function parsePayStubData(
  rawObj: Record<string, unknown>,
  fieldPrefix: 'sCorpOwner' | 'spouse',
  basePath: string,
  defaultedFields: string[],
  errors: ValidationIssue[]
): PayStubData {
  checkUnknownKeys(rawObj, PAYSTUB_KEYS, basePath, errors);

  return {
    grossPay: readNumber(
      rawObj,
      'grossPay',
      basePath,
      { required: true, min: 0 },
      errors
    ),
    preTax401k: readNumber(
      rawObj,
      'preTax401k',
      basePath,
      {
        defaultValue: 0,
        min: 0,
        defaultedFields,
        defaultLabel: `${fieldPrefix}.preTax401k`,
      },
      errors
    ),
    hsaNonTaxable: readNumber(
      rawObj,
      'hsaNonTaxable',
      basePath,
      {
        defaultValue: 0,
        min: 0,
        defaultedFields,
        defaultLabel: `${fieldPrefix}.hsaNonTaxable`,
      },
      errors
    ),
  };
}

function parsePlanDetails(
  rawObj: Record<string, unknown>,
  basePath: string,
  defaultedFields: string[],
  errors: ValidationIssue[]
): PlanDetails {
  checkUnknownKeys(rawObj, PLAN_DETAILS_KEYS, basePath, errors);

  return {
    annualPremium: readNumber(
      rawObj,
      'annualPremium',
      basePath,
      { required: true, min: 0 },
      errors
    ),
    planDeductible: readNumber(
      rawObj,
      'planDeductible',
      basePath,
      { required: true, min: 0 },
      errors
    ),
    planOOPMax: readNumber(
      rawObj,
      'planOOPMax',
      basePath,
      { required: true, min: 0 },
      errors
    ),
    planCoinsurance: readNumber(
      rawObj,
      'planCoinsurance',
      basePath,
      {
        defaultValue: 20,
        min: 0,
        max: 100,
        defaultedFields,
        defaultLabel: 'acaPlan.planCoinsurance',
      },
      errors
    ),
  };
}

function parseMetadata(
  rawMeta: unknown,
  errors: ValidationIssue[]
): InputDocumentMetadata | undefined {
  if (rawMeta === undefined) return undefined;
  const basePath = '$.metadata';
  if (!isPlainObject(rawMeta)) {
    errors.push({ path: basePath, message: '"metadata" must be an object.' });
    return undefined;
  }

  checkUnknownKeys(rawMeta, METADATA_KEYS, basePath, errors);
  const meta: InputDocumentMetadata = {};

  if (rawMeta.label !== undefined) {
    if (typeof rawMeta.label !== 'string') {
      errors.push({ path: `${basePath}.label`, message: '"label" must be a string.' });
    } else if (rawMeta.label.length > 120) {
      errors.push({
        path: `${basePath}.label`,
        message: '"label" must be at most 120 characters.',
      });
    } else if (rawMeta.label.trim()) {
      meta.label = rawMeta.label.trim();
    }
  }

  if (rawMeta.notes !== undefined) {
    if (typeof rawMeta.notes !== 'string') {
      errors.push({ path: `${basePath}.notes`, message: '"notes" must be a string.' });
    } else if (rawMeta.notes.length > 2000) {
      errors.push({
        path: `${basePath}.notes`,
        message: '"notes" must be at most 2000 characters.',
      });
    } else if (rawMeta.notes.trim()) {
      meta.notes = rawMeta.notes.trim();
    }
  }

  if (rawMeta.exportedAt !== undefined) {
    if (typeof rawMeta.exportedAt !== 'string') {
      errors.push({
        path: `${basePath}.exportedAt`,
        message: '"exportedAt" must be an ISO 8601 date-time string.',
      });
    } else if (Number.isNaN(Date.parse(rawMeta.exportedAt))) {
      errors.push({
        path: `${basePath}.exportedAt`,
        message: '"exportedAt" is not a valid date-time string.',
      });
    } else {
      meta.exportedAt = rawMeta.exportedAt;
    }
  }

  return Object.keys(meta).length > 0 ? meta : undefined;
}

export function parseAndValidateInputsJson(rawJson: string): InputImportResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const defaultedFields: string[] = [];

  if (!rawJson.trim()) {
    return {
      ok: false,
      errors: [{ path: '$', message: 'Input JSON is empty.' }],
      warnings,
      defaultedFields,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      errors: [
        {
          path: '$',
          message: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse JSON.'}`,
        },
      ],
      warnings,
      defaultedFields,
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      errors: [{ path: '$', message: 'Root JSON value must be an object.' }],
      warnings,
      defaultedFields,
    };
  }

  const envelopeMarkers = ['$schema', '$comment', 'schemaVersion', 'taxYear', 'metadata', 'inputs'];
  const looksLikeEnvelope = envelopeMarkers.some((k) => k in parsed);
  const looksLikeFlatInputs = FINANCIAL_INPUT_KEYS.some((k) => k in parsed);

  let rawInputsObj: Record<string, unknown> | undefined;
  let basePath = '$.inputs';
  let metadata: InputDocumentMetadata | undefined;
  let taxYear: number | undefined;

  if (looksLikeEnvelope) {
    checkUnknownKeys(parsed, ROOT_KEYS, '$', errors);

    if (parsed.$schema !== undefined && typeof parsed.$schema !== 'string') {
      errors.push({ path: '$.$schema', message: '"$schema" must be a string.' });
    }
    if (parsed.$comment !== undefined && typeof parsed.$comment !== 'string') {
      errors.push({ path: '$.$comment', message: '"$comment" must be a string.' });
    }

    if (parsed.schemaVersion === undefined) {
      errors.push({
        path: '$.schemaVersion',
        message: 'Missing required property "schemaVersion" (expected "1.0").',
      });
    } else if (parsed.schemaVersion !== INPUT_SCHEMA_VERSION) {
      errors.push({
        path: '$.schemaVersion',
        message: `Unsupported schemaVersion ${JSON.stringify(parsed.schemaVersion)}. Expected "${INPUT_SCHEMA_VERSION}".`,
      });
    }

    if (parsed.taxYear !== undefined) {
      if (
        typeof parsed.taxYear !== 'number' ||
        !Number.isInteger(parsed.taxYear) ||
        parsed.taxYear < 2020 ||
        parsed.taxYear > 2100
      ) {
        errors.push({
          path: '$.taxYear',
          message: '"taxYear" must be an integer between 2020 and 2100.',
        });
      } else {
        taxYear = parsed.taxYear;
      }
    }

    metadata = parseMetadata(parsed.metadata, errors);

    if (parsed.inputs === undefined) {
      errors.push({ path: '$.inputs', message: 'Missing required property "inputs".' });
    } else if (!isPlainObject(parsed.inputs)) {
      errors.push({ path: '$.inputs', message: '"inputs" must be an object.' });
    } else {
      rawInputsObj = parsed.inputs;
    }
  } else if (looksLikeFlatInputs) {
    rawInputsObj = parsed;
    basePath = '$';
    warnings.push({
      path: '$',
      message:
        'Imported an unwrapped FinancialInputs object. Wrapping it in the v1.0 envelope ("schemaVersion": "1.0", "inputs": { ... }) is recommended.',
    });
  } else {
    errors.push({
      path: '$',
      message:
        'Unrecognized JSON structure. Expected a v1.0 envelope with "schemaVersion" and "inputs".',
    });
  }

  if (!rawInputsObj) {
    return {
      ok: false,
      errors,
      warnings,
      defaultedFields,
    };
  }

  checkUnknownKeys(rawInputsObj, FINANCIAL_INPUT_KEYS, basePath, errors);

  // sCorpOwner (required)
  let sCorpOwner: PayStubData = { ...BLANK_FINANCIAL_INPUTS.sCorpOwner };
  if (rawInputsObj.sCorpOwner === undefined) {
    errors.push({
      path: `${basePath}.sCorpOwner`,
      message: 'Missing required property "sCorpOwner".',
    });
  } else if (!isPlainObject(rawInputsObj.sCorpOwner)) {
    errors.push({
      path: `${basePath}.sCorpOwner`,
      message: '"sCorpOwner" must be an object.',
    });
  } else {
    sCorpOwner = parsePayStubData(
      rawInputsObj.sCorpOwner,
      'sCorpOwner',
      `${basePath}.sCorpOwner`,
      defaultedFields,
      errors
    );
  }

  // spouse (optional; if provided, grossPay is required)
  let spouse: PayStubData = { ...BLANK_FINANCIAL_INPUTS.spouse };
  if (rawInputsObj.spouse === undefined) {
    defaultedFields.push('spouse');
  } else if (!isPlainObject(rawInputsObj.spouse)) {
    errors.push({
      path: `${basePath}.spouse`,
      message: '"spouse" must be an object.',
    });
  } else {
    spouse = parsePayStubData(
      rawInputsObj.spouse,
      'spouse',
      `${basePath}.spouse`,
      defaultedFields,
      errors
    );
  }

  const sCorpK1Profit = readNumber(
    rawInputsObj,
    'sCorpK1Profit',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.sCorpK1Profit, min: 0, defaultedFields },
    errors
  );
  const sCorpEmployer401k = readNumber(
    rawInputsObj,
    'sCorpEmployer401k',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.sCorpEmployer401k, min: 0, defaultedFields },
    errors
  );
  const spouseEmployerType = readEnum(
    rawInputsObj,
    'spouseEmployerType',
    basePath,
    SPOUSE_EMPLOYER_TYPES,
    BLANK_FINANCIAL_INPUTS.spouseEmployerType,
    defaultedFields,
    errors
  );
  let spouseHasEsiOffer = readBoolean(
    rawInputsObj,
    'spouseHasEsiOffer',
    basePath,
    BLANK_FINANCIAL_INPUTS.spouseHasEsiOffer,
    defaultedFields,
    errors
  );

  const otherIncome = readNumber(
    rawInputsObj,
    'otherIncome',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.otherIncome, min: 0, defaultedFields },
    errors
  );
  const taxExemptInterest = readNumber(
    rawInputsObj,
    'taxExemptInterest',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.taxExemptInterest, min: 0, defaultedFields },
    errors
  );
  const nonTaxableSocialSecurity = readNumber(
    rawInputsObj,
    'nonTaxableSocialSecurity',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.nonTaxableSocialSecurity, min: 0, defaultedFields },
    errors
  );
  const capitalLosses = readNumber(
    rawInputsObj,
    'capitalLosses',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.capitalLosses, min: 0, defaultedFields },
    errors
  );

  const marginalTaxRate = readNumber(
    rawInputsObj,
    'marginalTaxRate',
    basePath,
    { required: true, min: 0, max: 100 },
    errors
  );
  const stateTaxRate = readNumber(
    rawInputsObj,
    'stateTaxRate',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.stateTaxRate, min: 0, max: 100, defaultedFields },
    errors
  );
  const includeQBI = readBoolean(
    rawInputsObj,
    'includeQBI',
    basePath,
    BLANK_FINANCIAL_INPUTS.includeQBI,
    defaultedFields,
    errors
  );

  const annualPremium = readNumber(
    rawInputsObj,
    'annualPremium',
    basePath,
    { required: true, min: 0 },
    errors
  );
  const planDeductible = readNumber(
    rawInputsObj,
    'planDeductible',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.planDeductible, min: 0, defaultedFields },
    errors
  );
  const planOOPMax = readNumber(
    rawInputsObj,
    'planOOPMax',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.planOOPMax, min: 0, defaultedFields },
    errors
  );
  const planCoinsurance = readNumber(
    rawInputsObj,
    'planCoinsurance',
    basePath,
    {
      defaultValue: BLANK_FINANCIAL_INPUTS.planCoinsurance,
      min: 0,
      max: 100,
      defaultedFields,
    },
    errors
  );

  const useSeparateAcaPlan = readBoolean(
    rawInputsObj,
    'useSeparateAcaPlan',
    basePath,
    BLANK_FINANCIAL_INPUTS.useSeparateAcaPlan,
    defaultedFields,
    errors
  );

  let acaPlan: PlanDetails = {
    annualPremium,
    planDeductible,
    planOOPMax,
    planCoinsurance,
  };

  if (rawInputsObj.acaPlan === undefined) {
    if (useSeparateAcaPlan) {
      errors.push({
        path: `${basePath}.acaPlan`,
        message: '"acaPlan" is required when "useSeparateAcaPlan" is true.',
      });
    } else {
      defaultedFields.push('acaPlan');
    }
  } else if (!isPlainObject(rawInputsObj.acaPlan)) {
    errors.push({
      path: `${basePath}.acaPlan`,
      message: '"acaPlan" must be an object.',
    });
  } else {
    acaPlan = parsePlanDetails(
      rawInputsObj.acaPlan,
      `${basePath}.acaPlan`,
      defaultedFields,
      errors
    );
  }

  const fplRegion = readEnum(
    rawInputsObj,
    'fplRegion',
    basePath,
    FPL_REGIONS,
    BLANK_FINANCIAL_INPUTS.fplRegion,
    defaultedFields,
    errors
  );
  const householdSize = readNumber(
    rawInputsObj,
    'householdSize',
    basePath,
    { required: true, min: 1, integer: true, defaultValue: 1 },
    errors
  );
  const subsidyScenario = readEnum(
    rawInputsObj,
    'subsidyScenario',
    basePath,
    SUBSIDY_SCENARIOS,
    BLANK_FINANCIAL_INPUTS.subsidyScenario,
    defaultedFields,
    errors
  );
  const subsidyCalcMode = readEnum(
    rawInputsObj,
    'subsidyCalcMode',
    basePath,
    SUBSIDY_CALC_MODES,
    BLANK_FINANCIAL_INPUTS.subsidyCalcMode,
    defaultedFields,
    errors
  );
  const benchmarkSilverPremium = readNumber(
    rawInputsObj,
    'benchmarkSilverPremium',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.benchmarkSilverPremium, min: 0, defaultedFields },
    errors
  );
  const estimatedSubsidy = readNumber(
    rawInputsObj,
    'estimatedSubsidy',
    basePath,
    { defaultValue: BLANK_FINANCIAL_INPUTS.estimatedSubsidy, min: 0, defaultedFields },
    errors
  );
  const applySehiToAca = readBoolean(
    rawInputsObj,
    'applySehiToAca',
    basePath,
    BLANK_FINANCIAL_INPUTS.applySehiToAca,
    defaultedFields,
    errors
  );

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      warnings,
      defaultedFields,
    };
  }

  // Cross-field semantic checks & normalizations
  if (taxYear !== undefined && taxYear !== SUPPORTED_TAX_YEAR) {
    warnings.push({
      path: '$.taxYear',
      message: `taxYear is ${taxYear}, while this calculator models ${SUPPORTED_TAX_YEAR} statutory limits and HHS FPL baselines.`,
    });
  }

  if (spouseEmployerType === 'scorp' && spouseHasEsiOffer) {
    spouseHasEsiOffer = false;
    warnings.push({
      path: `${basePath}.spouseHasEsiOffer`,
      message:
        '"spouseHasEsiOffer" was reset to false because "spouseEmployerType" is "scorp" (IRC § 318 attributed S-Corp spouse).',
    });
  }

  if (planOOPMax > 0 && planOOPMax < planDeductible) {
    warnings.push({
      path: `${basePath}.planOOPMax`,
      message: `Primary plan OOP Max ($${planOOPMax.toLocaleString()}) is less than Deductible ($${planDeductible.toLocaleString()}).`,
    });
  }

  if (useSeparateAcaPlan && acaPlan.planOOPMax > 0 && acaPlan.planOOPMax < acaPlan.planDeductible) {
    warnings.push({
      path: `${basePath}.acaPlan.planOOPMax`,
      message: `Separate ACA plan OOP Max ($${acaPlan.planOOPMax.toLocaleString()}) is less than Deductible ($${acaPlan.planDeductible.toLocaleString()}).`,
    });
  }

  if (subsidyCalcMode === 'auto' && benchmarkSilverPremium === 0) {
    warnings.push({
      path: `${basePath}.benchmarkSilverPremium`,
      message:
        'subsidyCalcMode is "auto" with benchmarkSilverPremium = $0; Form 8962 dynamic mode will compute $0 PTC.',
    });
  }

  if (subsidyCalcMode === 'manual' && rawInputsObj.estimatedSubsidy === undefined) {
    warnings.push({
      path: `${basePath}.estimatedSubsidy`,
      message:
        'subsidyCalcMode is "manual" without "estimatedSubsidy"; manual ACA subsidy defaulted to $0.',
    });
  }

  if (
    householdSize === 1 &&
    (spouse.grossPay > 0 || spouse.preTax401k > 0 || spouse.hsaNonTaxable > 0)
  ) {
    warnings.push({
      path: `${basePath}.householdSize`,
      message:
        'householdSize is 1 even though spouse pay/contributions are non-zero; verify Form 1040 household size.',
    });
  }

  const inputs: FinancialInputs = {
    sCorpOwner,
    spouse,
    sCorpK1Profit,
    sCorpEmployer401k,
    spouseEmployerType,
    spouseHasEsiOffer,
    otherIncome,
    taxExemptInterest,
    nonTaxableSocialSecurity,
    capitalLosses,
    marginalTaxRate,
    stateTaxRate,
    includeQBI,
    annualPremium,
    planDeductible,
    planOOPMax,
    planCoinsurance,
    useSeparateAcaPlan,
    acaPlan,
    fplRegion,
    householdSize,
    subsidyScenario,
    subsidyCalcMode,
    benchmarkSilverPremium,
    estimatedSubsidy,
    applySehiToAca,
  };

  return {
    ok: true,
    inputs,
    metadata,
    taxYear,
    errors,
    warnings,
    defaultedFields,
  };
}
