"use client";

import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/layout/dashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { LegalDocumentEditor } from "@/components/dashboard/legal/legal-document-editor";
import { legalService } from "@/services/legal";

export default function LegalPage() {
    const { data, isLoading, isError } = useQuery({
        queryKey: ["legal-documents"],
        queryFn: () => legalService.getDocuments(),
    });

    const documents = data?.data ?? [];

    return (
        <DashboardLayout>
            <div className="w-full h-full flex flex-col space-y-6">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-[#101828]">Legal</h2>
                    <p className="text-sm text-[#667085] mt-1">
                        Edit the Terms of Service and Privacy Policy shown on the website.
                    </p>
                </div>

                {isLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-11 w-72 rounded-xl" />
                        <Skeleton className="h-[480px] w-full rounded-3xl" />
                    </div>
                ) : isError || documents.length === 0 ? (
                    <p className="text-sm text-[#F04438]">Couldn&apos;t load legal documents.</p>
                ) : (
                    <Tabs defaultValue={documents[0].type} className="space-y-6">
                        <TabsList className="bg-[#F9FAFB] p-1 border border-[#EAECF0] rounded-xl h-11">
                            {documents.map((document) => (
                                <TabsTrigger
                                    key={document.type}
                                    value={document.type}
                                    className="rounded-lg px-6 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm"
                                >
                                    {document.type_label}
                                </TabsTrigger>
                            ))}
                        </TabsList>

                        {documents.map((document) => (
                            <TabsContent key={document.type} value={document.type}>
                                <LegalDocumentEditor document={document} />
                            </TabsContent>
                        ))}
                    </Tabs>
                )}
            </div>
        </DashboardLayout>
    );
}
