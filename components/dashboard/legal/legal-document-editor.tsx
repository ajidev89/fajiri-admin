"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { LegalDocument, legalService } from "@/services/legal";

interface LegalDocumentEditorProps {
    document: LegalDocument;
}

const isBlank = (html: string) => html.replace(/<[^>]*>/g, "").trim() === "";

export function LegalDocumentEditor({ document }: LegalDocumentEditorProps) {
    const queryClient = useQueryClient();
    const [title, setTitle] = useState(document.title);
    const [content, setContent] = useState(document.content);

    useEffect(() => {
        setTitle(document.title);
        setContent(document.content);
    }, [document]);

    const isDirty = title !== document.title || content !== document.content;

    const mutation = useMutation({
        mutationFn: () => legalService.updateDocument(document.type, { title, content }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["legal-documents"] });
            toast.success(`${document.type_label} saved`);
        },
        onError: (error: Error) => {
            toast.error(error.message || `Failed to save ${document.type_label}`);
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
        <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm overflow-hidden"
        >
            <div className="p-6 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="font-bold text-[#101828]">{document.type_label}</h3>
                    <p className="text-sm text-[#667085] mt-1">
                        {document.updated_at
                            ? `Last updated ${new Date(document.updated_at).toLocaleString()}`
                            : "Not published yet. Visitors won't see this page until you save it."}
                    </p>
                </div>
                <Button
                    type="submit"
                    disabled={mutation.isPending || !isDirty}
                    className="gap-2 shrink-0"
                >
                    {mutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <Save className="h-4 w-4" />
                    )}
                    Save changes
                </Button>
            </div>

            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <Label htmlFor={`legal-title-${document.type}`}>Title</Label>
                    <Input
                        id={`legal-title-${document.type}`}
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        maxLength={255}
                        required
                    />
                </div>

                <div className="space-y-2">
                    <Label>Content</Label>
                    <RichTextEditor
                        value={content}
                        onChange={setContent}
                        placeholder={`Write the ${document.type_label.toLowerCase()}`}
                    />
                </div>
            </div>
        </form>
    );
}
