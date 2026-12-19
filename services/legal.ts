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

/**
 * Admins add as many documents as they need. Leave slug out to have it made
 * from the title, and sort_order out to add the document at the end.
 */
export interface LegalDocumentCreatePayload extends Omit<LegalDocumentPayload, "sort_order"> {
    slug?: string;
    sort_order?: number;
}

/**
 * One of the standard legal documents; document_id is the saved copy,
 * or null when it hasn't been added.
 */
export interface LegalCatalogueItem {
    slug: string;
    title: string;
    document_id: string | null;
}

export const legalService = {
    getCatalogue() {
        return apiClient.get<ApiResponse<LegalCatalogueItem[]>>("/admin/legal/catalogue");
    },

    getDocuments(params?: Record<string, string>) {
        return apiClient.get<PaginatedResponse<LegalDocument>>("/admin/legal", params);
    },

    getDocument(id: string) {
        return apiClient.get<ApiResponse<LegalDocument>>(`/admin/legal/${id}`);
    },

    createDocument(data: LegalDocumentCreatePayload) {
        return apiClient.post<ApiResponse<LegalDocument>>("/admin/legal", data);
    },

    updateDocument(id: string, data: LegalDocumentPayload) {
        return apiClient.put<ApiResponse<LegalDocument>>(`/admin/legal/${id}`, data);
    },

    downloadPdf(document: Pick<LegalDocument, "id" | "slug">) {
        return apiClient.download(
            `/admin/legal/${document.id}/pdf`,
            undefined,
            `${document.slug || "legal-document"}.pdf`,
            "application/pdf",
        );
    },

    deleteDocument(id: string) {
        return apiClient.delete<ApiResponse<null>>(`/admin/legal/${id}`);
    },
};
