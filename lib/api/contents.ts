import { api, apiBaseURL } from "@/lib/api";
import type { Content, ContentSummary, Review, SaveContentData } from "@/types/content";

const path = (brandId: string) => `/brands/${brandId}/contents`;

export const mediaURL = (url: string) => `${apiBaseURL}${url}`;

export const contentsAPI = {
  list: async (brandId: string, range?: { from: string; to: string }) =>
    (await api.get<ContentSummary[]>(path(brandId), { params: range })).data,
  get: async (brandId: string, id: string) => (await api.get<Content>(`${path(brandId)}/${id}`)).data,
  create: async (brandId: string, data: SaveContentData) => (await api.post<Content>(path(brandId), data)).data,
  update: async (brandId: string, id: string, data: SaveContentData) =>
    (await api.put<Content>(`${path(brandId)}/${id}`, data)).data,
  remove: async (brandId: string, id: string) => {
    await api.delete(`${path(brandId)}/${id}`);
  },
  submit: async (brandId: string, id: string) =>
    (await api.post<{ content: Content; review: { token: string } }>(`${path(brandId)}/${id}/submit`)).data,
  approve: async (brandId: string, id: string) => (await api.post<Content>(`${path(brandId)}/${id}/approve`)).data,
  giveBack: async (brandId: string, id: string, note: string) =>
    (await api.post<Content>(`${path(brandId)}/${id}/return`, { note })).data,
  markPublished: async (brandId: string, id: string, targetId: string, published: boolean) =>
    (await api.put<Content>(`${path(brandId)}/${id}/targets/${targetId}`, { published })).data,
  addImage: async (brandId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return (await api.post<{ id: string; url: string }>(`/brands/${brandId}/media`, form)).data;
  },
};

export const reviewAPI = {
  view: async (token: string) => (await api.get<Review>(`/review/${encodeURIComponent(token)}`)).data,
  decide: async (token: string, data: { decision: "approved" | "returned"; name: string; note?: string }) =>
    (await api.post<Review>(`/review/${encodeURIComponent(token)}`, data)).data,
};
