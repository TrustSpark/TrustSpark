import { useState } from "react";
import { useFeed } from "@/hooks/use-profiles";
import { useSwipe } from "@/hooks/use-matches";
import { NavBar } from "@/components/NavBar";
import { VerifiedBadge, TrustBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { X, Heart, MapPin, Loader2, Frown } from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";

export default function Feed() {
  const { data: profiles, isLoading, refetch } = useFeed();
  const swipe = useSwipe();
  const [index, setIndex] = useState(0);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-30, 30]);
  const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0, 1, 1, 1, 0]);
  const likeOpacity = useTransform(x, [50, 150], [0, 1]);
  const nopeOpacity = useTransform(x, [-150, -50], [1, 0]);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentProfile = profiles?.[index];

  const handleDragEnd = (_: any, info: any) => {
    const offset = info.offset.x;
    if (offset > 100) {
      handleSwipe("like");
    } else if (offset < -100) {
      handleSwipe("pass");
    }
  };

  const handleSwipe = (action: "like" | "pass") => {
    if (!currentProfile) return;
    swipe.mutate({ targetId: currentProfile.userId, action });
    setIndex(prev => prev + 1);
  };

  return (
    <div className="h-screen bg-background flex flex-col pb-20 overflow-hidden relative">
      <header className="px-6 pt-6 pb-2 flex justify-between items-center z-10">
        <h1 className="text-2xl font-bold font-display text-primary">Discover</h1>
      </header>

      <main className="flex-1 relative flex flex-col items-center justify-center p-4">
        {!currentProfile ? (
          <div className="text-center space-y-4 animate-in fade-in zoom-in duration-500">
            <div className="w-24 h-24 bg-muted rounded-full mx-auto flex items-center justify-center">
              <Frown className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold">No more profiles</h3>
            <p className="text-muted-foreground">Check back later for more matches!</p>
            <Button onClick={() => refetch()} variant="outline">Refresh</Button>
          </div>
        ) : (
          <div className="relative w-full max-w-sm aspect-[3/4]">
            <AnimatePresence>
              <motion.div
                key={currentProfile.id}
                style={{ x, rotate, opacity }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={handleDragEnd}
                className="absolute inset-0 bg-white dark:bg-card rounded-3xl shadow-xl overflow-hidden cursor-grab active:cursor-grabbing border border-border/50"
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                {/* Image Placeholder */}
                <div className="h-2/3 bg-muted relative">
                  {/* Unsplash portrait photo - happy young person outdoors */}
                  <img 
                    src={currentProfile.avatarUrl || "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&q=80"}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  
                  {currentProfile.isVerified && (
                    <div className="absolute top-4 left-4">
                      <VerifiedBadge className="bg-white/90 backdrop-blur" />
                    </div>
                  )}
                  <TrustBadge score={currentProfile.matchScore || 85} />

                  {/* Swipe Indicators */}
                  <motion.div style={{ opacity: likeOpacity }} className="absolute top-8 right-8 border-4 border-green-400 text-green-400 font-bold text-4xl px-4 py-2 rounded-xl rotate-12 bg-black/20 backdrop-blur-sm">
                    LIKE
                  </motion.div>
                  <motion.div style={{ opacity: nopeOpacity }} className="absolute top-8 left-8 border-4 border-red-500 text-red-500 font-bold text-4xl px-4 py-2 rounded-xl -rotate-12 bg-black/20 backdrop-blur-sm">
                    NOPE
                  </motion.div>
                </div>

                <div className="p-6 h-1/3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <h2 className="text-2xl font-bold">{currentProfile.user?.firstName || 'User'}, {currentProfile.age}</h2>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground text-sm mt-1">
                      <MapPin size={14} />
                      {currentProfile.location}
                    </div>
                    <p className="mt-3 text-sm line-clamp-2 text-foreground/80">{currentProfile.bio}</p>
                  </div>
                  
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {currentProfile.interests?.slice(0, 3).map((tag: string) => (
                      <span key={tag} className="px-2 py-1 bg-muted rounded-md text-xs font-medium text-muted-foreground whitespace-nowrap">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {/* Controls */}
        {currentProfile && (
          <div className="absolute bottom-6 flex gap-6 z-20">
            <Button 
              size="icon" 
              variant="outline" 
              className="w-14 h-14 rounded-full border-2 border-destructive/20 text-destructive hover:bg-destructive/10 hover:border-destructive shadow-lg"
              onClick={() => handleSwipe("pass")}
            >
              <X size={28} />
            </Button>
            <Button 
              size="icon" 
              variant="primary" 
              className="w-14 h-14 rounded-full bg-gradient-to-r from-primary to-primary/80 shadow-primary/30 shadow-xl"
              onClick={() => handleSwipe("like")}
            >
              <Heart size={28} className="fill-white" />
            </Button>
          </div>
        )}
      </main>

      <NavBar />
    </div>
  );
}
