import React from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@fluentui/react";
import App from "./App";

Office.onReady(() => {
  const container = document.getElementById("root");

  if (!container) {
    throw new Error("Root element not found");
  }

  const root = createRoot(container);

  root.render(
    <React.StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </React.StrictMode>
  );
});

