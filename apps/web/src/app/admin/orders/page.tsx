"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { formatCad } from "@ookf/shared";
import { adminFetch, type AdminOrderRow } from "@/lib/admin-api";

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export default function AdminOrdersPage() {
  const [q, setQ] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const debouncedQ = useDebouncedValue(q, 300);

  const query = useQuery({
    queryKey: ["admin", "orders", debouncedQ, paymentStatus, fulfillmentStatus],
    queryFn: () => {
      const params = new URLSearchParams({ limit: "50" });
      if (debouncedQ.trim()) params.set("q", debouncedQ.trim());
      if (paymentStatus) params.set("paymentStatus", paymentStatus);
      if (fulfillmentStatus) params.set("fulfillmentStatus", fulfillmentStatus);
      return adminFetch<AdminOrderRow[]>(
        `/api/v1/admin/orders?${params.toString()}`
      );
    },
    refetchInterval: 15_000,
  });

  const orders = query.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl text-ink sm:text-3xl">Orders</h1>
          <p className="mt-1 text-sm text-muted">
            Live order records from MongoDB · updates every 15s
          </p>
        </div>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="w-full border border-border bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-green transition hover:border-gold disabled:opacity-60 sm:w-auto"
        >
          {query.isFetching ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search order #, name, email"
          className="w-full border border-border bg-white px-3 py-2 text-sm sm:col-span-2 lg:col-span-1"
        />
        <select
          value={paymentStatus}
          onChange={(event) => setPaymentStatus(event.target.value)}
          className="w-full border border-border bg-white px-3 py-2 text-sm"
        >
          <option value="">All payments</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
          <option value="partially_refunded">Partially refunded</option>
        </select>
        <select
          value={fulfillmentStatus}
          onChange={(event) => setFulfillmentStatus(event.target.value)}
          className="w-full border border-border bg-white px-3 py-2 text-sm"
        >
          <option value="">All fulfillment</option>
          <option value="pending_payment">Pending payment</option>
          <option value="awaiting_fulfillment">Awaiting fulfillment</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {query.isError ? (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {(query.error as Error).message}
        </p>
      ) : null}

      {query.isLoading ? (
        <div className="space-y-3 md:hidden">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={`mobile-order-sk-${index}`}
              className="h-28 animate-pulse border border-border bg-white"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="border border-border bg-white px-4 py-8 text-sm text-muted md:hidden">
          No orders match these filters. Complete a checkout on the storefront
          and refresh — new paid orders appear here automatically.
        </p>
      ) : (
        <div className="space-y-3 md:hidden">
          {orders.map((order) => (
            <article
              key={order.id}
              className="border border-border bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{order.orderNumber}</p>
                  <p className="mt-1 truncate text-sm text-ink">
                    {order.customerName}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {order.customerEmail}
                  </p>
                </div>
                <p className="shrink-0 font-medium text-ink">
                  {formatCad(order.totalCents)}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs capitalize text-muted">
                <span>{order.itemCount} items</span>
                <span>·</span>
                <span>{order.paymentStatus.replaceAll("_", " ")}</span>
                <span>·</span>
                <span>{order.fulfillmentStatus.replaceAll("_", " ")}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="text-xs text-muted">
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : "—"}
                </span>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-green"
                >
                  Open
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="hidden overflow-x-auto border border-border bg-white md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-border bg-ivory text-xs uppercase tracking-[0.12em] text-muted">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Fulfillment</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {query.isLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="border-b border-border/70">
                    <td colSpan={8} className="px-4 py-4">
                      <div className="h-4 w-full animate-pulse rounded bg-[#EFEAE0]" />
                    </td>
                  </tr>
                ))
              : null}

            {orders.map((order) => (
              <tr key={order.id} className="border-b border-border/70">
                <td className="px-4 py-3 font-medium text-ink">
                  {order.orderNumber}
                </td>
                <td className="px-4 py-3">
                  <div className="text-ink">{order.customerName}</div>
                  <div className="text-xs text-muted">{order.customerEmail}</div>
                </td>
                <td className="px-4 py-3">{order.itemCount}</td>
                <td className="px-4 py-3">{formatCad(order.totalCents)}</td>
                <td className="px-4 py-3 capitalize">
                  {order.paymentStatus.replaceAll("_", " ")}
                </td>
                <td className="px-4 py-3 capitalize">
                  {order.fulfillmentStatus.replaceAll("_", " ")}
                </td>
                <td className="px-4 py-3 text-muted">
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : "—"}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="text-xs font-semibold uppercase tracking-[0.12em] text-green"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}

            {!query.isLoading && orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-muted">
                  No orders match these filters. Complete a checkout on the
                  storefront and refresh — new paid orders appear here
                  automatically.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {!query.isLoading && orders.length > 0 ? (
        <p className="text-xs text-muted">
          Showing {orders.length} order{orders.length === 1 ? "" : "s"}
          {debouncedQ || paymentStatus || fulfillmentStatus
            ? " (filtered)"
            : ""}
          .
        </p>
      ) : null}
    </div>
  );
}
