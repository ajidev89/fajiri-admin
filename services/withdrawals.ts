import { apiClient, ApiResponse } from "./api-client";

export type WithdrawalStatus = "pending" | "approved" | "paid" | "rejected" | "cancelled";

export interface WithdrawalAccountDetails {
    account_type?: "nuban" | "aba" | "local" | "iban" | "swift" | "interac" | string;
    country?: string;
    currency?: string;
    bank_name?: string;
    bank_code?: string;
    account_name?: string;
    account_number?: string;
    routing_number?: string;
    iban?: string;
    swift_code?: string;
    sort_code?: string;
    bank_address?: string;
    account_holder_address?: string;
    /** Email or mobile number for Interac e-Transfer (Canada). */
    interac_contact?: string;
}

export interface WithdrawalRequest {
    id: string;
    reference: string;
    amount: number;
    currency: string;
    status: WithdrawalStatus;
    status_label: string;
    account: WithdrawalAccountDetails;
    payout_reference: string | null;
    proof_url: string | null;
    rejection_reason: string | null;
    admin_note?: string | null;
    user?: {
        id: string;
        email: string;
        phone?: string | null;
        member_id?: string | null;
        name?: string | null;
        country?: string | null;
        wallet_balance: number;
    };
    reviewed_by?: { id: string; email: string } | null;
    approved_at: string | null;
    paid_at: string | null;
    rejected_at: string | null;
    cancelled_at: string | null;
    created_at: string;
}

export interface WithdrawalListResponse extends ApiResponse<WithdrawalRequest[]> {
    meta?: { last_page: number; total: number };
    summary?: { pending: number; approved: number };
}

export const withdrawalService = {
    list(params?: Record<string, string>) {
        return apiClient.get<WithdrawalListResponse>("/admin/withdrawals", params);
    },

    approve(id: string, note?: string) {
        return apiClient.post<ApiResponse<WithdrawalRequest>>(`/admin/withdrawals/${id}/approve`, { note });
    },

    reject(id: string, reason: string) {
        return apiClient.post<ApiResponse<WithdrawalRequest>>(`/admin/withdrawals/${id}/reject`, { reason });
    },

    markPaid(id: string, payload: { payout_reference: string; proof_url?: string; note?: string }) {
        return apiClient.post<ApiResponse<WithdrawalRequest>>(`/admin/withdrawals/${id}/mark-paid`, payload);
    },
};
