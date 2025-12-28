import { Check, Shield } from "lucide-react";

export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-1 bg-secondary/10 text-secondary px-2 py-0.5 rounded-full border border-secondary/20 ${className}`}>
      <div className="bg-secondary rounded-full p-0.5">
        <Check className="w-2 h-2 text-white" strokeWidth={4} />
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">Verified</span>
    </div>
  );
}

export function TrustBadge({ score }: { score: number }) {
  return (
    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur shadow-sm px-3 py-1.5 rounded-full flex items-center gap-1.5">
      <Shield className="w-4 h-4 text-primary fill-primary/20" />
      <span className="text-xs font-bold text-foreground">{score}% Match</span>
    </div>
  );
}
