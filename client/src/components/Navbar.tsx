import { Button } from "@/components/ui/button";
import { Users, Menu, LogOut, Settings } from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationBell } from "@/components/NotificationCenter";
import NotificationCenter from "@/components/NotificationCenter";

export default function Navbar() {
  const [location, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();

  const navItems = [
    { label: "Dashboard", path: "/dashboard" },
    { label: "Groups", path: "/groups" },
    { label: "Activity", path: "/activity" },
    { label: "Calculator", path: "/calculator" },
    { label: "Invitations", path: "/invitations" },
    { label: "Notifications", path: "/notifications" },
  ];

  const isActive = (path: string) => location === path;
  
  const getUserInitials = () => {
    if (!user) return "U";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last).toUpperCase() || user.email?.[0]?.toUpperCase() || "U";
  };

  return (
    <nav className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-primary via-destructive to-primary opacity-60" />
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setLocation("/")} data-testid="button-logo">
            <div className="flex items-center justify-center h-9 w-9 rounded-md bg-gradient-to-br from-primary to-destructive transition-transform group-hover:scale-105">
              <Users className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold font-accent bg-gradient-to-r from-primary to-destructive bg-clip-text text-transparent">Pardner</span>
          </div>

          {isAuthenticated && (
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
          )}

          <div className="hidden md:flex items-center gap-2">
            {!isAuthenticated && (
              <Button
                variant="ghost"
                onClick={() => setLocation("/calculator")}
                data-testid="button-nav-calculator"
              >
                Calculator
              </Button>
            )}
            {isAuthenticated ? (
              <>
                <Button
                  onClick={() => {
                    console.log("Create Group clicked");
                    setLocation("/create-group");
                  }}
                  data-testid="button-create-group"
                >
                  Create Group
                </Button>
                <div className="flex items-center gap-2 pl-2 border-l">
                  <Avatar 
                    className="h-8 w-8 cursor-pointer hover-elevate" 
                    onClick={() => setLocation("/profile")}
                    data-testid="button-profile-avatar"
                  >
                    <AvatarImage src={user?.profileImageUrl || undefined} />
                    <AvatarFallback>{getUserInitials()}</AvatarFallback>
                  </Avatar>
                  <Popover open={notificationOpen} onOpenChange={setNotificationOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        data-testid="button-notifications"
                      >
                        <NotificationBell />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-96 p-0" align="end">
                      <NotificationCenter compact onClose={() => setNotificationOpen(false)} />
                    </PopoverContent>
                  </Popover>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setLocation("/settings")}
                    data-testid="button-settings"
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      window.location.href = "/api/logout";
                    }}
                    data-testid="button-logout"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              </>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  console.log("Sign In clicked");
                  window.location.href = "/api/login";
                }}
                data-testid="button-sign-in"
              >
                Sign In
              </Button>
            )}
          </div>

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" data-testid="button-menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <div className="flex flex-col gap-4 mt-8">
                {isAuthenticated && navItems.map((item) => (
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
                  {!isAuthenticated && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setLocation("/calculator");
                        setIsOpen(false);
                      }}
                      data-testid="button-mobile-calculator"
                    >
                      Calculator
                    </Button>
                  )}
                  {isAuthenticated ? (
                    <>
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
                      <div 
                        className="flex items-center gap-2 p-2 border rounded-md cursor-pointer hover-elevate"
                        onClick={() => {
                          setLocation("/profile");
                          setIsOpen(false);
                        }}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user?.profileImageUrl || undefined} />
                          <AvatarFallback>{getUserInitials()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-sm">
                          <div className="font-medium">{user?.firstName || user?.email}</div>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full gap-2"
                        onClick={() => {
                          setLocation("/settings");
                          setIsOpen(false);
                        }}
                        data-testid="button-mobile-settings"
                      >
                        <Settings className="h-4 w-4" />
                        Settings
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full gap-2"
                        onClick={() => {
                          window.location.href = "/api/logout";
                        }}
                        data-testid="button-mobile-logout"
                      >
                        <LogOut className="h-4 w-4" />
                        Log Out
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        window.location.href = "/api/login";
                      }}
                      data-testid="button-mobile-sign-in"
                    >
                      Sign In
                    </Button>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}