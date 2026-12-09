import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { setTokens, clearTokens } from "~/redux/features/auth/tokenSlice";
import { logout } from "~/redux/features/auth/authSlice";
import { refreshSession } from "~/utilities/refreshSession";
import { API_BASE_URL } from "~/utilities/apiBaseUrl";

const baseUrl = API_BASE_URL;

// Only log in development
if (import.meta.env.DEV) {
  console.log("API Base URL:", baseUrl);
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = getState().token?.accessToken;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
  fetchFn: async (...args) => {
    try {
      return await fetch(...args);
    } catch (error) {
      if (error.name === "TypeError" && error.message.includes("fetch")) {
        throw new Error("Network error: Please check your internet connection");
      }
      throw error;
    }
  },
});

const baseQueryWithRefresh = async (args, apiContext, extraOptions) => {
  let result = await rawBaseQuery(args, apiContext, extraOptions);
  const requestUrl = typeof args === "string" ? args : args?.url;
  if (result.error?.status === 401 && requestUrl !== "/auth/refresh-token" && requestUrl !== "/auth/login") {
    const refreshedTokens = await refreshSession(baseUrl);
    if (refreshedTokens) {
      apiContext.dispatch(setTokens(refreshedTokens));
      result = await rawBaseQuery(args, apiContext, extraOptions);
    } else {
      apiContext.dispatch(clearTokens());
      apiContext.dispatch(logout());
    }
  }
  return { ...result, meta: { ...result.meta, handlesError: Boolean(extraOptions?.handlesError) } };
};

export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithRefresh,
  refetchOnMountOrArgChange: 60,
  keepUnusedDataFor: 60,
  tagTypes: [
    "MEMBER_STATUSES",
    "Auth",
    "User",
    "Events",
    "Store",
    "ALL_CONTACTS",
    "ALL_NOTIFICATIONS",
    "CHAPTERS",
    "COMMENTS",
    "CONFERENCES",
    "DEVOTIONALS",
    "DONATIONS",
    "EVENT_ATTENDEES",
    "EVENT_FEEDBACK",
    "EVENT_REMINDERS",
    "EVENTS",
    "FAITH",
    "JOB_SHIFTS",
    "MY_APPLICATIONS",
    "MY_SHIFTS",
    "NOTIFICATIONS_STATS",
    "ORDERS",
    "PAYMENT_INTENTS",
    "PAYMENT_PLANS",
    "PERSONAL_EVENTS",
    "PUBLIC_CONFERENCES",
    "REACTIONS",
    "SETTINGS",
    "SINGLE_EVT",
    "SINGLE_JOB",
    "SUBSCRIPTION",
    "SUBSCRIPTION_STATUS",
    "TRAININGS",
    "TRANSIT",
    "USER_CONFERENCES",
    "USER_EVENTS",
    "USER_SETTINGS",
  ],
  endpoints: () => ({}),
});

export default api;
