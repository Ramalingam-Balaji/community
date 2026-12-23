import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { LeaderProvider } from "./store/LeaderStore";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LeaderProvider>
        <App />
      </LeaderProvider>
    </BrowserRouter>
  </React.StrictMode>
);
