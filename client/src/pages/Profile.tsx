import { useMyProfile, useVerifyProfile } from "@/hooks/use-profiles";
import { useAuth } from "@/hooks/use-auth";
import { NavBar } from "@/components/NavBar";
import { Button } from "@/components/Button";
import { VerifiedBadge } from "@/components/Badge";
import { Loader2, LogOut, ShieldCheck, Edit2 } from "lucide-react";

export default function Profile() {
  const { data: profile, isLoading } = useMyProfile();
  const { user, logout } = useAuth();
  const verifyProfile = useVerifyProfile();

  if (isLoading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="relative h-64 bg-muted">
        {/* Banner/Header Image - Unsplash nature/abstract */}
        <img 
          src="https://images.unsplash.com/photo-1614850523060-8da1d56ae167?w=1000&q=80"
          alt="Banner"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/60" />
        
        <div className="absolute -bottom-16 left-6 flex items-end">
          <div className="w-32 h-32 rounded-full border-4 border-background overflow-hidden bg-white shadow-xl">
            <img 
              src={profile?.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg"}
              alt="Avatar"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="mt-20 px-6 space-y-6">
        <div>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold font-display flex items-center gap-2">
                {user?.firstName} {user?.lastName}
                {profile?.isVerified && <VerifiedBadge />}
              </h1>
              <p className="text-muted-foreground">{profile?.age} • {profile?.location}</p>
            </div>
            <Button size="sm" variant="outline" className="rounded-full gap-2">
              <Edit2 size={14} />
              Edit
            </Button>
          </div>
          
          <p className="mt-4 text-foreground/80 leading-relaxed">
            {profile?.bio || "No bio yet."}
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg">Values</h3>
          <div className="flex flex-wrap gap-2">
            {profile?.values?.map((value: string) => (
              <span key={value} className="px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg text-sm font-medium border border-secondary/20">
                {value}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg">Interests</h3>
          <div className="flex flex-wrap gap-2">
            {profile?.interests?.map((interest: string) => (
              <span key={interest} className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-sm border border-border">
                {interest}
              </span>
            ))}
          </div>
        </div>

        {!profile?.isVerified && (
          <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl flex items-center justify-between">
            <div>
              <h4 className="font-bold text-primary">Get Verified</h4>
              <p className="text-xs text-primary/80">Confirm your identity for trust.</p>
            </div>
            <Button 
              size="sm" 
              onClick={() => verifyProfile.mutate()}
              isLoading={verifyProfile.isPending}
            >
              <ShieldCheck size={16} className="mr-1" />
              Verify
            </Button>
          </div>
        )}

        <Button 
          variant="ghost" 
          className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => logout()}
        >
          <LogOut size={16} className="mr-2" />
          Sign Out
        </Button>
      </div>

      <NavBar />
    </div>
  );
}
