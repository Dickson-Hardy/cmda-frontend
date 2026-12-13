import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { IoChatbubbleEllipsesOutline } from "react-icons/io5";
import { router } from "~/routes/AppRouter";
const SupportPortal = lazy(() => import("./SupportPortal"));

/**
 * Signed-in pages reach the same form from More → "Complaints & feedback", so the floating
 * button stays off them: it used to sit on top of send buttons, form actions and list items.
 */
const hidesLauncher = (path) => path.startsWith("/support") || path.startsWith("/dashboard");

const usePathname = () => {
  const [path, setPath] = useState(() => router.state.location.pathname);
  useEffect(() => router.subscribe((state) => setPath(state.location.pathname)), []);
  return path;
};

export default function SupportLauncher() {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const trigger = useRef(null);
  const dialog = useRef(null);
  const path = usePathname();
  const [typing, setTyping] = useState(false);

  // On phones the keyboard pushes the button up over the field being filled in: step aside while typing.
  useEffect(() => {
    const isField = (el) =>
      el?.matches?.("input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable=true]");
    const onFocusIn = (event) => setTyping(isField(event.target));
    const onFocusOut = () => setTyping(false);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    const triggerButton = trigger.current;
    document.body.style.overflow = "hidden";
    dialog.current?.querySelector("button")?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "Tab") {
        const controls = dialog.current?.querySelectorAll(
          'button:not([disabled]), input:not([type="hidden"]):not([tabindex="-1"]), textarea, select, a[href]'
        );
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      triggerButton?.focus();
    };
  }, [open]);
  if (hidesLauncher(path) && !open) return null;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={[
          "fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] md:bottom-6 z-40",
          "items-center gap-2 rounded-full bg-primary text-white shadow-lg text-sm font-semibold",
          "size-12 justify-center md:size-auto md:px-4 md:py-3",
          typing ? "hidden md:inline-flex" : "inline-flex",
        ].join(" ")}
        aria-label="Help & feedback"
        title="Help & feedback"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpened(true);
          setOpen(true);
        }}
      >
        <IoChatbubbleEllipsesOutline className="text-xl" aria-hidden="true" />
        <span className="hidden md:inline">Help & feedback</span>
      </button>
      {opened ? (
        <div
          style={{ display: open ? "flex" : "none" }}
          className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-label="Complaints and feedback"
            className="bg-white rounded-2xl w-full max-w-xl max-h-[90dvh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 bg-white flex justify-end px-4 pt-3 z-10">
              <button type="button" className="px-3 py-2 rounded-lg border text-sm" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <Suspense
              fallback={
                <p role="status" className="p-6">
                  Loading support form…
                </p>
              }
            >
              <SupportPortal embedded />
            </Suspense>
          </div>
        </div>
      ) : null}
    </>
  );
}
