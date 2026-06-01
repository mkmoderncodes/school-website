import React from "react";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import AppRoutes from "./routes/AppRoutes";
import ScrollToTop from "./components/common/ScrollToTop";
import SetupBanner from "./components/common/SetupBanner";
import "./styles/index.css";

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <AuthProvider>
      <AppRoutes />
      <SetupBanner />
      <Toaster
        position="top-right"
        gutter={8}
        toastOptions={{
          duration: 4000,
          style: {
            fontFamily: '"DM Sans", sans-serif',
            fontSize: "13px",
            borderRadius: "2px",
            padding: "12px 16px",
            boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
          },
          success: { iconTheme: { primary: "#15803d", secondary: "#fff" } },
          error: { iconTheme: { primary: "#dc2626", secondary: "#fff" } },
        }}
      />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
