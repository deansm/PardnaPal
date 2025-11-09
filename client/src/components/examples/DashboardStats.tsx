import DashboardStats from "../DashboardStats";

export default function DashboardStatsExample() {
  return (
    <div className="p-8">
      <DashboardStats
        totalContributed={12500}
        activeGroups={3}
        nextPayout={3000}
        upcomingDate="Nov 15, 2025"
        onTimeRate={98}
      />
    </div>
  );
}