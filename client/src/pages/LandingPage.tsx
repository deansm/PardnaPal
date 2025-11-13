import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import FeatureSection from "@/components/FeatureSection";
import HowItWorks from "@/components/HowItWorks";
import { Button } from "@/components/ui/button";

export default function LandingPage() {

  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <HowItWorks />
      <FeatureSection />
      
      <div className="py-16 bg-gradient-to-br from-primary/10 via-background to-destructive/10">
        <div className="container mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold font-accent" data-testid="text-cta-title">
            Ready to Start Your Pardna?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands building financial security through trusted community savings circles
          </p>
          <Button
            size="lg"
            className="gap-2"
            onClick={() => {
              window.location.href = "/api/login";
            }}
            data-testid="button-cta-get-started"
          >
            Get Started Now - It's Free
          </Button>
        </div>
      </div>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex gap-6 text-sm">
              <a 
                href="/terms" 
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="link-terms"
              >
                Terms of Service
              </a>
              <a 
                href="/privacy" 
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="link-privacy"
              >
                Privacy Policy
              </a>
              <a 
                href="/calculator" 
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="link-calculator"
              >
                Contribution Calculator
              </a>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              © 2025 Pardna. Building financial trust together.<br />
              By using Pardna, you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}