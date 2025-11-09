import { Card, CardContent } from "@/components/ui/card";
import { UserPlus, DollarSign, Calendar } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    step: "1",
    title: "Create Your Circle",
    description: "Set up a pardner group with 4-12 trusted friends or family members. Choose contribution amount and frequency.",
  },
  {
    icon: DollarSign,
    step: "2",
    title: "Everyone Contributes",
    description: "Members pay their share weekly, bi-weekly, or monthly. Track who's paid in real-time with automated reminders.",
  },
  {
    icon: Calendar,
    step: "3",
    title: "Receive Your Payout",
    description: "Members take turns receiving the pooled funds on a set schedule. Build savings faster together.",
  },
];

export default function HowItWorks() {
  return (
    <div className="py-16 md:py-24">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <h2 className="text-3xl md:text-4xl font-bold font-accent" data-testid="text-how-title">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start building wealth with your trusted community in three simple steps
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {steps.map((step, index) => (
            <div key={index} className="relative" data-testid={`step-${index}`}>
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-16 left-1/2 w-full h-0.5 bg-border -z-10" />
              )}
              <Card className="relative">
                <CardContent className="pt-6 text-center space-y-4">
                  <div className="relative mx-auto w-fit">
                    <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary mx-auto">
                      <step.icon className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <div className="absolute -top-2 -right-2 flex items-center justify-center h-8 w-8 rounded-full bg-destructive text-destructive-foreground text-sm font-bold">
                      {step.step}
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold" data-testid={`text-step-title-${index}`}>
                    {step.title}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}