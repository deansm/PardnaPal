import PayoutCalendar from "../PayoutCalendar";
import { addMonths } from "date-fns";

export default function PayoutCalendarExample() {
  const baseDate = new Date("2025-11-01");
  
  const mockSchedule = [
    {
      id: "1",
      memberName: "Sarah Johnson",
      date: baseDate,
      amount: 3000,
      isCompleted: true,
      isNext: false,
    },
    {
      id: "2",
      memberName: "Marcus Williams",
      date: addMonths(baseDate, 1),
      amount: 3000,
      isCompleted: true,
      isNext: false,
    },
    {
      id: "3",
      memberName: "Keisha Thompson",
      date: addMonths(baseDate, 2),
      amount: 3000,
      isCompleted: false,
      isNext: true,
    },
    {
      id: "4",
      memberName: "Devon Brown",
      date: addMonths(baseDate, 3),
      amount: 3000,
      isCompleted: false,
      isNext: false,
    },
  ];

  return (
    <div className="p-8 max-w-md">
      <PayoutCalendar schedule={mockSchedule} />
    </div>
  );
}