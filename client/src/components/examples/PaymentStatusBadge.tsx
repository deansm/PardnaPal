import PaymentStatusBadge from "../PaymentStatusBadge";

export default function PaymentStatusBadgeExample() {
  return (
    <div className="flex gap-4 p-8">
      <PaymentStatusBadge status="paid" />
      <PaymentStatusBadge status="pending" />
      <PaymentStatusBadge status="late" />
    </div>
  );
}