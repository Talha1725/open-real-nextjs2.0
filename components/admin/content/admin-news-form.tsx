"use client";

import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ApiRequestError } from "@/lib/api/auth-get";
import { createAdminNewsArticle, patchAdminNewsArticle } from "../../../lib/api/admin-content";
import type { AdminNewsCreatePayload, AdminNewsPatchPayload } from "../../../types/admin-content";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(value: string) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

export function AdminNewsForm() {
    const { toast } = useToast();

    const [title, setTitle] = useState("");
    const [slug, setSlug] = useState("");
    const [slugTouched, setSlugTouched] = useState(false);
    const [body, setBody] = useState("");
    const [published, setPublished] = useState(false);
    const [saving, setSaving] = useState(false);
    const [didSubmit, setDidSubmit] = useState(false);

    useEffect(() => {
        if (slugTouched) return;
        setSlug(slugify(title));
    }, [title, slugTouched]);

    const normalizedTitle = title.trim();
    const normalizedSlug = slug.trim();

    const slugError = useMemo(() => {
        // Don't show "required" until submit (or user has interacted with slug).
        if (!normalizedSlug) {
            if (!didSubmit && !slugTouched) return null;
            return "Slug is required.";
        }
        if (!SLUG_REGEX.test(normalizedSlug)) return "Slug must be lowercase alphanumeric with hyphens (e.g. `my-news-1`).";
        return null;
    }, [didSubmit, normalizedSlug, slugTouched]);

    const canSubmit =
        Boolean(normalizedTitle) &&
        Boolean(normalizedSlug) &&
        body.trim().length > 0 &&
        !slugError &&
        !saving;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setDidSubmit(true);

        if (!canSubmit) {
            toast({
                variant: "warning",
                title: "Missing required fields",
                description: "Please fill title, slug, and body with valid values.",
            });
            return;
        }

        setSaving(true);
        try {
            const category = "NEWS" as const;

            const createPayload: AdminNewsCreatePayload = {
                slug: normalizedSlug,
                title: normalizedTitle,
                body,
                category,
                published,
            };
            await createAdminNewsArticle(createPayload);
            toast({
                variant: "success",
                title: "News created",
                description: published ? "Article published successfully." : "Article saved as unpublished.",
            });

            setTitle("");
            setSlug("");
            setSlugTouched(false);
            setBody("");
            setPublished(false);
            setDidSubmit(false);
        } catch (err) {
            if (err instanceof ApiRequestError && err.status === 409) {
                toast({
                    variant: "error",
                    title: "Slug already exists",
                    description: "Choose a different slug (slugs must be unique).",
                });
            } else {
                toast({
                    variant: "error",
                    title: "Save failed",
                    description: "Unable to save this news article right now.",
                });
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            <div className="rounded-2xl border border-border-subtle bg-surface/30 p-6 md:p-8">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex flex-col gap-2">
                        <h3 className="text-lg font-medium text-white">Create / Publish News</h3>
                        <p className="text-sm text-txt-muted">
                            Category is fixed to <span className="text-white font-medium">NEWS</span>. Backend controls the
                            publishing timestamps.
                        </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/80 text-xs font-semibold">
                        NEWS
                    </span>
                </div>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm text-txt-muted">Title</label>
                        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Q2 Market Update" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-txt-muted">Slug</label>
                        <Input
                            value={slug}
                            onChange={(e) => {
                                setSlugTouched(true);
                                setSlug(e.target.value);
                            }}
                            onBlur={() => setSlugTouched(true)}
                            placeholder="e.g. q2-market-update"
                        />
                        {slugError ? <p className="text-xs text-error-base">{slugError}</p> : null}
                    </div>

                    <div className="space-y-2 md:col-span-2">
                        <label className="text-sm text-txt-muted">Body (HTML supported)</label>
                        <textarea
                            className="w-full min-h-[180px] rounded-[12px] border border-border-subtle bg-surface/50 p-3 text-sm text-white placeholder:text-txt-muted focus:outline-none focus:border-accent-base transition-colors"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            placeholder={`You can paste HTML here.\nExample:\n<h2>Update</h2><p>Market overview...</p>`}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="inline-flex items-center gap-3 text-sm text-txt-muted cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={published}
                                onChange={(e) => setPublished(e.target.checked)}
                                className="h-4 w-4 rounded-[4px] border border-border-subtle bg-surface/50 accent-primary-base"
                            />
                            <span>Published now</span>
                        </label>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-border-subtle">
                <div className="text-sm text-txt-muted">
                    Creating a new article. {published ? "It will be visible immediately." : "It will remain hidden until published."}
                </div>
                <Button type="submit" disabled={!canSubmit} className="min-w-[180px] h-11 text-base">
                    {saving ? "Saving..." : "Create News"}
                </Button>
            </div>
        </form>
    );
}

