import React, { useState, useEffect } from "react";
import {
  Stack,
  TextField,
  PrimaryButton,
  MessageBar,
  MessageBarType,
  Spinner,
  SpinnerSize,
  Image,
  Text,
  IconButton,
} from "@fluentui/react";
import authService from "@/services/authService";
import i18nService from "@/services/i18nService";
import logger from "@/utils/logger";
import "./LicenseTab.css";

const LicenseTab: React.FC = () => {
  const [companyId, setCompanyId] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [storedLicenseKey, setStoredLicenseKey] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFullKey, setShowFullKey] = useState(false);
  const [, forceUpdate] = useState({});

  const authToken = authService.getAuthToken();
  const isAuthenticated = authService.isAuthenticated();

  useEffect(() => {
    const unsubscribe = authService.subscribe(() => forceUpdate({}));
    return unsubscribe;
  }, []);

  useEffect(() => {
    const loadStoredKey = async () => {
      if (isAuthenticated) {
        // Try direct localStorage first (no encryption)
        const directKey = localStorage.getItem("orf_license_key");
        if (directKey) {
          setStoredLicenseKey(directKey);
          return;
        }

        // Fallback to encrypted storage (but don't fail if it errors)
        try {
          const key = await authService.getStoredLicenseKey();
          setStoredLicenseKey(key || "");
        } catch (error) {
          logger.error("Failed to load stored key, will use form input", error);
          // Keep storedLicenseKey empty, will fallback to licenseKey
        }
      }
    };
    loadStoredKey();
  }, [isAuthenticated]);

  const validateForm = (): boolean => {
    if (!companyId.trim()) {
      setError(i18nService.t("license.errors.required"));
      return false;
    }

    if (!licenseKey.trim()) {
      setError(i18nService.t("license.errors.required"));
      return false;
    }

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(companyId.trim())) {
      setError(i18nService.t("license.errors.invalidCompanyId"));
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await authService.authenticate(licenseKey.trim(), companyId.trim());
      // Store license key directly for toggle functionality
      setStoredLicenseKey(licenseKey.trim());
    } catch (err) {
      logger.error("Authentication error", err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(i18nService.t("license.errors.unknownError"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setCompanyId("");
    setLicenseKey("");
    setError(null);
  };

  if (isAuthenticated && authToken) {
    // Try to get license key from multiple sources
    const currentLicenseKey =
      storedLicenseKey ||
      licenseKey ||
      localStorage.getItem("orf_license_key") ||
      "****";
    const displayLicenseKey = showFullKey
      ? currentLicenseKey
      : authService.getMaskedLicenseKey(currentLicenseKey);
    const logoUrl = authToken.companyLogo || "/assets/default-logo.png";

    return (
      <div className="license-tab">
        <Stack tokens={{ childrenGap: 20 }}>
          <Text variant="xLarge" className="tab-title">
            {i18nService.t("license.info")}
          </Text>

          <Stack horizontal tokens={{ childrenGap: 15 }} verticalAlign="center">
            <Image
              src={logoUrl}
              alt="Company Logo"
              width={64}
              height={64}
              className="company-logo"
              onError={(e: any) => {
                e.target.src = "/assets/default-logo.png";
              }}
            />
            <Stack tokens={{ childrenGap: 5 }}>
              <Text variant="large" className="company-name">
                {authToken.companyName}
              </Text>
              <Stack
                horizontal
                tokens={{ childrenGap: 10 }}
                verticalAlign="center">
                <Text variant="medium" className="license-key">
                  {i18nService.t("license.licenseKey")}: {displayLicenseKey}
                </Text>
                <IconButton
                  iconProps={{ iconName: showFullKey ? "Hide" : "View" }}
                  title={showFullKey ? "Hide license key" : "Show license key"}
                  ariaLabel={
                    showFullKey ? "Hide license key" : "Show license key"
                  }
                  onClick={() => setShowFullKey(!showFullKey)}
                  styles={{
                    root: {
                      height: 24,
                      width: 24,
                    },
                    icon: {
                      fontSize: 14,
                    },
                  }}
                />
              </Stack>
              <Text variant="medium" className="license-status valid">
                {i18nService.t("license.status")}:{" "}
                {i18nService.t("license.valid")} ✓
              </Text>
            </Stack>
          </Stack>

          <PrimaryButton
            text={i18nService.t("license.logout")}
            onClick={handleLogout}
            className="logout-button"
          />
        </Stack>
      </div>
    );
  }

  return (
    <div className="license-tab">
      <Stack tokens={{ childrenGap: 20 }}>
        <Text variant="xLarge" className="tab-title">
          {i18nService.t("license.title")}
        </Text>

        {error && (
          <MessageBar
            messageBarType={MessageBarType.error}
            onDismiss={() => setError(null)}>
            {error}
          </MessageBar>
        )}

        <form onSubmit={handleSubmit}>
          <Stack tokens={{ childrenGap: 15 }}>
            <TextField
              label={i18nService.t("license.companyId")}
              placeholder={i18nService.t("license.companyIdPlaceholder")}
              value={companyId}
              onChange={(_, value) => setCompanyId(value || "")}
              required
              disabled={isSubmitting}
            />

            <TextField
              label={i18nService.t("license.licenseKey")}
              placeholder={i18nService.t("license.licenseKeyPlaceholder")}
              value={licenseKey}
              onChange={(_, value) => setLicenseKey(value || "")}
              required
              disabled={isSubmitting}
            />

            <PrimaryButton
              text={
                isSubmitting
                  ? i18nService.t("license.submitting")
                  : i18nService.t("license.submit")
              }
              type="submit"
              disabled={isSubmitting}>
              {isSubmitting && <Spinner size={SpinnerSize.small} />}
            </PrimaryButton>
          </Stack>
        </form>
      </Stack>
    </div>
  );
};

export default LicenseTab;
