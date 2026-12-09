import api from "../api";

const profileApi = api.injectEndpoints({
  endpoints: (build) => ({
    getProfile: build.query({
      query: () => ({ url: `/auth/me` }),
      transformResponse: (response) => response.data,
    }),
    // edit profile
    editProfile: build.mutation({
      extraOptions: { handlesError: true },
      query: (payload) => ({ url: `/auth/me`, method: "PATCH", body: payload }),
      transformErrorResponse: (response) => response.data?.message,
    }),
    // set or clear the short community status: a string, or { statusText, statusClearAfter }
    updateStatus: build.mutation({
      extraOptions: { handlesError: true },
      query: (input) => ({
        url: `/auth/me`,
        method: "PATCH",
        body: typeof input === "string" ? { statusText: input } : input,
      }),
      transformResponse: (response) => response.data,
      transformErrorResponse: (response) => response.data?.message,
      invalidatesTags: ["MEMBER_STATUSES"],
    }),
    // update password
    updatePassword: build.mutation({
      extraOptions: { handlesError: true },
      query: (payload) => ({ url: `/auth/change-password`, method: "POST", body: payload }),
      transformErrorResponse: (response) => response.data?.message,
    }),
    getTransition: build.query({
      query: () => ({ url: `/users/transition` }),
      transformResponse: (response) => response?.data,
      providesTags: ["TRANSIT"],
    }),
    createUpdateTransition: build.mutation({
      extraOptions: { handlesError: true },
      query: (body) => ({ url: `/users/transition`, method: "POST", body }),
      transformErrorResponse: (response) => response.data?.message,
      invalidatesTags: ["TRANSIT"],
    }),
  }),
});

export const {
  useEditProfileMutation,
  useUpdateStatusMutation,
  useUpdatePasswordMutation,
  useGetTransitionQuery,
  useCreateUpdateTransitionMutation,
  useGetProfileQuery,
} = profileApi;

export default profileApi;
