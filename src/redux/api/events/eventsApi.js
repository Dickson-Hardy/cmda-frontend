import api from "../api";
import { useCreateEventReminderMutation, useDeleteEventReminderMutation } from "../personalEventsApi";

const eventsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAllEvents: build.query({
      query: ({ limit, page, searchBy, eventDate, eventType, membersGroup, fromToday } = {}) => ({
        url: "/events",
        params: {
          limit,
          page,
          ...(searchBy ? { searchBy } : {}),
          ...(eventDate ? { eventDate } : {}),
          ...(eventType ? { eventType } : {}),
          ...(membersGroup ? { membersGroup } : {}),
          ...(fromToday ? { fromToday } : {}),
        },
      }),
      transformResponse: (response) => response.data,
      providesTags: ["EVENTS"],
    }),
    getAllConferences: build.query({
      query: ({
        limit,
        page,
        searchBy,
        eventDate,
        eventType,
        membersGroup,
        fromToday,
        conferenceType,
        zone,
        region,
      } = {}) => ({
        url: "/events/conferences",
        params: {
          limit,
          page,
          ...(searchBy ? { searchBy } : {}),
          ...(eventDate ? { eventDate } : {}),
          ...(eventType ? { eventType } : {}),
          ...(membersGroup ? { membersGroup } : {}),
          ...(fromToday ? { fromToday } : {}),
          ...(conferenceType ? { conferenceType } : {}),
          ...(zone ? { zone } : {}),
          ...(region ? { region } : {}),
        },
      }),
      transformResponse: (response) => response.data,
      providesTags: ["CONFERENCES"],
    }),
    getUserConferences: build.query({
      query: ({ limit, page, searchBy, eventDate, eventType, fromToday, conferenceType, zone, region } = {}) => ({
        url: "/events/user-conferences",
        params: {
          limit,
          page,
          ...(searchBy ? { searchBy } : {}),
          ...(eventDate ? { eventDate } : {}),
          ...(eventType ? { eventType } : {}),
          ...(fromToday ? { fromToday } : {}),
          ...(conferenceType ? { conferenceType } : {}),
          ...(zone ? { zone } : {}),
          ...(region ? { region } : {}),
        },
      }),
      transformResponse: (response) => response.data,
      providesTags: ["USER_CONFERENCES"],
    }),
    getUserPaymentPlans: build.query({
      query: (slug) => ({
        url: `/events/${slug}/payment-plans`,
      }),
      transformResponse: (response) => response.data,
      providesTags: (result, error, slug) => [{ type: "PAYMENT_PLANS", id: slug }],
    }),
    getSingleEvent: build.query({
      query: (slug) => `/events/${slug}`,
      transformResponse: (response) => response.data,
      providesTags: ["SINGLE_EVT"],
    }),
    getAllTrainings: build.query({
      query: ({ searchBy, membersGroup } = {}) => ({
        url: "/trainings",
        params: { ...(searchBy ? { searchBy } : {}), ...(membersGroup ? { membersGroup } : {}) },
      }),
      transformResponse: (response) => response.data,
      providesTags: ["TRAININGS"],
    }),
    getRegisteredEvents: build.query({
      query: ({ limit, page, searchBy } = {}) => ({
        url: "/events/registered",
        params: { limit, page, ...(searchBy ? { searchBy } : {}) },
      }),
      transformResponse: (response) => {
        if (response && response.data) {
          const events = Array.isArray(response.data.events) ? response.data.events : [];
          return {
            items: events,
            meta: response.data.pagination || { totalPages: 0 },
          };
        }
        return { items: [], meta: { totalPages: 0 } };
      },
      providesTags: ["USER_EVENTS"],
    }),
    registerForEvent: build.mutation({
      query: ({ slug, accommodationOptionId, customResponses }) => ({
        url: `/events/register/${slug}`,
        method: "POST",
        body: {
          ...(accommodationOptionId ? { accommodationOptionId } : {}),
          ...(customResponses ? { customResponses } : {}),
        },
      }),
      invalidatesTags: ["USER_EVENTS", "SINGLE_EVT"],
    }),
    payForEvent: build.mutation({
      query: ({ slug, accommodationOptionId, customResponses }) => ({
        url: `/events/pay/${slug}`,
        method: "POST",
        body: {
          ...(accommodationOptionId ? { accommodationOptionId } : {}),
          ...(customResponses ? { customResponses } : {}),
        },
      }),
      transformResponse: (response) => response.data,
      invalidatesTags: ["USER_EVENTS", "SINGLE_EVT"],
    }),
    confirmEventPayment: build.mutation({
      query: (body) => ({ url: `/events/confirm-payment`, method: "POST", body }),
      invalidatesTags: ["USER_EVENTS", "SINGLE_EVT"],
    }),
    syncEventPaymentStatus: build.mutation({
      query: (body) => ({ url: "/events/sync-payment-status", body, method: "POST" }),
      transformResponse: (response) => response.data,
      invalidatesTags: ["USER_EVENTS", "SINGLE_EVT"],
    }),

    // Public endpoints (no authentication required)
    getPublicConferences: build.query({
      query: ({ limit, page, searchBy, eventType, membersGroup, conferenceType, zone, region } = {}) => ({
        url: "/events/public/conferences",
        params: {
          limit: limit || 10,
          page: page || 1,
          ...(searchBy ? { searchBy } : {}),
          ...(eventType ? { eventType } : {}),
          ...(membersGroup ? { membersGroup } : {}),
          ...(conferenceType ? { conferenceType } : {}),
          ...(zone ? { zone } : {}),
          ...(region ? { region } : {}),
        },
      }),
      transformResponse: (response) => response.data,
      providesTags: ["PUBLIC_CONFERENCES"],
    }),
    checkUserExists: build.mutation({
      async queryFn(email, _api, _extraOptions, baseQuery) {
        let emailValue = email;
        if (typeof email === "object" && email !== null) {
          emailValue = email.email;
        }

        if (!emailValue || typeof emailValue !== "string") {
          return {
            error: {
              status: "CUSTOM_ERROR",
              error: "Email is required and must be a string",
              data: { message: "Email is required and must be a string" },
            },
          };
        }

        emailValue = emailValue.trim();
        if (emailValue === "") {
          return {
            error: {
              status: "CUSTOM_ERROR",
              error: "Email cannot be empty",
              data: { message: "Email cannot be empty" },
            },
          };
        }

        const result = await baseQuery({
          url: "/events/public/check-user",
          method: "POST",
          body: { email: emailValue },
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (result.error) {
          return { error: result.error };
        }
        return { data: result.data?.data || result.data };
      },
    }),
  }),
});

export const {
  useGetAllEventsQuery,
  useGetAllConferencesQuery,
  useGetUserConferencesQuery,
  useGetSingleEventQuery,
  useGetAllTrainingsQuery,
  useRegisterForEventMutation,
  useGetRegisteredEventsQuery,
  usePayForEventMutation,
  useConfirmEventPaymentMutation,
  useSyncEventPaymentStatusMutation,
  useGetPublicConferencesQuery,
  useCheckUserExistsMutation,
  useGetUserPaymentPlansQuery,
} = eventsApi;

export { useCreateEventReminderMutation, useDeleteEventReminderMutation };

export default eventsApi;
