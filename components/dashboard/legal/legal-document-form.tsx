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

/** Same shape the API makes: lowercase words joined by hyphens. */
const toSlug = (text: string) =>
    text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

export function LegalDocumentForm({ document }: LegalDocumentFormProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const isEdit = Boolean(document);

    // The edit page renders this only after the document has loaded,
    // so the starting values can come straight from it.
    const [title, setTitle] = useState(document?.title ?? "");
    const [content, setContent] = useState(document?.content ?? "");
    const [isPublished, setIsPublished] = useState(document?.is_published ?? false);
    // New documents go to the end of the list unless an order is entered.
    const [sortOrder, setSortOrder] = useState(document ? String(document.sort_order) : "");
    // Left empty, the API makes the link from the title.
    const [slug, setSlug] = useState("");
    const linkPreview = document?.slug ?? (toSlug(slug) || toSlug(title));

    const mutation = useMutation({
        mutationFn: () => {
            const payload = { title, content, is_published: isPublished };

            if (document) {
                return legalService.updateDocument(document.id, {
                    ...payload,
                    sort_order: Number(sortOrder) || 0,
                });
            }

            return legalService.createDocument({
                ...payload,
                ...(slug.trim() && { slug: toSlug(slug) }),
                ...(sortOrder.trim() !== "" && { sort_order: Number(sortOrder) || 0 }),
            });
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

        if (!title.trim()) {
            toast.error("Title can't be empty");
            return;
        }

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
                        {isEdit ? "Save changes" : "Add document"}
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
                        {isEdit && (
                            <p className="text-xs text-[#667085]">
                                Link: /legal/{document?.slug} (stays the same if you rename it)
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
                        <p className="text-xs text-[#667085]">
                            Lower shows first.{!isEdit && " Empty adds it at the end."}
                        </p>
                    </div>
                </div>

                {!isEdit && (
                    <div className="space-y-2">
                        <Label htmlFor="legal-slug">Link (optional)</Label>
                        <Input
                            id="legal-slug"
                            placeholder={toSlug(title) || "refund-policy"}
                            value={slug}
                            onChange={(event) => setSlug(event.target.value)}
                            maxLength={255}
                        />
                        <p className="text-xs text-[#667085]">
                            {linkPreview
                                ? `Link: /legal/${linkPreview}. `
                                : ""}
                            Left empty, it&apos;s made from the title (with a number added if
                            that link is taken). It can&apos;t be changed later.
                        </p>
                    </div>
                )}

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
