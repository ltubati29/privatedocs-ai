import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { extractDocumentText } from "../utils/extractDocumentText";
import {
  scanForPii,
  type PiiFinding,
  type PiiScanResult,
  type PiiType,
} from "../utils/piiScanner";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const PII_LABELS: Record<PiiType, string> = {
  EMAIL: "Email",
  PHONE: "Phone",
  SSN: "Social Security number",
  CREDIT_CARD: "Credit card",
  DATE: "Date",
  IP_ADDRESS: "IP address",
  URL_IDENTIFIER: "URL identifier",
  MANUAL: "User-marked value",
};

interface AnalyzeResponse {
  analysis: string;
  model: string;
  privacy: {
    originalDocumentReceived: boolean;
    sanitizedTextOnly: boolean;
    redactedValuesReconstructionAllowed: boolean;
  };
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:3001";

function UploadCard() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [scanResult, setScanResult] = useState<PiiScanResult | null>(null);
  const [showSensitiveValues, setShowSensitiveValues] = useState(false);
  const [manualRedactions, setManualRedactions] = useState("");
  const [privacyConfirmed, setPrivacyConfirmed] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analysisModel, setAnalysisModel] = useState("");
  const [analysisError, setAnalysisError] = useState("");

  function resetDocumentResults() {
    setExtractedText("");
    setScanResult(null);
    setShowSensitiveValues(false);
    setManualRedactions("");
    setPrivacyConfirmed(false);
    setIsAnalyzing(false);
    setAnalysis("");
    setAnalysisModel("");
    setAnalysisError("");
  }

  function validateAndSelectFile(file: File) {
    setError("");
    resetDocumentResults();

    const allowedTypes = ["application/pdf", "text/plain"];
    const allowedExtensions = [".pdf", ".txt"];
    const fileName = file.name.toLowerCase();

    const hasAllowedType = allowedTypes.includes(file.type);
    const hasAllowedExtension = allowedExtensions.some((extension) =>
      fileName.endsWith(extension),
    );

    if (!hasAllowedType && !hasAllowedExtension) {
      setSelectedFile(null);
      setError("Please select a PDF or TXT file.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setError("The selected file must be smaller than 10 MB.");
      return;
    }

    setSelectedFile(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      validateAndSelectFile(file);
    }
  }

  function handleChooseDocument() {
    fileInputRef.current?.click();
  }

  async function handleContinue() {
    if (!selectedFile) {
      setError("Please select a document first.");
      return;
    }

    setError("");
    resetDocumentResults();
    setIsExtracting(true);

    try {
      const text = await extractDocumentText(selectedFile);
      const cleanedText = text.trim();

      if (!cleanedText) {
        setError(
          "No readable text was found. This PDF may contain scanned images instead of selectable text.",
        );
        return;
      }

      setExtractedText(cleanedText);
    } catch (caughtError) {
      console.error("Document extraction failed:", caughtError);

      setError(
        "We could not read this document. Please try another PDF or TXT file.",
      );
    } finally {
      setIsExtracting(false);
    }
  }

  function getManualRedactionValues(): string[] {
    return manualRedactions
      .split("\n")
      .map((value) => value.trim())
      .filter(Boolean);
  }

  function handleScanForPii() {
    if (!extractedText) {
      setError("Extract the document text before running the privacy scan.");
      return;
    }

    setError("");
    setPrivacyConfirmed(false);

    const manualValues = getManualRedactionValues();

    setScanResult(scanForPii(extractedText, manualValues));
  }

  function handleManualRedactionsChange(
    event: ChangeEvent<HTMLTextAreaElement>,
  ) {
    setManualRedactions(event.target.value);
    setScanResult(null);
    setPrivacyConfirmed(false);
    setAnalysis("");
    setAnalysisModel("");
    setAnalysisError("");
  }

  async function handleAnalyzeSanitizedText() {
    if (!scanResult) {
      setAnalysisError("Run the privacy scan before requesting AI analysis.");
      return;
    }

    if (!privacyConfirmed) {
      setAnalysisError(
        "Confirm that you reviewed the sanitized text before continuing.",
      );
      return;
    }

    setError("");
    setAnalysisError("");
    setAnalysis("");
    setAnalysisModel("");
    setIsAnalyzing(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sanitizedText: scanResult.sanitizedText,
        }),
      });

      const responseBody = (await response.json()) as
        | AnalyzeResponse
        | { error?: string };

      if (!response.ok) {
        const message =
          "error" in responseBody && responseBody.error
            ? responseBody.error
            : "The AI analysis request failed.";

        throw new Error(message);
      }

      if (!("analysis" in responseBody) || !responseBody.analysis.trim()) {
        throw new Error("Gemini returned an empty analysis.");
      }

      setAnalysis(responseBody.analysis.trim());
      setAnalysisModel(responseBody.model);
    } catch (caughtError) {
      console.error("AI analysis failed:", caughtError);

      setAnalysisError(
        caughtError instanceof Error
          ? caughtError.message
          : "The document could not be analyzed. Please try again.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleRemoveFile() {
    setSelectedFile(null);
    setError("");
    resetDocumentResults();
    setIsExtracting(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) {
      return `${bytes} bytes`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function renderFindingValue(finding: PiiFinding) {
    if (showSensitiveValues) {
      return finding.originalValue;
    }

    return "••••••••••";
  }

  return (
    <section className="bg-slate-100 px-6 pb-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-[30px] border border-white bg-white/80 p-4 shadow-2xl shadow-slate-300/40 backdrop-blur">
          <div className="rounded-[24px] border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Analyze a document
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Upload a PDF or TXT file up to 10 MB
                </p>
              </div>

              <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                Privacy protected
              </span>
            </div>

            <input
              ref={fileInputRef}
              accept=".pdf,.txt,application/pdf,text/plain"
              className="hidden"
              onChange={handleFileChange}
              type="file"
            />

            {!selectedFile ? (
              <button
                className="mt-6 flex min-h-72 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-indigo-200 bg-indigo-50/60 px-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50"
                onClick={handleChooseDocument}
                type="button"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-lg shadow-indigo-100">
                  <UploadCloud size={30} />
                </span>

                <span className="mt-5 text-xl font-bold text-slate-900">
                  Choose your document
                </span>

                <span className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Your document will be scanned before any sanitized text
                  becomes eligible for AI analysis.
                </span>

                <span className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">
                  Choose document
                </span>
              </button>
            ) : (
              <div className="mt-6 rounded-3xl border border-indigo-200 bg-indigo-50/60 p-6">
                <div className="flex items-center gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
                    <FileText size={26} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">
                      {selectedFile.name}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>

                  <button
                    aria-label="Remove selected file"
                    className="rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-red-600"
                    onClick={handleRemoveFile}
                    type="button"
                  >
                    <X size={20} />
                  </button>
                </div>

                <button
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-400"
                  disabled={isExtracting}
                  onClick={handleContinue}
                  type="button"
                >
                  {isExtracting ? (
                    <>
                      <LoaderCircle className="animate-spin" size={19} />
                      Reading document...
                    </>
                  ) : (
                    "Continue to privacy scan"
                  )}
                </button>
              </div>
            )}

            {error && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </p>
            )}

            {extractedText && !scanResult && (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Document text extracted
                      </h3>

                      <p className="mt-1 text-sm text-slate-600">
                        The document was processed locally in your browser.
                      </p>
                    </div>

                    <span className="w-fit rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                      {extractedText.length.toLocaleString()} characters
                    </span>
                  </div>

                  <div className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-slate-700">
                      {extractedText}
                    </pre>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <div className="flex gap-3">
                    <AlertTriangle
                      className="mt-0.5 shrink-0 text-amber-600"
                      size={22}
                    />

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Add anything the automatic scanner might miss
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        Enter names, group numbers, member identifiers,
                        addresses or other sensitive values. Enter one value per
                        line.
                      </p>
                    </div>
                  </div>

                  <textarea
                    className="mt-4 min-h-36 w-full rounded-xl border border-amber-200 bg-white p-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    onChange={handleManualRedactionsChange}
                    placeholder={
                      "Example Person\nExample Dependent\n123456\n123 Example Street"
                    }
                    value={manualRedactions}
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    These values remain in the browser and are used only to
                    create the sanitized version.
                  </p>
                </div>

                <button
                  className="w-full rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-800"
                  onClick={handleScanForPii}
                  type="button"
                >
                  Scan and apply redactions
                </button>
              </div>
            )}

            {scanResult && (
              <div className="mt-6 space-y-6">
                <div
                  className={`rounded-2xl border p-5 ${
                    scanResult.findings.length > 0
                      ? "border-amber-200 bg-amber-50"
                      : "border-emerald-200 bg-emerald-50"
                  }`}
                >
                  <div className="flex gap-3">
                    {scanResult.findings.length > 0 ? (
                      <AlertTriangle
                        className="mt-0.5 shrink-0 text-amber-600"
                        size={22}
                      />
                    ) : (
                      <CheckCircle2
                        className="mt-0.5 shrink-0 text-emerald-600"
                        size={22}
                      />
                    )}

                    <div>
                      <h3 className="font-bold text-slate-900">
                        {scanResult.findings.length > 0
                          ? `${scanResult.findings.length} sensitive item${
                              scanResult.findings.length === 1 ? "" : "s"
                            } redacted`
                          : "No common sensitive patterns detected"}
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        Review the sanitized document carefully. Automated
                        detection can miss context-dependent information.
                      </p>
                    </div>
                  </div>
                </div>

                {scanResult.findings.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          Redacted information
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          Sensitive values are hidden by default.
                        </p>
                      </div>

                      <button
                        className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
                        onClick={() =>
                          setShowSensitiveValues((current) => !current)
                        }
                        type="button"
                      >
                        {showSensitiveValues ? (
                          <>
                            <EyeOff size={17} />
                            Hide values
                          </>
                        ) : (
                          <>
                            <Eye size={17} />
                            Review values
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {scanResult.findings.map((finding) => (
                        <div
                          className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                          key={finding.id}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                              {PII_LABELS[finding.type]}
                            </span>

                            <span className="text-xs font-semibold text-slate-400">
                              {finding.placeholder}
                            </span>
                          </div>

                          <p className="mt-3 break-all font-mono text-sm text-slate-700">
                            {renderFindingValue(finding)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-2xl border border-red-200 bg-red-50/40 p-5">
                    <h3 className="font-bold text-slate-900">
                      Original document
                    </h3>

                    <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border border-red-100 bg-white p-4">
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-slate-700">
                        {scanResult.originalText}
                      </pre>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                    <h3 className="font-bold text-slate-900">
                      Sanitized document
                    </h3>

                    <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border border-emerald-100 bg-white p-4">
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-6 text-slate-700">
                        {scanResult.sanitizedText}
                      </pre>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
                  <div className="flex gap-3">
                    <ShieldCheck
                      className="mt-0.5 shrink-0 text-indigo-600"
                      size={22}
                    />

                    <div>
                      <h3 className="font-bold text-slate-900">
                        Final privacy review required
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        Confirm that you reviewed the sanitized document and
                        that no sensitive information remains.
                      </p>
                    </div>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-200 bg-white p-4">
                    <input
                      checked={privacyConfirmed}
                      className="mt-1 h-4 w-4 accent-indigo-600"
                      onChange={(event) => {
                        setPrivacyConfirmed(event.target.checked);
                        setAnalysisError("");
                      }}
                      type="checkbox"
                    />

                    <span className="text-sm font-medium leading-6 text-slate-700">
                      I reviewed the sanitized text and confirm that it does not
                      contain personal or confidential information.
                    </span>
                  </label>

                  <button
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    disabled={!privacyConfirmed || isAnalyzing}
                    onClick={handleAnalyzeSanitizedText}
                    type="button"
                  >
                    {isAnalyzing ? (
                      <>
                        <LoaderCircle className="animate-spin" size={19} />
                        Analyzing sanitized document...
                      </>
                    ) : (
                      <>
                        <Sparkles size={19} />
                        Continue with sanitized text
                      </>
                    )}
                  </button>

                  {analysisError && (
                    <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                      {analysisError}
                    </p>
                  )}

                  <button
                    className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
                    onClick={() => {
                      setScanResult(null);
                      setPrivacyConfirmed(false);
                      setAnalysis("");
                      setAnalysisModel("");
                      setAnalysisError("");
                    }}
                    type="button"
                  >
                    Add or change manual redactions
                  </button>
                </div>
              </div>
            )}

            {analysis && (
              <div className="mt-6 rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6 shadow-sm">
                <div className="flex flex-col gap-3 border-b border-indigo-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                      <Sparkles size={22} />
                    </span>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        AI document analysis
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Generated only from the user-approved sanitized text.
                      </p>
                    </div>
                  </div>

                  <span className="w-fit rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm">
                    {analysisModel}
                  </span>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-slate-700">
                    {analysis}
                  </pre>
                </div>

                <div className="mt-4 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <ShieldCheck
                    className="mt-0.5 shrink-0 text-emerald-600"
                    size={21}
                  />
                  <div>
                    <p className="text-sm font-bold text-emerald-900">
                      Privacy boundary preserved
                    </p>
                    <p className="mt-1 text-xs leading-5 text-emerald-800">
                      The API request contained only the sanitized text. The
                      original document and the removed values were not sent to
                      Gemini.
                    </p>
                  </div>
                </div>

                <button
                  className="mt-4 w-full rounded-xl border border-indigo-200 bg-white px-5 py-3 font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isAnalyzing}
                  onClick={handleAnalyzeSanitizedText}
                  type="button"
                >
                  Generate analysis again
                </button>
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
              <div className="flex gap-3">
                <ShieldCheck
                  className="mt-0.5 shrink-0 text-emerald-600"
                  size={21}
                />

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Your original document stays private
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Only user-approved sanitized text can proceed to the AI
                    analysis stage. The original document is not stored on
                    Midnight.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default UploadCard;