export type StatusTone = "success" | "warning" | "error" | "info" | "neutral";

export interface StatusPillProps {
    label: string;
    tone?: StatusTone;
    variant?: "subtle" | "solid";
}
