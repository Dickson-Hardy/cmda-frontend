// Only genuinely required member fields should ever prompt for profile completion.
// Optional fields (avatarUrl, phone, bio, dateOfBirth, middleName, leadershipPosition,
// socials) are intentionally excluded so members are never nagged for optional info.
const REQUIRED_BASE_FIELDS = [
  ["firstName", "first name"],
  ["lastName", "last name"],
  ["gender", "gender"],
  ["region", "chapter/region"],
];

const REQUIRED_ROLE_FIELDS = {
  Student: [
    ["admissionYear", "admission year"],
    ["yearOfStudy", "year of study"],
  ],
  Doctor: [
    ["licenseNumber", "licence number"],
    ["specialty", "specialty"],
    ["yearsOfExperience", "years of experience"],
  ],
  GlobalNetwork: [
    ["licenseNumber", "licence number"],
    ["specialty", "specialty"],
    ["yearsOfExperience", "years of experience"],
  ],
};

const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const STORAGE_PREFIX = "cmda_profile_prompt_v2:";

const hasValue = (value) =>
  value !== null && value !== undefined && (typeof value !== "string" || value.trim().length > 0);

export const missingProfileFields = (user) => {
  if (!user) return [];
  const roleFields = REQUIRED_ROLE_FIELDS[user.role] || [];
  return [...REQUIRED_BASE_FIELDS, ...roleFields]
    .filter(([key]) => !hasValue(user[key]))
    .map(([, label]) => label);
};

export const getProfilePromptState = (user, now = Date.now()) => {
  if (!user?._id) return { shouldPrompt: false, missing: [] };
  const missing = missingProfileFields(user);
  if (!missing.length) return { shouldPrompt: false, missing: [] };

  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(`${STORAGE_PREFIX}${user._id}`) : null;
    if (raw) {
      const saved = JSON.parse(raw);
      const fingerprint = missing.join("|");
      if (saved.dismissedForever && saved.fingerprint === fingerprint) {
        return { shouldPrompt: false, missing };
      }
      if (saved.snoozedUntil && now < saved.snoozedUntil && saved.fingerprint === fingerprint) {
        return { shouldPrompt: false, missing };
      }
    }
  } catch (_) {
    // Ignore storage read errors
  }

  return { shouldPrompt: true, missing };
};

export const snoozeProfilePrompt = (userId, missing, { forever = false } = {}) => {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${userId}`,
      JSON.stringify({
        fingerprint: (missing || []).join("|"),
        snoozedUntil: Date.now() + SNOOZE_MS,
        dismissedForever: Boolean(forever),
      })
    );
  } catch (_) {
    // Ignore storage write errors
  }
};
