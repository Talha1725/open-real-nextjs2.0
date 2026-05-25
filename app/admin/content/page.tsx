import { redirect } from "next/navigation";

export default function AdminContentManagementPage() {
    redirect("/admin/settings?tab=news");
}
