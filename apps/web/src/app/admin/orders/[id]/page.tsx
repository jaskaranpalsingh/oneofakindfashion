"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { formatCad } from "@ookf/shared";
import { adminFetch } from "@/lib/admin-api";

type OrderNotification = {
  id: string;
  kind: "order_owner_notification" | "order_customer_confirmation" | string;
  to: string;
  status: "pending" | "sending" | "sent" | "failed" | "dead" | string;
  trigger: string;
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: string | null;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string | null;
};

type OrderDetail = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  items: Array<{
    id: string;
    productName: string;
    sku: string;
    options: Record<string, string | undefined>;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
    imageUrl: string | null;
  }>;
  totals: {
    subtotalCents: number;
    discountCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    currency: string;
  };
  taxBreakdown: Array<{ name: string; rateBps: number; amountCents: number }>;
  couponCode: string | null;
  billingAddress: Record<string, string | undefined>;
  shippingAddress: Record<string, string | undefined>;
  billingSameAsShipping: boolean;
  shippingMethod: string;
  shippingSnapshot: { methodName?: string; etaLabel?: string } | null;
  deliveryInstructions: string | null;
  paymentStatus: string;
  fulfillmentStatus: string;
  paymentMethodLabel: string | null;
  paymentReference: string | null;
  paidAt: string | null;
  trackingNumber: string | null;
  trackingUrl?: string | null;
  shippingCarrier: string | null;
  customerNotes: string | null;
  internalNotes: string | null;
  events: Array<{ id: string; type: string; message: string; createdAt: string }>;
  notifications: OrderNotification[];
  createdAt: string;
};

const FULFILLMENT_OPTIONS = [
  "pending_payment",
  "awaiting_fulfillment",
  "processing",
  "packed",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "delivery_exception",
  "returned",
  "preparing_pickup",
  "ready_for_pickup",
  "collected",
  "cancelled",
] as const;

const NOTIFICATION_LABEL: Record<string, string> = {
  order_owner_notification: "Owner notification",
  order_customer_confirmation: "Customer confirmation",
};

const STATUS_STYLE: Record<string, string> = {
  sent: "border-green/30 bg-green/5 text-green",
  pending: "border-gold/40 bg-gold/10 text-ink",
  sending: "border-gold/40 bg-gold/10 text-ink",
  failed: "border-red-200 bg-red-50 text-red-800",
  dead: "border-red-300 bg-red-100 text-red-900",
};

function formatEdmonton(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Edmonton",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function label(value: string | null | undefined) {
  return value ? value.replaceAll("_", " ") : "—";
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [shippingCarrier, setShippingCarrier] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const orderQuery = useQuery({
    queryKey: ["admin", "orders", params.id],
    queryFn: async () => {
      const order = await adminFetch<OrderDetail>(
        `/api/v1/admin/orders/${params.id}`
      );
      setFulfillmentStatus(order.fulfillmentStatus);
      setTrackingNumber(order.trackingNumber ?? "");
      setTrackingUrl(order.trackingUrl ?? "");
      setShippingCarrier(order.shippingCarrier ?? "");
      setInternalNotes(order.internalNotes ?? "");
      return order;
    },
  });

  const saveMutation = useMutation({
    mutationFn: (overrideStatus?: string) =>
      adminFetch(`/api/v1/admin/orders/${params.id}/fulfillment`, {
        method: "PATCH",
        body: JSON.stringify({
          fulfillmentStatus: overrideStatus ?? fulfillmentStatus,
          trackingNumber,
          trackingUrl,
          shippingCarrier,
          internalNotes,
        }),
      }),
    onSuccess: async () => {
      setMessage("Order updated");
      await queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      await orderQuery.refetch();
    },
    onError: (error: Error) => setMessage(error.message),
  });

  const resendMutation = useMutation({
    mutationFn: (target: "owner" | "customer") =>
      adminFetch(`/api/v1/admin/orders/${params.id}/notifications/resend`, {
        method: "POST",
        body: JSON.stringify({ target }),
      }),
    onSuccess: async (_data, target) => {
      setMessage(
        target === "owner"
          ? "Owner notification queued for resend"
          : "Customer confirmation queued for resend"
      );
      await orderQuery.refetch();
      window.setTimeout(() => void orderQuery.refetch(), 4000);
    },
    onError: (error: Error) => setMessage(error.message),
  });

  const order = orderQuery.data;
  const isPaid =
    order?.paymentStatus === "paid" ||
    order?.paymentStatus === "partially_refunded";
  const isPickup = order?.shippingMethod === "local_pickup";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-green"
          >
            ← Orders
          </Link>
          <h1 className="mt-2 font-serif text-3xl text-ink">
            {order?.orderNumber ?? "Order"}
          </h1>
          {order ? (
            <p className="mt-1 text-sm text-muted">
              Placed {formatEdmonton(order.createdAt)} (Edmonton)
            </p>
          ) : null}
        </div>
      </div>

      {orderQuery.isError ? (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {(orderQuery.error as Error).message}
        </p>
      ) : null}
      {message ? (
        <p className="border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-green">
          {message}
        </p>
      ) : null}

      {orderQuery.isLoading ? (
        <p className="text-sm text-muted">Loading order…</p>
      ) : null}

      {order ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
          <div className="space-y-6">
            <div className="border border-border bg-white p-5">
              <h2 className="font-serif text-xl text-green">Items</h2>
              <ul className="mt-4 divide-y divide-border/70">
                {order.items.map((item) => (
                  <li key={item.id} className="flex gap-4 py-3 text-sm">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-20 w-16 shrink-0 border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-16 shrink-0 items-center justify-center border border-border bg-ivory text-[10px] text-muted">
                        No image
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{item.productName}</p>
                      <p className="text-xs text-muted">
                        SKU {item.sku}
                        {item.options?.size ? ` · Size ${item.options.size}` : ""}
                        {item.options?.colour
                          ? ` · Colour ${item.options.colour}`
                          : ""}
                      </p>
                      <p className="text-xs text-muted">
                        {item.quantity} × {formatCad(item.unitPriceCents)}
                      </p>
                    </div>
                    <p className="shrink-0">{formatCad(item.lineTotalCents)}</p>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd>{formatCad(order.totals.subtotalCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                  </dt>
                  <dd>
                    {order.totals.discountCents > 0 ? "−" : ""}
                    {formatCad(order.totals.discountCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Shipping</dt>
                  <dd>{formatCad(order.totals.shippingCents)}</dd>
                </div>
                {order.taxBreakdown?.length ? (
                  order.taxBreakdown.map((tax) => (
                    <div key={tax.name} className="flex justify-between">
                      <dt className="text-muted">
                        {tax.name} ({(tax.rateBps / 100).toFixed(2)}%)
                      </dt>
                      <dd>{formatCad(tax.amountCents)}</dd>
                    </div>
                  ))
                ) : (
                  <div className="flex justify-between">
                    <dt className="text-muted">Tax</dt>
                    <dd>{formatCad(order.totals.taxCents)}</dd>
                  </div>
                )}
                <div className="flex justify-between font-medium text-green">
                  <dt>Total (CAD)</dt>
                  <dd>{formatCad(order.totals.totalCents)}</dd>
                </div>
                <div className="flex justify-between text-green">
                  <dt>Amount paid</dt>
                  <dd>{formatCad(isPaid ? order.totals.totalCents : 0)}</dd>
                </div>
              </dl>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <AddressCard title="Shipping" address={order.shippingAddress}>
                <p className="mt-3 text-xs text-muted">
                  <span className="font-semibold text-ink">Delivery:</span>{" "}
                  {order.shippingSnapshot?.methodName ?? label(order.shippingMethod)}
                  {order.shippingSnapshot?.etaLabel
                    ? ` (${order.shippingSnapshot.etaLabel})`
                    : ""}
                </p>
                {order.deliveryInstructions ? (
                  <p className="mt-1 text-xs text-muted">
                    <span className="font-semibold text-ink">Instructions:</span>{" "}
                    {order.deliveryInstructions}
                  </p>
                ) : null}
              </AddressCard>
              <AddressCard
                title={
                  order.billingSameAsShipping ? "Billing (same as shipping)" : "Billing"
                }
                address={order.billingAddress}
              />
            </div>

            <div className="border border-border bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-xl text-green">
                  Email notifications
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!isPaid || resendMutation.isPending}
                    onClick={() => resendMutation.mutate("owner")}
                    className="border border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-green hover:border-gold disabled:opacity-50"
                  >
                    Resend owner email
                  </button>
                  <button
                    type="button"
                    disabled={!isPaid || resendMutation.isPending}
                    onClick={() => resendMutation.mutate("customer")}
                    className="border border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-green hover:border-gold disabled:opacity-50"
                  >
                    Resend customer email
                  </button>
                </div>
              </div>
              {order.notifications.length === 0 ? (
                <p className="mt-3 text-sm text-muted">
                  {isPaid
                    ? "No notification emails recorded for this order."
                    : "Notifications are sent automatically once payment is verified."}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border/70">
                  {order.notifications.map((notification) => (
                    <li
                      key={notification.id}
                      className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-ink">
                          {NOTIFICATION_LABEL[notification.kind] ?? notification.kind}
                          {notification.trigger === "manual_resend" ? (
                            <span className="ml-2 text-xs font-normal text-muted">
                              (resend)
                            </span>
                          ) : null}
                        </p>
                        <p className="break-all text-xs text-muted">
                          To {notification.to}
                        </p>
                        <p className="text-xs text-muted">
                          {notification.status === "sent"
                            ? `Sent ${formatEdmonton(notification.sentAt)}`
                            : notification.status === "failed"
                              ? `Attempt ${notification.attempts}/${notification.maxAttempts} failed · next retry ${formatEdmonton(notification.nextAttemptAt)}`
                              : notification.status === "dead"
                                ? `Gave up after ${notification.attempts} attempts — use resend`
                                : `Queued ${formatEdmonton(notification.createdAt)}`}
                        </p>
                        {notification.lastError && notification.status !== "sent" ? (
                          <p className="mt-1 text-xs text-red-800">
                            {notification.lastError}
                          </p>
                        ) : null}
                      </div>
                      <span
                        className={`border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                          STATUS_STYLE[notification.status] ?? "border-border text-muted"
                        }`}
                      >
                        {notification.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border border-border bg-white p-5">
              <h2 className="font-serif text-xl text-green">Activity</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {[...order.events].reverse().map((event) => (
                  <li key={event.id} className="flex gap-3">
                    <span className="w-36 shrink-0 text-xs text-muted">
                      {formatEdmonton(event.createdAt)}
                    </span>
                    <span className="text-ink">{event.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-4 border border-border bg-white p-5">
            <p className="text-sm">
              <span className="text-muted">Customer:</span>{" "}
              {order.customerName}
              <br />
              <a href={`mailto:${order.customerEmail}`} className="text-green underline">
                {order.customerEmail}
              </a>
              <br />
              {order.customerPhone || order.shippingAddress?.phone || "No phone provided"}
            </p>

            <div className="space-y-1 border-t border-border pt-4 text-sm">
              <p className="capitalize">
                <span className="text-muted">Payment:</span>{" "}
                <span className={isPaid ? "font-medium text-green" : "text-red-800"}>
                  {label(order.paymentStatus)}
                </span>
              </p>
              <p>
                <span className="text-muted">Method:</span>{" "}
                {order.paymentMethodLabel ?? "—"}
              </p>
              <p className="break-all">
                <span className="text-muted">Reference:</span>{" "}
                <span className="font-mono text-xs">{order.paymentReference ?? "—"}</span>
              </p>
              <p>
                <span className="text-muted">Paid at:</span>{" "}
                {formatEdmonton(order.paidAt)}
              </p>
              <p className="capitalize">
                <span className="text-muted">Shipping method:</span>{" "}
                {label(order.shippingMethod)}
              </p>
            </div>

            <label className="block border-t border-border pt-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Fulfillment status
              <select
                value={fulfillmentStatus}
                onChange={(event) => setFulfillmentStatus(event.target.value)}
                className="mt-1 w-full border border-border px-3 py-2 text-sm text-ink"
              >
                {FULFILLMENT_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Carrier
              <input
                value={shippingCarrier}
                onChange={(event) => setShippingCarrier(event.target.value)}
                className="mt-1 w-full border border-border px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Tracking number
              <input
                value={trackingNumber}
                onChange={(event) => setTrackingNumber(event.target.value)}
                className="mt-1 w-full border border-border px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Tracking URL
              <input
                value={trackingUrl}
                onChange={(event) => setTrackingUrl(event.target.value)}
                className="mt-1 w-full border border-border px-3 py-2 text-sm"
                placeholder="https://"
              />
            </label>

            {order.customerNotes ? (
              <div className="border border-border bg-ivory px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  Customer notes
                </p>
                <p className="mt-1 text-sm text-ink">{order.customerNotes}</p>
              </div>
            ) : null}

            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Internal notes
              <textarea
                value={internalNotes}
                onChange={(event) => setInternalNotes(event.target.value)}
                rows={4}
                className="mt-1 w-full border border-border px-3 py-2 text-sm"
              />
            </label>

            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate(undefined)}
              className="w-full bg-green px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-green-emerald disabled:opacity-50"
            >
              {saveMutation.isPending ? "Saving…" : "Save fulfillment"}
            </button>

            {isPaid ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() => {
                    const next = isPickup ? "ready_for_pickup" : "shipped";
                    setFulfillmentStatus(next);
                    saveMutation.mutate(next);
                  }}
                  className="border border-green px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-green hover:bg-green/5 disabled:opacity-50"
                >
                  {isPickup ? "Ready for pickup" : "Mark shipped"}
                </button>
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() => {
                    const next = isPickup ? "collected" : "delivered";
                    setFulfillmentStatus(next);
                    saveMutation.mutate(next);
                  }}
                  className="border border-green px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-green hover:bg-green/5 disabled:opacity-50"
                >
                  {isPickup ? "Mark collected" : "Mark delivered"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AddressCard({
  title,
  address,
  children,
}: {
  title: string;
  address: Record<string, string | undefined>;
  children?: React.ReactNode;
}) {
  return (
    <div className="border border-border bg-white p-4 text-sm">
      <h3 className="font-serif text-lg text-green">{title}</h3>
      <p className="mt-2 text-muted">
        {address.firstName} {address.lastName}
        {address.company ? (
          <>
            <br />
            {address.company}
          </>
        ) : null}
        <br />
        {address.line1}
        {address.line2 ? (
          <>
            <br />
            {address.line2}
          </>
        ) : null}
        <br />
        {address.city}, {address.province} {address.postalCode}
        <br />
        {address.country}
        {address.phone ? (
          <>
            <br />
            {address.phone}
          </>
        ) : null}
      </p>
      {children}
    </div>
  );
}
