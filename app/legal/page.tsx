"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/layout/dashboard";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useServerTable } from "@/lib/use-server-table";
import { LegalDocument, legalService } from "@/services/legal";
import { cn } from "@/lib/utils";

export default function LegalPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const tableState = useServerTable({ sortBy: "sort_order" });

    const { data: documentsRes, isLoading } = useQuery({
        queryKey: ["legal-documents", tableState.params],
        queryFn: () => legalService.getDocuments(tableState.params),
        placeholderData: keepPreviousData,
    });

    const { data: catalogueRes } = useQuery({
        queryKey: ["legal-catalogue"],
        queryFn: () => legalService.getCatalogue(),
    });
    const catalogue = catalogueRes?.data ?? [];
    const missing = catalogue.filter((item) => !item.document_id).length;
    const added = catalogue.length - missing;

    const documents = documentsRes?.data ?? [];
    const meta = documentsRes?.meta;

    const deleteMutation = useMutation({
        mutationFn: (id: string) => legalService.deleteDocument(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["legal-documents"] });
            queryClient.invalidateQueries({ queryKey: ["legal-catalogue"] });
            toast.success("Document deleted");
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to delete document");
        },
    });

    const columns: ColumnDef<LegalDocument>[] = [
        {
            accessorKey: "title",
            header: "Title",
            cell: ({ row }) => (
                <div className="max-w-[360px]">
                    <Link
                        href={`/legal/${row.original.id}/edit`}
                        className="font-medium text-[#101828] hover:text-primary"
                    >
                        {row.original.title}
                    </Link>
                    <p className="truncate text-sm text-[#667085]">/legal/{row.original.slug}</p>
                </div>
            ),
        },
        {
            accessorKey: "is_published",
            header: "Status",
            cell: ({ row }) => (
                <span
                    className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                        row.original.is_published
                            ? "bg-[#ECFDF3] text-[#027A48]"
                            : "bg-[#F2F4F7] text-[#344054]",
                    )}
                >
                    {row.original.is_published ? "Published" : "Draft"}
                </span>
            ),
        },
        {
            accessorKey: "updated_at",
            header: "Last updated",
            cell: ({ row }) => (
                <span className="text-[#667085]">
                    {new Date(row.original.updated_at).toLocaleDateString()}
                </span>
            ),
        },
        {
            accessorKey: "sort_order",
            header: "Order",
            cell: ({ row }) => <span className="text-[#667085]">{row.original.sort_order}</span>,
        },
        {
            id: "actions",
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-[#667085]">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => router.push(`/legal/${row.original.id}/edit`)}>
                            Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => {
                                if (window.confirm(`Delete "${row.original.title}"? This can't be undone.`)) {
                                    deleteMutation.mutate(row.original.id);
                                }
                            }}
                        >
                            Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    return (
        <DashboardLayout>
            <div className="w-full h-full flex flex-col space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight text-[#101828]">Legal</h2>
                        <p className="text-sm text-[#667085] mt-1">
                            Policies, agreements and guidelines shown on the website. Each document
                            exists once: open it to write or publish it.
                        </p>
                        {catalogue.length > 0 && (
                            <p className="text-sm text-[#344054] mt-2">
                                {added} of {catalogue.length} documents added
                                {missing > 0 && ` · ${missing} missing`}
                            </p>
                        )}
                    </div>
                    {missing > 0 ? (
                        <Button asChild className="gap-2 shrink-0">
                            <Link href="/legal/create">
                                <Plus className="h-4 w-4" />
                                Add document
                            </Link>
                        </Button>
                    ) : (
                        <Button
                            className="gap-2 shrink-0"
                            disabled
                            title="Every legal document has been added"
                        >
                            <Plus className="h-4 w-4" />
                            Add document
                        </Button>
                    )}
                </div>

                <DataTable
                    columns={columns}
                    data={documents}
                    isLoading={isLoading}
                    searchKey="title"
                    searchPlaceholder="Search documents"
                    filterOptions={[
                        {
                            key: "status",
                            label: "Status",
                            options: [
                                { value: "all", label: "All" },
                                { value: "published", label: "Published" },
                                { value: "draft", label: "Draft" },
                            ],
                        },
                    ]}
                    {...tableState.tableProps}
                    pageCount={meta?.last_page ?? 1}
                    total={meta?.total}
                    sortField="title"
                />
            </div>
        </DashboardLayout>
    );
}
