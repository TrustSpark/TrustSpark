import { Button } from "@/components/Button";
import { Heart, ShieldCheck, Sparkles } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex flex-col">
      {/* Decorative blobs */}
      <div className="absolute -top-20 -right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl opacity-50" />
      <div className="absolute top-1/3 -left-20 w-72 h-72 bg-secondary/20 rounded-full blur-3xl opacity-50" />
      
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10 max-w-md mx-auto w-full">
        <div className="mb-8 relative">
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
          <div className="relative bg-gradient-to-br from-primary to-primary/80 text-white p-6 rounded-3xl shadow-2xl rotate-3">
            <Heart size={48} className="fill-white" />
          </div>
        </div>

        <h1 className="text-5xl font-extrabold mb-4 tracking-tight leading-tight">
          Trust<span className="text-primary">Spark</span>
        </h1>
        
        <p className="text-xl text-muted-foreground mb-12 leading-relaxed">
          Meaningful connections based on shared values and trust.
          <br />
          <span className="text-sm font-medium text-primary mt-2 block">No fakes. No games.</span>
        </p>

        <div className="grid gap-4 w-full">
          <Button onClick={handleLogin} size="lg" className="w-full text-lg shadow-xl shadow-primary/20">
            Get Started
          </Button>

          <Button 
            variant="outline" 
            size="lg" 
            className="w-full text-lg bg-white/10 backdrop-blur-sm border-border"
            onClick={() => window.location.href = "/messages/ai"}
          >
            Talk to AI Assistant
          </Button>
          
          <div className="grid grid-cols-2 gap-4 mt-8">
            <div className="bg-card p-4 rounded-2xl shadow-sm border border-border/50 flex flex-col items-center gap-2">
              <ShieldCheck className="text-secondary" />
              <span className="text-sm font-bold">Verified Profiles</span>
            </div>
            <div className="bg-card p-4 rounded-2xl shadow-sm border border-border/50 flex flex-col items-center gap-2">
              <Sparkles className="text-primary" />
              <span className="text-sm font-bold">Value Match</span>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-muted-foreground">
        &copy; 2024 TrustSpark. Secure & Private.
      </footer>
    </div>
  );
}
