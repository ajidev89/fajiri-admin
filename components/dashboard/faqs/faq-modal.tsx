"use client";

import { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FAQ_TYPES, Faq, FaqType, faqService } from "@/services/faqs";
import { toast } from "sonner";
import { Loader2, Pencil, Plus } from "lucide-react";

const NEW_TYPE = "__new__";

interface FaqModalProps {
    isOpen: boolean;
    onClose: () => void;
    faq?: Faq | null;
}

export function FaqModal({ isOpen, onClose, faq }: FaqModalProps) {
    const queryClient = useQueryClient();
    const isEdit = Boolean(faq);
    const [type, setType] = useState<FaqType>("general");
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [sortOrder, setSortOrder] = useState("0");
    // "new" adds a type, "rename" renames the selected one; both use typeLabel.
    const [typeMode, setTypeMode] = useState<"pick" | "new" | "rename">("pick");
    const [typeLabel, setTypeLabel] = useState("");

    const { data: typesRes, isLoading: typesLoading } = useQuery({
        queryKey: ["faq-types"],
        queryFn: () => faqService.getTypes(),
        enabled: isOpen,
    });
    const types = typesRes?.data ?? FAQ_TYPES;

    // Renaming needs the type's id, which only the admin list has.
    const { data: adminTypesRes } = useQuery({
        queryKey: ["faq-types", "admin"],
        queryFn: () => faqService.getAdminTypes(),
        enabled: isOpen,
    });
    const selectedType = adminTypesRes?.data?.find((option) => option.value === type);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        setType(faq?.type ?? "general");
        setQuestion(faq?.question ?? "");
        setAnswer(faq?.answer ?? "");
        setSortOrder(String(faq?.sort_order ?? 0));
        setTypeMode("pick");
        setTypeLabel("");
    }, [faq, isOpen]);

    const typeMutation = useMutation({
        mutationFn: (label: string) =>
            typeMode === "rename" && selectedType
                ? faqService.renameType(selectedType.id, label)
                : faqService.createType(label),
        onSuccess: (res) => {
            // Also refreshes the list page, which shows type names.
            queryClient.invalidateQueries({ queryKey: ["faq-types"] });
            queryClient.invalidateQueries({ queryKey: ["faqs"] });
            setType(res.data.value);
            toast.success(
                typeMode === "rename" ? `Renamed to "${res.data.label}"` : `Type "${res.data.label}" added`,
            );
            setTypeMode("pick");
            setTypeLabel("");
        },
        onError: (error: Error) => {
            toast.error(error.message || (typeMode === "rename" ? "Failed to rename type" : "Failed to add type"));
        },
    });

    const startNewType = () => {
        setTypeLabel("");
        setTypeMode("new");
    };

    const startRename = () => {
        if (!selectedType) return;
        setTypeLabel(selectedType.label);
        setTypeMode("rename");
    };

    const cancelTypeEdit = () => {
        setTypeMode("pick");
        setTypeLabel("");
    };

    const saveType = () => {
        const label = typeLabel.trim();
        if (!label) {
            toast.error("Enter a name for the type");
            return;
        }
        if (typeMode === "rename" && label === selectedType?.label) {
            cancelTypeEdit();
            return;
        }
        typeMutation.mutate(label);
    };

    const mutation = useMutation({
        mutationFn: () => {
            const payload = {
                type,
                question,
                answer,
                sort_order: Number(sortOrder) || 0,
            };

            return isEdit && faq
                ? faqService.updateFaq(faq.id, payload)
                : faqService.createFaq(payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["faqs"] });
            toast.success(isEdit ? "FAQ updated" : "FAQ added");
            onClose();
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to save FAQ");
        },
    });

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (typeMode !== "pick") {
            toast.error(typeMode === "rename" ? "Save or cancel the new name first" : "Save or cancel the new type first");
            return;
        }
        mutation.mutate();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Edit FAQ" : "Add FAQ"}</DialogTitle>
                    <DialogDescription>
                        Questions are grouped by type on the public FAQ page.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    <div className="space-y-2">
                        <Label htmlFor="faq-type">Type</Label>
                        {typeMode !== "pick" ? (
                            <div className="space-y-1.5">
                                <div className="flex gap-2">
                                    <Input
                                        id="faq-type"
                                        autoFocus
                                        placeholder="e.g. Payments & Refunds"
                                        value={typeLabel}
                                        maxLength={100}
                                        onChange={(event) => setTypeLabel(event.target.value)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter") {
                                                event.preventDefault();
                                                saveType();
                                            }
                                            if (event.key === "Escape") {
                                                // Close only the name box, not the whole form.
                                                event.preventDefault();
                                                event.stopPropagation();
                                                cancelTypeEdit();
                                            }
                                        }}
                                    />
                                    <Button type="button" onClick={saveType} disabled={typeMutation.isPending}>
                                        {typeMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        {typeMode === "rename" ? "Save" : "Add"}
                                    </Button>
                                    <Button type="button" variant="outline" onClick={cancelTypeEdit}>
                                        Cancel
                                    </Button>
                                </div>
                                {typeMode === "rename" && (
                                    <p className="text-xs text-[#667085]">
                                        Renames the type everywhere
                                        {selectedType && selectedType.faqs_count > 0
                                            ? `, for all ${selectedType.faqs_count} question${selectedType.faqs_count === 1 ? "" : "s"} in it`
                                            : ""}
                                        .
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <Select
                                    value={type}
                                    onValueChange={(value) =>
                                        value === NEW_TYPE ? startNewType() : setType(value as FaqType)
                                    }
                                >
                                    <SelectTrigger id="faq-type" className="flex-1">
                                        <SelectValue placeholder={typesLoading ? "Loading types..." : "Select a type"} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {types.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                        <SelectItem value={NEW_TYPE} className="text-primary font-medium">
                                            <span className="flex items-center gap-2">
                                                <Plus className="h-4 w-4" />
                                                New type
                                            </span>
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="shrink-0"
                                    aria-label="Rename this type"
                                    title="Rename this type"
                                    onClick={startRename}
                                    disabled={!selectedType}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="faq-question">Question</Label>
                        <Input
                            id="faq-question"
                            placeholder="How can I donate?"
                            value={question}
                            onChange={(event) => setQuestion(event.target.value)}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="faq-answer">Answer</Label>
                        <Textarea
                            id="faq-answer"
                            placeholder="Write the answer visitors will see"
                            value={answer}
                            onChange={(event) => setAnswer(event.target.value)}
                            required
                            className="min-h-[120px]"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="faq-order">Order</Label>
                        <Input
                            id="faq-order"
                            type="number"
                            min={0}
                            value={sortOrder}
                            onChange={(event) => setSortOrder(event.target.value)}
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={mutation.isPending}>
                            {mutation.isPending && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {isEdit ? "Save changes" : "Add FAQ"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
