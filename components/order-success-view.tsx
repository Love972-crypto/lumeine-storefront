"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/catalog-model";

type DemoOrder = { reference: string; itemCount: number; total: number };

export function OrderSuccessView() {
  const [order, setOrder] = useState<DemoOrder | null>(null);

  useEffect(() => {
    const hydrationTask = window.setTimeout(() => {
      try {
        const raw = window.sessionStorage.getItem("lumeine:order:v1");
        if (raw) setOrder(JSON.parse(raw) as DemoOrder);
      } catch {
        setOrder(null);
      }
    }, 0);
    return () => window.clearTimeout(hydrationTask);
  }, []);

  return (
    <div className="success-view">
      <span className="success-mark">
        <Check aria-hidden="true" />
      </span>
      <p className="eyebrow">Demo order complete</p>
      <h1>Thank you for stepping into the light.</h1>
      {order ? (
        <p>
          Reference <strong>{order.reference}</strong> · {order.itemCount}{" "}
          {order.itemCount === 1 ? "piece" : "pieces"} · {formatINR(order.total)}
        </p>
      ) : (
        <p>This demonstration order has no payment or fulfilment attached.</p>
      )}
      <div className="success-actions">
        <Link className="primary-button" href="/shop">
          Continue exploring
        </Link>
        <Link className="text-link" href="/">
          Return home
        </Link>
      </div>
    </div>
  );
}
