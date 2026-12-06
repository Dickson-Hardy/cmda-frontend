import api from "../api";

const resourceApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAllResources: build.query({
      query: ({ page, limit, searchBy, category }) => ({
        url: "/resources",
        params: { page, limit, ...(searchBy ? { searchBy } : {}), ...(category ? { category } : {}) },
      }),
      transformResponse: (response) => response.data,
    }),
    getResourceBySlug: build.query({
      query: (slug) => ({ url: `/resources/${encodeURIComponent(slug)}` }),
      transformResponse: (response) => response.data,
    }),
    downloadResource: build.query({
      query: (slug) => ({
        url: `/resources/${encodeURIComponent(slug)}/download`,
      }),
      transformResponse: (response) => response?.data ?? response,
    }),
  }),
});

export const { useGetAllResourcesQuery, useGetResourceBySlugQuery, useDownloadResourceQuery } = resourceApi;

export default resourceApi;
