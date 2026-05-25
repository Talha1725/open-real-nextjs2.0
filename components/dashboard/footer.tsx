import { useTenant } from "@/components/tenant/tenant-provider";

export function Footer() {
    const { config } = useTenant();
    const currentYear = new Date().getFullYear();
    const tenantName = config?.tenant?.name || "OpenReal";
    const legal = config?.legal || {};

    return (
        <footer className="px-4 md:px-8 py-4 border-t border-border-subtle flex flex-col md:flex-row items-center justify-center md:justify-between gap-3 md:gap-0 text-white/60 font-normal leading-relaxed bg-white/[0.03] h-[70px]">
            <div className="text-sm md:text-base">© {currentYear} {tenantName}. All rights reserved.</div>
            <div className="flex items-center text-sm md:text-base gap-6">
                <a href={legal.termsUrl || "/legal/terms"} className="hover:text-white transition-colors">Terms</a>
                <a href={legal.privacyUrl || "/legal/privacy"} className="hover:text-white transition-colors">Policy</a>
                <a href={legal.cookiePolicyUrl || "/legal/notices"} className="hover:text-white transition-colors">Legal Notice</a>
            </div>
        </footer>
    );
}

