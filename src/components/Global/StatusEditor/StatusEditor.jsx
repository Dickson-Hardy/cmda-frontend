import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Button from "~/components/Global/Button/Button";
import Modal from "~/components/Global/Modal/Modal";
import MemberAvatar from "~/components/Global/MemberAvatar/MemberAvatar";
import { useUpdateStatusMutation } from "~/redux/api/profile/profileApi";
import { setUser } from "~/redux/features/auth/authSlice";
import { classNames } from "~/utilities/classNames";
import { fromNow } from "~/utilities/timeFromNow";
import { CLEAR_AFTER_OPTIONS, STATUS_LIMIT, STATUS_QUICK_PICKS, expiryLabel, useMyStatus } from "./statusUtils";

/** One dialog for setting, changing or clearing your status, used from Home, Profile and the account menu. */
const StatusEditorModal = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const { user, statusText, statusExpiresAt } = useMyStatus();
  const [draft, setDraft] = useState("");
  const [clearAfter, setClearAfter] = useState("week");
  const [error, setError] = useState("");
  const [updateStatus, { isLoading }] = useUpdateStatusMutation();

  useEffect(() => {
    if (!isOpen) return;
    setDraft(statusText);
    setClearAfter(statusText && !statusExpiresAt ? "never" : "week");
    setError("");
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (text, statusClearAfter) => {
    updateStatus(text ? { statusText: text, statusClearAfter } : { statusText: "" })
      .unwrap()
      .then((updated) => {
        dispatch(
          setUser({
            ...user,
            statusText: updated?.statusText ?? text,
            statusUpdatedAt: updated?.statusUpdatedAt ?? (text ? new Date().toISOString() : null),
            statusExpiresAt: updated ? (updated.statusExpiresAt ?? null) : null,
          })
        );
        toast.success(text ? "Status shared with members" : "Status cleared");
        onClose();
      })
      .catch((message) =>
        toast.error(typeof message === "string" ? message : "Couldn't update your status. Try again.")
      );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={statusText ? "Edit your status" : "Set a status"} maxWidth={460}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft.trim();
          if (!text) {
            setError("Write something to share, or pick a suggestion.");
            return;
          }
          save(text, clearAfter);
        }}
      >
        <label htmlFor="status-editor-input" className="text-sm font-semibold text-ink">
          What are you up to?
        </label>
        <input
          id="status-editor-input"
          autoFocus
          value={draft}
          maxLength={STATUS_LIMIT}
          aria-describedby="status-editor-help"
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) setError("");
          }}
          placeholder="Serving at a medical outreach this weekend"
          className={classNames(
            "mt-2 w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2",
            error ? "border-error focus:ring-error/20" : "border-gray-light focus:border-primary focus:ring-primary/20"
          )}
        />
        <p id="status-editor-help" className={classNames("mt-1 text-xs", error ? "text-error" : "text-muted")}>
          {error || `${draft.length}/${STATUS_LIMIT} · Visible to CMDA members`}
        </p>

        <fieldset className="mt-4">
          <legend className="text-xs font-semibold text-muted mb-2">Suggestions</legend>
          <div className="flex flex-wrap gap-2">
            {STATUS_QUICK_PICKS.map((pick) => (
              <button
                key={pick}
                type="button"
                onClick={() => {
                  setDraft(pick);
                  setError("");
                }}
                aria-pressed={draft === pick}
                className={classNames(
                  "rounded-full border px-3 py-1.5 text-xs font-medium min-h-9 transition focus-visible:ring-2 focus-visible:ring-primary/40",
                  draft === pick
                    ? "border-primary bg-onPrimary text-primary"
                    : "border-gray-light text-ink hover:border-primary/50"
                )}
              >
                {pick}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-4">
          <legend className="text-xs font-semibold text-muted mb-2">Clear after</legend>
          <div className="grid grid-cols-3 gap-2">
            {CLEAR_AFTER_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={classNames(
                  "flex items-center justify-center rounded-lg border px-2 py-2 text-xs font-semibold cursor-pointer min-h-10 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40",
                  clearAfter === option.value
                    ? "border-primary bg-onPrimary text-primary"
                    : "border-gray-light text-ink hover:border-primary/50"
                )}
              >
                <input
                  type="radio"
                  name="status-clear-after"
                  value={option.value}
                  checked={clearAfter === option.value}
                  onChange={() => setClearAfter(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {statusText ? (
            <Button
              variant="text"
              color="error"
              label="Clear status"
              disabled={isLoading}
              onClick={() => save("")}
            />
          ) : null}
          <div className="flex-1" />
          <Button variant="outlined" label="Cancel" onClick={onClose} disabled={isLoading} />
          <Button type="submit" label="Share" loading={isLoading} />
        </div>
      </form>
    </Modal>
  );
};

/** Home: one line. A prompt when empty, your status with Edit when set. */
export const StatusPrompt = () => {
  const [open, setOpen] = useState(false);
  const { user, statusText, statusUpdatedAt, statusExpiresAt } = useMyStatus();
  const fullName = user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(" ");

  return (
    <>
      <div className="flex items-center gap-3 bg-white border rounded-2xl px-3 py-2.5">
        <MemberAvatar src={user?.avatarUrl} name={fullName} role={user?.role} className="size-9" />
        {statusText ? (
          <>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-ink truncate">&ldquo;{statusText}&rdquo;</p>
              <p className="text-xs text-muted truncate">
                {[statusUpdatedAt ? fromNow(statusUpdatedAt) : null, expiryLabel(statusExpiresAt)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Edit your status"
              className="text-sm font-semibold text-primary px-3 min-h-11 rounded-lg hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Edit
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex-1 text-left text-sm text-muted rounded-full border border-gray-light px-4 min-h-11 hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            What are you up to? Share a status
          </button>
        )}
      </div>
      <StatusEditorModal isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
};

/** Profile page: your status as members see it, with Set / Edit. */
export const ProfileStatus = () => {
  const [open, setOpen] = useState(false);
  const { statusText, statusUpdatedAt, statusExpiresAt } = useMyStatus();

  return (
    <div className="mb-4 rounded-lg border border-primary/20 bg-primaryTint px-3 py-2.5">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-muted">Status</p>
          {statusText ? (
            <>
              <p className="text-sm text-ink break-words mt-0.5">&ldquo;{statusText}&rdquo;</p>
              <p className="text-xs text-muted mt-0.5">
                {[statusUpdatedAt ? fromNow(statusUpdatedAt) : null, expiryLabel(statusExpiresAt)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted mt-0.5">No status yet. Let members know what you&apos;re up to.</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-sm font-semibold text-primary px-3 min-h-11 rounded-lg hover:bg-onPrimary focus-visible:ring-2 focus-visible:ring-primary/40 whitespace-nowrap"
        >
          {statusText ? "Edit" : "Set status"}
        </button>
      </div>
      <StatusEditorModal isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
};

export default StatusEditorModal;
