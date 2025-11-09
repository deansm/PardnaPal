import MemberCard from "../MemberCard";

export default function MemberCardExample() {
  return (
    <div className="space-y-4 p-8 max-w-md">
      <MemberCard
        name="Sarah Johnson"
        paymentStatus="paid"
        isBanker
        contributionRate={100}
        onClick={() => console.log("Member clicked")}
      />
      <MemberCard
        name="Marcus Williams"
        paymentStatus="pending"
        contributionRate={95}
        onClick={() => console.log("Member clicked")}
      />
      <MemberCard
        name="Keisha Thompson"
        paymentStatus="late"
        contributionRate={85}
        onClick={() => console.log("Member clicked")}
      />
    </div>
  );
}