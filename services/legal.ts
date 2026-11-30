import { apiClient, ApiResponse, PaginatedResponse } from "./api-client";

export interface LegalDocument {
    id: string;
    title: string;
    slug: string;
    /** Left out of list responses; present when fetching a single document. */
    content?: string;
    is_published: boolean;
    sort_order: number;
    published_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface LegalDocumentPayload {
    title: string;
    content: string;
    is_published: boolean;
    sort_order: number;
}

export const legalService = {
    getDocuments(params?: Record<string, string>) {
        return apiClient.get<PaginatedResponse<LegalDocument>>("/admin/legal", params);
    },

    getDocument(id: string) {
        return apiClient.get<ApiResponse<LegalDocument>>(`/admin/legal/${id}`);
    },

    createDocument(data: LegalDocumentPayload) {
        return apiClient.post<ApiResponse<LegalDocument>>("/admin/legal", data);
    },

    updateDocument(id: string, data: LegalDocumentPayload) {
        return apiClient.put<ApiResponse<LegalDocument>>(`/admin/legal/${id}`, data);
    },

    deleteDocument(id: string) {
        return apiClient.delete<ApiResponse<null>>(`/admin/legal/${id}`);
    },
};
