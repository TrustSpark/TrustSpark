import { Link, useLocation } from "wouter";
import { Home, MessageCircle, User, Heart } from "lucide-react";
import { clsx } from "clsx";

export function NavBar() {
  const [location] = useLocation();

  const navItems = [
    { href: "/feed", icon: Home, label: "Feed" },
    { href: "/matches", icon: Heart, label: "Matches" },
    { href: "/messages", icon: MessageCircle, label: "Chat" },
    { href: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-black/95 backdrop-blur-lg border-t border-border z-50 pb-safe">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto px-4">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = location === href;
          return (
            <Link key={href} href={href} className="group flex flex-col items-center justify-center w-16 h-full gap-1">
              <div
                className={clsx(
                  "p-2 rounded-full transition-all duration-300",
                  isActive 
                    ? "bg-primary/10 text-primary translate-y-[-4px]" 
                    : "text-muted-foreground group-hover:text-foreground"
                )}
              >
                <Icon
                  size={24}
                  className={clsx(
                    "transition-all duration-300",
                    isActive && "fill-current"
                  )}
                  strokeWidth={isActive ? 2.5 : 2}
                />
              </div>
              <span className={clsx(
                "text-[10px] font-medium transition-all duration-300",
                isActive ? "text-primary opacity-100" : "opacity-0 h-0 overflow-hidden"
              )}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
