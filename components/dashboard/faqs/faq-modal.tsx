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
import { Loader2, Plus } from "lucide-react";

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
    const [addingType, setAddingType] = useState(false);
    const [newTypeLabel, setNewTypeLabel] = useState("");

    const { data: typesRes, isLoading: typesLoading } = useQuery({
        queryKey: ["faq-types"],
        queryFn: () => faqService.getTypes(),
        enabled: isOpen,
    });
    const types = typesRes?.data ?? FAQ_TYPES;

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        setType(faq?.type ?? "general");
        setQuestion(faq?.question ?? "");
        setAnswer(faq?.answer ?? "");
        setSortOrder(String(faq?.sort_order ?? 0));
        setAddingType(false);
        setNewTypeLabel("");
    }, [faq, isOpen]);

    const typeMutation = useMutation({
        mutationFn: (label: string) => faqService.createType(label),
        onSuccess: (res) => {
            queryClient.invalidateQueries({ queryKey: ["faq-types"] });
            setType(res.data.value);
            setAddingType(false);
            setNewTypeLabel("");
            toast.success(`Type "${res.data.label}" added`);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to add type");
        },
    });

    const addType = () => {
        const label = newTypeLabel.trim();
        if (!label) {
            toast.error("Enter a name for the type");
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
        if (addingType) {
            toast.error("Save or cancel the new type first");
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
                        {addingType ? (
                            <div className="flex gap-2">
                                <Input
                                    id="faq-type"
                                    autoFocus
                                    placeholder="e.g. Payments & Refunds"
                                    value={newTypeLabel}
                                    maxLength={100}
                                    onChange={(event) => setNewTypeLabel(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            addType();
                                        }
                                        if (event.key === "Escape") {
                                            event.preventDefault();
                                            setAddingType(false);
                                        }
                                    }}
                                />
                                <Button type="button" onClick={addType} disabled={typeMutation.isPending}>
                                    {typeMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Add
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setAddingType(false)}>
                                    Cancel
                                </Button>
                            </div>
                        ) : (
                            <Select
                                value={type}
                                onValueChange={(value) =>
                                    value === NEW_TYPE ? setAddingType(true) : setType(value as FaqType)
                                }
                            >
                                <SelectTrigger id="faq-type">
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
