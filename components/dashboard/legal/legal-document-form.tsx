"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
                : legalService.createDocument(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["legal-documents"] });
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

        if (isBlank(content)) {
            toast.error("Content can't be empty");
            return;
        }

        mutation.mutate();
    };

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
                        {isEdit ? "Save changes" : "Create document"}
                    </Button>
                </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm p-6 space-y-6">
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
                        {document ? (
                            <p className="text-xs text-[#667085]">
                                Link: /legal/{document.slug} (stays the same if you rename it)
                            </p>
                        ) : (
                            <p className="text-xs text-[#667085]">
                                The page link is made from this title when you create it.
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
