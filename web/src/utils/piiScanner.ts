export type PiiType =
  | "EMAIL"
  | "PHONE"
  | "SSN"
  | "CREDIT_CARD"
  | "DATE"
  | "IP_ADDRESS"
  | "URL_IDENTIFIER"
  | "MANUAL";

export interface PiiFinding {
  id: string;
  type: PiiType;
  originalValue: string;
  placeholder: string;
  start: number;
  end: number;
}

export interface PiiScanResult {
  originalText: string;
  sanitizedText: string;
  findings: PiiFinding[];
  counts: Record<PiiType, number>;
}

interface DetectionRule {
  type: Exclude<PiiType, "URL_IDENTIFIER" | "MANUAL">;
  pattern: RegExp;
}

const DETECTION_RULES: DetectionRule[] = [
  {
    type: "EMAIL",
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    type: "PHONE",
    pattern:
      /(?<!\d)(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g,
  },
  {
    type: "SSN",
    pattern:
      /(?<![\d-])(?:(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}|(?!000|666|9\d{2})\d{3} (?!00)\d{2} (?!0000)\d{4}|(?!000|666|9\d{2})\d{3}(?!00)\d{2}(?!0000)\d{4})(?![\d-])/g,
  },
  {
    type: "CREDIT_CARD",
    pattern: /(?<!\d)(?:\d[ -]*?){13,19}(?!\d)/g,
  },
  {
    type: "IP_ADDRESS",
    pattern:
      /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
  },
  {
    type: "DATE",
    pattern:
      /\b(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\d|3[01])[/-](?:19|20)?\d{2}\b/g,
  },
];

const SENSITIVE_URL_PARAMETER_PATTERN =
  /([?&](?:grpNumber|groupNumber|groupId|memberId|memberNumber|subscriberId|subscriberNumber|policyId|policyNumber|accountId|accountNumber|customerId|customerNumber|patientId|claimId|employeeId|insuredId)=)([^&#\s]+)/gi;

const PII_TYPES: PiiType[] = [
  "EMAIL",
  "PHONE",
  "SSN",
  "CREDIT_CARD",
  "DATE",
  "IP_ADDRESS",
  "URL_IDENTIFIER",
  "MANUAL",
];

function createEmptyCounts(): Record<PiiType, number> {
  return {
    EMAIL: 0,
    PHONE: 0,
    SSN: 0,
    CREDIT_CARD: 0,
    DATE: 0,
    IP_ADDRESS: 0,
    URL_IDENTIFIER: 0,
    MANUAL: 0,
  };
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function passesLuhnCheck(value: string): boolean {
  const digits = digitsOnly(value);

  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  if (/^(\d)\1+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);

    if (shouldDouble) {
      digit *= 2;

      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

function isValidFinding(type: PiiType, value: string): boolean {
  if (type === "CREDIT_CARD") {
    return passesLuhnCheck(value);
  }

  return true;
}

function overlapsExistingFinding(
  start: number,
  end: number,
  findings: PiiFinding[],
): boolean {
  return findings.some(
    (finding) => start < finding.end && end > finding.start,
  );
}

function addFinding(
  findings: PiiFinding[],
  counts: Record<PiiType, number>,
  type: PiiType,
  originalValue: string,
  start: number,
  end: number,
) {
  if (overlapsExistingFinding(start, end, findings)) {
    return;
  }

  counts[type] += 1;

  const placeholder = `[${type}_${counts[type]}]`;

  findings.push({
    id: `${type}-${start}-${end}`,
    type,
    originalValue,
    placeholder,
    start,
    end,
  });
}

function detectPatternBasedPii(
  text: string,
  findings: PiiFinding[],
  counts: Record<PiiType, number>,
) {
  for (const rule of DETECTION_RULES) {
    const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);

    for (const match of text.matchAll(pattern)) {
      const originalValue = match[0];
      const start = match.index;

      if (start === undefined) {
        continue;
      }

      const end = start + originalValue.length;

      if (!isValidFinding(rule.type, originalValue)) {
        continue;
      }

      addFinding(
        findings,
        counts,
        rule.type,
        originalValue,
        start,
        end,
      );
    }
  }
}

function detectSensitiveUrlParameters(
  text: string,
  findings: PiiFinding[],
  counts: Record<PiiType, number>,
) {
  const pattern = new RegExp(
    SENSITIVE_URL_PARAMETER_PATTERN.source,
    SENSITIVE_URL_PARAMETER_PATTERN.flags,
  );

  for (const match of text.matchAll(pattern)) {
    const completeMatchStart = match.index;
    const parameterPrefix = match[1];
    const parameterValue = match[2];

    if (completeMatchStart === undefined || !parameterValue) {
      continue;
    }

    const start = completeMatchStart + parameterPrefix.length;
    const end = start + parameterValue.length;

    addFinding(
      findings,
      counts,
      "URL_IDENTIFIER",
      parameterValue,
      start,
      end,
    );
  }
}

function normalizeManualValues(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter((value) => value.length >= 2),
    ),
  ).sort((first, second) => second.length - first.length);
}

function detectManualValues(
  text: string,
  manualValues: string[],
  findings: PiiFinding[],
  counts: Record<PiiType, number>,
) {
  const normalizedValues = normalizeManualValues(manualValues);
  const lowerText = text.toLowerCase();

  for (const manualValue of normalizedValues) {
    const lowerManualValue = manualValue.toLowerCase();
    let searchFrom = 0;

    while (searchFrom < text.length) {
      const start = lowerText.indexOf(lowerManualValue, searchFrom);

      if (start === -1) {
        break;
      }

      const end = start + manualValue.length;
      const originalValue = text.slice(start, end);

      addFinding(
        findings,
        counts,
        "MANUAL",
        originalValue,
        start,
        end,
      );

      searchFrom = end;
    }
  }
}

function createSanitizedText(
  text: string,
  findings: PiiFinding[],
): string {
  let sanitizedText = text;

  const findingsFromEnd = [...findings].sort(
    (first, second) => second.start - first.start,
  );

  for (const finding of findingsFromEnd) {
    sanitizedText =
      sanitizedText.slice(0, finding.start) +
      finding.placeholder +
      sanitizedText.slice(finding.end);
  }

  return sanitizedText;
}

export function scanForPii(
  text: string,
  manualValues: string[] = [],
): PiiScanResult {
  const findings: PiiFinding[] = [];
  const counts = createEmptyCounts();

  detectPatternBasedPii(text, findings, counts);
  detectSensitiveUrlParameters(text, findings, counts);
  detectManualValues(text, manualValues, findings, counts);

  findings.sort((first, second) => first.start - second.start);

  for (const type of PII_TYPES) {
    counts[type] = findings.filter(
      (finding) => finding.type === type,
    ).length;
  }

  return {
    originalText: text,
    sanitizedText: createSanitizedText(text, findings),
    findings,
    counts,
  };
}