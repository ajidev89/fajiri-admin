import { apiClient, ApiResponse } from "./api-client";

export type LegalDocumentType = "terms" | "privacy";

export interface LegalDocument {
    id: string | null;
    type: LegalDocumentType;
    type_label: string;
    title: string;
    content: string;
    created_at: string | null;
    updated_at: string | null;
}

export interface LegalDocumentPayload {
    title: string;
    content: string;
}

export const legalService = {
    getDocuments() {
        return apiClient.get<ApiResponse<LegalDocument[]>>("/admin/legal");
    },

    updateDocument(type: LegalDocumentType, data: LegalDocumentPayload) {
        return apiClient.put<ApiResponse<LegalDocument>>(`/admin/legal/${type}`, data);
    },
};
