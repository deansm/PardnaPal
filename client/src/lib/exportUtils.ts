import type { Group, GroupMember, Payment } from "@shared/schema";
import { format } from "date-fns";
import { generatePayoutSchedule } from "@/lib/payoutSchedule";

function escapeCSVCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // RFC 4180: Escape double quotes by doubling them
  return str.replace(/"/g, '""');
}

function formatCSVRow(cells: (string | number | null | undefined)[]): string {
  return cells.map(cell => `"${escapeCSVCell(cell)}"`).join(",");
}

export function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportGroupMembersCSV(group: Group, members: GroupMember[]) {
  const headers = ["Position", "Member Name", "Email", "Phone", "Join Date", "Status"];
  const rows = members.map((member) => [
    member.position?.toString() || "",
    member.name || "Unknown",
    member.email || "",
    member.phone || "",
    member.joinedAt ? format(new Date(member.joinedAt), "yyyy-MM-dd") : "",
    member.status || "active",
  ]);

  const csv = [
    formatCSVRow(headers),
    ...rows.map(row => formatCSVRow(row)),
  ].join("\n");

  const filename = `${group.name.replace(/[^a-z0-9]/gi, "_")}_members_${format(new Date(), "yyyyMMdd")}.csv`;
  downloadCSV(csv, filename);
}

export function exportPayoutScheduleCSV(group: Group, members: GroupMember[]) {
  const schedule = generatePayoutSchedule(group, members);

  const headers = ["Date", "Member", "Amount", "Status"];
  const rows = schedule.map((entry, index) => [
    format(entry.date, "yyyy-MM-dd"),
    entry.memberName,
    entry.amount,
    entry.isCompleted
      ? "Completed"
      : entry.isNext
      ? "Next"
      : "Upcoming",
  ]);

  const csv = [
    formatCSVRow(headers),
    ...rows.map(row => formatCSVRow(row)),
  ].join("\n");

  const filename = `${group.name.replace(/[^a-z0-9]/gi, "_")}_payout_schedule_${format(new Date(), "yyyyMMdd")}.csv`;
  downloadCSV(csv, filename);
}

export function exportGroupSummaryCSV(group: Group, members: GroupMember[]) {
  const handAmount = typeof group.handAmount === 'number' ? group.handAmount : 0;
  const totalMembers = group.totalMembers || 0;
  
  const rows = [
    ["Group Summary"],
    [],
    ["Group Details"],
    ["Group Name", group.name],
    ["Description", group.description || ""],
    ["Contribution Amount", `$${handAmount}`],
    ["Payment Frequency", group.paymentFrequency],
    ["Total Members", totalMembers],
    ["Start Date", format(new Date(group.startDate), "yyyy-MM-dd")],
    ["End Date", group.endDate ? format(new Date(group.endDate), "yyyy-MM-dd") : "Not set"],
    ["Payout Method", group.payoutMethod],
    ["Created On", group.createdAt ? format(new Date(group.createdAt), "yyyy-MM-dd") : "Unknown"],
    [],
    ["Financial Summary"],
    ["Total Cycles", totalMembers],
    ["Per Cycle Contribution", `$${handAmount}`],
    ["Total Fund Per Cycle", `$${handAmount * members.length}`],
    ["Each Member Pays Total", `$${handAmount * totalMembers}`],
    ["Each Member Receives", `$${handAmount * totalMembers}`],
    [],
    ["Member Statistics"],
    ["Current Members", members.length],
    ["Active Members", members.filter((m) => m.status === 'active').length],
    ["Slots Remaining", totalMembers - members.length],
  ];

  const csv = rows.map(row => formatCSVRow(row)).join("\n");
  const filename = `${group.name.replace(/[^a-z0-9]/gi, "_")}_summary_${format(new Date(), "yyyyMMdd")}.csv`;
  downloadCSV(csv, filename);
}

export function exportPaymentHistoryCSV(
  payments: Payment[],
  groupName: string = "all_groups"
) {
  const headers = [
    "Date",
    "Member",
    "Group",
    "Amount",
    "Status",
    "Payment Method",
    "Notes",
  ];

  const rows = payments.map((payment) => [
    payment.paidDate
      ? format(new Date(payment.paidDate), "yyyy-MM-dd")
      : format(new Date(payment.dueDate), "yyyy-MM-dd"),
    payment.memberId?.toString() || "",
    payment.groupId?.toString() || "",
    payment.amount,
    payment.status,
    payment.paymentMethod || "",
    payment.notes || "",
  ]);

  const csv = [
    formatCSVRow(headers),
    ...rows.map(row => formatCSVRow(row)),
  ].join("\n");

  const filename = `${groupName.replace(/[^a-z0-9]/gi, "_")}_payment_history_${format(new Date(), "yyyyMMdd")}.csv`;
  downloadCSV(csv, filename);
}

export function exportAllGroupsCSV(groups: Group[]) {
  const headers = [
    "Group Name",
    "Contribution Amount",
    "Frequency",
    "Total Members",
    "Start Date",
    "Status",
  ];

  const rows = groups.map((group) => {
    const handAmount = typeof group.handAmount === 'number' ? group.handAmount : 0;
    return [
      group.name,
      `$${handAmount}`,
      group.paymentFrequency,
      group.totalMembers,
      format(new Date(group.startDate), "yyyy-MM-dd"),
      group.status,
    ];
  });

  const csv = [
    formatCSVRow(headers),
    ...rows.map(row => formatCSVRow(row)),
  ].join("\n");

  const filename = `all_groups_${format(new Date(), "yyyyMMdd")}.csv`;
  downloadCSV(csv, filename);
}
