"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { LegalDocument, legalService } from "@/services/legal";

interface LegalDocumentFormProps {
    /** The document being edited; leave out to create a new one. */
    document?: LegalDocument;
}

const isBlank = (html: string) => html.replace(/<[^>]*>/g, "").trim() === "";

export function LegalDocumentForm({ document }: LegalDocumentFormProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const isEdit = Boolean(document);

    // The edit page renders this only after the document has loaded,
    // so the starting values can come straight from it.
    const [title, setTitle] = useState(document?.title ?? "");
    const [content, setContent] = useState(document?.content ?? "");
    const [isPublished, setIsPublished] = useState(document?.is_published ?? false);
    const [sortOrder, setSortOrder] = useState(String(document?.sort_order ?? 0));
    const [slug, setSlug] = useState("");

    // A new document is one of the catalogue documents not added yet;
    // each can exist only once.
    const { data: catalogueRes, isLoading: catalogueLoading } = useQuery({
        queryKey: ["legal-catalogue"],
        queryFn: () => legalService.getCatalogue(),
        enabled: !isEdit,
    });
    const catalogue = catalogueRes?.data ?? [];
    const available = catalogue.filter((item) => !item.document_id);

    const chooseDocument = (value: string) => {
        setSlug(value);
        const index = catalogue.findIndex((item) => item.slug === value);
        if (index >= 0) {
            setTitle(catalogue[index].title);
            setSortOrder(String(index));
        }
    };

    const mutation = useMutation({
        mutationFn: () => {
            const payload = {
                title,
                content,
                is_published: isPublished,
                sort_order: Number(sortOrder) || 0,
            };

            return document
                ? legalService.updateDocument(document.id, payload)
                : legalService.createDocument({ ...payload, slug });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["legal-documents"] });
            queryClient.invalidateQueries({ queryKey: ["legal-catalogue"] });
            if (document) {
                queryClient.invalidateQueries({ queryKey: ["legal-document", document.id] });
            }
            toast.success(isEdit ? "Document updated" : "Document created");
            router.push("/legal");
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to save document");
        },
    });

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        if (!isEdit && !slug) {
            toast.error("Choose which document to add");
            return;
        }

        if (isBlank(content)) {
            toast.error("Content can't be empty");
            return;
        }

        mutation.mutate();
    };

    if (!isEdit && !catalogueLoading && available.length === 0) {
        return (
            <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm p-10 text-center space-y-3">
                <h2 className="text-lg font-semibold text-[#101828]">Every document has been added</h2>
                <p className="text-sm text-[#667085]">
                    All {catalogue.length} legal documents already exist. Edit one from the list instead.
                </p>
                <Button asChild variant="outline">
                    <Link href="/legal">Back to legal documents</Link>
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="w-full space-y-6 pb-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm">
                    <Link href="/legal" className="text-[#667085] hover:text-primary">
                        Legal
                    </Link>
                    <ChevronRight className="h-4 w-4 text-[#D0D5DD]" />
                    <span className="font-semibold text-[#101828]">
                        {isEdit ? "Edit document" : "New document"}
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    <Button type="button" variant="outline" onClick={() => router.push("/legal")}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={mutation.isPending} className="px-8">
                        {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isEdit ? "Save changes" : "Add document"}
                    </Button>
                </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm p-6 space-y-6">
                {!isEdit && (
                    <div className="space-y-2">
                        <Label htmlFor="legal-document">Document</Label>
                        <Select value={slug} onValueChange={chooseDocument} disabled={catalogueLoading}>
                            <SelectTrigger id="legal-document" className="w-full">
                                <SelectValue
                                    placeholder={catalogueLoading ? "Loading documents..." : "Choose a document"}
                                />
                            </SelectTrigger>
                            <SelectContent>
                                {available.map((item) => (
                                    <SelectItem key={item.slug} value={item.slug}>
                                        {item.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-[#667085]">
                            Only documents that haven&apos;t been added are listed. Each one can exist once.
                        </p>
                    </div>
                )}

                <div className="grid gap-6 sm:grid-cols-[1fr_140px]">
                    <div className="space-y-2">
                        <Label htmlFor="legal-title">Title</Label>
                        <Input
                            id="legal-title"
                            placeholder="Terms of Use"
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={255}
                            required
                        />
                        {(document?.slug || slug) && (
                            <p className="text-xs text-[#667085]">
                                Link: /legal/{document?.slug ?? slug} (stays the same if you rename it)
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="legal-order">Order</Label>
                        <Input
                            id="legal-order"
                            type="number"
                            min={0}
                            value={sortOrder}
                            onChange={(event) => setSortOrder(event.target.value)}
                        />
                        <p className="text-xs text-[#667085]">Lower shows first.</p>
                    </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3">
                    <div>
                        <Label htmlFor="legal-published">Published</Label>
                        <p className="text-xs text-[#667085] mt-0.5">
                            Drafts are hidden from the website.
                        </p>
                    </div>
                    <Switch
                        id="legal-published"
                        checked={isPublished}
                        onCheckedChange={setIsPublished}
                    />
                </div>

                <div className="space-y-2">
                    <Label>Content</Label>
                    <RichTextEditor
                        value={content}
                        onChange={setContent}
                        placeholder="Write the document"
                    />
                </div>
            </div>
        </form>
    );
}
