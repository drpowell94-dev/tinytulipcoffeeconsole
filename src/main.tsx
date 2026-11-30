import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
// fonts are bundled with the app (no request to Google's servers)
import "@fontsource/quicksand/400.css";
import "@fontsource/quicksand/500.css";
import "@fontsource/quicksand/600.css";
import "@fontsource/quicksand/700.css";
import "./index.css";
import { isDemoMode, installDemoFetchGuard } from "./demo/demoMode";

if (isDemoMode) installDemoFetchGuard();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
