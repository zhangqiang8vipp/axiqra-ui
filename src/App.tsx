import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AppShell } from "@/components/AppShell";
import { QuantumBackdrop } from "@/components/QuantumBackdrop";
import { ThemeProvider, useTheme } from "@/lib/theme";

const LandingPage = lazy(() => import("@/pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import("@/pages/AuthPages").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import("@/pages/AuthPages").then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import("@/pages/AuthPages").then((m) => ({ default: m.ForgotPasswordPage })));
const OAuthConsentPage = lazy(() => import("@/pages/AuthPages").then((m) => ({ default: m.OAuthConsentPage })));
const PreviewPage = lazy(() => import("@/pages/PreviewPage").then((m) => ({ default: m.PreviewPage })));
const ChatPage = lazy(() => import("@/pages/ChatPage").then((m) => ({ default: m.ChatPage })));
const CanvasPage = lazy(() => import("@/pages/CanvasPage").then((m) => ({ default: m.CanvasPage })));
const OrgPage = lazy(() => import("@/pages/OrgPage").then((m) => ({ default: m.OrgPage })));
const KbPage = lazy(() => import("@/pages/KbPage").then((m) => ({ default: m.KbPage })));
const AdminPage = lazy(() => import("@/pages/AdminPage").then((m) => ({ default: m.AdminPage })));

function PageLoader() {
  return (
    <div className="flex h-full min-h-[240px] w-full items-center justify-center text-[13px] text-[var(--ink-muted)]">
      加载中…
    </div>
  );
}

function ThemedToaster() {
  const { isDark } = useTheme();
  return (
    <Toaster
      position="top-center"
      offset={14}
      gap={6}
      visibleToasts={2}
      duration={1800}
      theme={isDark ? "dark" : "light"}
      toastOptions={{
        className: "ax-toast-pill",
      }}
    />
  );
}

export function App() {
  return (
    <ThemeProvider>
      <QuantumBackdrop />
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/oauth/consent" element={<OAuthConsentPage />} />
            <Route path="/preview/:token" element={<PreviewPage />} />

            <Route
              path="/app/*"
              element={
                <AppShell>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route index element={<Navigate to="chat" replace />} />
                      <Route path="chat" element={<ChatPage />} />
                      <Route path="canvas" element={<CanvasPage />} />
                      <Route path="org" element={<OrgPage />} />
                      <Route path="kb" element={<KbPage />} />
                      <Route path="admin" element={<AdminPage />} />
                      <Route path="*" element={<Navigate to="chat" replace />} />
                    </Routes>
                  </Suspense>
                </AppShell>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <ThemedToaster />
    </ThemeProvider>
  );
}
