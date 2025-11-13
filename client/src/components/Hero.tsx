import { Button } from "@/components/ui/button";
import { Shield, Users, TrendingUp, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import heroImage from "@assets/generated_images/Community_trust_circle_hero_63472589.png";

export default function Hero() {
  const [, setLocation] = useLocation();

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background -z-10" />
      
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-accent leading-tight" data-testid="text-hero-title">
                Build Wealth Together with{" "}
                <span className="text-primary">Pardna</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed" data-testid="text-hero-subtitle">
                Manage your Jamaican-style savings circle with transparency, trust, and automated tracking. Pool money with friends and family you trust.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                size="lg"
                className="gap-2 text-base"
                onClick={() => {
                  window.location.href = "/api/login";
                }}
                data-testid="button-get-started"
              >
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="text-base"
                onClick={() => setLocation("/calculator")}
                data-testid="button-learn-more"
              >
                Learn More
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-sm sm:text-base">Secure</h3>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Bank-level encryption
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-sm sm:text-base">Transparent</h3>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Everyone sees everything
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-sm sm:text-base">Reliable</h3>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Automated reminders
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="relative rounded-xl overflow-hidden shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-foreground/20 to-transparent z-10" />
              <img
                src={heroImage}
                alt="Community of people joining hands in a circle"
                className="w-full h-auto object-cover"
                data-testid="img-hero"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}