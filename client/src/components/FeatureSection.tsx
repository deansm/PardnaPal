import { Card, CardContent } from "@/components/ui/card";
import { DollarSign, Users, Calendar, Bell, Shield, BarChart3 } from "lucide-react";

const features = [
  {
    icon: DollarSign,
    title: "Track Contributions",
    description: "Real-time payment tracking with automated reminders and transparent ledger for all members.",
  },
  {
    icon: Users,
    title: "Manage Members",
    description: "Invite trusted friends and family. Everyone sees payment status and participation history.",
  },
  {
    icon: Calendar,
    title: "Payout Scheduling",
    description: "Fixed rotation, random draw, or bidding system. You choose what works best for your group.",
  },
  {
    icon: Bell,
    title: "Smart Notifications",
    description: "Never miss a payment deadline with automated email and SMS reminders.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Bank-level encryption protects your financial data. Full audit trail for accountability.",
  },
  {
    icon: BarChart3,
    title: "Financial Insights",
    description: "Track savings goals, view reports, and export data for your personal records.",
  },
];

export default function FeatureSection() {
  return (
    <div className="py-16 md:py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-accent" data-testid="text-features-title">
            Everything You Need to Run a Pardner
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Built for the Caribbean diaspora and anyone who believes in community-based savings
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="hover-elevate" data-testid={`card-feature-${index}`}>
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-primary/10">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold" data-testid={`text-feature-title-${index}`}>
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}