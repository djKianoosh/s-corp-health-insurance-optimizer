import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  FPL_2027_STATES,
  FinancialInputs,
  InputDocumentMetadata,
} from '../types';
import {
  ValidationIssue,
  buildExportFilename,
  exportInputsToDocument,
  getBlankTemplateDocument,
  getInputSchemaJson,
  parseAndValidateInputsJson,
  serializeInputsDocument,
} from '../services/inputSchema';

export type JsonModalTab = 'import' | 'export' | 'schema';

interface InputJsonModalProps {
  isOpen: boolean;
  initialTab: JsonModalTab;
  currentInputs: FinancialInputs;
  currentMetadata?: InputDocumentMetadata;
  onImport: (result: {
    inputs: FinancialInputs;
    metadata?: InputDocumentMetadata;
    warnings: ValidationIssue[];
    defaultedFields: string[];
  }) => void;
  onClose: () => void;
}

function triggerJsonDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const InputJsonModal: React.FC<InputJsonModalProps> = ({
  isOpen,
  initialTab,
  currentInputs,
  currentMetadata,
  onImport,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<JsonModalTab>(initialTab);
  const [importText, setImportText] = useState('');
  const [importFileError, setImportFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [exportLabel, setExportLabel] = useState('');
  const [exportNotes, setExportNotes] = useState('');

  const [copiedTarget, setCopiedTarget] = useState<'export' | 'schema' | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setExportLabel(currentMetadata?.label ?? '');
      setExportNotes(currentMetadata?.notes ?? '');
      setImportFileError(null);
      setCopyError(null);
      setCopiedTarget(null);
    }
  }, [isOpen, initialTab, currentMetadata]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const validation = useMemo(() => {
    if (!importText.trim()) return null;
    return parseAndValidateInputsJson(importText);
  }, [importText]);

  const exportJsonPreview = useMemo(() => {
    if (!isOpen || activeTab !== 'export') return '';
    return serializeInputsDocument(currentInputs, {
      label: exportLabel,
      notes: exportNotes,
    });
  }, [isOpen, activeTab, currentInputs, exportLabel, exportNotes]);

  const schemaJsonText = useMemo(() => getInputSchemaJson(), []);

  if (!isOpen) return null;

  const handleCopy = async (text: string, target: 'export' | 'schema') => {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((prev) => (prev === target ? null : prev));
      }, 2000);
    } catch {
      setCopyError('Clipboard access failed in this browser context. Use Download instead.');
    }
  };

  const handleFileLoad = async (file: File | undefined) => {
    if (!file) return;
    setImportFileError(null);
    try {
      const content = await file.text();
      setImportText(content);
    } catch {
      setImportFileError(`Could not read file "${file.name}".`);
    }
  };

  const handleApplyImport = () => {
    if (!validation?.ok || !validation.inputs) return;
    onImport({
      inputs: validation.inputs,
      metadata: validation.metadata,
      warnings: validation.warnings,
      defaultedFields: validation.defaultedFields,
    });
    onClose();
  };

  const handleLoadCurrentIntoImport = () => {
    setImportFileError(null);
    const doc = exportInputsToDocument(currentInputs, currentMetadata);
    setImportText(JSON.stringify(doc, null, 2) + '\n');
  };

  const handleLoadBlankTemplateIntoImport = () => {
    setImportFileError(null);
    setImportText(JSON.stringify(getBlankTemplateDocument(), null, 2) + '\n');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
              <FileJson className="w-5 h-5" />
            </div>
            <div>
              <h2 id="json-modal-title" className="text-lg font-bold text-slate-900">
                JSON Financial Input Profile (v1.0)
              </h2>
              <p className="text-xs text-slate-500">
                Import, export, or inspect the JSON Schema to load inputs from offline financial reviews
              </p>
            </div>
          </div>
          <button
            id="btn-close-json-modal"
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-full transition-colors"
            aria-label="Close JSON profile modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 bg-white flex gap-2">
          <button
            id="tab-import-json"
            type="button"
            onClick={() => setActiveTab('import')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'import'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            id="tab-export-json"
            type="button"
            onClick={() => setActiveTab('export')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'export'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            id="tab-schema-json"
            type="button"
            onClick={() => setActiveTab('schema')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'schema'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Schema &amp; Template</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'import' && (
            <>
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  void handleFileLoad(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/70'
                    : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="import-json-file-input"
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleFileLoad(file);
                    e.target.value = '';
                  }}
                />
                <div className="flex flex-col items-center gap-1 text-xs text-slate-600">
                  <Upload className="w-5 h-5 text-blue-600" />
                  <span>
                    <strong className="text-blue-700">Click to upload</strong> or drag &amp; drop a{' '}
                    <code className="px-1 py-0.5 bg-slate-100 rounded text-[11px]">.json</code>{' '}
                    input profile
                  </span>
                </div>
              </div>

              {importFileError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{importFileError}</span>
                </div>
              )}

              {/* Quick Actions + Paste Textarea */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="import-json-textarea"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Or Paste / Edit JSON Payload
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      id="btn-load-current-json"
                      type="button"
                      onClick={handleLoadCurrentIntoImport}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                      Load Current
                    </button>
                    <button
                      id="btn-load-template-json"
                      type="button"
                      onClick={handleLoadBlankTemplateIntoImport}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                      Load Blank Template
                    </button>
                    <button
                      id="btn-clear-import-json"
                      type="button"
                      onClick={() => {
                        setImportText('');
                        setImportFileError(null);
                      }}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-500"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <textarea
                  id="import-json-textarea"
                  value={importText}
                  onChange={(e) => {
                    setImportText(e.target.value);
                    setImportFileError(null);
                  }}
                  rows={9}
                  spellCheck={false}
                  placeholder='{ "schemaVersion": "1.0", "taxYear": 2027, "inputs": { ... } }'
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs font-mono text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
              </div>

              {/* Validation Output */}
              {validation && !validation.ok && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-red-900">
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>
                      Validation failed ({validation.errors.length}{' '}
                      {validation.errors.length === 1 ? 'error' : 'errors'})
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-red-800 max-h-40 overflow-y-auto">
                    {validation.errors.map((err, idx) => (
                      <li key={`${err.path}-${idx}`} className="font-mono text-[11px]">
                        <span className="font-semibold text-red-950">{err.path}:</span>{' '}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {validation?.ok && validation.inputs && (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Valid v1.0 Input Profile Ready to Load</span>
                    </div>
                    {validation.taxYear && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800">
                        Tax Year {validation.taxYear}
                      </span>
                    )}
                  </div>

                  {validation.metadata?.label && (
                    <div className="text-xs text-emerald-950 bg-white/80 rounded p-2 border border-emerald-200/80">
                      <div className="font-semibold">{validation.metadata.label}</div>
                      {validation.metadata.notes && (
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {validation.metadata.notes}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="bg-white/90 rounded p-2 border border-emerald-100">
                      <div className="text-slate-500">Owner W-2 / K-1</div>
                      <div className="font-mono font-semibold text-slate-900">
                        ${validation.inputs.sCorpOwner.grossPay.toLocaleString()} / $
                        {validation.inputs.sCorpK1Profit.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-white/90 rounded p-2 border border-emerald-100">
                      <div className="text-slate-500">Spouse W-2</div>
                      <div className="font-mono font-semibold text-slate-900">
                        ${validation.inputs.spouse.grossPay.toLocaleString()} (
                        {validation.inputs.spouseEmployerType === 'scorp' ? 'S-Corp' : 'Outside'})
                      </div>
                    </div>
                    <div className="bg-white/90 rounded p-2 border border-emerald-100">
                      <div className="text-slate-500">Household &amp; Region</div>
                      <div className="font-mono font-semibold text-slate-900">
                        Size {validation.inputs.householdSize} ·{' '}
                        {FPL_2027_STATES[validation.inputs.fplRegion].label.split(' ')[0]}
                      </div>
                    </div>
                    <div className="bg-white/90 rounded p-2 border border-emerald-100">
                      <div className="text-slate-500">Primary Premium</div>
                      <div className="font-mono font-semibold text-slate-900">
                        ${validation.inputs.annualPremium.toLocaleString()}/yr
                        {validation.inputs.useSeparateAcaPlan ? ' (+ACA)' : ''}
                      </div>
                    </div>
                    <div className="bg-white/90 rounded p-2 border border-emerald-100">
                      <div className="text-slate-500">Tax Rates</div>
                      <div className="font-mono font-semibold text-slate-900">
                        {validation.inputs.marginalTaxRate}% Fed / {validation.inputs.stateTaxRate}%
                        St{validation.inputs.includeQBI ? ' (QBI)' : ''}
                      </div>
                    </div>
                    <div className="bg-white/90 rounded p-2 border border-emerald-100">
                      <div className="text-slate-500">ACA Mode</div>
                      <div className="font-mono font-semibold text-slate-900">
                        {validation.inputs.subsidyCalcMode === 'auto' ? 'SLCSP' : 'Manual'} ·{' '}
                        {validation.inputs.subsidyScenario === 'strict_cliff'
                          ? '400% Cliff'
                          : 'Extended'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {validation?.ok &&
                (validation.warnings.length > 0 || validation.defaultedFields.length > 0) && (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-900">
                    <div className="flex items-center gap-2 font-bold">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Import Notices</span>
                    </div>
                    {validation.warnings.length > 0 && (
                      <ul className="space-y-1 text-[11px] list-disc pl-4">
                        {validation.warnings.map((w, idx) => (
                          <li key={`${w.path}-${idx}`}>
                            <span className="font-mono font-semibold">{w.path}:</span> {w.message}
                          </li>
                        ))}
                      </ul>
                    )}
                    {validation.defaultedFields.length > 0 && (
                      <p className="text-[11px] text-amber-800">
                        <strong>Defaulted optional fields ({validation.defaultedFields.length}):</strong>{' '}
                        <span className="font-mono">{validation.defaultedFields.join(', ')}</span>
                      </p>
                    )}
                  </div>
                )}
            </>
          )}

          {activeTab === 'export' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="export-label-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Scenario Label (Optional)
                  </label>
                  <input
                    id="export-label-input"
                    type="text"
                    maxLength={120}
                    value={exportLabel}
                    onChange={(e) => setExportLabel(e.target.value)}
                    placeholder="e.g., 2027 Q3 Bookkeeping Review"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="export-notes-textarea"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Notes / Report References (Optional)
                  </label>
                  <textarea
                    id="export-notes-textarea"
                    rows={2}
                    maxLength={2000}
                    value={exportNotes}
                    onChange={(e) => setExportNotes(e.target.value)}
                    placeholder="e.g., Pulled from QuickBooks P&L + Gusto YTD payroll..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>
              </div>

              {copyError && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {copyError}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Formatted v1.0 JSON Preview
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      id="btn-copy-export-json"
                      type="button"
                      onClick={() => void handleCopy(exportJsonPreview, 'export')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                    >
                      {copiedTarget === 'export' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy JSON</span>
                        </>
                      )}
                    </button>
                    <button
                      id="btn-download-export-json"
                      type="button"
                      onClick={() =>
                        triggerJsonDownload(buildExportFilename(exportLabel), exportJsonPreview)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .json</span>
                    </button>
                  </div>
                </div>
                <pre className="w-full max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-4 text-[11px] font-mono leading-relaxed">
                  {exportJsonPreview}
                </pre>
              </div>
            </>
          )}

          {activeTab === 'schema' && (
            <>
              <div className="p-3.5 rounded-lg bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-950 space-y-1.5">
                <p className="font-semibold">
                  Offline Financial Review → JSON Profile Workflow (JSON Schema Draft 2020-12)
                </p>
                <p className="text-indigo-900 leading-relaxed">
                  Use{' '}
                  <code className="px-1 py-0.5 bg-white/80 rounded border border-indigo-200 font-mono text-[11px]">
                    financial-inputs.v1.schema.json
                  </code>{' '}
                  with your financial reports (W-2s, Form 1120-S Schedule K-1, 1099s, and ACA
                  Marketplace SLCSP quotes) to generate a schema-compliant JSON file via script or
                  AI assistant, or enable autocomplete &amp; inline validation in VS Code.
                </p>
              </div>

              {copyError && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {copyError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  id="btn-copy-schema-json"
                  type="button"
                  onClick={() => void handleCopy(schemaJsonText, 'schema')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                >
                  {copiedTarget === 'schema' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Schema Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy JSON Schema</span>
                    </>
                  )}
                </button>
                <button
                  id="btn-download-schema-json"
                  type="button"
                  onClick={() =>
                    triggerJsonDownload('financial-inputs.v1.schema.json', schemaJsonText)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Schema (.schema.json)</span>
                </button>
                <button
                  id="btn-download-template-json"
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      'scorp-optimizer-2027-template.json',
                      JSON.stringify(getBlankTemplateDocument(), null, 2) + '\n'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Blank Template (.json)</span>
                </button>
              </div>

              <pre className="w-full max-h-80 overflow-auto rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-4 text-[11px] font-mono leading-relaxed">
                {schemaJsonText}
              </pre>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            100% client-side validation · No data leaves your browser
          </span>
          <div className="flex items-center gap-2">
            <button
              id="btn-cancel-json-modal"
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700"
            >
              Close
            </button>
            {activeTab === 'import' && (
              <button
                id="btn-apply-imported-json"
                type="button"
                disabled={!validation?.ok || !validation.inputs}
                onClick={handleApplyImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Apply Inputs to Optimizer</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
