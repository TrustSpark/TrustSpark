import { useState, MouseEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { clsx } from "clsx";
import { auth, db } from "@/lib/firebase";
import { signInAnonymously } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";

const formSchema = z.object({
  age: z.coerce.number().min(18, "Must be at least 18"),
  location: z.string().min(1, "Location is required"),
  bio: z.string().optional(),
  interests: z.array(z.string()),
  values: z.array(z.string()),
  avatarUrl: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const INTERESTS = ["Hiking", "Reading", "Cooking", "Travel", "Music", "Art", "Tech", "Gaming"];
const VALUES = ["Honesty", "Family", "Ambition", "Empathy", "Adventure", "Creativity", "Sustainability"];
const TOTAL_STEPS = 3;

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      age: undefined,
      location: "",
      bio: "",
      interests: [],
      values: [],
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`,
    }
  });

  const watchedInterests = watch("interests") || [];
  const watchedValues = watch("values") || [];

  console.log("Current step:", step, "of", TOTAL_STEPS);

  const toggleItem = (field: "interests" | "values", item: string) => {
    const current = field === "interests" ? watchedInterests : watchedValues;
    const updated = current.includes(item)
      ? current.filter(i => i !== item)
      : [...current, item];
    setValue(field, updated);
  };

  const onSubmit = async (data: FormData) => {
    console.log("=== FORM SUBMITTED ===");
    console.log("Form data:", data);
    setIsSubmitting(true);

    try {
      let user = auth.currentUser;
      console.log("Current Firebase user:", user?.uid || "none");

      if (!user) {
        console.log("No user found, attempting anonymous sign-in...");
        try {
          const userCredential = await signInAnonymously(auth);
          user = userCredential.user;
          console.log("Anonymous sign-in successful! UID:", user.uid);
        } catch (authError) {
          console.error("Anonymous sign-in failed:", authError);
          throw authError;
        }
      }

      console.log("Attempting to save profile to Firestore...");
      const profileData = {
        age: data.age,
        location: data.location,
        bio: data.bio || "",
        interests: data.interests,
        values: data.values,
        avatarUrl: data.avatarUrl || "",
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "profiles", user.uid), profileData);
      console.log("Profile saved to Firestore successfully!");

      console.log("Redirecting to /matching...");
      setLocation("/matching");
    } catch (err: any) {
      console.error("=== FIREBASE ERROR ===");
      console.error("Error code:", err?.code);
      console.error("Error message:", err?.message);

      console.log("Falling back to localStorage...");
      try {
        localStorage.setItem("temp_profile", JSON.stringify(data));
        console.log("Profile saved to localStorage successfully");
      } catch (storageErr) {
        console.error("localStorage save failed:", storageErr);
      }

      console.log("Redirecting to /matching despite error...");
      setLocation("/matching");
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Next button clicked, moving from step", step, "to step", step + 1);
    setStep(s => s + 1);
  };
  
  const prevStep = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Back button clicked, moving from step", step, "to step", step - 1);
    setStep(s => s - 1);
  };

  const stepLabels = ["Basics", "Interests", "Values"];

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col justify-center max-w-md mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          {stepLabels.map((label, index) => (
            <div 
              key={label}
              className={clsx(
                "text-xs font-medium transition-colors",
                step > index + 1 ? "text-primary" : step === index + 1 ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {label}
            </div>
          ))}
        </div>
        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-500 ease-out" 
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            data-testid="progress-bar"
          />
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Step {step} of {TOTAL_STEPS}
        </p>
        
        <h2 className="mt-6 text-3xl font-bold font-display">
          {step === 1 && "Tell us about you"}
          {step === 2 && "What are you into?"}
          {step === 3 && "Core Values"}
        </h2>
        <p className="text-muted-foreground mt-2">
          {step === 1 && "Let's start with the basics."}
          {step === 2 && "Pick at least 3 interests."}
          {step === 3 && "Select values that matter to you."}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 flex-1 flex flex-col">
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-8 duration-300">
            <Input 
              label="Age" 
              type="number" 
              placeholder="e.g. 25"
              data-testid="input-age"
              {...register("age")}
              error={errors.age?.message}
            />
            <Input 
              label="Location" 
              placeholder="e.g. New York, NY"
              data-testid="input-location"
              {...register("location")}
              error={errors.location?.message}
            />
            <div className="space-y-2">
              <label className="text-sm font-medium ml-1">Bio</label>
              <textarea 
                className="w-full px-4 py-3 rounded-2xl bg-muted/50 border-2 border-transparent focus:outline-none focus:border-primary/20 focus:bg-background h-32 resize-none"
                placeholder="Write a short bio..."
                data-testid="input-bio"
                {...register("bio")}
              />
            </div>
            <input type="hidden" {...register("avatarUrl")} />
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-right-8 duration-300">
            {INTERESTS.map(interest => (
              <button
                key={interest}
                type="button"
                data-testid={`button-interest-${interest.toLowerCase()}`}
                onClick={() => toggleItem("interests", interest)}
                className={clsx(
                  "p-4 rounded-xl text-sm font-semibold transition-all duration-200 border-2",
                  watchedInterests.includes(interest)
                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                    : "border-transparent bg-white dark:bg-muted shadow-sm hover:border-primary/20 text-muted-foreground"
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
                data-testid={`button-value-${value.toLowerCase()}`}
                onClick={() => toggleItem("values", value)}
                className={clsx(
                  "p-4 rounded-xl text-sm font-semibold transition-all duration-200 border-2",
                  watchedValues.includes(value)
                    ? "border-secondary bg-secondary/5 text-secondary shadow-sm"
                    : "border-transparent bg-white dark:bg-muted shadow-sm hover:border-secondary/20 text-muted-foreground"
                )}
              >
                {value}
              </button>
            ))}
          </div>
        )}

        <div className="mt-auto pt-6 flex gap-4">
          {step > 1 && (
            <Button 
              type="button" 
              variant="ghost" 
              onClick={prevStep} 
              className="flex-1" 
              data-testid="button-back"
            >
              Back
            </Button>
          )}
          
          {step < TOTAL_STEPS ? (
            <Button 
              type="button" 
              onClick={nextStep} 
              className="flex-1 ml-auto" 
              data-testid="button-next"
            >
              Next
            </Button>
          ) : (
            <Button 
              type="submit" 
              isLoading={isSubmitting} 
              className="flex-1 ml-auto"
              data-testid="button-finish-profile"
            >
              Finish Profile
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
