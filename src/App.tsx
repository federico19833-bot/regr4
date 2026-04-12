import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { DocBotNavProvider } from "@/contexts/DocBotNavContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Index from "./pages/Index.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.tsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.tsx";
import ProfilePage from "./pages/ProfilePage.tsx";
import SignaturesPage from "./pages/SignaturesPage.tsx";
import CreateTextPage from "./pages/CreateTextPage.tsx";
import DelegaIAPage from "./pages/DelegaIAPage.tsx";
import DocumentAssistantPage from "./pages/DocumentAssistantPage.tsx";
import SignDocumentPage from "./components/SignDocumentPage.tsx";
import AdminPage from "./pages/AdminPage.tsx";
import ModuliPage from "./pages/ModuliPage.tsx";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage.tsx";
import TermsPage from "./pages/TermsPage.tsx";
import CookiePolicyPage from "./pages/CookiePolicyPage.tsx";
import TopNav from "./components/TopNav.tsx";
import BottomNav from "./components/BottomNav.tsx";
import CookieConsentBanner from "./components/CookieConsentBanner.tsx";
import RequireAuth from "./components/RequireAuth.tsx";
import NotFound from "./pages/NotFound.tsx";
import AuroraBackground from "./components/AuroraBackground.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <LanguageProvider>
          <AuthProvider>
            <DocBotNavProvider>
            <div className="relative isolate min-h-svh bg-transparent text-foreground dark">
              <AuroraBackground />
              <div className="relative z-10">
                <TopNav />
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/sign" element={<SignDocumentPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
                  <Route path="/signatures" element={<RequireAuth><SignaturesPage /></RequireAuth>} />
                  <Route path="/create-text" element={<RequireAuth><CreateTextPage /></RequireAuth>} />
                  <Route path="/delega-ia" element={<RequireAuth><DelegaIAPage /></RequireAuth>} />
                  <Route path="/assistente-documenti" element={<RequireAuth><DocumentAssistantPage /></RequireAuth>} />
                  <Route path="/moduli" element={<ModuliPage />} />
                  <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/cookies" element={<CookiePolicyPage />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                <CookieConsentBanner />
                <BottomNav />
              </div>
            </div>
            </DocBotNavProvider>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
