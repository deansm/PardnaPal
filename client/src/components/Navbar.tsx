import { Button } from "@/components/ui/button";
import { Users, Menu } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function Navbar() {
  const [location, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Groups", path: "/groups" },
    { label: "Activity", path: "/activity" },
  ];

  const isActive = (path: string) => location === path;

  return (
    <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setLocation("/")} data-testid="button-logo">
            <div className="flex items-center justify-center h-9 w-9 rounded-md bg-primary">
              <Users className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold font-accent">Pardner</span>
          </div>

          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Button
                key={item.path}
                variant={isActive(item.path) ? "secondary" : "ghost"}
                onClick={() => {
                  console.log(`Navigate to ${item.path}`);
                  setLocation(item.path);
                }}
                data-testid={`button-nav-${item.label.toLowerCase()}`}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                console.log("Sign In clicked");
                setLocation("/signin");
              }}
              data-testid="button-sign-in"
            >
              Sign In
            </Button>
            <Button
              onClick={() => {
                console.log("Create Group clicked");
                setLocation("/create-group");
              }}
              data-testid="button-create-group"
            >
              Create Group
            </Button>
          </div>

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" data-testid="button-menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <div className="flex flex-col gap-4 mt-8">
                {navItems.map((item) => (
                  <Button
                    key={item.path}
                    variant={isActive(item.path) ? "secondary" : "ghost"}
                    className="justify-start"
                    onClick={() => {
                      setLocation(item.path);
                      setIsOpen(false);
                    }}
                    data-testid={`button-mobile-nav-${item.label.toLowerCase()}`}
                  >
                    {item.label}
                  </Button>
                ))}
                <div className="border-t pt-4 space-y-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setLocation("/signin");
                      setIsOpen(false);
                    }}
                    data-testid="button-mobile-sign-in"
                  >
                    Sign In
                  </Button>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setLocation("/create-group");
                      setIsOpen(false);
                    }}
                    data-testid="button-mobile-create-group"
                  >
                    Create Group
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}