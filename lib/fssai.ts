import type { FssaiValidationResult } from "@/lib/types";

/**
 * Validates a 14-digit FSSAI license number against the Uttarakhand FoSCoS format.
 * Regex: ^[1-3]05\d{11}$
 * - Digit 1: Category (1 = Central, 2 = State, 3 = Registration)
 * - Digits 2-3: State code (05 = Uttarakhand)
 * - Digits 4-14: 11-digit registration/year/authority/serial sequence
 */
export const UTTARAKHAND_FSSAI_REGEX = /^[1-3]05\d{11}$/;
const GENERIC_FSSAI_REGEX = /^\d{14}$/;

const CATEGORY_MAP: Record<string, string> = {
  "1": "Central License",
  "2": "State License",
  "3": "Basic Registration",
};

export function validateFssaiLicense(raw: string): FssaiValidationResult {
  const license = raw.replace(/\s+/g, "").trim();

  if (!GENERIC_FSSAI_REGEX.test(license)) {
    return {
      license,
      isValid: false,
      isUttarakhandFormat: false,
      categoryCode: null,
      categoryLabel: "Invalid length/digits",
      stateCode: null,
      stateLabel: "Unknown",
      statusNote: "FSSAI license must be exactly 14 digits.",
    };
  }

  const categoryCode = license.slice(0, 1);
  const stateCode = license.slice(1, 3);
  const isUttarakhandFormat = UTTARAKHAND_FSSAI_REGEX.test(license);
  const categoryLabel = CATEGORY_MAP[categoryCode] ?? `Unknown (${categoryCode})`;
  const stateLabel = stateCode === "05" ? "Uttarakhand (05)" : `Other State Code (${stateCode})`;

  return {
    license,
    isValid: true,
    isUttarakhandFormat,
    categoryCode,
    categoryLabel,
    stateCode,
    stateLabel,
    statusNote: isUttarakhandFormat
      ? "Matches FoSCoS Uttarakhand 14-digit format. Verify live status on foscos.fssai.gov.in."
      : `Valid 14-digit number, but state code is ${stateCode} (expected 05 for Uttarakhand) or category outside 1–3.`,
  };
}
