import type { Metadata } from "next";
import { OrderSuccessView } from "@/components/order-success-view";

export const metadata: Metadata = { title: "Demo order complete" };

export default function OrderSuccessPage() {
  return (
    <div className="inner-page">
      <OrderSuccessView />
    </div>
  );
}
