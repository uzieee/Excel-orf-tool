import React, { useState, useEffect } from "react";
import {
  Stack,
  Text,
  MessageBar,
  MessageBarType,
  Spinner,
  SpinnerSize,
  DetailsList,
  DetailsListLayoutMode,
  SelectionMode,
  IColumn,
  PrimaryButton,
  Icon,
} from "@fluentui/react";
import authService from "@/services/authService";
import functionService from "@/services/functionService";
import i18nService from "@/services/i18nService";
import logger from "@/utils/logger";
import {
  generateFunctionsJson,
  saveFunctionsJson,
} from "@/utils/generateFunctionsJson";
import type { FunctionMetadata } from "@/types/api.types";
import "./DashboardTab.css";

const DashboardTab: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [functions, setFunctions] = useState<FunctionMetadata[]>([]);
  const [showReloadNotice, setShowReloadNotice] = useState(false);
  const [, forceUpdate] = useState({});

  const isAuthenticated = authService.isAuthenticated();

  useEffect(() => {
    const authUnsubscribe = authService.subscribe(() => forceUpdate({}));
    const funcUnsubscribe = functionService.subscribe(() => {
      const allFunctions = functionService.getAllFunctions();
      setFunctions(Array.isArray(allFunctions) ? allFunctions : []);
    });

    if (isAuthenticated && !functionService.isFunctionsLoaded()) {
      loadFunctions();
    } else if (isAuthenticated) {
      const allFunctions = functionService.getAllFunctions();
      setFunctions(Array.isArray(allFunctions) ? allFunctions : []);
    }

    return () => {
      authUnsubscribe();
      funcUnsubscribe();
    };
  }, [isAuthenticated]);

  const loadFunctions = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await functionService.fetchFunctions();
      const allFunctions = functionService.getAllFunctions();
      setFunctions(allFunctions);

      // 🔥 ALWAYS AUTO-GENERATE and UPDATE functions.json from loaded functions
      // This ensures functions.json exists even if deleted/missing
      if (allFunctions && allFunctions.length > 0) {
        logger.info(
          `✨ Auto-generating functions.json with ${allFunctions.length} functions`
        );

        // Generate functions.json content
        const functionsJsonString = generateFunctionsJson(allFunctions);
        const functionsData = JSON.parse(functionsJsonString);
        logger.info("📄 Generated functions.json:", functionsJsonString);

        // 🔥 WRITE to file via Node.js API
        try {
          const response = await fetch(
            "http://localhost:3001/update-functions",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: functionsJsonString,
            }
          );

          const result = await response.json();
          if (result.success) {
            logger.info(
              `✅ functions.json updated successfully! ${result.message}`
            );
            setShowReloadNotice(true);
          } else {
            logger.error("❌ Failed to update functions.json:", result.error);
          }
        } catch (apiError) {
          logger.warn(
            "⚠️ Could not update functions.json file (API not running):",
            apiError
          );
          logger.info('💡 Run "npm run dev" to enable auto-update');
          // Still show the reload notice
          setShowReloadNotice(true);
        }
      }
    } catch (err) {
      logger.error("Failed to load functions", err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(i18nService.t("errors.unknownError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const columns: IColumn[] = [
    {
      key: "name",
      name: i18nService.t("dashboard.table.name"),
      fieldName: "name",
      minWidth: 150,
      maxWidth: 200,
      isResizable: true,
    },
    {
      key: "parameters",
      name: i18nService.t("dashboard.table.parameters"),
      fieldName: "parameters",
      minWidth: 150,
      maxWidth: 250,
      isResizable: true,
      onRender: (item: FunctionMetadata) => {
        const paramNames = (item.parameters || [])
          .map(
            (p) =>
              `${p.name || "param"}${p.optional ? "?" : ""}: ${p.type || "any"}`
          )
          .join(", ");
        return <Text variant="small">{paramNames || "-"}</Text>;
      },
    },
    {
      key: "description",
      name: i18nService.t("dashboard.table.description"),
      fieldName: "description",
      minWidth: 200,
      isResizable: true,
      isMultiline: true,
      onRender: (item: FunctionMetadata) => (
        <Text variant="small">{item.description || "-"}</Text>
      ),
    },
    {
      key: "version",
      name: i18nService.t("dashboard.table.version"),
      fieldName: "version",
      minWidth: 80,
      maxWidth: 100,
      isResizable: true,
    },
    {
      key: "status",
      name: i18nService.t("dashboard.table.status"),
      fieldName: "status",
      minWidth: 80,
      maxWidth: 100,
      isResizable: true,
      onRender: (item: FunctionMetadata) => (
        <Text
          variant="small"
          className={`status-${(item.status || "unknown").toLowerCase()}`}>
          {item.status || "Unknown"}
        </Text>
      ),
    },
  ];

  if (!isAuthenticated) {
    return (
      <div className="dashboard-tab">
        <MessageBar messageBarType={MessageBarType.warning}>
          {i18nService.t("errors.noAuthentication")}
        </MessageBar>
      </div>
    );
  }

  return (
    <div className="dashboard-tab">
      <Stack tokens={{ childrenGap: 20 }}>
        <Stack
          horizontal
          horizontalAlign="space-between"
          verticalAlign="center">
          <Text variant="xLarge" className="tab-title">
            {i18nService.t("dashboard.title")}
          </Text>
          <Stack horizontal tokens={{ childrenGap: 10 }} verticalAlign="center">
            <Icon iconName="CheckMark" className="authenticated-icon" />
            <Text variant="medium" className="authenticated-text">
              {i18nService.t("dashboard.authenticated")}
            </Text>
          </Stack>
        </Stack>

        {error && (
          <MessageBar
            messageBarType={MessageBarType.error}
            onDismiss={() => setError(null)}>
            {error}
          </MessageBar>
        )}

        {/* {showReloadNotice && functions.length > 0 && (
          <MessageBar
            messageBarType={MessageBarType.warning}
            onDismiss={() => setShowReloadNotice(false)}>
            🔄 <strong>{functions.length} functions loaded!</strong> To see them
            in Excel autocomplete, please reload the add-in (Right-click →
            Reload).
          </MessageBar>
        )} */}

        <Stack tokens={{ childrenGap: 10 }}>
          <Stack
            horizontal
            horizontalAlign="space-between"
            verticalAlign="center">
            <Text variant="large" className="functions-title">
              {i18nService.t("dashboard.functionsTitle")}
            </Text>
            {functions.length > 0 && (
              <Text variant="medium" className="function-count">
                {i18nService.t("dashboard.functionCount", {
                  count: functions.length,
                })}
              </Text>
            )}
          </Stack>

          {isLoading ? (
            <Stack horizontalAlign="center" tokens={{ padding: 40 }}>
              <Spinner
                size={SpinnerSize.large}
                label={i18nService.t("dashboard.loading")}
              />
            </Stack>
          ) : functions.length === 0 ? (
            <Stack
              tokens={{ childrenGap: 15 }}
              horizontalAlign="center"
              className="no-functions">
              <Text variant="medium">
                {i18nService.t("dashboard.noFunctions")}
              </Text>
              <PrimaryButton
                text={i18nService.t("dashboard.retry")}
                onClick={loadFunctions}
              />
            </Stack>
          ) : (
            <>
              <DetailsList
                items={functions || []}
                columns={columns}
                layoutMode={DetailsListLayoutMode.justified}
                selectionMode={SelectionMode.none}
                isHeaderVisible={true}
                className="functions-table"
              />
              <MessageBar messageBarType={MessageBarType.info}>
                {i18nService.t("dashboard.usageHint")}
              </MessageBar>
            </>
          )}
        </Stack>
      </Stack>
    </div>
  );
};

export default DashboardTab;
