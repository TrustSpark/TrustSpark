import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useCreateProfile } from "@/hooks/use-profiles";
import { insertProfileSchema } from "@shared/schema";
import { Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { queryClient } from "@/lib/queryClient";
import { api } from "@shared/routes";
import { auth, db } from "@/lib/firebase";
import { signInAnonymously } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";

// Extended schema for form validation
const formSchema = insertProfileSchema.extend({
  age: z.coerce.number().min(18, "Must be at least 18"),
  avatarUrl: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const INTERESTS = ["Hiking", "Reading", "Cooking", "Travel", "Music", "Art", "Tech", "Gaming"];
const VALUES = ["Honesty", "Family", "Ambition", "Empathy", "Adventure", "Creativity", "Sustainability"];

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const createProfile = useCreateProfile();

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      interests: [],
      values: [],
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`, // Default avatar
    }
  });

  const watchedInterests = watch("interests") || [];
  const watchedValues = watch("values") || [];

  const toggleItem = (field: "interests" | "values", item: string) => {
    const current = field === "interests" ? watchedInterests : watchedValues;
    const updated = current.includes(item)
      ? current.filter(i => i !== item)
      : [...current, item];
    setValue(field, updated);
  };

  const onSubmit = async (data: FormData) => {
    console.log("Starting profile submission with Firebase...");
    try {
      let user = auth.currentUser;
      if (!user) {
        console.log("No user found, signing in anonymously...");
        const userCredential = await signInAnonymously(auth);
        user = userCredential.user;
        console.log("Anonymous sign-in successful:", user.uid);
      }

      console.log("Saving profile data to Firestore...");
      await setDoc(doc(db, "profiles", user.uid), {
        ...data,
        updatedAt: new Date().toISOString()
      });
      console.log("Profile data saved to Firestore successfully");
      
      setLocation("/matching");
    } catch (err) {
      console.error("Firebase submission failed, falling back to local storage:", err);
      try {
        localStorage.setItem("temp_profile", JSON.stringify(data));
        console.log("Profile data saved to local storage fallback");
      } catch (storageErr) {
        console.error("Local storage fallback also failed:", storageErr);
      }
      setLocation("/matching");
    }
  };

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col justify-center max-w-md mx-auto">
      <div className="mb-8">
        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-500 ease-out" 
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
        <h2 className="mt-6 text-3xl font-bold font-display">
          {step === 1 && "Tell us about you"}
          {step === 2 && "What are you into?"}
          {step === 3 && "Core Values"}
        </h2>
        <p className="text-muted-foreground mt-2">
          {step === 1 && "Let's start with the basics."}
          {step === 2 && "Pick at least 3 interests."}
          {step === 3 && "This helps us match you with integrity."}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 flex-1 flex flex-col">
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-8 duration-300">
            <Input 
              label="Age" 
              type="number" 
              placeholder="e.g. 25"
              {...register("age")}
              error={errors.age?.message}
            />
            <Input 
              label="Location" 
              placeholder="e.g. New York, NY"
              {...register("location")}
              error={errors.location?.message}
            />
            <div className="space-y-2">
              <label className="text-sm font-medium ml-1">Bio</label>
              <textarea 
                className="w-full px-4 py-3 rounded-2xl bg-muted/50 border-2 border-transparent focus:outline-none focus:border-primary/20 focus:bg-background h-32 resize-none"
                placeholder="Write a short bio..."
                {...register("bio")}
              />
            </div>
            
            {/* Hidden avatar input for now, using random default */}
            <input type="hidden" {...register("avatarUrl")} />
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-right-8 duration-300">
            {INTERESTS.map(interest => (
              <button
                key={interest}
                type="button"
                onClick={() => toggleItem("interests", interest)}
                className={clsx(
                  "p-4 rounded-xl text-sm font-semibold transition-all duration-200 border-2",
                  watchedInterests.includes(interest)
                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                    : "border-transparent bg-white shadow-sm hover:border-primary/20 text-muted-foreground"
                )}
              >
                {interest}
              </button>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-right-8 duration-300">
            {VALUES.map(value => (
              <button
                key={value}
                type="button"
                onClick={() => toggleItem("values", value)}
                className={clsx(
                  "p-4 rounded-xl text-sm font-semibold transition-all duration-200 border-2",
                  watchedValues.includes(value)
                    ? "border-secondary bg-secondary/5 text-secondary shadow-sm"
                    : "border-transparent bg-white shadow-sm hover:border-secondary/20 text-muted-foreground"
                )}
              >
                {value}
              </button>
            ))}
          </div>
        )}

        <div className="mt-auto pt-6 flex gap-4">
          {step > 1 && (
            <Button type="button" variant="ghost" onClick={prevStep} className="flex-1">
              Back
            </Button>
          )}
          
          {step < 3 ? (
            <Button type="button" onClick={nextStep} className="flex-1 ml-auto">
              Next
            </Button>
          ) : (
            <Button 
              type="submit" 
              isLoading={createProfile.isPending} 
              className="flex-1 ml-auto"
              disabled={watchedValues.length < 1}
            >
              Finish Profile
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
