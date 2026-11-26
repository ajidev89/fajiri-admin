"use client";

import * as React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Banknote, CheckCircle2, Eye, MoreHorizontal, XCircle } from "lucide-react";
import DashboardLayout from "@/layout/dashboard";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { listMeta, useServerTable } from "@/lib/use-server-table";
import { WithdrawalRequest, withdrawalService } from "@/services/withdrawals";
import { money, WithdrawalAction, WithdrawalReviewModal } from "@/components/dashboard/withdrawals/withdrawal-review-modal";

const TABS = [
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved, to pay" },
    { key: "paid", label: "Paid" },
    { key: "rejected", label: "Rejected" },
    { key: "cancelled", label: "Cancelled" },
    { key: "all", label: "All" },
];

const STATUS_STYLES: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-100",
    approved: "bg-blue-50 text-blue-700 border-blue-100",
    paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
    rejected: "bg-rose-50 text-rose-700 border-rose-100",
    cancelled: "bg-slate-50 text-slate-600 border-slate-200",
};

export default function WithdrawalsPage() {
    const [statusFilter, setStatusFilter] = React.useState("pending");
    const [selected, setSelected] = React.useState<WithdrawalRequest | null>(null);
    const [action, setAction] = React.useState<WithdrawalAction>("view");
    const [isOpen, setIsOpen] = React.useState(false);

    const tableState = useServerTable({ sortBy: "created_at", extra: { status: statusFilter } });

    const { data, isLoading } = useQuery({
        queryKey: ["admin-withdrawals", tableState.params],
        queryFn: () => withdrawalService.list(tableState.params),
        placeholderData: keepPreviousData,
    });

    const rows = Array.isArray(data?.data) ? data.data : [];
    const meta = listMeta(data);

    const open = (item: WithdrawalRequest, next: WithdrawalAction) => {
        setSelected(item);
        setAction(next);
        setIsOpen(true);
    };

    const columns: ColumnDef<WithdrawalRequest>[] = [
        {
            accessorKey: "reference",
            header: "Reference",
            cell: ({ row }) => (
                <button onClick={() => open(row.original, "view")} className="font-mono text-xs font-bold text-[#0E3B5D] hover:underline text-left">
                    {row.original.reference}
                </button>
            ),
        },
        {
            id: "member",
            header: "Member",
            cell: ({ row }) => (
                <div className="flex flex-col max-w-[200px]">
                    <span className="text-xs font-semibold text-[#101828] truncate">{row.original.user?.name || row.original.user?.email}</span>
                    <span className="text-[10px] text-[#667085] truncate">{row.original.user?.country || row.original.account.country}</span>
                </div>
            ),
        },
        {
            id: "account",
            header: "Pay to",
            cell: ({ row }) => {
                const a = row.original.account;
                const tail = (a.account_number || a.iban || "").slice(-4);
                return (
                    <div className="flex flex-col">
                        <span className="text-xs font-bold text-[#344054]">{a.account_name}</span>
                        <span className="text-[10px] text-[#667085] font-mono">{a.bank_name} •••• {tail}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: "amount",
            header: "Amount",
            cell: ({ row }) => <span className="font-black text-xs text-[#101828]">{money(row.original.currency, row.original.amount)}</span>,
        },
        {
            accessorKey: "status",
            header: "Status",
            cell: ({ row }) => (
                <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border", STATUS_STYLES[row.original.status])}>
                    {row.original.status}
                </span>
            ),
        },
        {
            accessorKey: "created_at",
            header: "Requested",
            cell: ({ row }) => <span className="text-[#667085] text-xs">{format(new Date(row.original.created_at), "MMM dd, yyyy")}</span>,
        },
        {
            id: "actions",
            cell: ({ row }) => {
                const item = row.original;
                const isOpenRequest = item.status === "pending" || item.status === "approved";
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-[#667085]" aria-label="Actions">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-white rounded-xl shadow-lg border border-slate-100 p-1">
                            <DropdownMenuItem className="text-xs cursor-pointer font-medium gap-2" onClick={() => open(item, "view")}>
                                <Eye className="h-3.5 w-3.5 text-slate-500" /> View bank details
                            </DropdownMenuItem>
                            {item.status === "pending" && (
                                <DropdownMenuItem className="text-xs font-semibold text-blue-600 cursor-pointer gap-2" onClick={() => open(item, "approve")}>
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                </DropdownMenuItem>
                            )}
                            {isOpenRequest && (
                                <>
                                    <DropdownMenuItem className="text-xs font-semibold text-emerald-600 cursor-pointer gap-2" onClick={() => open(item, "pay")}>
                                        <Banknote className="h-3.5 w-3.5" /> Mark as paid
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="text-xs font-semibold text-rose-600 cursor-pointer gap-2" onClick={() => open(item, "reject")}>
                                        <XCircle className="h-3.5 w-3.5" /> Reject & refund
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    return (
        <DashboardLayout>
            <div className="space-y-8 pb-10">
                <WithdrawalReviewModal isOpen={isOpen} onOpenChange={setIsOpen} withdrawal={selected} action={action} />

                <div className="space-y-1 mt-2 sm:mt-0">
                    <h2 className="text-xl sm:text-2xl font-bold text-[#101828]">Withdrawals</h2>
                    <p className="text-xs sm:text-sm text-[#475467]">
                        Members&apos; withdrawal requests. Pay each one from the bank, then mark it as paid.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4 max-w-md">
                    <SummaryCard label="Waiting for review" value={data?.summary?.pending} />
                    <SummaryCard label="Approved, to pay" value={data?.summary?.approved} />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setStatusFilter(tab.key)}
                            className={cn(
                                "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                                statusFilter === tab.key ? "bg-[#0E3B5D] text-white shadow-sm" : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200",
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="bg-white rounded-3xl border border-[#EAECF0] overflow-hidden shadow-sm">
                    <DataTable
                        columns={columns}
                        data={rows}
                        searchKey="reference"
                        title="Withdrawal Requests"
                        isLoading={isLoading}
                        {...tableState.tableProps}
                        pageCount={meta.pageCount}
                        total={meta.total}
                        sortField="reference"
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}

function SummaryCard({ label, value }: { label: string; value?: number }) {
    return (
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4">
            <p className="text-xs text-[#667085]">{label}</p>
            <p className="text-2xl font-black text-[#101828]">{value ?? "–"}</p>
        </div>
    );
}
