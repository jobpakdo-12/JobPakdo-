import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import RequireAuth, { GuestOnly } from "./components/RequireAuth";
import { PageLoader } from "./components/ui/State";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import { SiteProvider } from "./context/SiteContext";
import TrafficTracker from "./components/TrafficTracker";
import AdSenseAutoAds from "./components/AdSenseAutoAds";
import CookieConsent from "./components/CookieConsent";

// Public pages
const Home = lazy(() => import("./pages/Home"));
const JobListing = lazy(() => import("./pages/JobListing"));
const JobDetail = lazy(() => import("./pages/JobDetail"));
const Feed = lazy(() => import("./pages/Feed"));
const CompanyDirectory = lazy(() => import("./pages/CompanyDirectory"));
const CompanyProfile = lazy(() => import("./pages/CompanyProfile"));
const CandidateProfile = lazy(() => import("./pages/CandidateProfile"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogDetail = lazy(() => import("./pages/BlogDetail"));
const Contact = lazy(() => import("./pages/Contact"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const About = lazy(() => import("./pages/About"));
const Careers = lazy(() => import("./pages/Careers"));
// Design showcase with sample data — only available in development builds.
const ComponentLibrary = import.meta.env.DEV ? lazy(() => import("./pages/ComponentLibrary")) : null;
const NotFound = lazy(() => import("./pages/NotFound"));
const Messages = lazy(() => import("./pages/Messages"));
const Terms = lazy(() => import("./pages/Legal").then((m) => ({ default: m.Terms })));
const Privacy = lazy(() => import("./pages/Legal").then((m) => ({ default: m.Privacy })));
const Cookies = lazy(() => import("./pages/Legal").then((m) => ({ default: m.Cookies })));

// Auth pages
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const Invoice = lazy(() => import("./pages/Invoice"));

// Employer dashboard
const EmployerDashboard = lazy(() => import("./dashboards/EmployerDashboard"));
const EmployerJobs = lazy(() => import("./dashboards/EmployerJobs"));
const EmployerApplications = lazy(() => import("./dashboards/EmployerApplications"));
const EmployerCandidateSearch = lazy(() => import("./dashboards/EmployerCandidateSearch"));
const EmployerCompanyProfile = lazy(() => import("./dashboards/EmployerCompanyProfile"));
const EmployerPosts = lazy(() => import("./dashboards/EmployerPosts"));
const EmployerNotifications = lazy(() => import("./dashboards/EmployerNotifications"));
const EmployerSubscription = lazy(() => import("./dashboards/EmployerSubscription"));
const EmployerSettings = lazy(() => import("./dashboards/EmployerSettings"));

// Seeker dashboard
const SeekerDashboard = lazy(() => import("./dashboards/SeekerDashboard"));
const SeekerApplied = lazy(() => import("./dashboards/SeekerApplied"));
const SeekerSaved = lazy(() => import("./dashboards/SeekerSaved"));
const SeekerResume = lazy(() => import("./dashboards/SeekerResume"));
const SeekerNotifications = lazy(() => import("./dashboards/SeekerNotifications"));
const SeekerSettings = lazy(() => import("./dashboards/SeekerSettings"));

// Admin dashboard
const AdminDashboard = lazy(() => import("./dashboards/AdminDashboard"));
const AdminUsers = lazy(() => import("./dashboards/AdminUsers"));
const AdminEmployers = lazy(() => import("./dashboards/AdminEmployers"));
const SuperAdminTraffic = lazy(() => import("./dashboards/SuperAdminTraffic"));
const SuperAdminActivity = lazy(() => import("./dashboards/SuperAdminActivity"));
const AdminJobs = lazy(() => import("./dashboards/AdminJobs"));
const AdminModeration = lazy(() => import("./dashboards/AdminModeration"));
const AdminAds = lazy(() => import("./dashboards/AdminAds"));
const AdminSubscriptions = lazy(() => import("./dashboards/AdminSubscriptions"));
const AdminCMS = lazy(() => import("./dashboards/AdminCMS"));
const AdminReports = lazy(() => import("./dashboards/AdminReports"));
const AdminSettings = lazy(() => import("./dashboards/AdminSettings"));

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const withLayout = (el, props = {}) => <Layout {...props}>{el}</Layout>;
const guard = (el, roles) => <RequireAuth roles={roles}>{el}</RequireAuth>;
const SEEKER = ["seeker"];
const EMPLOYER = ["employer"];
const ADMIN = ["admin", "super_admin"];

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <SiteProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <CookieConsent />
            <AdSenseAutoAds />
            <TrafficTracker />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public */}
                <Route path="/" element={withLayout(<Home />)} />
                <Route path="/jobs" element={withLayout(<JobListing />)} />
                <Route path="/jobs/:id" element={withLayout(<JobDetail />)} />
                <Route path="/companies" element={withLayout(<CompanyDirectory />)} />
                <Route path="/companies/:id" element={withLayout(<CompanyProfile />)} />
                <Route path="/pricing" element={withLayout(<Pricing />)} />
                <Route path="/blog" element={withLayout(<Blog />)} />
                <Route path="/blog/:slug" element={withLayout(<BlogDetail />)} />
                <Route path="/contact" element={withLayout(<Contact />)} />
                <Route path="/help" element={withLayout(<HelpCenter />)} />
                <Route path="/about" element={withLayout(<About />)} />
                <Route path="/careers" element={withLayout(<Careers />)} />
                {ComponentLibrary && <Route path="/components" element={withLayout(<ComponentLibrary />)} />}
                <Route path="/terms" element={withLayout(<Terms />)} />
                <Route path="/privacy" element={withLayout(<Privacy />)} />
                <Route path="/cookies" element={withLayout(<Cookies />)} />

                {/* Signed-in, any role */}
                <Route path="/feed" element={guard(withLayout(<Feed />))} />
                <Route path="/profile/:id" element={guard(withLayout(<CandidateProfile />))} />
                <Route path="/messages" element={guard(withLayout(<Messages />, { hideFooter: true }))} />

                {/* Auth */}
                <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
                <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
                <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/invoice/:id" element={guard(<Invoice />)} />

                {/* Employer dashboard */}
                <Route path="/employer/dashboard" element={guard(<EmployerDashboard />, EMPLOYER)} />
                <Route path="/employer/jobs" element={guard(<EmployerJobs />, EMPLOYER)} />
                <Route path="/employer/applications" element={guard(<EmployerApplications />, EMPLOYER)} />
                <Route path="/employer/search" element={guard(<EmployerCandidateSearch />, EMPLOYER)} />
                <Route path="/employer/company" element={guard(<EmployerCompanyProfile />, EMPLOYER)} />
                <Route path="/employer/posts" element={guard(<EmployerPosts />, EMPLOYER)} />
                <Route path="/employer/notifications" element={guard(<EmployerNotifications />, EMPLOYER)} />
                <Route path="/employer/subscription" element={guard(<EmployerSubscription />, EMPLOYER)} />
                <Route path="/employer/settings" element={guard(<EmployerSettings />, EMPLOYER)} />

                {/* Seeker dashboard */}
                <Route path="/seeker/dashboard" element={guard(<SeekerDashboard />, SEEKER)} />
                <Route path="/seeker/applied" element={guard(<SeekerApplied />, SEEKER)} />
                <Route path="/seeker/saved" element={guard(<SeekerSaved />, SEEKER)} />
                <Route path="/seeker/resume" element={guard(<SeekerResume />, SEEKER)} />
                <Route path="/seeker/notifications" element={guard(<SeekerNotifications />, SEEKER)} />
                <Route path="/seeker/settings" element={guard(<SeekerSettings />, SEEKER)} />

                {/* Admin dashboard */}
                <Route path="/admin/dashboard" element={guard(<AdminDashboard />, ADMIN)} />
                <Route path="/admin/users" element={guard(<AdminUsers />, ADMIN)} />
                <Route path="/admin/employers" element={guard(<AdminEmployers />, ADMIN)} />
                <Route path="/super-admin/traffic" element={guard(<SuperAdminTraffic />, ["super_admin"])} />
                <Route path="/super-admin/activity" element={guard(<SuperAdminActivity />, ["super_admin"])} />
                <Route path="/super-admin/jobs" element={guard(<AdminJobs key="super-admin-jobs" superAdmin />, ["super_admin"])} />
                <Route path="/admin/jobs" element={guard(<AdminJobs key="admin-jobs" />, ADMIN)} />
                <Route path="/admin/moderation" element={guard(<AdminModeration />, ADMIN)} />
                <Route path="/admin/ads" element={guard(<AdminAds />, ADMIN)} />
                <Route path="/admin/subscriptions" element={guard(<AdminSubscriptions />, ADMIN)} />
                <Route path="/admin/cms" element={guard(<AdminCMS />, ADMIN)} />
                <Route path="/admin/reports" element={guard(<AdminReports />, ADMIN)} />
                <Route path="/admin/settings" element={guard(<AdminSettings />, ADMIN)} />

                {/* 404 */}
                <Route path="*" element={withLayout(<NotFound />)} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
        </SiteProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
