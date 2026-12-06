import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Modal from "~/components/Global/Modal/Modal";
import Button from "~/components/Global/Button/Button";
import { classNames } from "~/utilities/classNames";
import { isPwaMarkedInstalled, markPwaInstalledLocally } from "~/utilities/pwa";

const PROMPT_STORAGE_KEY = "cmda_install_guide_state_v2";
const OPEN_EVENT = "cmda:open-install-guide";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Open the install guide from anywhere (e.g. the Settings button). */
export const openInstallGuide = () => window.dispatchEvent(new CustomEvent(OPEN_EVENT));

export const isStandaloneApp = () =>
  Boolean(window.matchMedia?.("(display-mode: standalone)").matches) ||
  Boolean(window.matchMedia?.("(display-mode: fullscreen)").matches) ||
  Boolean(window.navigator.standalone);

const detectPlatform = () => {
  const ua = window.navigator.userAgent || "";
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua) || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  return "desktop";
};

const readPromptState = () => {
  try {
    const raw = window.localStorage.getItem(PROMPT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
};

const writePromptState = (next) => {
  try {
    window.localStorage.setItem(PROMPT_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {
    // ignore storage errors
  }
};

const shouldAutoPrompt = () => {
  if (isStandaloneApp() || isPwaMarkedInstalled()) return false;
  const saved = readPromptState();
  if (!saved) return true;
  if (saved.dismissedForever) return false;
  if (saved.snoozedUntil && Date.now() < saved.snoozedUntil) return false;
  return true;
};

const PLATFORMS = [
  { id: "ios", label: "iPhone & iPad" },
  { id: "android", label: "Android" },
  { id: "desktop", label: "Desktop" },
];

const STEPS = {
  ios: [
    "Open cmdanigeria.net in Safari",
    "Tap the Share icon at the bottom bar",
    "Choose \u201cAdd to Home Screen\u201d",
    "Tap \u201cAdd\u201d in the top-right corner",
  ],
  android: [
    "Open cmdanigeria.net in Chrome and tap \u22ee",
    "Select \u201cInstall app\u201d or \u201cAdd to home screen\u201d",
    "Tap \u201cInstall\u201d to place CMDA on your home screen",
  ],
  desktop: [
    "Open cmdanigeria.net in Chrome or Edge",
    "Click the Install icon on the right of the address bar",
    "Confirm \u201cInstall\u201d to launch CMDA as an app",
  ],
};

const HIGHLIGHTS = [
  { label: "One-Tap Launch", icon: "bolt" },
  { label: "Instant Alerts", icon: "bell" },
  { label: "Offline Ready", icon: "shield" },
];

const HighlightIcon = ({ kind }) => {
  if (kind === "bolt") {
    return (
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-primary" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M11 2.5 4.5 11h5l-1 6.5L15.5 9h-5l.5-6.5Z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === "bell") {
    return (
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-primary" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M15 13H5l1.2-1.8V8.5a3.8 3.8 0 0 1 7.6 0v2.7L15 13Z" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8.5 15.5a1.5 1.5 0 0 0 3 0" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-primary" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M10 2.5 16 5v4.5c0 3.7-2.6 6.8-6 8-3.4-1.2-6-4.3-6-8V5l6-2.5Z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m7.5 10 1.7 1.7 3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/** Subtle pulsing beacon marking the active UI control in the walkthrough. */
const TapBeacon = ({ className }) => (
  <span aria-hidden="true" className={classNames("pointer-events-none absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5", className)}>
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" />
    <span className="relative m-auto inline-flex h-2 w-2 rounded-full bg-primary ring-2 ring-white" />
  </span>
);

const AppIconBadge = () => (
  <div className="mx-auto flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-primary/15 bg-white shadow-sm">
    <img src="/icons/icon-192.png" alt="" className="h-8 w-8 object-contain" />
  </div>
);

const PhoneFrame = ({ children }) => (
  <div className="relative w-44 shrink-0 rounded-[1.6rem] border-[3px] border-[#2B1B26] bg-[#2B1B26] p-1 shadow-[0_14px_30px_-10px_rgba(94,35,74,0.32)] sm:w-48">
    <div className="mx-auto mb-1 h-1.5 w-12 rounded-full bg-white/25" />
    <div className="h-44 overflow-hidden rounded-[1.25rem] bg-[#FDFBFC] text-[10px] text-ink sm:h-48" aria-hidden="true">
      {children}
    </div>
  </div>
);

const ContentBars = () => (
  <div className="space-y-2 px-3 pt-3">
    <div className="h-5 w-full rounded-lg bg-gradient-to-r from-primary/15 to-primary/5" />
    <div className="h-2 w-2/3 rounded-full bg-gray-200/80" />
    <div className="h-2 w-full rounded-full bg-gray-100" />
    <div className="h-2 w-5/6 rounded-full bg-gray-100" />
  </div>
);

const ShareIcon = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M8 10V3M5.5 5.5 8 3l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 8.5v3.5a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V8.5" strokeLinecap="round" />
  </svg>
);

const InstallBubble = ({ label }) => (
  <div className="w-full rounded-2xl border border-primary/10 bg-white p-3 shadow-lg">
    <AppIconBadge />
    <p className="mt-2 text-center text-[10px] font-bold text-ink">Install CMDA Nigeria</p>
    <p className="text-center text-[8px] text-muted">cmdanigeria.net</p>
    <div className="mt-2.5 flex justify-end gap-2 text-[9px] font-semibold">
      <span className="rounded-md px-2 py-1 text-muted">Cancel</span>
      <span className="relative rounded-md bg-primary px-2.5 py-1 text-white shadow-sm">
        {label}
        <TapBeacon />
      </span>
    </div>
  </div>
);

const IosVisual = ({ step }) => {
  if (step === 3) {
    return (
      <PhoneFrame>
        <div className="flex h-full items-center justify-center bg-[#2B1B26]/10 p-3">
          <InstallBubble label="Add" />
        </div>
      </PhoneFrame>
    );
  }
  if (step === 2) {
    return (
      <PhoneFrame>
        <div className="flex h-full flex-col justify-end bg-[#2B1B26]/10 p-2">
          <div className="rounded-xl bg-white p-1.5 shadow-lg">
            <ul className="space-y-0.5 text-[9px]">
              {["Copy", "Add Bookmark", "Add to Home Screen", "Find on Page"].map((item) => (
                <li
                  key={item}
                  className={classNames(
                    "relative rounded-lg px-2 py-1.5 transition-colors",
                    item === "Add to Home Screen" ? "bg-primaryTint font-semibold text-primary" : "text-gray-500"
                  )}
                >
                  {item}
                  {item === "Add to Home Screen" ? <TapBeacon /> : null}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PhoneFrame>
    );
  }
  return (
    <PhoneFrame>
      <div className="flex h-full flex-col">
        <div className="px-2 pt-2">
          <div
            className={classNames(
              "relative rounded-full border px-2 py-1 text-center text-[9px] transition-colors",
              step === 0 ? "border-primary bg-primaryTint/40 font-semibold text-ink" : "border-gray-200 bg-white text-muted"
            )}
          >
            cmdanigeria.net
            {step === 0 ? <TapBeacon className="right-2 top-1/2 -translate-y-1/2" /> : null}
          </div>
        </div>
        <div className="flex-1">
          <ContentBars />
        </div>
        <div className="flex items-center justify-around border-t border-gray-100 bg-white px-3 py-2 text-gray-400">
          <span className="text-sm">{"\u2039"}</span>
          <span className="text-sm">{"\u203a"}</span>
          <span
            className={classNames(
              "relative rounded-lg p-1 transition-colors",
              step === 1 ? "bg-primaryTint text-primary" : "text-gray-400"
            )}
          >
            <ShareIcon />
            {step === 1 ? <TapBeacon /> : null}
          </span>
          <span className="text-sm">{"\u25a6"}</span>
          <span className="text-sm">{"\u2395"}</span>
        </div>
      </div>
    </PhoneFrame>
  );
};

const AndroidVisual = ({ step }) => {
  if (step === 2) {
    return (
      <PhoneFrame>
        <div className="flex h-full items-center justify-center bg-[#2B1B26]/10 p-3">
          <InstallBubble label="Install" />
        </div>
      </PhoneFrame>
    );
  }
  return (
    <PhoneFrame>
      <div className="relative flex h-full flex-col">
        <div className="flex items-center gap-1 border-b border-gray-100 bg-white px-2 py-2">
          <span className="flex-1 truncate rounded-full bg-surface px-2 py-1 text-center text-[9px] text-muted">
            cmdanigeria.net
          </span>
          <span
            className={classNames(
              "relative rounded-md px-1 py-0.5 text-base leading-none",
              step === 0 ? "bg-primaryTint text-primary" : "text-gray-500"
            )}
          >
            {"\u22ee"}
            {step === 0 ? <TapBeacon /> : null}
          </span>
        </div>
        <div className="flex-1">
          <ContentBars />
        </div>
        {step === 1 ? (
          <div className="absolute right-2 top-10 w-36 rounded-xl border border-gray-100 bg-white py-1 text-[9px] shadow-xl">
            {["New tab", "Bookmarks", "Install app", "Settings"].map((item) => (
              <div
                key={item}
                className={classNames(
                  "relative px-3 py-1.5",
                  item === "Install app" ? "bg-primaryTint font-semibold text-primary" : "text-gray-500"
                )}
              >
                {item}
                {item === "Install app" ? <TapBeacon /> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </PhoneFrame>
  );
};

const DesktopVisual = ({ step }) => (
  <div
    className="mx-auto w-full max-w-[16.5rem] overflow-hidden rounded-2xl border border-primary/15 bg-white shadow-[0_14px_30px_-10px_rgba(94,35,74,0.25)]"
    aria-hidden="true"
  >
    <div className="flex items-center gap-1.5 border-b border-gray-100 bg-[#FAF6F9] px-3 py-2">
      <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
      <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
      <span className="h-2 w-2 rounded-full bg-[#28c840]" />
      <span className="ml-2 text-[8px] font-medium text-muted">CMDA Nigeria</span>
    </div>
    <div className="flex items-center gap-1.5 px-2.5 py-2">
      <span
        className={classNames(
          "relative min-w-0 flex-1 truncate rounded-full border px-2.5 py-1 text-center text-[9px]",
          step === 0 ? "border-primary bg-primaryTint/30 font-semibold text-ink" : "border-gray-200 text-muted"
        )}
      >
        cmdanigeria.net
        {step === 0 ? <TapBeacon className="right-1.5 top-1/2 -translate-y-1/2" /> : null}
      </span>
      <span
        className={classNames(
          "relative rounded-md p-1 text-xs leading-none",
          step === 1 ? "bg-primaryTint text-primary" : "text-gray-400"
        )}
      >
        {"\u2913"}
        {step === 1 ? <TapBeacon /> : null}
      </span>
      <span className="text-xs text-gray-400">{"\u22ee"}</span>
    </div>
    {step === 2 ? (
      <div className="border-t border-gray-100 bg-[#FAF6F9]/70 p-2.5">
        <InstallBubble label="Install" />
      </div>
    ) : (
      <div className="space-y-1.5 px-3 pb-3.5 pt-1">
        <div className="h-7 w-full rounded-lg bg-gradient-to-r from-primary/15 to-primary/5" />
        <div className="h-2 w-2/3 rounded-full bg-gray-200/80" />
        <div className="h-2 w-5/6 rounded-full bg-gray-100" />
      </div>
    )}
  </div>
);

const StepVisual = ({ platform, step }) => {
  if (platform === "ios") return <IosVisual step={step} />;
  if (platform === "android") return <AndroidVisual step={step} />;
  return <DesktopVisual step={step} />;
};

/**
 * Classy interactive PWA installation guide with platform-tailored visual steps,
 * native one-click install support when available, and smart timing for users
 * who have not yet installed the app.
 */
const InstallGuide = () => {
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState(detectPlatform);
  const [step, setStep] = useState(0);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installing, setInstalling] = useState(false);
  const steps = STEPS[platform];

  // Capture browser install prompt for instant one-click install on Android/Desktop
  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const onInstalled = () => {
      markPwaInstalledLocally();
      setDeferredPrompt(null);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Opened from anywhere via the shared event (Settings button).
  useEffect(() => {
    const handler = () => {
      setPlatform(detectPlatform());
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, handler);
    return () => window.removeEventListener(OPEN_EVENT, handler);
  }, []);

  // Deep link: /?modal=install
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("modal") === "install") {
      setOpen(true);
    }
  }, []);

  // Timely auto-prompt for logged-in members who have not installed the PWA yet.
  // Appears promptly (3.5s) while respecting any active tutorial or modal.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    if (!shouldAutoPrompt()) return undefined;

    let attempts = 0;
    let timer;
    const tryShow = () => {
      if (!shouldAutoPrompt()) return;
      if (document.querySelector('dialog[open], [role="dialog"]')) {
        attempts += 1;
        if (attempts < 10) {
          timer = setTimeout(tryShow, 4000);
        }
        return;
      }
      setPlatform(detectPlatform());
      setStep(0);
      setOpen(true);
    };

    timer = setTimeout(tryShow, 3500);
    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  // Auto-advance the step animation while the guide is open.
  useEffect(() => {
    if (!open) return undefined;
    const timer = setInterval(() => setStep((current) => (current + 1) % steps.length), 3000);
    return () => clearInterval(timer);
  }, [open, steps.length]);

  const handleClose = useCallback((forever = false) => {
    writePromptState({
      snoozedUntil: Date.now() + SNOOZE_MS,
      dismissedForever: Boolean(forever),
    });
    setOpen(false);
  }, []);

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        markPwaInstalledLocally();
        setOpen(false);
      }
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  const selectPlatform = (id) => {
    setPlatform(id);
    setStep(0);
  };

  const canOneClickInstall = Boolean(deferredPrompt) && platform === detectPlatform() && platform !== "ios";

  return (
    <Modal
      isOpen={open}
      onClose={() => handleClose(false)}
      maxWidth={480}
      className="rounded-2xl border border-primary/10 shadow-2xl"
    >
      {/* Editorial Branded Header */}
      <div className="-mt-6 mb-4 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/15 bg-gradient-to-br from-[#FAF3F8] to-white shadow-sm">
          <img src="/icons/icon-192.png" alt="CMDA Nigeria" className="h-10 w-10 object-contain" />
        </div>
        <span className="inline-flex items-center rounded-full bg-primaryTint px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
          CMDA Nigeria App
        </span>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-ink">Install CMDA on Your Device</h2>
        <p className="mt-1 text-sm text-gray-600">
          Keep fellowship resources, events, and payments one tap away—no app store needed.
        </p>

        {/* Benefit Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {HIGHLIGHTS.map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/10 bg-[#FCF9FB] px-2.5 py-1 text-xs font-medium text-ink"
            >
              <HighlightIcon kind={item.icon} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {/* Platform Switcher */}
      <div className="mb-4 flex rounded-xl bg-[#F5EDF2] p-1" role="tablist" aria-label="Choose your platform">
        {PLATFORMS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={platform === item.id}
            onClick={() => selectPlatform(item.id)}
            className={classNames(
              "flex-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all sm:text-sm",
              platform === item.id
                ? "bg-white text-primary shadow-sm"
                : "text-gray-600 hover:text-ink"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Visual Walkthrough Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-br from-[#FAF2F7] via-[#FDFBFC] to-[#F3E5EE] px-4 py-5">
        <div className="flex items-center justify-center">
          <StepVisual platform={platform} step={step} />
        </div>

        {/* Step Progress Pills */}
        <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
          {steps.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              className={classNames(
                "h-1.5 rounded-full transition-all",
                idx === step ? "w-6 bg-primary" : "w-1.5 bg-primary/25 hover:bg-primary/45"
              )}
              aria-label={`Step ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Interactive Step Cards */}
      <ol className="my-4 space-y-2">
        {steps.map((text, index) => {
          const active = index === step;
          return (
            <li key={text}>
              <button
                type="button"
                onClick={() => setStep(index)}
                className={classNames(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-all",
                  active
                    ? "border-primary/30 bg-primaryTint/60 font-semibold text-ink shadow-xs"
                    : "border-transparent bg-transparent text-gray-600 hover:bg-surface/60 hover:text-ink"
                )}
              >
                <span
                  className={classNames(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    active ? "bg-primary text-white" : "bg-surface text-muted"
                  )}
                >
                  {index + 1}
                </span>
                <span>{text}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-1">
        {canOneClickInstall ? (
          <Button
            type="button"
            label="Install CMDA Now"
            loading={installing}
            loadingText="Opening installer..."
            className="w-full"
            onClick={handleNativeInstall}
          />
        ) : (
          <Button
            type="button"
            label="Got It"
            className="w-full"
            onClick={() => handleClose(false)}
          />
        )}

        <div className="mt-1 flex items-center justify-between px-1 text-xs">
          <button
            type="button"
            onClick={() => handleClose(false)}
            className="font-medium text-gray-500 hover:text-ink"
          >
            Remind me next week
          </button>
          <button
            type="button"
            onClick={() => handleClose(true)}
            className="font-medium text-gray-400 hover:text-gray-600"
          >
            Don&apos;t show again
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default InstallGuide;
