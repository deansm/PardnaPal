import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import FeatureSection from "@/components/FeatureSection";
import HowItWorks from "@/components/HowItWorks";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <HowItWorks />
      <FeatureSection />
      
      <div className="py-16 bg-gradient-to-br from-primary/10 via-background to-destructive/10">
        <div className="container mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold font-accent" data-testid="text-cta-title">
            Ready to Start Your Pardner?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands building financial security through trusted community savings circles
          </p>
          <Button
            size="lg"
            className="gap-2"
            onClick={() => {
              console.log("Get Started Now clicked");
              setLocation("/dashboard");
            }}
            data-testid="button-cta-get-started"
          >
            Get Started Now - It's Free
          </Button>
        </div>
      </div>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Pardner. Building financial trust together.</p>
        </div>
      </footer>
    </div>
  );
}