"use client";

import DashboardLayout from "@/layout/dashboard";
import { LegalDocumentForm } from "@/components/dashboard/legal/legal-document-form";

export default function CreateLegalDocumentPage() {
    return (
        <DashboardLayout>
            <LegalDocumentForm />
        </DashboardLayout>
    );
}
