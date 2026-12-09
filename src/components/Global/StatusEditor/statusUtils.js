import { useSelector } from "react-redux";
import { selectAuth } from "~/redux/features/auth/authSlice";

export const STATUS_LIMIT = 140;

export const STATUS_QUICK_PICKS = [
  "At a medical outreach",
  "On call today",
  "Available to mentor",
  "Please pray for me",
  "Travelling for a conference",
];

export const CLEAR_AFTER_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "never", label: "Don't clear" },
];

/** The signed-in member's status, ignoring one that has already expired. */
export const useMyStatus = () => {
  const { user } = useSelector(selectAuth);
  const expired = user?.statusExpiresAt && new Date(user.statusExpiresAt).getTime() <= Date.now();
  return {
    user,
    statusText: expired ? "" : user?.statusText || "",
    statusUpdatedAt: expired ? null : user?.statusUpdatedAt,
    statusExpiresAt: expired ? null : user?.statusExpiresAt,
  };
};

/** "Clears tonight" or "Clears Wed, 16 Dec". */
export const expiryLabel = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString()
    ? "Clears tonight"
    : `Clears ${date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}`;
};
