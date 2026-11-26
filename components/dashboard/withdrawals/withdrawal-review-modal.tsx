"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Banknote, CheckCircle2, Copy, ExternalLink, Loader2, Upload, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { mediaService } from "@/services/media";
import { WithdrawalRequest, withdrawalService } from "@/services/withdrawals";

export type WithdrawalAction = "view" | "approve" | "reject" | "pay";

interface Props {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    withdrawal: WithdrawalRequest | null;
    action: WithdrawalAction;
}

const ACCOUNT_FIELDS: { key: keyof WithdrawalRequest["account"]; label: string }[] = [
    { key: "account_name", label: "Account name" },
    { key: "bank_name", label: "Bank" },
    { key: "account_number", label: "Account number" },
    { key: "iban", label: "IBAN" },
    { key: "swift_code", label: "SWIFT / BIC" },
    { key: "bank_code", label: "Bank code" },
    { key: "routing_number", label: "Routing number" },
    { key: "sort_code", label: "Sort code" },
    { key: "country", label: "Country" },
    { key: "currency", label: "Account currency" },
    { key: "bank_address", label: "Bank address" },
    { key: "account_holder_address", label: "Account holder address" },
];

export function money(currency: string, amount: number) {
    return `${currency} ${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
}

export function WithdrawalReviewModal({ isOpen, onOpenChange, withdrawal, action }: Props) {
    const queryClient = useQueryClient();
    const [note, setNote] = React.useState("");
    const [payoutReference, setPayoutReference] = React.useState("");
    const [proofUrl, setProofUrl] = React.useState("");
    const [uploading, setUploading] = React.useState(false);

    React.useEffect(() => {
        if (isOpen) {
            setNote("");
            setPayoutReference("");
            setProofUrl("");
        }
    }, [isOpen, withdrawal?.id]);

    const done = (message: string) => {
        queryClient.invalidateQueries({ queryKey: ["admin-withdrawals"] });
        toast.success(message);
        onOpenChange(false);
    };

    const mutation = useMutation({
        mutationFn: async () => {
            if (!withdrawal) return;
            if (action === "approve") return withdrawalService.approve(withdrawal.id, note || undefined);
            if (action === "reject") return withdrawalService.reject(withdrawal.id, note);
            if (action === "pay") {
                return withdrawalService.markPaid(withdrawal.id, {
                    payout_reference: payoutReference,
                    proof_url: proofUrl || undefined,
                    note: note || undefined,
                });
            }
        },
        onSuccess: () =>
            done(
                action === "approve"
                    ? "Withdrawal approved"
                    : action === "reject"
                      ? "Withdrawal rejected and money returned to the wallet"
                      : "Withdrawal marked as paid",
            ),
        onError: (error: Error) => toast.error(error.message || "Something went wrong"),
    });

    const uploadProof = async (file: File) => {
        setUploading(true);
        try {
            const res = await mediaService.uploadMedia(`Withdrawal proof ${withdrawal?.reference ?? ""}`, file);
            setProofUrl(res.data.url);
            toast.success("Proof uploaded");
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Upload failed");
        } finally {
            setUploading(false);
        }
    };

    const copy = (value: string) => {
        navigator.clipboard?.writeText(value);
        toast.success("Copied");
    };

    if (!withdrawal) return null;

    const canSubmit =
        action === "approve" ||
        (action === "reject" && note.trim().length > 0) ||
        (action === "pay" && payoutReference.trim().length > 0 && !uploading);

    const title = {
        view: "Withdrawal request",
        approve: "Approve withdrawal",
        reject: "Reject withdrawal",
        pay: "Mark as paid",
    }[action];

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto bg-white rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg font-bold text-[#101828]">{title}</DialogTitle>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 flex items-center justify-between gap-4">
                        <div>
                            <p className="text-xs text-[#667085]">Amount to pay</p>
                            <p className="text-2xl font-black text-[#101828]">{money(withdrawal.currency, withdrawal.amount)}</p>
                            <p className="text-[11px] font-mono text-[#667085] mt-1">{withdrawal.reference}</p>
                        </div>
                        <div className="text-right text-xs text-[#667085] space-y-1">
                            <p className="font-semibold text-[#344054]">{withdrawal.user?.name || withdrawal.user?.email}</p>
                            <p>{withdrawal.user?.email}</p>
                            {withdrawal.user?.member_id && <p>{withdrawal.user.member_id}</p>}
                            <p>KYC: <span className="capitalize font-semibold">{withdrawal.user?.kyc_status?.replace(/_/g, " ") || "none"}</span></p>
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-semibold text-[#344054] mb-2 flex items-center gap-2">
                            <Banknote className="h-4 w-4" /> Pay to
                            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {withdrawal.account.account_type || "local"}
                            </span>
                        </p>
                        <div className="rounded-xl border border-[#EAECF0] divide-y divide-[#EAECF0]">
                            {ACCOUNT_FIELDS.filter((f) => withdrawal.account[f.key]).map((f) => (
                                <div key={f.key} className="flex items-center justify-between gap-3 px-3 py-2">
                                    <span className="text-xs text-[#667085]">{f.label}</span>
                                    <span className="flex items-center gap-2 min-w-0">
                                        <span className="text-xs font-semibold text-[#101828] font-mono break-all text-right">
                                            {withdrawal.account[f.key]}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label={`Copy ${f.label}`}
                                            onClick={() => copy(String(withdrawal.account[f.key]))}
                                            className="text-[#667085] hover:text-[#0E3B5D] shrink-0"
                                        >
                                            <Copy className="h-3.5 w-3.5" />
                                        </button>
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <Info label="Requested" value={format(new Date(withdrawal.created_at), "MMM dd, yyyy HH:mm")} />
                        <Info label="Status" value={withdrawal.status_label} />
                        {withdrawal.paid_at && <Info label="Paid" value={format(new Date(withdrawal.paid_at), "MMM dd, yyyy HH:mm")} />}
                        {withdrawal.payout_reference && <Info label="Payment reference" value={withdrawal.payout_reference} />}
                        {withdrawal.reviewed_by && <Info label="Reviewed by" value={withdrawal.reviewed_by.email} />}
                        {withdrawal.rejection_reason && <Info label="Rejection reason" value={withdrawal.rejection_reason} />}
                    </div>

                    {withdrawal.proof_url && (
                        <a href={withdrawal.proof_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E3B5D] hover:underline">
                            <ExternalLink className="h-3.5 w-3.5" /> View proof of payment
                        </a>
                    )}

                    {withdrawal.admin_note && (
                        <p className="text-xs text-[#475467] whitespace-pre-line bg-slate-50 rounded-lg p-3">{withdrawal.admin_note}</p>
                    )}

                    {action === "pay" && (
                        <div className="space-y-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                            <p className="text-xs text-[#475467]">
                                Send the money from your bank first, then record the transfer here. The member is notified straight away.
                            </p>
                            <div className="space-y-2">
                                <Label htmlFor="payout_reference" className="text-sm font-medium text-[#344054]">Bank transfer reference</Label>
                                <Input
                                    id="payout_reference"
                                    value={payoutReference}
                                    onChange={(e) => setPayoutReference(e.target.value)}
                                    placeholder="e.g. FT2611260042"
                                    className="h-11 bg-white"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium text-[#344054]">Proof of payment (optional)</Label>
                                <label className={cn("flex items-center gap-2 h-11 px-3 rounded-md border border-dashed border-[#D0D5DD] bg-white text-xs text-[#667085] cursor-pointer", uploading && "opacity-60")}>
                                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                    {proofUrl ? "Receipt uploaded, click to replace" : "Upload a receipt screenshot"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        disabled={uploading}
                                        onChange={(e) => e.target.files?.[0] && uploadProof(e.target.files[0])}
                                    />
                                </label>
                            </div>
                        </div>
                    )}

                    {action !== "view" && (
                        <div className="space-y-2">
                            <Label htmlFor="note" className="text-sm font-medium text-[#344054]">
                                {action === "reject" ? "Reason (sent to the member)" : "Note (optional)"}
                            </Label>
                            <Textarea
                                id="note"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder={action === "reject" ? "e.g. Account name does not match the member's KYC name" : "Internal note"}
                                className="min-h-[80px] bg-white"
                            />
                        </div>
                    )}
                </div>

                {action !== "view" && (
                    <DialogFooter className="gap-2 pt-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl">Cancel</Button>
                        <Button
                            disabled={!canSubmit || mutation.isPending}
                            onClick={() => mutation.mutate()}
                            className={cn(
                                "rounded-xl text-white gap-2",
                                action === "reject" ? "bg-rose-600 hover:bg-rose-700" : "bg-[#0E3B5D] hover:bg-[#0E3B5D]/90",
                            )}
                        >
                            {mutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : action === "reject" ? (
                                <XCircle className="h-4 w-4" />
                            ) : (
                                <CheckCircle2 className="h-4 w-4" />
                            )}
                            {action === "approve" ? "Approve" : action === "reject" ? "Reject & refund" : "Confirm paid"}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}

function Info({ label, value }: { label: string; value: string }) {
    return (
        <div className="space-y-0.5">
            <p className="text-[#667085]">{label}</p>
            <p className="font-semibold text-[#101828] break-words">{value}</p>
        </div>
    );
}
