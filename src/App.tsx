import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { InvestmentPanel } from "./pages/InvestmentPanel";
import { PANEL_ROUTE } from "./mocks/dashboard";

export function AppRoutes() {
  return (
    <Routes>
      <Route path={PANEL_ROUTE} element={<InvestmentPanel />} />
      <Route path="*" element={<Navigate to={PANEL_ROUTE} replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
