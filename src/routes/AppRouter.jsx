import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";
import ErrorElement from "./ErrorElement/ErrorElement";
import AuthLayout from "~/layouts/AuthLayout/AuthLayout";
import DashboardLayout from "~/layouts/DashboardLayout/DashboardLayout";
import EmptyLayout from "~/layouts/EmptyLayout/EmptyLayout";
import Login from "~/pages/Auth/Login/Login";
import ForgotPassword from "~/pages/Auth/ForgotPassword/ForgotPassword";
import NewPassword from "~/pages/Auth/NewPassword/NewPassword";
import ChangePassword from "~/pages/Auth/ChangePassword/ChangePassword";
import SignUp from "~/pages/Auth/SignUp/SignUp";
import EmailVerification from "~/pages/Auth/EmailVerification/EmailVerification";
import DashboardHomePage from "~/pages/Dashboard/Home/Home";
import DashboardEventsPage from "~/pages/Dashboard/Events/Events";
import DashboardConferencesPage from "~/pages/Dashboard/Events/Conferences";
import PublicConferences from "~/pages/Public/Conferences/PublicConferences";
import DashboardProfilePage from "~/pages/Dashboard/Profile/Profile";
import ProtectedRoutes from "./ProtectedRoutes";
import DashboardResources from "~/pages/Dashboard/Resources/Resources";
import DashboardUpdatePassword from "~/pages/Dashboard/Profile/UpdatePassword/UpdatePassword";
import DashboardMessagingPage from "~/pages/Dashboard/Messaging/Messaging";
import DashboardStorePage from "~/pages/Dashboard/Store/Store";
import DashboardStoreSingleProductPage from "~/pages/Dashboard/Store/SingleProduct/SingleProduct";
import DashboardStoreSingleEventPage from "~/pages/Dashboard/Events/SingleEvent/SingleEvent";
import SingleConferencePage from "~/pages/Dashboard/Events/SingleConference/SingleConference";
import DashboardEditProfile from "~/pages/Dashboard/Profile/EditProfile/EditProfile";
import DashboardCartPage from "~/pages/Dashboard/Store/Cart/Cart";
import DashboardVolunteersPage from "~/pages/Dashboard/Volunteers/Volunteers";
import DashboardVolunteerDetailsPage from "~/pages/Dashboard/Volunteers/VolunteerDetails/VolunteerDetails";
import MyVolunteerApplications from "~/pages/Dashboard/Volunteers/MyVolunteerApplications";
import DashboardCheckoutPage from "~/pages/Dashboard/Store/Cart/Checkout";
import DashboardMembersPage from "~/pages/Dashboard/Members/Members";
import DashboardMemberDetailsPage from "~/pages/Dashboard/Members/MemberDetails/MemberDetails";
import IndexPage from "~/pages/IndexPage/IndexPage";
import { useSelector } from "react-redux";
import { selectAuth } from "~/redux/features/auth/authSlice";
import DashboardPaymentsPage from "~/pages/Dashboard/Payments/Payments";
import DashboardStoreOrderHistoryPage from "~/pages/Dashboard/Store/OrderHistory/OrderHistory";
import DashboardSettingsPage from "~/pages/Dashboard/Settings/Settings";
import DashboardMorePage from "~/pages/Dashboard/More/More";
import SingleResource from "~/pages/Dashboard/Resources/SingleResource";
import PaymentSuccessful from "~/pages/Dashboard/Payments/PaymentSuccessful";
import OrderSuccessful from "~/pages/Dashboard/Store/OrderHistory/OrderSuccessful";
import SingleOrder from "~/pages/Dashboard/Store/OrderHistory/SingleOrder";
import DashboardFaithEntryPage from "~/pages/Dashboard/Faith/FaithEntry";
import DashboardNotificationsPage from "~/pages/Dashboard/Notifications/Notifications";
import SingleNotification from "~/pages/Dashboard/Notifications/SingleNotification";
import { lazy, Suspense } from "react";
const SupportPortal = lazy(() => import("~/components/Support/SupportPortal"));

// Auth is read from the store at render time, not at router creation time,
// so signing in/out never forces the RouterProvider to remount.
const ErrorDisplay = () => {
  const { isAuthenticated } = useSelector(selectAuth);
  return isAuthenticated ? (
    <DashboardLayout withOutlet={false}>
      <ErrorElement />
    </DashboardLayout>
  ) : (
    <AuthLayout withOutlet={false}>
      <ErrorElement />
    </AuthLayout>
  );
};

const HomeRedirect = () => {
  const { isAuthenticated } = useSelector(selectAuth);
  return isAuthenticated ? <Navigate to="/dashboard" /> : <IndexPage />;
};

// ================= ROUTES ======================= //
// Shared with SupportLauncher, which sits outside the router and follows page changes.
// eslint-disable-next-line react-refresh/only-export-components
export const router = createBrowserRouter([
    {
      path: "/support/embed",
      element: (
        <Suspense fallback={<p role="status">Loading support…</p>}>
          <SupportPortal embedded />
        </Suspense>
      ),
    },
    {
      path: "/support",
      element: (
        <Suspense fallback={<p role="status">Loading support…</p>}>
          <SupportPortal />
        </Suspense>
      ),
    },
    {
      element: <EmptyLayout />,
      children: [
        { path: "/", element: <HomeRedirect /> },
        { path: "/welcome", element: <Navigate to="/" replace /> },
        { path: "/conferences", element: <PublicConferences /> },
      ],
      errorElement: <ErrorDisplay />,
    },
    {
      element: <AuthLayout />,
      children: [
        { path: "/login", element: <Login /> },
        { path: "/forgot-password", element: <ForgotPassword /> },
        { path: "/reset-password", element: <NewPassword /> },
        { path: "/signup", element: <SignUp /> },
        { path: "/verify-email", element: <EmailVerification /> },
      ],
      errorElement: <ErrorDisplay />,
    },
    {
      element: <ProtectedRoutes />,
      children: [
        {
          element: <AuthLayout />,
          children: [{ path: "/change-password", element: <ChangePassword /> }],
        },
      ],
      errorElement: <ErrorDisplay />,
    },
    {
      element: <ProtectedRoutes />,
      children: [
        {
          path: "/dashboard/",
          element: <DashboardLayout />,
          children: [
            { index: true, element: <DashboardHomePage /> },
            { path: "events", element: <DashboardEventsPage /> },
            { path: "events/:slug", element: <DashboardStoreSingleEventPage /> },
            { path: "conferences", element: <DashboardConferencesPage /> },
            { path: "conferences/:slug", element: <SingleConferencePage /> },
            { path: "profile", element: <DashboardProfilePage /> },
            { path: "faith-entry", element: <DashboardFaithEntryPage /> },
            { path: "resources", element: <DashboardResources /> },
            { path: "resources/:slug", element: <SingleResource /> },
            { path: "messaging", element: <DashboardMessagingPage /> },
            { path: "store", element: <DashboardStorePage /> },
            { path: "store/cart", element: <DashboardCartPage /> },
            { path: "store/checkout", element: <DashboardCheckoutPage /> },
            { path: "store/orders", element: <DashboardStoreOrderHistoryPage /> },
            { path: "store/orders/successful", element: <OrderSuccessful /> },
            { path: "store/orders/:id", element: <SingleOrder /> },
            { path: "store/:slug", element: <DashboardStoreSingleProductPage /> },
            { path: "jobs", element: <DashboardVolunteersPage /> },
            { path: "jobs/my-applications", element: <MyVolunteerApplications /> },
            { path: "jobs/:id", element: <DashboardVolunteerDetailsPage /> },
            { path: "members", element: <DashboardMembersPage /> },
            { path: "members/:id", element: <DashboardMemberDetailsPage /> },
            { path: "update-password", element: <DashboardUpdatePassword /> },
            { path: "edit-profile", element: <DashboardEditProfile /> },
            { path: "payments", element: <DashboardPaymentsPage /> },
            { path: "payments/successful", element: <PaymentSuccessful /> },
            { path: "settings", element: <DashboardSettingsPage /> },
            { path: "more", element: <DashboardMorePage /> },
            { path: "notifications", element: <DashboardNotificationsPage /> },
            { path: "notifications/:id", element: <SingleNotification /> },
          ],
          errorElement: <ErrorDisplay />,
        },
      ],
      errorElement: <ErrorDisplay />,
    },
    {
      path: "/public-conferences",
      element: <PublicConferences />,
    },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}
