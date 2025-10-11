import { encrypt, decrypt } from "./encryption";
import logger from "./logger";

const STORAGE_KEYS = {
  LICENSE_KEY: "orf_license_key",
  COMPANY_ID: "orf_company_id",
};

export interface LicenseCredentials {
  licenseKey: string;
  companyId: string;
}

export async function storeLicenseCredentials(
  credentials: LicenseCredentials
): Promise<void> {
  try {
    const encryptedLicenseKey = await encrypt(credentials.licenseKey);
    const encryptedCompanyId = await encrypt(credentials.companyId);

    localStorage.setItem(STORAGE_KEYS.LICENSE_KEY, encryptedLicenseKey);
    localStorage.setItem(STORAGE_KEYS.COMPANY_ID, encryptedCompanyId);

    logger.info("License credentials stored securely");
  } catch (error) {
    logger.error("Failed to store license credentials", error);
    throw new Error("Failed to store credentials securely");
  }
}

export async function getLicenseCredentials(): Promise<LicenseCredentials | null> {
  try {
    const encryptedLicenseKey = localStorage.getItem(STORAGE_KEYS.LICENSE_KEY);
    const encryptedCompanyId = localStorage.getItem(STORAGE_KEYS.COMPANY_ID);

    if (!encryptedLicenseKey || !encryptedCompanyId) {
      logger.info("No stored license credentials found");
      return null;
    }

    const licenseKey = await decrypt(encryptedLicenseKey);
    const companyId = await decrypt(encryptedCompanyId);

    return { licenseKey, companyId };
  } catch (error) {
    logger.error("Failed to retrieve license credentials", error);

    clearLicenseCredentials();
    return null;
  }
}

export function clearLicenseCredentials(): void {
  localStorage.removeItem(STORAGE_KEYS.LICENSE_KEY);
  localStorage.removeItem(STORAGE_KEYS.COMPANY_ID);
  logger.info("License credentials cleared");
}

export function hasStoredCredentials(): boolean {
  return !!(
    localStorage.getItem(STORAGE_KEYS.LICENSE_KEY) &&
    localStorage.getItem(STORAGE_KEYS.COMPANY_ID)
  );
}

