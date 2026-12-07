"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Mail, Send } from "lucide-react";
import { PublicLayout } from "@/components/ui/PublicLayout";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [shopName, setShopName] = useState("");
  const [topic, setTopic] = useState<"general" | "onboarding" | "billing" | "bug" | "data_export">(
    "general"
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccessId(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, shopName, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send message.");
        return;
      }
      setSuccessId(data.inquiryId as string);
      setName("");
      setEmail("");
      setShopName("");
      setMessage("");
    } catch {
      setError("Network error while sending message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Contact &amp; Support</h1>
          <p className="text-base text-[var(--text-secondary)]">
            Need help setting up your shop, importing your items, or managing billing? Reach out
            below.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-6">
          {successId && (
            <div
              role="status"
              className="rounded-xl border border-[var(--success)] bg-[var(--surface-muted)] p-4 flex items-start gap-3 text-sm"
            >
              <CheckCircle2 className="h-5 w-5 text-[var(--success)] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-bold text-[var(--foreground)]">Message received</div>
                <p className="text-[var(--text-secondary)]">
                  Reference ID: <span className="font-mono font-semibold">{successId}</span>. We
                  will reply to your email address.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger)] bg-[var(--surface)] p-4 flex items-start gap-3 text-sm text-[var(--danger)]"
            >
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold mb-1.5">
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold mb-1.5">
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-shop" className="block text-xs font-semibold mb-1.5">
                  Shop Name (optional)
                </label>
                <input
                  id="contact-shop"
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Sharma Kirana Store"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold mb-1.5">
                  Topic *
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) =>
                    setTopic(
                      e.target.value as "general" | "onboarding" | "billing" | "bug" | "data_export"
                    )
                  }
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm min-h-[44px]"
                >
                  <option value="general">General Question</option>
                  <option value="onboarding">Shop Onboarding &amp; Setup</option>
                  <option value="billing">Trial &amp; Billing</option>
                  <option value="bug">Report a Bug</option>
                  <option value="data_export">Data Export / Deletion Request</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold mb-1.5">
                Message *
              </label>
              <textarea
                id="contact-message"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-foreground)] px-6 py-3 text-sm font-semibold min-h-[48px] disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? "Sending..." : "Send Support Request"}</span>
            </button>
          </form>

          <div className="border-t border-[var(--border)] pt-4 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Direct support email: support@bhashabahi.in</span>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
