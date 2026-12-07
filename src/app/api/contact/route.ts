import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/auth/security";
import { getControlPool } from "@/lib/db/control";

const ContactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  shopName: z.string().trim().max(120).optional(),
  topic: z.enum(["general", "onboarding", "billing", "bug", "data_export"]),
  message: z.string().trim().min(10, "Please describe how we can help (at least 10 characters)").max(2000),
});

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit({
    key: `contact_submit:${ip}`,
    maxRequests: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many support requests. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = ContactSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid contact form submission.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const inquiryId = `inq_${crypto.randomUUID().slice(0, 12)}`;
  const { name, email, shopName, topic, message } = parsed.data;

  try {
    await getControlPool().query(
      `INSERT INTO contact_inquiries (id, name, email, shop_name, topic, message)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [inquiryId, name, email, shopName || null, topic, message]
    );
    return NextResponse.json({
      submitted: true,
      inquiryId,
      persisted: true,
      message: "Your message has been recorded. Our support team will reply by email.",
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Support inbox database is currently unavailable. Please email support@bhashabahi.in directly.",
      },
      { status: 503 }
    );
  }
}
