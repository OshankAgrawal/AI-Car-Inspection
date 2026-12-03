// App entry point: loads global styles and mounts React.
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import ErrorScreen from "./components/ErrorScreen.jsx";
import { StoreProvider } from "./logic/store.jsx";
import "./styles/theme.css";
import "./styles/app.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ErrorScreen>
        <StoreProvider>
          <App />
        </StoreProvider>
      </ErrorScreen>
    </BrowserRouter>
  </React.StrictMode>
);
