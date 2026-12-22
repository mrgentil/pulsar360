import { api } from "@/lib/api";
import type {
  AddMemberData,
  Brand,
  BrandSummary,
  CreateBrandData,
  CreateChannelData,
  Role,
  UpdateBrandData,
} from "@/types/brand";

export const brandsAPI = {
  mine: async () => (await api.get<BrandSummary[]>("/brands/me")).data,
  get: async (id: string) => (await api.get<Brand>(`/brands/${id}`)).data,
  create: async (data: CreateBrandData) => (await api.post<{ id: string }>("/brands", data)).data,
  update: async (id: string, data: UpdateBrandData) => {
    await api.put(`/brands/${id}`, data);
  },
  remove: async (id: string) => {
    await api.delete(`/brands/${id}`);
  },

  addMember: async (id: string, data: AddMemberData) => {
    await api.post(`/brands/${id}/members`, data);
  },
  updateMemberRole: async (id: string, memberId: string, role: Role) => {
    await api.patch(`/brands/${id}/members/${memberId}/role`, { role });
  },
  removeMember: async (id: string, memberId: string) => {
    await api.delete(`/brands/${id}/members/${memberId}`);
  },

  setLogo: async (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return (await api.post<{ logoUrl: string }>(`/brands/${id}/logo`, form)).data.logoUrl;
  },
  clearLogo: async (id: string) => {
    await api.delete(`/brands/${id}/logo`);
  },

  createChannel: async (id: string, data: CreateChannelData) => {
    await api.post(`/brands/${id}/channels`, data);
  },
  deleteChannel: async (id: string, channelId: string) => {
    await api.delete(`/brands/${id}/channels/${channelId}`);
  },
};
