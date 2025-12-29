import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Edit2, ShieldCheck, MapPin, Calendar, User, Save, X, Check } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

interface ProfileData {
  age?: number;
  location?: string;
  bio?: string;
  interests?: string[];
  values?: string[];
  avatarUrl?: string;
  isVerified?: boolean;
}

const ALL_INTERESTS = ["Hiking", "Travel", "Cooking", "Music", "Art", "Reading", "Gaming", "Fitness", "Photography", "Tech", "Coffee", "Yoga"];
const ALL_VALUES = ["Honesty", "Adventure", "Creativity", "Family", "Empathy", "Sustainability", "Ambition", "Trust", "Growth", "Independence"];

export default function Profile() {
  const [, setLocation] = useLocation();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  
  const [editAge, setEditAge] = useState<number>(25);
  const [editLocation, setEditLocation] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editInterests, setEditInterests] = useState<string[]>([]);
  const [editValues, setEditValues] = useState<string[]>([]);

  useEffect(() => {
    console.log("[PROFILE] ===================");
    console.log("[PROFILE] Page loaded");
    
    const loadProfile = async () => {
      try {
        let user = auth.currentUser;
        if (!user) {
          console.log("[PROFILE] No user, attempting anonymous sign-in...");
          try {
            const cred = await signInAnonymously(auth);
            user = cred.user;
          } catch (authErr) {
            console.error("[PROFILE] Auth error:", authErr);
          }
        }
        
        if (user) {
          console.log("[PROFILE] Loading from Firestore for:", user.uid);
          const docRef = doc(db, "profiles", user.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            const firestoreProfile = docSnap.data() as ProfileData;
            console.log("[PROFILE] Loaded from Firestore:", firestoreProfile);
            setProfile(firestoreProfile);
            initEditFields(firestoreProfile);
            setIsLoading(false);
            return;
          }
        }
      } catch (err) {
        console.error("[PROFILE] Firestore load error:", err);
      }
      
      console.log("[PROFILE] Falling back to localStorage...");
      const storedProfile = localStorage.getItem("temp_profile");
      if (storedProfile) {
        try {
          const parsed = JSON.parse(storedProfile);
          console.log("[PROFILE] Loaded from localStorage:", parsed);
          setProfile(parsed);
          initEditFields(parsed);
        } catch (err) {
          console.error("[PROFILE] Failed to parse stored profile:", err);
        }
      } else {
        console.log("[PROFILE] No profile found");
      }
      
      setIsLoading(false);
    };
    
    loadProfile();
  }, []);

  const initEditFields = (p: ProfileData) => {
    setEditAge(p.age || 25);
    setEditLocation(p.location || "");
    setEditBio(p.bio || "");
    setEditInterests(p.interests || []);
    setEditValues(p.values || []);
  };

  const startEditing = () => {
    if (profile) {
      initEditFields(profile);
    }
    setIsEditing(true);
    console.log("[PROFILE] Entering edit mode");
  };

  const cancelEditing = () => {
    if (profile) {
      initEditFields(profile);
    }
    setIsEditing(false);
    console.log("[PROFILE] Cancelled editing");
  };

  const toggleInterest = (interest: string) => {
    setEditInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const toggleValue = (value: string) => {
    setEditValues(prev => 
      prev.includes(value) 
        ? prev.filter(v => v !== value)
        : [...prev, value]
    );
  };

  const handleSave = async () => {
    console.log("[PROFILE] ===================");
    console.log("[PROFILE] Saving profile...");
    setIsSaving(true);

    const updatedProfile: ProfileData = {
      ...profile,
      age: editAge,
      location: editLocation,
      bio: editBio,
      interests: editInterests,
      values: editValues,
      avatarUrl: profile?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`
    };

    localStorage.setItem("temp_profile", JSON.stringify(updatedProfile));
    console.log("[PROFILE] Saved to localStorage");

    try {
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await signInAnonymously(auth);
          user = cred.user;
        } catch (authErr) {
          console.error("[PROFILE] Auth error during save:", authErr);
        }
      }

      if (user) {
        console.log("[FIRESTORE] Saving profile for:", user.uid);
        const docRef = doc(db, "profiles", user.uid);
        await setDoc(docRef, {
          ...updatedProfile,
          updatedAt: serverTimestamp()
        }, { merge: true });
        console.log("[FIRESTORE] SUCCESS: Profile saved to Firestore");
      }
    } catch (err: any) {
      console.warn("[FIRESTORE] Save failed (localStorage backup exists):", err.message || err);
    }

    setProfile(updatedProfile);
    setIsEditing(false);
    setIsSaving(false);
    
    toast({
      title: "Profile Updated",
      description: "Your changes have been saved successfully!",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background p-6 flex flex-col items-center justify-center text-center">
        <User className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-bold mb-2">No Profile Found</h2>
        <p className="text-muted-foreground mb-6">Complete onboarding to create your profile.</p>
        <Button onClick={() => setLocation("/onboarding")} data-testid="button-create-profile">
          Create Profile
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setLocation("/matching")}
            data-testid="button-back-to-matching"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <img 
            src={trustsparkLogo} 
            alt="TrustSpark" 
            className="h-8 w-auto object-contain"
            data-testid="img-logo"
          />
          <h1 className="text-xl font-bold flex-1">
            {isEditing ? "Edit Profile" : "Your Profile"}
          </h1>
          {!isEditing ? (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={startEditing}
              data-testid="button-edit-profile"
            >
              <Edit2 className="mr-2 h-4 w-4" />
              Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={cancelEditing}
                disabled={isSaving}
                data-testid="button-cancel-edit"
              >
                <X className="mr-1 h-4 w-4" />
                Cancel
              </Button>
              <Button 
                size="sm" 
                onClick={handleSave}
                disabled={isSaving}
                data-testid="button-save-profile"
              >
                {isSaving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                ) : (
                  <Save className="mr-1 h-4 w-4" />
                )}
                Save
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className="container mx-auto p-4 max-w-2xl space-y-6">
        {isEditing ? (
          <>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Basic Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
                    <img 
                      src={profile.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=default"}
                      alt="Your avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">Avatar is auto-generated</p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    min={18}
                    max={120}
                    value={editAge}
                    onChange={(e) => setEditAge(parseInt(e.target.value) || 25)}
                    data-testid="input-age"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="City, State"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    data-testid="input-location"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bio">About You</Label>
                  <Textarea
                    id="bio"
                    placeholder="Tell others about yourself..."
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    rows={4}
                    data-testid="input-bio"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Interests</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {ALL_INTERESTS.map((interest) => (
                    <Badge 
                      key={interest}
                      variant={editInterests.includes(interest) ? "default" : "outline"}
                      className={`cursor-pointer ${editInterests.includes(interest) ? "" : "opacity-60"}`}
                      onClick={() => toggleInterest(interest)}
                      data-testid={`badge-interest-${interest.toLowerCase()}`}
                    >
                      {editInterests.includes(interest) && <Check className="h-3 w-3 mr-1" />}
                      {interest}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Core Values</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {ALL_VALUES.map((value) => (
                    <Badge 
                      key={value}
                      variant={editValues.includes(value) ? "default" : "outline"}
                      className={`cursor-pointer ${editValues.includes(value) ? "" : "opacity-60"}`}
                      onClick={() => toggleValue(value)}
                      data-testid={`badge-value-${value.toLowerCase()}`}
                    >
                      {editValues.includes(value) && <Check className="h-3 w-3 mr-1" />}
                      {value}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
                    <img 
                      src={profile.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=default"}
                      alt="Your avatar"
                      className="w-full h-full object-cover"
                      data-testid="img-profile-avatar"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-2xl font-bold" data-testid="text-profile-name">Your Profile</h2>
                      {profile.isVerified && (
                        <Badge className="bg-primary/10 text-primary border-primary/20" data-testid="badge-verified">
                          <ShieldCheck className="mr-1 h-3 w-3" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
                      {profile.age && (
                        <span className="flex items-center gap-1" data-testid="text-profile-age">
                          <Calendar className="h-4 w-4" />
                          {profile.age} years old
                        </span>
                      )}
                      {profile.location && (
                        <span className="flex items-center gap-1" data-testid="text-profile-location">
                          <MapPin className="h-4 w-4" />
                          {profile.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {profile.bio && (
                  <div className="mt-6">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">About</h3>
                    <p className="text-foreground leading-relaxed" data-testid="text-profile-bio">
                      {profile.bio}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {profile.values && profile.values.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Core Values</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {profile.values.map((value) => (
                      <Badge 
                        key={value} 
                        variant="secondary" 
                        className="bg-secondary/10 text-secondary border-secondary/20"
                        data-testid={`badge-value-${value.toLowerCase()}`}
                      >
                        {value}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {profile.interests && profile.interests.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Interests</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {profile.interests.map((interest) => (
                      <Badge 
                        key={interest} 
                        variant="outline"
                        data-testid={`badge-interest-${interest.toLowerCase()}`}
                      >
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {!profile.isVerified && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-primary flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5" />
                        Get Verified
                      </h3>
                      <p className="text-sm text-primary/80 mt-1">
                        Verify your profile to build trust with matches.
                      </p>
                    </div>
                    <Button size="sm" data-testid="button-verify">
                      Verify Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}

        <Button 
          variant="outline" 
          className="w-full"
          onClick={() => setLocation("/matching")}
          data-testid="button-back-matching"
        >
          Back to Matches
        </Button>
      </div>
    </div>
  );
}
