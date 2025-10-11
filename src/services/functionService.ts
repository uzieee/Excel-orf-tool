import apiClient from "./apiClient";
import authService from "./authService";
import logger from "@/utils/logger";
import type { FunctionMetadata } from "@/types/api.types";
import { saveFunctionsJson } from "@/utils/generateFunctionsJson";

class FunctionService {
  private functions: Map<string, FunctionMetadata> = new Map();
  private functionsByName: Map<string, FunctionMetadata> = new Map();
  private listeners: Set<() => void> = new Set();
  private isLoaded = false;
  private isLoading = false;

  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }

  async fetchFunctions(): Promise<void> {

    if (this.isLoading) {
      logger.info("Function fetch already in progress, skipping");
      return;
    }

    try {
      this.isLoading = true;
      logger.info("Fetching functions from API");

      const authToken = authService.getAuthToken();
      if (!authToken) {
        throw new Error("Not authenticated");
      }

      const response = await apiClient.getFunctionList(
        authToken.companyId,
        authToken.endpointId,
        authToken.bearerToken
      );

      if (!response.success) {
        throw new Error(response.message || "Failed to fetch functions");
      }

      this.functions.clear();
      this.functionsByName.clear();

      response.data.functions.forEach((func) => {

        const cacheKey = func.id !== undefined ? String(func.id) : func.name;
        this.functions.set(cacheKey, func);
        this.functionsByName.set(func.name.toUpperCase(), func);
      });

      await saveFunctionsJson(response.data.functions);
      logger.info("Auto-generated functions.json from API");

      this.isLoaded = true;
      logger.info(`Loaded ${this.functions.size} functions from API`);
      this.notifyListeners();
    } catch (error) {
      logger.error("Failed to fetch functions from API", error);
      throw error;
    } finally {
      this.isLoading = false;
    }
  }

  getAllFunctions(): FunctionMetadata[] {
    return Array.from(this.functions.values());
  }

  getFunctionById(id: number): FunctionMetadata | undefined {
    return this.functions.get(String(id));
  }

  getFunctionByName(name: string): FunctionMetadata | undefined {
    return this.functionsByName.get(name.toUpperCase());
  }

  isFunctionsLoaded(): boolean {
    return this.isLoaded;
  }

  getFunctionCount(): number {
    return this.functions.size;
  }

  async executeFunction(
    functionName: string,
    parameters: Record<string, any>
  ): Promise<any> {
    const authToken = authService.getAuthToken();

    if (!authToken) {
      throw new Error("Not authenticated");
    }

    const func = this.getFunctionByName(functionName);

    if (!func) {
      throw new Error(`Function '${functionName}' not found`);
    }

    try {
      logger.debug(`Executing function: ${functionName}`, { parameters });

      if (func.id === undefined) {
        throw new Error(`Function '${functionName}' has no ID`);
      }

      const response = await apiClient.executeFunction(
        authToken.companyId,
        authToken.endpointId,
        authToken.bearerToken,
        func.id,
        parameters
      );

      if (!response.success) {
        throw new Error(response.message || "Function execution failed");
      }

      logger.debug(`Function executed successfully: ${functionName}`, {
        result: response.data.result,
      });
      return response.data.result;
    } catch (error) {
      logger.error(`Function execution failed: ${functionName}`, error);
      throw error;
    }
  }

  async executeBulk(
    executions: Array<{
      functionName: string;
      parameters: Record<string, any>;
      cellAddress?: string;
    }>
  ): Promise<
    Array<{
      cellAddress?: string;
      result: any;
      success: boolean;
      error?: string;
    }>
  > {
    const authToken = authService.getAuthToken();

    if (!authToken) {
      throw new Error("Not authenticated");
    }

    try {
      logger.info(`Executing ${executions.length} functions in bulk`);

      const bulkExecutions = executions.map((exec) => {
        const func = this.getFunctionByName(exec.functionName);
        if (!func) {
          throw new Error(`Function '${exec.functionName}' not found`);
        }
        if (func.id === undefined) {
          throw new Error(`Function '${exec.functionName}' has no ID`);
        }

        return {
          functionId: func.id,
          parameters: exec.parameters,
          cellAddress: exec.cellAddress,
        };
      });

      const response = await apiClient.executeBulk(
        authToken.companyId,
        authToken.endpointId,
        authToken.bearerToken,
        bulkExecutions
      );

      if (!response.success) {
        throw new Error(response.message || "Bulk execution failed");
      }

      logger.info("Bulk execution completed");
      return response.data.results;
    } catch (error) {
      logger.error("Bulk execution failed", error);
      throw error;
    }
  }

  clearCache(): void {
    this.functions.clear();
    this.functionsByName.clear();
    this.isLoaded = false;
    this.notifyListeners();
    logger.info("Function cache cleared");
  }
}

export default new FunctionService();
