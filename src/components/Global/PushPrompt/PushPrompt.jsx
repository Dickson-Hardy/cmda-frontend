import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { IoNotificationsOutline } from "react-icons/io5";
import { useTutorial } from "~/components/Tutorial/TutorialContext";
import { useGetSettingsQuery } from "~/redux/api/auth/authApi";
import { useSubscribeToPushMutation } from "~/redux/api/notification/notificationApi";
import { createPushSubscription, getLocalPushSubscription, getPushPermission, isPushSupported } from "~/utilities/pwa";

const DISMISS_KEY = "cmda_push_prompt_v1";
const RELINK_KEY = "cmda_push_relinked";
const ASK_AGAIN_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const SHOW_DELAY_MS = 8000;

const recentlyDismissed = () => {
  try {
    const at = Number(JSON.parse(localStorage.getItem(DISMISS_KEY) || "{}").dismissedAt || 0);
    return Date.now() - at < ASK_AGAIN_AFTER_MS;
  } catch {
    return false;
  }
};

/**
 * Gets members' phones and browsers actually subscribed to push notifications.
 *
 * - Asks once (a small card, never the browser prompt out of the blue) when this device has not
 *   been asked yet. "Not now" waits 30 days before asking again; a browser "Block" is respected.
 * - Where permission is already granted, re-links this device to the signed-in account once per
 *   session without asking, so phones that allowed before (or changed owner) keep receiving.
 * - Does nothing when the member has turned push off in Settings.
 */
const PushPrompt = () => {
  const { isActive: tutorialActive } = useTutorial();
  const { data: settings, isSuccess } = useGetSettingsQuery(null);
  const [subscribeToPush] = useSubscribeToPushMutation();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const relinkStarted = useRef(false);

  const pushWanted = isSuccess && settings?.pushNotifications !== false;
  const permission = getPushPermission();

  // Silent re-link where permission is already granted.
  useEffect(() => {
    if (!pushWanted || permission !== "granted" || relinkStarted.current) return;
    if (sessionStorage.getItem(RELINK_KEY)) return;
    relinkStarted.current = true;
    (async () => {
      try {
        const subscription = (await getLocalPushSubscription()) || (await createPushSubscription());
        await subscribeToPush(subscription).unwrap();
        sessionStorage.setItem(RELINK_KEY, "1");
      } catch {
        // Not fatal: the member can still turn push on from Settings.
      }
    })();
  }, [permission, pushWanted, subscribeToPush]);

  // One-time ask on devices that have never been asked.
  useEffect(() => {
    if (!pushWanted || permission !== "default" || !isPushSupported() || recentlyDismissed()) return;
    if (tutorialActive) return;
    const timer = setTimeout(() => {
      // Wait for another dialog (install guide, profile prompt) to close before showing.
      if (!document.querySelector("dialog[open]")) setVisible(true);
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [permission, pushWanted, tutorialActive]);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, JSON.stringify({ dismissedAt: Date.now() }));
    setVisible(false);
  };

  const turnOn = async () => {
    setBusy(true);
    try {
      const subscription = await createPushSubscription();
      await subscribeToPush(subscription).unwrap();
      sessionStorage.setItem(RELINK_KEY, "1");
      toast.success("Notifications are on for this device");
      setVisible(false);
    } catch {
      if (getPushPermission() === "denied") {
        toast.info("Notifications are blocked. You can allow them in your browser's site settings.");
        setVisible(false);
      } else {
        toast.error("Notifications could not be turned on. Please try again from Settings.");
        dismiss();
      }
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="push-prompt-title"
      className="fixed z-40 left-3 right-3 top-[calc(5rem+env(safe-area-inset-top,0px))] md:left-auto md:right-6 md:w-96 bg-white border border-gray-light rounded-2xl shadow-lg p-4"
    >
      <div className="flex gap-3">
        <span
          className="flex-shrink-0 flex items-center justify-center size-10 rounded-full bg-primary/10 text-primary text-xl"
          aria-hidden="true"
        >
          <IoNotificationsOutline />
        </span>
        <div className="min-w-0">
          <h2 id="push-prompt-title" className="text-sm font-bold text-ink">
            Turn on notifications
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Get alerts on this device for payments, events, reminders and announcements, even when CMDA is closed.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-3">
        <button
          type="button"
          onClick={dismiss}
          className="px-4 py-2 text-sm font-semibold text-gray-dark rounded-full hover:bg-gray-light"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={turnOn}
          disabled={busy}
          className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-full hover:bg-primaryContainer disabled:opacity-60"
        >
          {busy ? "Turning on…" : "Turn on"}
        </button>
      </div>
    </div>
  );
};

export default PushPrompt;
