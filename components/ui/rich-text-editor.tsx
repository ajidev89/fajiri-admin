"use client";

import * as React from "react";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { cn } from "@/lib/utils";
import {
    Bold,
    Italic,
    Underline as UnderlineIcon,
    List,
    ListOrdered,
    Link as LinkIcon,
    Quote,
} from "lucide-react";

/**
 * Tailwind's base styles strip list markers, quote and link styling, so the
 * editor puts them back; without them the list and quote buttons look dead.
 */
const contentStyles = [
    "[&_p]:my-2",
    "[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2",
    "[&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2",
    "[&_li]:my-1 [&_li_p]:my-0",
    "[&_blockquote]:border-l-4 [&_blockquote]:border-[#D0D5DD] [&_blockquote]:pl-4 [&_blockquote]:my-3 [&_blockquote]:italic [&_blockquote]:text-[#667085]",
    "[&_a]:text-primary [&_a]:underline [&_a]:cursor-pointer",
    "[&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold",
].join(" ");

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

export function RichTextEditor({
    value,
    onChange,
    placeholder,
}: RichTextEditorProps) {
    const editor = useEditor({
        // StarterKit v3 already includes Underline and Link.
        extensions: [
            StarterKit.configure({
                link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
            }),
        ],
        content: value,
        immediatelyRender: false,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
        editorProps: {
            attributes: {
                class: cn(
                    "min-h-[300px] w-full bg-white px-6 py-6 text-sm text-[#475467] leading-relaxed focus:outline-none",
                    contentStyles,
                ),
            },
        },
    });

    // Update content when value prop changes (e.g., initial load in Edit page)
    React.useEffect(() => {
        if (editor && value !== editor.getHTML()) {
            editor.commands.setContent(value);
        }
    }, [value, editor]);

    // Re-render on selection changes so the toolbar shows what is active.
    const active = useEditorState({
        editor,
        selector: ({ editor }) => ({
            bold: editor?.isActive("bold") ?? false,
            italic: editor?.isActive("italic") ?? false,
            underline: editor?.isActive("underline") ?? false,
            bulletList: editor?.isActive("bulletList") ?? false,
            orderedList: editor?.isActive("orderedList") ?? false,
            link: editor?.isActive("link") ?? false,
            blockquote: editor?.isActive("blockquote") ?? false,
        }),
    });

    if (!editor || !active) {
        return null;
    }

    // Empty input removes the link; cancel leaves it as it was.
    const setLink = () => {
        const current = editor.getAttributes("link").href as string | undefined;
        const input = window.prompt("Link URL (leave empty to remove)", current ?? "https://");
        if (input === null) return;

        const url = input.trim();
        if (url === "" || url === "https://") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
        }

        const href = /^(https?:|mailto:|tel:|\/|#)/i.test(url) ? url : `https://${url}`;
        editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    };

    return (
        <div className="border border-[#D0D5DD] rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            {/* Toolbar */}
            <div className="bg-[#F9FAFB] border-b border-[#D0D5DD] p-2 flex items-center gap-1 flex-wrap">
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    active={active.bold}
                    icon={<Bold className="h-4 w-4" />}
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    active={active.italic}
                    icon={<Italic className="h-4 w-4" />}
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    active={active.underline}
                    icon={<UnderlineIcon className="h-4 w-4" />}
                />
                <div className="w-px h-6 bg-[#D0D5DD] mx-1" />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                    active={active.bulletList}
                    icon={<List className="h-4 w-4" />}
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                    active={active.orderedList}
                    icon={<ListOrdered className="h-4 w-4" />}
                />
                <div className="w-px h-6 bg-[#D0D5DD] mx-1" />
                <ToolbarButton
                    onClick={setLink}
                    active={active.link}
                    icon={<LinkIcon className="h-4 w-4" />}
                />
                <ToolbarButton
                    onClick={() => editor.chain().focus().toggleBlockquote().run()}
                    active={active.blockquote}
                    icon={<Quote className="h-4 w-4" />}
                />
            </div>

            {/* Editor Content Area */}
            <EditorContent editor={editor} />
        </div>
    );
}

interface ToolbarButtonProps {
    onClick: () => void;
    active: boolean;
    icon: React.ReactNode;
}

function ToolbarButton({ onClick, active, icon }: ToolbarButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "p-2 rounded-lg hover:bg-[#EAECF0] transition-colors text-[#667085]",
                active && "bg-[#EAECF0] text-primary",
            )}
        >
            {icon}
        </button>
    );
}
