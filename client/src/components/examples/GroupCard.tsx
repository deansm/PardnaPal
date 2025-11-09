import GroupCard from "../GroupCard";

export default function GroupCardExample() {
  return (
    <div className="grid md:grid-cols-2 gap-4 p-8">
      <GroupCard
        id="1"
        name="Family Savings Circle"
        memberCount={6}
        contributionAmount={500}
        nextPayoutDate="Nov 15, 2025"
        paymentProgress={83}
        currentCycle={3}
        totalCycles={12}
      />
      <GroupCard
        id="2"
        name="Friends Holiday Fund"
        memberCount={8}
        contributionAmount={250}
        nextPayoutDate="Nov 20, 2025"
        paymentProgress={100}
        currentCycle={5}
        totalCycles={8}
      />
    </div>
  );
}