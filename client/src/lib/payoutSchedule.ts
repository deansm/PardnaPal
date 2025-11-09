import { addWeeks, addMonths, isPast, isSameDay, startOfDay, isAfter } from "date-fns";
import type { Group, GroupMember } from "@shared/schema";

export interface PayoutScheduleEntry {
  id: string;
  memberName: string;
  memberId?: number;
  avatar?: string;
  date: Date;
  amount: number;
  isCompleted: boolean;
  isNext: boolean;
}

export function generatePayoutSchedule(
  group: Group,
  members: GroupMember[]
): PayoutScheduleEntry[] {
  // Defensive checks
  if (!group || !group.startDate || !group.paymentFrequency || !group.handAmount) {
    return [];
  }

  if (members.length === 0) {
    return [];
  }

  // Sort members by position to determine payout order
  const sortedMembers = [...members].sort((a, b) => a.position - b.position);
  
  // Calculate payout amount (hand amount * total members)
  const payoutAmount = parseFloat(group.handAmount) * group.totalMembers;
  
  // Determine the interval function based on frequency
  const getNextDate = (currentDate: Date, index: number): Date => {
    const frequency = group.paymentFrequency.toLowerCase();
    if (frequency === 'weekly') {
      return addWeeks(currentDate, index);
    } else if (frequency === 'bi-weekly' || frequency === 'biweekly') {
      return addWeeks(currentDate, index * 2);
    } else if (frequency === 'monthly') {
      return addMonths(currentDate, index);
    }
    // Default to monthly for unknown frequencies
    return addMonths(currentDate, index);
  };

  const startDate = startOfDay(new Date(group.startDate));
  const endDate = group.endDate ? startOfDay(new Date(group.endDate)) : null;
  const today = startOfDay(new Date());
  const schedule: PayoutScheduleEntry[] = [];

  // Generate payout entries for current members only (no duplicates until group is full)
  // This ensures clear assignment and allows schedule to grow as members join
  const payoutCount = members.length;
  
  for (let i = 0; i < payoutCount; i++) {
    const member = sortedMembers[i];
    const payoutDate = getNextDate(startDate, i);
    
    // Stop if we've exceeded the end date
    if (endDate && isAfter(payoutDate, endDate)) {
      break;
    }

    const isCompleted = isPast(payoutDate) && !isSameDay(payoutDate, today);

    schedule.push({
      id: `${group.id}-${i}`,
      memberName: member.name,
      memberId: member.id,
      date: payoutDate,
      amount: payoutAmount,
      isCompleted,
      isNext: false, // Will be set below
    });
  }

  // Mark the first non-completed entry as "next"
  const firstPending = schedule.find(entry => !entry.isCompleted);
  if (firstPending) {
    firstPending.isNext = true;
  }

  return schedule;
}
