import { api } from "@/lib/api";
import type { Access } from "@/lib/auth";
import type { PlanId } from "@/lib/plans";

export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export type Payment = {
  id: string;
  plan: PlanId;
  months: 1 | 12;
  /** En cents de dollar */
  amount: number;
  currency: string;
  operator: string;
  phone: string;
  reference: string;
  status: PaymentStatus;
  note: string | null;
  createdAt: string;
  decidedAt: string | null;
};
export type PlanLimits = {
  id: PlanId;
  label: string;
  monthly: number;
  brands: number | null;
  members: number | null;
  channels: number | null;
  contents: number | null;
  agencyLogo: boolean;
  whiteLabel: boolean;
};
export type Catalog = {
  plans: PlanLimits[];
  payment: { beneficiary: string; accounts: { id: string; label: string; number: string }[] } | null;
};
export type MyPlan = {
  access: Access;
  plan: PlanLimits;
  until: string | null;
  expired: PlanId | null;
  usage: { brands: number };
  pending: Payment | null;
  payments: Payment[];
};
export type AdminPayment = Payment & { user: { id: string; email: string; name: string | null; organization: string | null } };

export type SubscriberStatus = "trial" | "paid" | "expired" | "admin";
export type Subscriber = {
  id: string;
  email: string;
  name: string | null;
  organization: string | null;
  accountType: string | null;
  avatarUrl: string | null;
  verified: boolean;
  createdAt: string;
  status: SubscriberStatus;
  plan: PlanId | null;
  lastPlan: PlanId | null;
  endsAt: string | null;
  endedAt: string | null;
  daysLeft: number | null;
  endingSoon: boolean;
  brands: number;
  /** En cents de dollar */
  paidTotal: number;
  paymentsCount: number;
  pending: boolean;
  lastPaymentAt: string | null;
};
export type SubscribersSummary = {
  total: number;
  trial: number;
  paid: number;
  byPlan: Record<"CREATOR" | "PRO" | "AGENCY", number>;
  endingSoon: number;
  expired: number;
  pending: number;
  mrr: number;
  monthRevenue: number;
  totalRevenue: number;
};
export type SubscriberDetail = {
  id: string;
  email: string;
  name: string | null;
  organization: string | null;
  accountType: string | null;
  avatarUrl: string | null;
  createdAt: string;
  access: Access;
  brands: { id: string; name: string; logoUrl: string | null; createdAt: string; _count: { members: number; contents: number } }[];
  payments: Payment[];
};

export const billingAPI = {
  catalog: async () => (await api.get<Catalog>("/billing/plans")).data,
  mine: async () => (await api.get<MyPlan>("/billing/me")).data,
  declare: async (data: { plan: PlanId; months: 1 | 12; operator: string; phone: string; reference: string }) =>
    (await api.post<Payment>("/billing/payments", data)).data,
  cancel: async (id: string) => {
    await api.delete(`/billing/payments/${id}`);
  },
  adminList: async (status?: PaymentStatus) =>
    (await api.get<AdminPayment[]>("/admin/payments", { params: status ? { status } : {} })).data,
  approve: async (id: string) => {
    await api.post(`/admin/payments/${id}/approve`);
  },
  subscribers: async (status?: string, q?: string) =>
    (
      await api.get<{ summary: SubscribersSummary; subscribers: Subscriber[] }>("/admin/subscribers", {
        params: { ...(status && { status }), ...(q?.trim() && { q: q.trim() }) },
      })
    ).data,
  subscriber: async (id: string) => (await api.get<SubscriberDetail>(`/admin/subscribers/${id}`)).data,
  reject: async (id: string, note: string) => {
    await api.post(`/admin/payments/${id}/reject`, { note });
  },
};
