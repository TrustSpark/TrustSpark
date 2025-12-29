import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Edit2, ShieldCheck, MapPin, Calendar, User, Save, X, Check, Camera, Upload, Loader2, Mic, Play, Pause, Trash2, Share2, Users, Copy, Square, Heart } from "lucide-react";
import { auth, db, storage, markFirebaseAuthFailed } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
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
  photoUrl?: string;
  country?: string;
  languages?: string[];
  voiceIntroUrl?: string;
  gender?: string | string[];
  genderPreference?: string[];
}

const YOUR_GENDER_OPTIONS = [
  { value: "men", label: "Man" },
  { value: "women", label: "Woman" },
  { value: "nonbinary", label: "Non-binary" },
  { value: "other", label: "Other" }
];

const GENDER_PREF_OPTIONS = [
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "nonbinary", label: "Non-binary" },
  { value: "all", label: "All" }
];

const ALL_INTERESTS = ["Hiking", "Travel", "Cooking", "Music", "Art", "Reading", "Gaming", "Fitness", "Photography", "Tech", "Coffee", "Yoga"];
const ALL_VALUES = ["Honesty", "Adventure", "Creativity", "Family", "Empathy", "Sustainability", "Ambition", "Trust", "Growth", "Independence"];
const ALL_COUNTRIES = ["United States", "Canada", "United Kingdom", "Australia", "Germany", "France", "Japan", "Brazil", "India", "Mexico", "Spain", "Italy"];
const ALL_LANGUAGES = ["English", "Spanish", "French", "German", "Japanese", "Portuguese", "Mandarin", "Hindi", "Italian", "Korean", "Arabic", "Russian"];

export default function Profile() {
  const [, setLocation] = useLocation();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  
  const [editAge, setEditAge] = useState<number>(25);
  const [editLocation, setEditLocation] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editInterests, setEditInterests] = useState<string[]>([]);
  const [editValues, setEditValues] = useState<string[]>([]);
  const [editPhotoUrl, setEditPhotoUrl] = useState<string>("");
  const [editCountry, setEditCountry] = useState<string>("");
  const [editLanguages, setEditLanguages] = useState<string[]>([]);
  const [editVoiceIntroUrl, setEditVoiceIntroUrl] = useState<string>("");
  const [editGender, setEditGender] = useState<string[]>([]);
  const [editGenderPreference, setEditGenderPreference] = useState<string[]>(["all"]);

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
            console.log("[PROFILE] Signed in as:", user.uid);
          } catch (authErr) {
            console.error("[PROFILE] Auth error:", authErr);
            markFirebaseAuthFailed();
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
    setEditPhotoUrl(p.photoUrl || p.avatarUrl || "");
    setEditCountry(p.country || "");
    setEditLanguages(p.languages || []);
    setEditVoiceIntroUrl(p.voiceIntroUrl || "");
    const genderVal = p.gender;
    if (Array.isArray(genderVal)) {
      setEditGender(genderVal);
    } else if (typeof genderVal === "string" && genderVal) {
      setEditGender([genderVal]);
    } else {
      setEditGender([]);
    }
    setEditGenderPreference(p.genderPreference || ["all"]);
  };

  const toggleGender = (gender: string) => {
    console.log("[PROFILE] Toggle gender:", gender);
    setEditGender(prev => 
      prev.includes(gender) 
        ? prev.filter(g => g !== gender)
        : [...prev, gender]
    );
  };

  const startEditing = () => {
    console.log("[PROFILE] ===================");
    console.log("[PROFILE] Entering edit mode");
    if (profile) {
      initEditFields(profile);
    }
    setIsEditing(true);
  };

  const cancelEditing = () => {
    console.log("[PROFILE] ===================");
    console.log("[PROFILE] Cancelled editing");
    if (profile) {
      initEditFields(profile);
    }
    setIsEditing(false);
  };

  const toggleInterest = (interest: string) => {
    console.log("[PROFILE] Toggle interest:", interest);
    setEditInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const toggleValue = (value: string) => {
    console.log("[PROFILE] Toggle value:", value);
    setEditValues(prev => 
      prev.includes(value) 
        ? prev.filter(v => v !== value)
        : [...prev, value]
    );
  };

  const toggleGenderPreference = (pref: string) => {
    console.log("[PROFILE] Toggle gender preference:", pref);
    if (pref === "all") {
      setEditGenderPreference(["all"]);
    } else {
      setEditGenderPreference(prev => {
        const filtered = prev.filter(p => p !== "all");
        if (filtered.includes(pref)) {
          const result = filtered.filter(p => p !== pref);
          return result.length === 0 ? ["all"] : result;
        } else {
          return [...filtered, pref];
        }
      });
    }
  };

  const toggleLanguage = (language: string) => {
    console.log("[PROFILE] Toggle language:", language);
    setEditLanguages(prev => 
      prev.includes(language) 
        ? prev.filter(l => l !== language)
        : [...prev, language]
    );
  };

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log("[PHOTO] ===================");
    console.log("[PHOTO] Uploading file:", file.name, "Size:", file.size);
    
    const localUrl = URL.createObjectURL(file);
    setEditPhotoUrl(localUrl);
    console.log("[PHOTO] Immediate local preview set");
    
    setIsUploading(true);

    const uploadWithTimeout = async (timeoutMs: number = 5000): Promise<string | null> => {
      return new Promise(async (resolve) => {
        const timeoutId = setTimeout(() => {
          console.warn("[PHOTO] Firebase Storage timeout after", timeoutMs, "ms");
          resolve(null);
        }, timeoutMs);

        try {
          let user = auth.currentUser;
          if (!user) {
            try {
              const cred = await signInAnonymously(auth);
              user = cred.user;
            } catch (authErr) {
              console.error("[PHOTO] Auth error:", authErr);
              clearTimeout(timeoutId);
              resolve(null);
              return;
            }
          }

          if (!user) {
            clearTimeout(timeoutId);
            resolve(null);
            return;
          }

          const storageRef = ref(storage, `profile-photos/${user.uid}/${Date.now()}_${file.name}`);
          console.log("[PHOTO] Uploading to Firebase Storage...");
          
          await uploadBytes(storageRef, file);
          const downloadUrl = await getDownloadURL(storageRef);
          
          clearTimeout(timeoutId);
          console.log("[PHOTO] SUCCESS: Upload complete");
          console.log("[PHOTO] URL:", downloadUrl);
          resolve(downloadUrl);
        } catch (err: any) {
          clearTimeout(timeoutId);
          console.error("[PHOTO] Upload failed:", err.message || err);
          resolve(null);
        }
      });
    };

    const firebaseUrl = await uploadWithTimeout(5000);
    
    if (firebaseUrl) {
      setEditPhotoUrl(firebaseUrl);
      
      try {
        const user = auth.currentUser;
        if (user) {
          console.log("[FIRESTORE] Saving photo URL immediately...");
          const docRef = doc(db, "profiles", user.uid);
          await setDoc(docRef, {
            photoUrl: firebaseUrl,
            avatarUrl: firebaseUrl,
            updatedAt: serverTimestamp()
          }, { merge: true });
          console.log("[FIRESTORE] SUCCESS: Photo URL saved");
        }
      } catch (firestoreErr: any) {
        console.warn("[FIRESTORE] Failed to save photo URL:", firestoreErr.message);
      }
      
      toast({
        title: "Photo Uploaded",
        description: "Your photo has been saved to the cloud!",
      });
    } else {
      const savedProfile = localStorage.getItem("temp_profile");
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        parsed.photoUrl = localUrl;
        parsed.avatarUrl = localUrl;
        localStorage.setItem("temp_profile", JSON.stringify(parsed));
        console.log("[PHOTO] Saved local preview URL to localStorage");
      }
      
      toast({
        title: "Photo Ready",
        description: "Photo saved locally. Cloud sync will retry on next save.",
      });
    }

    setIsUploading(false);
  };

  const handleAudioUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log("[AUDIO] ===================");
    console.log("[AUDIO] Uploading voice intro:", file.name, "Size:", file.size);
    setIsUploadingAudio(true);

    try {
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await signInAnonymously(auth);
          user = cred.user;
        } catch (authErr) {
          console.error("[AUDIO] Auth error:", authErr);
        }
      }

      if (user) {
        const storageRef = ref(storage, `voice-intros/${user.uid}/${Date.now()}_${file.name}`);
        console.log("[AUDIO] Uploading to Firebase Storage...");
        
        await uploadBytes(storageRef, file);
        const downloadUrl = await getDownloadURL(storageRef);
        
        console.log("[AUDIO] SUCCESS: Upload complete");
        console.log("[AUDIO] URL:", downloadUrl);
        
        setEditVoiceIntroUrl(downloadUrl);
        
        try {
          console.log("[FIRESTORE] Saving voice intro URL immediately...");
          const docRef = doc(db, "profiles", user.uid);
          await setDoc(docRef, {
            voiceIntroUrl: downloadUrl,
            updatedAt: serverTimestamp()
          }, { merge: true });
          console.log("[FIRESTORE] SUCCESS: Voice intro URL saved");
        } catch (firestoreErr: any) {
          console.warn("[FIRESTORE] Failed to save voice URL:", firestoreErr.message);
        }
        
        toast({
          title: "Voice Intro Uploaded",
          description: "Your voice introduction has been saved!",
        });
      }
    } catch (err: any) {
      console.error("[AUDIO] Upload failed:", err.message || err);
      
      const localUrl = URL.createObjectURL(file);
      console.log("[AUDIO] Using local preview instead");
      setEditVoiceIntroUrl(localUrl);
      
      toast({
        title: "Voice Intro Preview",
        description: "Using local preview (will save when you tap Save)",
        variant: "default"
      });
    }

    setIsUploadingAudio(false);
  };

  const toggleAudioPlayback = () => {
    if (!audioRef.current) return;
    
    if (isPlayingAudio) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      audioRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  const removeVoiceIntro = () => {
    console.log("[AUDIO] Removing voice intro");
    setEditVoiceIntroUrl("");
    toast({
      title: "Voice Intro Removed",
      description: "Your voice introduction has been removed.",
    });
  };

  const startRecording = async () => {
    console.log("[RECORD] ===================");
    console.log("[RECORD] Starting voice recording...");
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        console.log("[RECORD] Recording stopped, processing audio...");
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        stream.getTracks().forEach(track => track.stop());
        
        const localUrl = URL.createObjectURL(audioBlob);
        setEditVoiceIntroUrl(localUrl);
        console.log("[RECORD] Local preview created");
        
        setIsUploadingAudio(true);
        try {
          let user = auth.currentUser;
          if (!user) {
            try {
              const cred = await signInAnonymously(auth);
              user = cred.user;
            } catch (authErr) {
              console.error("[RECORD] Auth error:", authErr);
            }
          }
          
          if (user) {
            const storageRef = ref(storage, `voice-intros/${user.uid}/${Date.now()}_recording.webm`);
            console.log("[RECORD] Uploading to Firebase Storage...");
            
            await uploadBytes(storageRef, audioBlob);
            const downloadUrl = await getDownloadURL(storageRef);
            
            console.log("[RECORD] SUCCESS: Upload complete");
            setEditVoiceIntroUrl(downloadUrl);
            
            try {
              console.log("[FIRESTORE] Saving voice intro URL immediately...");
              const docRef = doc(db, "profiles", user.uid);
              await setDoc(docRef, {
                voiceIntroUrl: downloadUrl,
                updatedAt: serverTimestamp()
              }, { merge: true });
              console.log("[FIRESTORE] SUCCESS: Voice intro URL saved");
            } catch (firestoreErr: any) {
              console.warn("[FIRESTORE] Failed to save voice URL:", firestoreErr.message);
            }
            
            toast({
              title: "Voice Intro Recorded",
              description: "Your voice introduction has been saved!",
            });
          }
        } catch (err: any) {
          console.error("[RECORD] Upload failed:", err.message || err);
          toast({
            title: "Recording Saved Locally",
            description: "Using local preview (will save when you tap Save)",
            variant: "default"
          });
        }
        setIsUploadingAudio(false);
      };
      
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 29) {
            stopRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);
      
      console.log("[RECORD] Recording started");
      toast({
        title: "Recording Started",
        description: "Speak now! Max 30 seconds.",
      });
      
    } catch (err: any) {
      console.error("[RECORD] Failed to start recording:", err.message || err);
      toast({
        title: "Microphone Access Denied",
        description: "Please allow microphone access to record a voice intro.",
        variant: "destructive"
      });
    }
  };

  const stopRecording = () => {
    console.log("[RECORD] Stopping recording...");
    
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    
    setIsRecording(false);
    setRecordingTime(0);
  };

  const handleShareProfile = async () => {
    console.log("[SHARE] ===================");
    console.log("[SHARE] Generating shareable profile link");
    
    const userId = localStorage.getItem("temp_user_id") || "user";
    const shareableLink = `${window.location.origin}/profile/view/${userId}?vetted=true`;
    
    console.log("[SHARE] Link:", shareableLink);
    
    try {
      await navigator.clipboard.writeText(shareableLink);
      console.log("[SHARE] Link copied to clipboard");
      
      toast({
        title: "Profile Link Copied!",
        description: "Share this link with friends to get their feedback on your profile. Friend-vetted profiles get more matches!",
      });
    } catch (err) {
      console.error("[SHARE] Clipboard failed:", err);
      toast({
        title: "Share Your Profile",
        description: `Your shareable link: ${shareableLink}`,
      });
    }
  };

  const handleVerify = async () => {
    console.log("[VERIFY] ===================");
    console.log("[VERIFY] Starting verification simulation");
    setIsVerifying(true);

    await new Promise(resolve => setTimeout(resolve, 2000));

    const updatedProfile = {
      ...profile,
      isVerified: true
    };

    localStorage.setItem("temp_profile", JSON.stringify(updatedProfile));
    console.log("[VERIFY] Saved verified status to localStorage");

    try {
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await signInAnonymously(auth);
          user = cred.user;
        } catch (authErr) {
          console.error("[VERIFY] Auth error:", authErr);
        }
      }

      if (user) {
        console.log("[FIRESTORE] Updating verified status for:", user.uid);
        const docRef = doc(db, "profiles", user.uid);
        await setDoc(docRef, {
          isVerified: true,
          verifiedAt: serverTimestamp()
        }, { merge: true });
        console.log("[FIRESTORE] SUCCESS: Verified status saved");
      }
    } catch (err: any) {
      console.warn("[FIRESTORE] Verification save failed:", err.message || err);
    }

    setProfile(updatedProfile);
    setIsVerifying(false);

    console.log("[VERIFY] Verification complete!");
    toast({
      title: "Verified!",
      description: "Your profile has been verified. You now have a trust badge!",
    });
  };

  const handleSave = async () => {
    console.log("[SAVE] ===================");
    console.log("[SAVE] Starting profile save");
    console.log("[SAVE] Age:", editAge);
    console.log("[SAVE] Location:", editLocation);
    console.log("[SAVE] Bio:", editBio);
    console.log("[SAVE] Interests:", editInterests);
    console.log("[SAVE] Values:", editValues);
    console.log("[SAVE] Photo URL:", editPhotoUrl ? "SET" : "NOT SET");
    console.log("[SAVE] Country:", editCountry);
    console.log("[SAVE] Languages:", editLanguages);
    console.log("[SAVE] Voice Intro:", editVoiceIntroUrl ? "SET" : "NOT SET");
    console.log("[SAVE] Gender:", editGender);
    console.log("[SAVE] Gender Preference:", editGenderPreference);
    
    setIsSaving(true);

    const updatedProfile: ProfileData = {
      ...profile,
      age: editAge,
      location: editLocation,
      bio: editBio,
      interests: editInterests,
      values: editValues,
      photoUrl: editPhotoUrl || undefined,
      avatarUrl: editPhotoUrl || profile?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`,
      country: editCountry || undefined,
      languages: editLanguages.length > 0 ? editLanguages : undefined,
      voiceIntroUrl: editVoiceIntroUrl || undefined,
      gender: editGender || undefined,
      genderPreference: editGenderPreference.length > 0 ? editGenderPreference : ["all"]
    };

    localStorage.setItem("temp_profile", JSON.stringify(updatedProfile));
    console.log("[SAVE] Saved to localStorage");

    try {
      let user = auth.currentUser;
      if (!user) {
        try {
          const cred = await signInAnonymously(auth);
          user = cred.user;
        } catch (authErr) {
          console.error("[SAVE] Auth error during save:", authErr);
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
    
    console.log("[SAVE] Profile save complete");
    toast({
      title: "Profile Updated",
      description: "Your changes have been saved successfully!",
    });
  };

  const getDisplayPhoto = () => {
    if (isEditing && editPhotoUrl) return editPhotoUrl;
    return profile?.photoUrl || profile?.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=default";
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
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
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
                <CardTitle className="text-lg">Profile Photo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-muted border-2 border-primary/20">
                      {isUploading ? (
                        <div className="w-full h-full flex items-center justify-center">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                      ) : (
                        <img 
                          src={getDisplayPhoto()}
                          alt="Your avatar"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <Button
                      size="icon"
                      variant="secondary"
                      className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      data-testid="button-upload-photo"
                    >
                      <Camera className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Upload a photo</p>
                    <p className="text-xs text-muted-foreground">JPG, PNG up to 5MB</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      data-testid="button-choose-file"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Choose File
                    </Button>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                  data-testid="input-file-photo"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Basic Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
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
                <CardTitle className="text-lg">Interests (tap to select)</CardTitle>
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
                <CardTitle className="text-lg">Core Values (tap to select)</CardTitle>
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

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Country</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {ALL_COUNTRIES.map((country) => (
                    <Badge 
                      key={country}
                      variant={editCountry === country ? "default" : "outline"}
                      className={`cursor-pointer ${editCountry === country ? "" : "opacity-60"}`}
                      onClick={() => {
                        console.log("[PROFILE] Set country:", country);
                        setEditCountry(editCountry === country ? "" : country);
                      }}
                      data-testid={`badge-country-${country.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      {editCountry === country && <Check className="h-3 w-3 mr-1" />}
                      {country}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Languages (tap to select)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {ALL_LANGUAGES.map((language) => (
                    <Badge 
                      key={language}
                      variant={editLanguages.includes(language) ? "default" : "outline"}
                      className={`cursor-pointer ${editLanguages.includes(language) ? "" : "opacity-60"}`}
                      onClick={() => toggleLanguage(language)}
                      data-testid={`badge-language-${language.toLowerCase()}`}
                    >
                      {editLanguages.includes(language) && <Check className="h-3 w-3 mr-1" />}
                      {language}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Your Gender
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  How do you identify? Select all that apply.
                </p>
                <div className="flex flex-wrap gap-2">
                  {YOUR_GENDER_OPTIONS.map((option) => (
                    <Badge 
                      key={option.value}
                      variant={editGender.includes(option.value) ? "default" : "outline"}
                      className={`cursor-pointer ${editGender.includes(option.value) ? "" : "opacity-60"}`}
                      onClick={() => toggleGender(option.value)}
                      data-testid={`badge-gender-${option.value}`}
                    >
                      {editGender.includes(option.value) && <Check className="h-3 w-3 mr-1" />}
                      {option.label}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  Show Me (Gender Preference)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  Select who you'd like to see in your matches
                </p>
                <div className="flex flex-wrap gap-2">
                  {GENDER_PREF_OPTIONS.map((option) => (
                    <Badge 
                      key={option.value}
                      variant={editGenderPreference.includes(option.value) ? "default" : "outline"}
                      className={`cursor-pointer ${editGenderPreference.includes(option.value) ? "" : "opacity-60"}`}
                      onClick={() => toggleGenderPreference(option.value)}
                      data-testid={`badge-gender-pref-${option.value}`}
                    >
                      {editGenderPreference.includes(option.value) && <Check className="h-3 w-3 mr-1" />}
                      {option.label}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Voice Introduction
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Record or upload a short audio intro (max 30 seconds) so others can hear your voice.
                </p>
                
                {isRecording ? (
                  <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
                    <div className="w-3 h-3 bg-destructive rounded-full animate-pulse" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-destructive">Recording...</p>
                      <p className="text-xs text-muted-foreground">{recordingTime}s / 30s max</p>
                    </div>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={stopRecording}
                      data-testid="button-stop-recording"
                    >
                      <Square className="h-4 w-4" />
                    </Button>
                  </div>
                ) : editVoiceIntroUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md">
                    <audio 
                      ref={audioRef} 
                      src={editVoiceIntroUrl} 
                      onEnded={() => setIsPlayingAudio(false)}
                      className="hidden"
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={toggleAudioPlayback}
                      disabled={isUploadingAudio}
                      data-testid="button-play-voice-edit"
                    >
                      {isUploadingAudio ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isPlayingAudio ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {isUploadingAudio ? "Uploading..." : "Voice intro ready"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isUploadingAudio ? "Please wait..." : "Click play to preview"}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={removeVoiceIntro}
                      disabled={isUploadingAudio}
                      data-testid="button-remove-voice"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <Button
                        variant="default"
                        onClick={startRecording}
                        disabled={isUploadingAudio}
                        data-testid="button-record-voice"
                      >
                        <Mic className="h-4 w-4 mr-2" />
                        Record Voice
                      </Button>
                      <span className="text-muted-foreground">or</span>
                      <Button
                        variant="outline"
                        onClick={() => audioInputRef.current?.click()}
                        disabled={isUploadingAudio}
                        data-testid="button-upload-voice"
                      >
                        {isUploadingAudio ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2" />
                        )}
                        Upload File
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">MP3, WAV, M4A (max 30 seconds)</p>
                  </div>
                )}
                
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={handleAudioUpload}
                  data-testid="input-file-audio"
                />
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-24 h-24 rounded-full overflow-hidden bg-muted border-2 border-primary/20 shrink-0">
                    <img 
                      src={getDisplayPhoto()}
                      alt="Your avatar"
                      className="w-full h-full object-cover"
                      data-testid="img-profile-avatar"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-2xl font-bold" data-testid="text-profile-name">Your Profile</h2>
                      {profile.isVerified && (
                        <Badge className="bg-green-500/10 text-green-600 border-green-500/20" data-testid="badge-verified">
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

            {profile.voiceIntroUrl && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Mic className="h-5 w-5" />
                    Voice Introduction
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-md">
                    <audio 
                      ref={audioRef} 
                      src={profile.voiceIntroUrl} 
                      onEnded={() => setIsPlayingAudio(false)}
                      className="hidden"
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={toggleAudioPlayback}
                      data-testid="button-play-voice-view"
                    >
                      {isPlayingAudio ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Listen to voice intro</p>
                      <p className="text-xs text-muted-foreground">Hear what they sound like</p>
                    </div>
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
                    <Button 
                      size="sm" 
                      onClick={handleVerify}
                      disabled={isVerifying}
                      data-testid="button-verify"
                    >
                      {isVerifying ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        "Verify Now"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-blue-500/20 bg-blue-500/5">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Friend-Vetted Mode
                    </h3>
                    <p className="text-sm text-blue-600/80 dark:text-blue-400/80 mt-1">
                      Share your profile with friends for feedback. Vetted profiles are more trustworthy!
                    </p>
                  </div>
                  <Button 
                    size="sm"
                    variant="outline"
                    className="border-blue-500/30 text-blue-600 dark:text-blue-400"
                    onClick={handleShareProfile}
                    data-testid="button-share-profile"
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Share Link
                  </Button>
                </div>
              </CardContent>
            </Card>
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
