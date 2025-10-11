import React, { useState, useEffect } from "react";
import { Pivot, PivotItem, initializeIcons } from "@fluentui/react";
import DashboardTab from "@/components/DashboardTab";
import LicenseTab from "@/components/LicenseTab";
import authService from "@/services/authService";
import i18nService from "@/services/i18nService";
import logger from "@/utils/logger";
import "./App.css";

initializeIcons();

const App: React.FC = () => {
  const [selectedTab, setSelectedTab] = useState<string>("dashboard");
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    initialize();
  }, []);

  const initialize = async () => {
    try {
      logger.info("Initializing ORF Tool");

      await i18nService.initialize();

      const authenticated =
        await authService.authenticateWithStoredCredentials();

      if (authenticated) {
        setSelectedTab("dashboard");
      } else {
        setSelectedTab("license");
      }

      setIsInitialized(true);
      logger.info("ORF Tool initialized successfully");
    } catch (error) {
      logger.error("Initialization failed", error);
      setSelectedTab("license");
      setIsInitialized(true);
    }
  };

  useEffect(() => {
    const unsubscribe = authService.subscribe(() => {
      const isAuthenticated = authService.isAuthenticated();
      if (isAuthenticated) {
        setSelectedTab("dashboard");
      } else {
        setSelectedTab("license");
      }
    });

    return unsubscribe;
  }, []);

  if (!isInitialized) {
    return (
      <div className="app-loading">
        <div className="spinner"></div>
        <p>{i18nService.t("app.loading")}</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>{i18nService.t("app.title")}</h1>
      </header>

      <Pivot
        selectedKey={selectedTab}
        onLinkClick={(item) =>
          item && setSelectedTab(item.props.itemKey || "dashboard")
        }
        className="app-tabs">
        <PivotItem
          headerText={i18nService.t("tabs.dashboard")}
          itemKey="dashboard">
          <DashboardTab />
        </PivotItem>

        <PivotItem headerText={i18nService.t("tabs.license")} itemKey="license">
          <LicenseTab />
        </PivotItem>
      </Pivot>
    </div>
  );
};

export default App;
