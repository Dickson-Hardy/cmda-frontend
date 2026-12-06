import { useEffect, useState, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { classNames } from "~/utilities/classNames";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { NAV_LINKS } from "../../constants/navigation";
import { useIsSmallScreen } from "~/hooks/useIsSmallScreen";
import BottomNav from "./BottomNav";
import { useGetNotificationStatsQuery } from "~/redux/api/notification/notificationApi";
import { TutorialProvider, useTutorial } from "~/components/Tutorial/TutorialContext";
import TutorialOverlay from "~/components/Tutorial/TutorialOverlay";
import TutorialModal from "~/components/Tutorial/TutorialModal";
import SkipConfirmationDialog from "~/components/Tutorial/SkipConfirmationDialog";
import { useSocket } from "~/utilities/socket";
import api from "~/redux/api/api";
import { getProfilePromptState, snoozeProfilePrompt } from "~/utilities/profileCompletion";

/**
 * Tutorial Integration Component
 * Handles the tutorial overlay and modal display
 * Requirements: 1.1, 1.4 - Auto-trigger logic for first-time users
 */
const TutorialIntegration = () => {
  const {
    isActive,
    currentStep,
    totalSteps,
    currentStepData,
    shouldAutoTrigger,
    startTutorial,
    nextStep,
    prevStep,
    skipTutorial,
    completeTutorial,
  } = useTutorial();

  const [showSkipConfirmation, setShowSkipConfirmation] = useState(false);
  const [hasAutoTriggered, setHasAutoTriggered] = useState(false);

  // Auto-trigger tutorial for first-time users
  // Requirements: 1.1 - WHEN a user logs in for the first time, THE Tutorial_System SHALL automatically display the tutorial welcome modal
  useEffect(() => {
    if (shouldAutoTrigger && !hasAutoTriggered && !isActive) {
      // Small delay to ensure dashboard is fully loaded
      const timer = setTimeout(() => {
        startTutorial();
        setHasAutoTriggered(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [shouldAutoTrigger, hasAutoTriggered, isActive, startTutorial]);

  // Handle click outside modal - show skip confirmation
  // Requirements: 4.5 - WHEN the user clicks outside the modal or presses Escape, THE Tutorial_System SHALL prompt for confirmation before exiting
  const handleClickOutside = useCallback(() => {
    setShowSkipConfirmation(true);
  }, []);

  // Handle skip with confirmation
  const handleSkipConfirm = useCallback(() => {
    setShowSkipConfirmation(false);
    skipTutorial();
  }, [skipTutorial]);

  // Handle continue (cancel skip)
  const handleContinue = useCallback(() => {
    setShowSkipConfirmation(false);
  }, []);

  // Handle skip from modal (direct skip without confirmation for Skip link)
  const handleSkip = useCallback(() => {
    setShowSkipConfirmation(true);
  }, []);

  if (!isActive) {
    return null;
  }

  const targetSelector = currentStepData?.computedTargetSelector || currentStepData?.targetSelector;

  return (
    <>
      {/* Tutorial Overlay with spotlight effect */}
      <TutorialOverlay
        targetSelector={targetSelector}
        isVisible={isActive && !showSkipConfirmation}
        onClickOutside={handleClickOutside}
      />

      {/* Tutorial Modal */}
      <TutorialModal
        step={currentStepData}
        currentIndex={currentStep}
        totalSteps={totalSteps}
        onNext={nextStep}
        onPrev={prevStep}
        onSkip={handleSkip}
        onComplete={completeTutorial}
        targetSelector={targetSelector}
        isVisible={isActive && !showSkipConfirmation}
      />

      {/* Skip Confirmation Dialog */}
      {/* Requirements: 4.5 - Provide "Continue Tutorial" and "Skip Tutorial" options */}
      <SkipConfirmationDialog isVisible={showSkipConfirmation} onContinue={handleContinue} onSkip={handleSkipConfirm} />
    </>
  );
};

const SUPPRESSED_PROMPT_PATHS = [
  "/dashboard/edit-profile",
  "/dashboard/profile",
  "/dashboard/payments",
  "/dashboard/store/checkout",
];

const ProfileCompletionPrompt = () => {
  const user = useSelector((state) => state.auth.user);
  const { isActive: tutorialIsActive } = useTutorial();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const promptedUserId = useRef(null);
  const dialogRef = useRef(null);
  const [missing, setMissing] = useState([]);

  const handleDismiss = useCallback(
    (forever = false) => {
      if (user?._id) {
        snoozeProfilePrompt(user._id, missing, { forever });
      }
      setMissing([]);
    },
    [missing, user?._id]
  );

  useEffect(() => {
    if (!missing.length) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") handleDismiss(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleDismiss, missing.length]);

  useEffect(() => {
    if (!user?._id) {
      promptedUserId.current = null;
      setMissing([]);
      return;
    }

    const isSuppressedRoute = SUPPRESSED_PROMPT_PATHS.some((route) => pathname.startsWith(route));
    if (isSuppressedRoute || tutorialIsActive) {
      setMissing([]);
      return;
    }

    const { shouldPrompt, missing: fields } = getProfilePromptState(user);
    if (!shouldPrompt || promptedUserId.current === user._id) return;

    const timer = setTimeout(() => {
      // Never stack on top of another active dialog (e.g. install guide or payment modal)
      if (document.querySelector('[role="dialog"]')) return;
      promptedUserId.current = user._id;
      setMissing(fields);
    }, 15_000);
    return () => clearTimeout(timer);
  }, [pathname, tutorialIsActive, user]);

  if (!missing.length) return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-prompt-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="profile-prompt-title" className="text-xl font-bold text-ink">Complete your required profile details</h2>
        <p className="mt-2 text-sm text-gray-600">
          Your profile is missing{" "}
          <span className="font-medium text-ink">
            {missing.slice(0, 3).join(", ")}
            {missing.length > 3 ? ` and ${missing.length - 3} more` : ""}
          </span>
          . Adding these keeps your membership record accurate.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="text-xs font-medium text-gray-500 hover:text-gray-700"
            onClick={() => handleDismiss(true)}
          >
            Don&apos;t remind me
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary"
              onClick={() => handleDismiss(false)}
            >
              Later
            </button>
            <button
              type="button"
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
              onClick={() => {
                handleDismiss(false);
                navigate("/dashboard/edit-profile");
              }}
            >
              Update Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const DashboardLayout = ({ withOutlet = true, children }) => {
  const dispatch = useDispatch();
  const { socket } = useSocket();
  const isSmallScreen = useIsSmallScreen("767px");
  const [isSidebarOpen, setSidebarOpen] = useState(!isSmallScreen);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((open) => !open);
  }, []);

  // Callback to open sidebar (for tutorial mobile navigation)
  const openSidebar = useCallback(() => {
    if (isSmallScreen) {
      setSidebarOpen(true);
    }
  }, [isSmallScreen]);

  // Callback to close sidebar (for tutorial mobile navigation)
  const closeSidebar = useCallback(() => {
    if (isSmallScreen) {
      setSidebarOpen(false);
    }
  }, [isSmallScreen]);

  useEffect(() => {
    if (!isSmallScreen) {
      setSidebarOpen(true); // Keep sidebar open on large screens
    } else {
      setSidebarOpen(false); // Default to closed on small screens
    }
  }, [isSmallScreen]);

  const { data: { unreadMessagesCount, unreadNotificationCount } = {} } = useGetNotificationStatsQuery(null, {
    pollingInterval: 300000,
  });

  useEffect(() => {
    if (!socket) return undefined;
    const refreshNotifications = () => {
      dispatch(api.util.invalidateTags(["ALL_NOTIFICATIONS", "NOTIFICATIONS_STATS"]));
    };
    socket.on("notification:new", refreshNotifications);
    socket.on("connect", refreshNotifications);
    return () => {
      socket.off("notification:new", refreshNotifications);
      socket.off("connect", refreshNotifications);
    };
  }, [dispatch, socket]);

  useEffect(() => {
    if (!("setAppBadge" in navigator)) return;
    if (unreadNotificationCount > 0) navigator.setAppBadge(unreadNotificationCount).catch(() => undefined);
    else if ("clearAppBadge" in navigator) navigator.clearAppBadge().catch(() => undefined);
  }, [unreadNotificationCount]);

  return (
    <TutorialProvider isSidebarOpen={isSidebarOpen} onOpenSidebar={openSidebar} onCloseSidebar={closeSidebar}>
      <div className="bg-background">
        <Header
          unreadMessagesCount={unreadMessagesCount}
          unreadNotificationCount={unreadNotificationCount}
          onToggleSidebar={toggleSidebar}
        />

        <div className="flex h-dvh overflow-hidden">
          <Sidebar
            isOpen={isSidebarOpen}
            onToggleSidebar={toggleSidebar}
            onNavigate={closeSidebar}
            navLinks={NAV_LINKS}
            unreadMessagesCount={unreadMessagesCount}
          />
          <div
            className={classNames(
              isSidebarOpen && "md:ml-60",
              "min-w-0 flex-1 flex flex-col overflow-hidden transition-all duration-300"
            )}
          >
            <main className="main-offset flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 pb-safe-nav md:pb-6">
              {withOutlet ? <Outlet /> : children}
            </main>
          </div>
        </div>

        <BottomNav navLinks={NAV_LINKS} toggleSidebar={toggleSidebar} />

        {/* Tutorial Integration - Overlay and Modal */}
        <TutorialIntegration />
        <ProfileCompletionPrompt />
      </div>
    </TutorialProvider>
  );
};

export default DashboardLayout;
