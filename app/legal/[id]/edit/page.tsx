"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/layout/dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { LegalDocumentForm } from "@/components/dashboard/legal/legal-document-form";
import { legalService } from "@/services/legal";

export default function EditLegalDocumentPage() {
    const { id } = useParams<{ id: string }>();

    const { data, isLoading, isError } = useQuery({
        queryKey: ["legal-document", id],
        queryFn: () => legalService.getDocument(id),
        enabled: Boolean(id),
    });

    return (
        <DashboardLayout>
            {isLoading ? (
                <div className="space-y-6">
                    <Skeleton className="h-10 w-64" />
                    <Skeleton className="h-[560px] w-full rounded-3xl" />
                </div>
            ) : isError || !data ? (
                <p className="text-sm text-[#F04438]">Couldn&apos;t load this document.</p>
            ) : (
                <LegalDocumentForm document={data.data} />
            )}
        </DashboardLayout>
    );
}
