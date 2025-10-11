const logger = {
  info: (message, ...args) =>
    console.log(`[ORF FUNCTIONS] ${message}`, ...args),
  error: (message, ...args) =>
    console.error(`[ORF FUNCTIONS ERROR] ${message}`, ...args),
};

logger.info("Custom functions script loaded in custom functions runtime");

try {

  CustomFunctions.associate("SUMOFTHREE", function (num1, num2, num3) {
    logger.info(`SUMOFTHREE called with: ${num1}, ${num2}, ${num3}`);
    return num1 + num2 + num3;
  });

  CustomFunctions.associate("TESTYEAR", function (year) {
    logger.info(`TESTYEAR called with: ${year}`);
    return year * 2;
  });

  CustomFunctions.associate("HEALTH", function () {
    logger.info("ORFHEALTH called");
    return "ORF Tool is working!";
  });

  CustomFunctions.associate("LICENSESTATUS", function () {
    logger.info("ORFLICENSESTATUS called");
    return "Licensed (Test Company)";
  });

  logger.info("✅ All custom functions registered successfully");
} catch (error) {
  logger.error("❌ Failed to register custom functions:", error);
}

logger.info("Custom functions initialization complete");

