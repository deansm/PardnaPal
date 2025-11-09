import PaymentTimeline from "../PaymentTimeline";

export default function PaymentTimelineExample() {
  const mockPayments = [
    {
      id: "1",
      memberName: "Sarah Johnson",
      amount: 500,
      date: new Date("2025-11-08T10:30:00"),
      status: "paid" as const,
    },
    {
      id: "2",
      memberName: "Marcus Williams",
      amount: 500,
      date: new Date("2025-11-07T14:15:00"),
      status: "paid" as const,
    },
    {
      id: "3",
      memberName: "Keisha Thompson",
      amount: 500,
      date: new Date("2025-11-05T09:00:00"),
      status: "late" as const,
    },
  ];

  return (
    <div className="p-8 max-w-md">
      <PaymentTimeline payments={mockPayments} />
    </div>
  );
}