import api from "../api";

const userApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAllUsers: build.query({
      query: ({ searchBy, page, limit, role, region, withStatus }) => ({
        url: "/users",
        params: {
          page,
          limit,
          ...(searchBy ? { searchBy } : {}),
          ...(role ? { role } : {}),
          ...(region ? { region } : {}),
          ...(withStatus ? { withStatus: "true" } : {}),
        },
      }),
      transformResponse: (response) => response.data,
      providesTags: (result, error, args) => (args?.withStatus ? ["MEMBER_STATUSES"] : []),
    }),
    getSingleUser: build.query({
      query: (memId) => `/users/${memId}`,
      transformResponse: (response) => response.data,
    }),
  }),
});

export const { useGetAllUsersQuery, useGetSingleUserQuery } = userApi;

export default userApi;
