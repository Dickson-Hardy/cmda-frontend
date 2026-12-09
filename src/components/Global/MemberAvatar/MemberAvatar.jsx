import { useState } from "react";
import icons from "~/assets/js/icons";
import Modal from "~/components/Global/Modal/Modal";
import { classNames } from "~/utilities/classNames";

const roleTone = (role) =>
  role === "Student"
    ? "bg-onSecondary text-secondary"
    : role?.includes("Global")
      ? "bg-onTertiary text-tertiary"
      : "bg-onPrimary text-primary";

/**
 * Member picture that opens full-size when tapped.
 * Falls back to a person icon (not clickable) when the member has no photo.
 */
const MemberAvatar = ({ src, name, role, className = "size-10", iconClassName = "text-2xl" }) => {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const label = name || "CMDA member";

  if (!src || broken) {
    return (
      <span
        className={classNames(
          "inline-flex flex-shrink-0 items-center justify-center rounded-full",
          roleTone(role),
          iconClassName,
          className
        )}
        aria-hidden="true"
      >
        {icons.person}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
        aria-label={`View ${label}'s photo`}
        className={classNames(
          "flex-shrink-0 rounded-full overflow-hidden focus-visible:ring-2 focus-visible:ring-primary/50",
          roleTone(role),
          className
        )}
      >
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover" />
      </button>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={label} maxWidth={520}>
        <img
          src={src}
          alt={`Photo of ${label}`}
          className="w-full max-h-[70dvh] object-contain rounded-lg bg-surface"
        />
      </Modal>
    </>
  );
};

export default MemberAvatar;
