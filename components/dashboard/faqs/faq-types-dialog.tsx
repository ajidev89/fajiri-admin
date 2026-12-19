"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { FaqTypeDetail, faqService } from "@/services/faqs";

interface FaqTypesDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

/** Rename and delete FAQ types. New types are added from the FAQ form. */
export function FaqTypesDialog({ isOpen, onClose }: FaqTypesDialogProps) {
    const queryClient = useQueryClient();
    const [editingId, setEditingId] = useState<string | null>(null);
    const [label, setLabel] = useState("");
    const [deleting, setDeleting] = useState<FaqTypeDetail | null>(null);
    const [moveTo, setMoveTo] = useState("");

    const { data, isLoading } = useQuery({
        queryKey: ["faq-types", "admin"],
        queryFn: () => faqService.getAdminTypes(),
        enabled: isOpen,
    });
    const types = data?.data ?? [];

    const refresh = () => {
        // Prefix match also refreshes the dropdown and filter lists.
        queryClient.invalidateQueries({ queryKey: ["faq-types"] });
        queryClient.invalidateQueries({ queryKey: ["faqs"] });
    };

    const renameMutation = useMutation({
        mutationFn: ({ id, value }: { id: string; value: string }) => faqService.renameType(id, value),
        onSuccess: (res) => {
            refresh();
            setEditingId(null);
            toast.success(`Renamed to "${res.data.label}"`);
        },
        onError: (error: Error) => toast.error(error.message || "Failed to rename type"),
    });

    const deleteMutation = useMutation({
        mutationFn: ({ id, target }: { id: string; target?: string }) => faqService.deleteType(id, target),
        onSuccess: (res) => {
            refresh();
            const moved = res.data?.moved ?? 0;
            const targetLabel = types.find((t) => t.value === res.data?.moved_to)?.label;
            toast.success(
                moved > 0
                    ? `Type deleted. ${moved} question(s) moved to ${targetLabel ?? res.data?.moved_to}.`
                    : "Type deleted",
            );
            setDeleting(null);
            setMoveTo("");
        },
        onError: (error: Error) => toast.error(error.message || "Failed to delete type"),
    });

    const startEdit = (type: FaqTypeDetail) => {
        setDeleting(null);
        setEditingId(type.id);
        setLabel(type.label);
    };

    const saveEdit = (type: FaqTypeDetail) => {
        const value = label.trim();
        if (!value) {
            toast.error("Enter a name for the type");
            return;
        }
        if (value === type.label) {
            setEditingId(null);
            return;
        }
        renameMutation.mutate({ id: type.id, value });
    };

    const startDelete = (type: FaqTypeDetail) => {
        setEditingId(null);
        if (type.faqs_count === 0) {
            if (window.confirm(`Delete the type "${type.label}"?`)) {
                deleteMutation.mutate({ id: type.id });
            }
            return;
        }
        setDeleting(type);
        setMoveTo("");
    };

    const close = () => {
        setEditingId(null);
        setDeleting(null);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={close}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>Manage FAQ types</DialogTitle>
                    <DialogDescription>
                        Rename or delete the groups shown on the public FAQ page. Add new types from the FAQ form.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                ) : (
                    <ul className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
                        {types.map((type) => (
                            <li key={type.id} className="p-3 space-y-3">
                                {editingId === type.id ? (
                                    <div className="flex gap-2">
                                        <Input
                                            autoFocus
                                            value={label}
                                            maxLength={100}
                                            onChange={(event) => setLabel(event.target.value)}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    saveEdit(type);
                                                }
                                                if (event.key === "Escape") {
                                                    event.preventDefault();
                                                    event.stopPropagation();
                                                    setEditingId(null);
                                                }
                                            }}
                                        />
                                        <Button
                                            type="button"
                                            size="icon"
                                            aria-label="Save name"
                                            onClick={() => saveEdit(type)}
                                            disabled={renameMutation.isPending}
                                        >
                                            {renameMutation.isPending ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Check className="h-4 w-4" />
                                            )}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            aria-label="Cancel rename"
                                            onClick={() => setEditingId(null)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-medium text-[#101828] truncate">{type.label}</p>
                                            <p className="text-xs text-[#667085]">
                                                {type.faqs_count === 1 ? "1 question" : `${type.faqs_count} questions`}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Rename ${type.label}`}
                                                onClick={() => startEdit(type)}
                                            >
                                                <Pencil className="h-4 w-4 text-[#667085]" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Delete ${type.label}`}
                                                disabled={types.length <= 1}
                                                title={types.length <= 1 ? "Keep at least one type" : undefined}
                                                onClick={() => startDelete(type)}
                                            >
                                                <Trash2 className="h-4 w-4 text-red-600" />
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {deleting?.id === type.id && (
                                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-3">
                                        <p className="text-sm text-[#344054]">
                                            {type.faqs_count === 1 ? "1 question uses" : `${type.faqs_count} questions use`}{" "}
                                            &ldquo;{type.label}&rdquo;. Move {type.faqs_count === 1 ? "it" : "them"} to:
                                        </p>
                                        <Select value={moveTo} onValueChange={setMoveTo}>
                                            <SelectTrigger className="bg-white">
                                                <SelectValue placeholder="Choose a type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {types
                                                    .filter((t) => t.id !== type.id)
                                                    .map((t) => (
                                                        <SelectItem key={t.id} value={t.value}>
                                                            {t.label}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                        <div className="flex justify-end gap-2">
                                            <Button type="button" variant="outline" size="sm" onClick={() => setDeleting(null)}>
                                                Cancel
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                className="bg-red-600 hover:bg-red-700"
                                                disabled={!moveTo || deleteMutation.isPending}
                                                onClick={() => deleteMutation.mutate({ id: type.id, target: moveTo })}
                                            >
                                                {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                Move and delete
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </DialogContent>
        </Dialog>
    );
}
