import { apiFetch } from "@/lib/api/client";

export type AdminCollectionListItemDto = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type CollectionDetailsDto = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroImageUrl?: string | null;
  heroPrimaryCtaLabel?: string | null;
  heroPrimaryCtaUrl?: string | null;
  heroSecondaryCtaLabel?: string | null;
  heroSecondaryCtaUrl?: string | null;
  introTitle?: string | null;
  introText?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isActive: boolean;
  sortOrder: number;
};

export type UpdateCollectionPayload = {
  name: string;
  slug?: string | null;
  description?: string | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  heroImageUrl?: string | null;
  heroPrimaryCtaLabel?: string | null;
  heroPrimaryCtaUrl?: string | null;
  heroSecondaryCtaLabel?: string | null;
  heroSecondaryCtaUrl?: string | null;
  introTitle?: string | null;
  introText?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  isActive: boolean;
  sortOrder: number;
};

export type PagedResponse<T> = {
  page: number;
  pageSize: number;
  totalItems: number;
  items: T[];
};

export async function getAdminCollections(page = 1, pageSize = 20, search?: string, isActive?: boolean) {
  const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search) qs.set("search", search);
  if (isActive !== undefined) qs.set("isActive", String(isActive));

  return apiFetch<PagedResponse<AdminCollectionListItemDto>>(`/api/admin/collections?${qs.toString()}`);
}

export async function getAdminCollectionById(id: string) {
  return apiFetch<CollectionDetailsDto>(`/api/admin/collections/${id}`);
}

export async function updateAdminCollection(id: string, payload: UpdateCollectionPayload) {
  return apiFetch<CollectionDetailsDto>(`/api/admin/collections/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}