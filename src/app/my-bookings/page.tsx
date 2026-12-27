"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  Loader2,
  CalendarDays,
  ArrowRight,
  FileText,
} from "lucide-react";
import {
  Booking,
  fetchMyBookings,
  cancelBooking,
} from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { useCurrentTime } from "@/lib/use-current-time";
import AnimatedContent from "@/components/react-bits/animated-content";

export default function MyBookingsPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user as
    | { id: string; name: string; email: string; role?: "Creator" | "Host" }
    | undefined;

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const currentTime = useCurrentTime();

  const [actionError, setActionError] = useState<string | null>(null);
  const [isActionPending, startActionTransition] = useTransition();
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    if (!sessionLoading && !user) {
      router.push("/login?redirect=/my-bookings");
      return;
    }
    if (!user) return;

    let isMounted = true;
    fetchMyBookings({ limit: 40 })
      .then((res) => {
        if (!isMounted) return;
        setBookings(res.data);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || "Failed to load bookings");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sessionLoading, user, refreshTrigger, router]);

  if (sessionLoading || (loading && user)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-accent" size={36} />
      </div>
    );
  }

  const handleConfirmCancel = () => {
    if (!cancellingBooking) return;
    setActionError(null);
    startActionTransition(async () => {
      try {
        await cancelBooking(cancellingBooking._id, cancelReason.trim() || undefined);
        toast.success("Reservation cancelled successfully");
        setCancellingBooking(null);
        setCancelReason("");
        setRefreshTrigger((prev) => prev + 1);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Cancellation failed";
        setActionError(msg);
        toast.error(msg);
      }
    });
  };

  const handleDownloadInvoice = (booking: Booking) => {
    const start = new Date(booking.startTime);
    const end = new Date(booking.endTime);
    const invoiceNumber = `INV-${booking._id.slice(-6).toUpperCase()}-${new Date().getFullYear()}`;
    const invoiceDate = new Date(booking.createdAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const shootDate = start.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const shootTime = `${start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow pop-ups to download PDF invoice");
      return;
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>StudioSpace Invoice ${invoiceNumber}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { padding: 40px; color: #1c1917; background: #fff; line-height: 1.5; font-size: 14px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e7e5e4; padding-bottom: 24px; margin-bottom: 32px; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .brand span { color: #f97316; }
    .invoice-tag { font-size: 12px; font-weight: 700; color: #16a34a; background: #dcfce7; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 36px; }
    .meta-block h4 { font-size: 11px; font-weight: 700; color: #78716c; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px; }
    .meta-block p { font-size: 14px; color: #1c1917; font-weight: 500; }
    .table { width: 100%; border-collapse: collapse; margin-bottom: 32px; }
    .table th { background: #f5f5f4; text-align: left; padding: 12px 16px; font-size: 12px; font-weight: 700; color: #44403c; text-transform: uppercase; letter-spacing: 0.5px; }
    .table td { padding: 16px; border-bottom: 1px solid #e7e5e4; font-size: 14px; }
    .total-box { margin-left: auto; width: 280px; margin-bottom: 40px; }
    .total-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 14px; }
    .total-row.grand { border-top: 2px solid #1c1917; font-size: 18px; font-weight: 800; padding-top: 12px; margin-top: 4px; }
    .footer { border-top: 1px solid #e7e5e4; padding-top: 24px; text-align: center; font-size: 12px; color: #78716c; }
    @media print {
      body { padding: 20px; }
      @page { margin: 15mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Studio<span>Space</span>.</div>
      <p style="color: #78716c; font-size: 12px; margin-top: 4px;">Peer-to-Peer Creative Production Sharing</p>
    </div>
    <div style="text-align: right;">
      <span class="invoice-tag">Paid & Confirmed</span>
      <p style="font-weight: 700; font-size: 16px; margin-top: 8px;">${invoiceNumber}</p>
      <p style="color: #78716c; font-size: 12px;">Date: ${invoiceDate}</p>
    </div>
  </div>

  <div class="meta-grid">
    <div class="meta-block">
      <h4>Billed To (Creator)</h4>
      <p><strong>${user?.name || "Verified Creator"}</strong></p>
      <p>${user?.email || ""}</p>
      <p style="color: #78716c; font-size: 12px; margin-top: 4px;">Creator ID: ${user?.id || "Verified"}</p>
    </div>
    <div class="meta-block">
      <h4>Production Location & Session</h4>
      <p><strong>${booking.studioTitle}</strong></p>
      <p>${booking.studioLocation}</p>
      <p style="color: #f97316; font-size: 12px; margin-top: 4px; font-weight: 600;">Date: ${shootDate}</p>
      <p style="color: #78716c; font-size: 12px;">Slot: ${shootTime} (${booking.hours} Hours)</p>
    </div>
  </div>

  <table class="table">
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align: center;">Hours</th>
        <th style="text-align: right;">Rate / hr</th>
        <th style="text-align: right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <strong>Studio Space Rental</strong><br/>
          <span style="color: #78716c; font-size: 12px;">Full access to ${booking.studioTitle} for creative production.</span>
        </td>
        <td style="text-align: center;">${booking.hours} hrs</td>
        <td style="text-align: right;">$${booking.hourlyRate}.00</td>
        <td style="text-align: right;">$${booking.hourlyRate * booking.hours}.00</td>
      </tr>
      ${booking.securityDeposit > 0 ? `
      <tr>
        <td>
          <strong>Refundable Security Deposit</strong><br/>
          <span style="color: #78716c; font-size: 12px;">Held in escrow and refunded after successful wrap.</span>
        </td>
        <td style="text-align: center;">—</td>
        <td style="text-align: right;">—</td>
        <td style="text-align: right;">$${booking.securityDeposit}.00</td>
      </tr>
      ` : ""}
    </tbody>
  </table>

  <div class="total-box">
    <div class="total-row">
      <span style="color: #78716c;">Subtotal:</span>
      <span>$${booking.hourlyRate * booking.hours}.00</span>
    </div>
    ${booking.securityDeposit > 0 ? `
    <div class="total-row">
      <span style="color: #78716c;">Security Deposit:</span>
      <span>$${booking.securityDeposit}.00</span>
    </div>
    ` : ""}
    <div class="total-row grand">
      <span>Total Paid:</span>
      <span>$${booking.totalPrice}.00</span>
    </div>
  </div>

  <div class="footer">
    <p>Thank you for creating with StudioSpace. For support inquiries, reach out to support@studiospace.com.</p>
    <p style="margin-top: 4px;">StudioSpace Inc. • 420 Broome Street, New York, NY 10013</p>
  </div>
</body>
</html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 350);
  };

  const isPendingExpired = (booking: Booking) => {
    if (booking.status !== "pending" || !currentTime) return false;
    const createdAtTime = new Date(booking.createdAt).getTime();
    return currentTime - createdAtTime > 24 * 60 * 60 * 1000;
  };

  const renderStatusBadge = (booking: Booking) => {
    if (isPendingExpired(booking)) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-stone-500/10 px-2.5 py-1 text-xs font-semibold text-stone-500">
          <Clock size={13} /> Expired Request
        </span>
      );
    }
    switch (booking.status) {
      case "confirmed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-semibold text-green-600 dark:text-green-400">
            <CheckCircle2 size={13} /> Confirmed
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <Clock size={13} /> Pending Host Review
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400">
            <XCircle size={13} /> Cancelled
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-500/10 px-2.5 py-1 text-xs font-semibold text-stone-600 dark:text-stone-400">
            Completed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="container-main py-10 lg:py-14">
      <AnimatedContent distance={30} duration={0.65} trigger="mount">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Bookings</h1>
            <p className="mt-1 text-sm text-muted">
              Track and manage your upcoming and past studio reservations.
            </p>
          </div>

          <Link
            href="/studios"
            className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-black hover:shadow-md hover:scale-[1.02] active:scale-[0.98] dark:bg-white dark:text-neutral-900 self-start"
          >
            Explore Studios <ArrowRight size={14} />
          </Link>
        </div>
      </AnimatedContent>

      {actionError && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs font-medium text-red-600 dark:text-red-400">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {error ? (
        <div className="rounded-3xl border border-red-500/20 bg-red-500/10 p-8 text-center text-red-600">
          <p className="text-sm font-semibold">{error}</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface p-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-secondary text-muted">
            <CalendarDays size={28} />
          </div>
          <h2 className="mt-4 text-xl font-bold">No bookings yet</h2>
          <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-muted">
            You haven&apos;t booked any creative workspaces. Explore our curated photography lofts, podcast rooms, and music studios.
          </p>
          <div className="mt-6">
            <Link
              href="/studios"
              className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-black hover:scale-[1.02] active:scale-[0.98] dark:bg-white dark:text-neutral-900"
            >
              Explore Studios
            </Link>
          </div>
        </div>
      ) : (
        <AnimatedContent
          distance={35}
          duration={0.6}
          stagger={0.07}
          trigger="mount"
          className="space-y-4"
        >
          {bookings.map((booking) => {
            const start = new Date(booking.startTime);
            const end = new Date(booking.endTime);
            const expired = isPendingExpired(booking);
            const canCancel =
              (booking.status === "pending" || booking.status === "confirmed") && !expired;

            return (
              <div
                key={booking._id}
                className="flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between shadow-sm hover:border-foreground/20 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-surface-secondary">
                    <Image
                      src={
                        booking.studioImageUrl ||
                        "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80"
                      }
                      alt={booking.studioTitle}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold tracking-tight">
                        {booking.studioTitle}
                      </h3>
                      {renderStatusBadge(booking)}
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <MapPin size={13} className="shrink-0 text-accent" />
                      {booking.studioLocation}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} />
                        {start.toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={13} />
                        {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} –{" "}
                        {end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} (
                        {booking.hours}h)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-4 sm:border-t-0 sm:pt-0 sm:flex-col sm:items-end sm:gap-2">
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-foreground">
                      ${booking.totalPrice}
                    </span>
                    <p className="text-[11px] text-muted">
                      ${booking.hourlyRate}/hr × {booking.hours}h
                      {booking.securityDeposit > 0 ? ` + $${booking.securityDeposit} deposit` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {booking.status === "confirmed" && (
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(booking)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-secondary hover:border-foreground/30 transition-colors shadow-xs"
                      >
                        <FileText size={13} className="text-accent" />
                        <span>PDF Invoice</span>
                      </button>
                    )}
                    <Link
                      href={`/studios/${booking.studioId}`}
                      className="rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold hover:bg-surface-secondary"
                    >
                      Studio Info
                    </Link>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancellingBooking(booking)}
                        className="rounded-full border border-red-500/20 bg-red-500/10 px-3.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-400"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </AnimatedContent>
      )}

      {/* Cancellation Modal */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-xl">
            <h3 className="text-lg font-bold">Cancel Studio Reservation?</h3>
            <p className="mt-1 text-xs text-muted">
              You are about to cancel your booking for{" "}
              <strong>{cancellingBooking.studioTitle}</strong>.
            </p>
            <div className="mt-4">
              <label htmlFor="cancel-reason" className="block text-xs font-bold uppercase tracking-wider text-muted">
                Reason (optional)
              </label>
              <textarea
                id="cancel-reason"
                rows={3}
                placeholder="Schedule conflict, weather, etc..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border bg-surface-secondary p-3 text-xs focus:border-accent focus:outline-none"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={isActionPending}
                onClick={() => {
                  setCancellingBooking(null);
                  setCancelReason("");
                }}
                className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-surface-secondary"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={isActionPending}
                onClick={handleConfirmCancel}
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isActionPending ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
