import { db } from "./db";
import { subscriptionPlans } from "@shared/schema";
import { eq } from "drizzle-orm";

// Seed subscription plans - run this once to populate the plans
export async function seedSubscriptionPlans() {
  console.log("Seeding subscription plans...");

  const plans = [
    {
      name: "free",
      displayName: "Free",
      description: "Perfect for trying out Pardna with small groups",
      priceMonthly: "0",
      stripePriceId: null,
      maxGroups: null, // unlimited groups
      maxMembersPerGroup: 6, // Limited to 6 members per group
      features: [
        "Up to 6 members per group",
        "Unlimited groups",
        "Basic payment tracking",
        "Payment reminders",
        "Trust score system",
        "Group messaging",
        "Mobile access"
      ],
      transactionFeePercent: "0",
      prioritySupport: false,
      bankerTools: false,
      insuranceOptions: false,
      whiteLabel: false,
      sortOrder: 1,
      isActive: true,
    },
    {
      name: "pro",
      displayName: "Pro",
      description: "Advanced features for serious savers",
      priceMonthly: "4.99",
      stripePriceId: null, // Will be set when Stripe products are created
      maxGroups: null, // unlimited groups
      maxMembersPerGroup: null, // unlimited members
      features: [
        "Unlimited members per group",
        "Unlimited groups",
        "Advanced payment tracking",
        "Automated reminders (SMS + Email)",
        "Enhanced trust score analytics",
        "Group messaging + announcements",
        "Priority customer support",
        "Export financial reports",
        "Video meetings integration",
        "Mobile PWA access"
      ],
      transactionFeePercent: "0",
      prioritySupport: true,
      bankerTools: false,
      insuranceOptions: false,
      whiteLabel: false,
      sortOrder: 2,
      isActive: true,
    },
    {
      name: "enterprise",
      displayName: "Enterprise",
      description: "Complete solution for community organizations",
      priceMonthly: "19.99",
      stripePriceId: null, // Will be set when Stripe products are created
      maxGroups: null, // unlimited groups
      maxMembersPerGroup: null, // unlimited members
      features: [
        "Everything in Pro",
        "Unlimited members & groups",
        "Advanced banker tools",
        "Insurance/guarantee fund options",
        "Custom branding (white-label)",
        "Dedicated account manager",
        "Custom integrations",
        "API access",
        "Advanced analytics dashboard",
        "Multi-admin support",
        "Priority phone support"
      ],
      transactionFeePercent: "0",
      prioritySupport: true,
      bankerTools: true,
      insuranceOptions: true,
      whiteLabel: true,
      sortOrder: 3,
      isActive: true,
    },
  ];

  for (const plan of plans) {
    try {
      // Check if plan already exists
      const existing = await db
        .select()
        .from(subscriptionPlans)
        .where(eq(subscriptionPlans.name, plan.name))
        .limit(1);

      if (existing.length > 0) {
        // Update existing plan
        await db
          .update(subscriptionPlans)
          .set(plan)
          .where(eq(subscriptionPlans.name, plan.name));
        console.log(`✓ Updated ${plan.displayName} plan`);
      } else {
        // Insert new plan
        await db.insert(subscriptionPlans).values(plan);
        console.log(`✓ Created ${plan.displayName} plan`);
      }
    } catch (error) {
      console.error(`Error seeding ${plan.displayName} plan:`, error);
    }
  }

  console.log("Subscription plans seeded successfully!");
}

// Run seed if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedSubscriptionPlans()
    .then(() => {
      console.log("Done!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seed failed:", error);
      process.exit(1);
    });
}
