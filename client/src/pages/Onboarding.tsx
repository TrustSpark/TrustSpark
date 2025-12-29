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
import trustsparkLogo from "@assets/trustspark_logo_1766979946297.jpg";

const formSchema = z.object({
  age: z.coerce.number().min(18, "Must be at least 18"),
  location: z.string().min(1, "Location is required"),
  bio: z.string().optional(),
  gender: z.array(z.string()).min(1, "Select at least one gender identity"),
  interests: z.array(z.string()).min(1, "Select at least one interest"),
  values: z.array(z.string()).min(1, "Select at least one value"),
  avatarUrl: z.string().optional(),
  genderPreference: z.array(z.string()).optional(),
});

type FormData = z.infer<typeof formSchema>;

const INTERESTS = ["Hiking", "Reading", "Cooking", "Travel", "Music", "Art", "Tech", "Gaming"];
const VALUES = ["Honesty", "Family", "Ambition", "Empathy", "Adventure", "Creativity", "Sustainability"];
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
const TOTAL_STEPS = 5;

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const { register, handleSubmit, setValue, watch, getValues, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      age: undefined,
      location: "",
      bio: "",
      gender: [],
      interests: [],
      values: [],
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`,
      genderPreference: ["all"],
    }
  });

  const watchedGender = watch("gender") || [];
  const watchedInterests = watch("interests") || [];
  const watchedValues = watch("values") || [];
  const watchedGenderPreference = watch("genderPreference") || ["all"];

  const toggleGender = (gender: string) => {
    const current = watchedGender;
    const updated = current.includes(gender)
      ? current.filter(g => g !== gender)
      : [...current, gender];
    setValue("gender", updated);
    setStepError(null);
  };

  const toggleItem = (field: "interests" | "values", item: string) => {
    const current = field === "interests" ? watchedInterests : watchedValues;
    const updated = current.includes(item)
      ? current.filter(i => i !== item)
      : [...current, item];
    setValue(field, updated);
    setStepError(null);
  };

  const toggleGenderPreference = (pref: string) => {
    if (pref === "all") {
      setValue("genderPreference", ["all"]);
    } else {
      const current = watchedGenderPreference.filter(p => p !== "all");
      if (current.includes(pref)) {
        const result = current.filter(p => p !== pref);
        setValue("genderPreference", result.length === 0 ? ["all"] : result);
      } else {
        setValue("genderPreference", [...current, pref]);
      }
    }
    setStepError(null);
  };

  const validateStep1 = (): boolean => {
    const values = getValues();
    if (!values.age || values.age < 18) {
      setStepError("Please enter a valid age (18+)");
      return false;
    }
    if (!values.location || values.location.trim() === "") {
      setStepError("Please enter your location");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (watchedGender.length === 0) {
      setStepError("Please select at least one gender identity");
      return false;
    }
    return true;
  };

  const validateStep3 = (): boolean => {
    if (watchedInterests.length === 0) {
      setStepError("Please select at least one interest");
      return false;
    }
    return true;
  };

  const validateStep4 = (): boolean => {
    if (watchedValues.length === 0) {
      setStepError("Please select at least one value");
      return false;
    }
    return true;
  };

  const validateStep5 = (): boolean => {
    if (watchedGenderPreference.length === 0) {
      setStepError("Please select at least one preference");
      return false;
    }
    return true;
  };

  const onSubmit = async (data: FormData) => {
    console.log("[FINISH_PROFILE] ========================================");
    console.log("[FINISH_PROFILE] Step 1: Finish Profile button clicked");
    console.log("[FINISH_PROFILE] Form data received:", JSON.stringify(data, null, 2));
    
    console.log("[FINISH_PROFILE] Step 2: Validating gender preferences...");
    if (!validateStep5()) {
      console.log("[FINISH_PROFILE] FAILED: No gender preference selected");
      return;
    }
    console.log("[FINISH_PROFILE] Validation passed");
    
    setIsSubmitting(true);
    let saveSuccess = false;
    let userId: string | null = null;

    const profileData = {
      age: data.age,
      location: data.location,
      bio: data.bio || "",
      gender: data.gender,
      interests: data.interests,
      values: data.values,
      avatarUrl: data.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`,
      genderPreference: data.genderPreference || ["all"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    console.log("[FINISH_PROFILE] Step 3: Profile data prepared:", JSON.stringify(profileData, null, 2));

    console.log("[FINISH_PROFILE] Step 4: Checking Firebase auth...");
    try {
      let user = auth.currentUser;
      console.log("[FINISH_PROFILE] Current user:", user?.uid || "none");

      if (!user) {
        console.log("[FINISH_PROFILE] Step 4a: No user, attempting anonymous sign-in...");
        const userCredential = await signInAnonymously(auth);
        user = userCredential.user;
        console.log("[FINISH_PROFILE] Anonymous sign-in SUCCESS, UID:", user.uid);
      }

      userId = user.uid;
      localStorage.setItem("temp_user_id", userId);
      console.log("[FINISH_PROFILE] User ID stored:", userId);

      console.log("[FINISH_PROFILE] Step 5: Saving to Firestore...");
      await setDoc(doc(db, "profiles", userId), profileData);
      console.log("[FINISH_PROFILE] Firestore save SUCCESS");
      saveSuccess = true;
    } catch (firestoreErr: any) {
      console.error("[FINISH_PROFILE] Firestore save FAILED:", firestoreErr?.message || firestoreErr);
    }

    console.log("[FINISH_PROFILE] Step 6: Saving to localStorage (backup)...");
    try {
      localStorage.setItem("temp_profile", JSON.stringify(profileData));
      console.log("[FINISH_PROFILE] localStorage save SUCCESS");
      if (!saveSuccess) {
        saveSuccess = true;
      }
    } catch (localErr: any) {
      console.error("[FINISH_PROFILE] localStorage save FAILED:", localErr?.message || localErr);
    }

    setIsSubmitting(false);

    console.log("[FINISH_PROFILE] Step 7: Checking save result...");
    if (saveSuccess) {
      console.log("[FINISH_PROFILE] Save successful, redirecting to /matching");
      setLocation("/matching");
    } else {
      console.error("[FINISH_PROFILE] CRITICAL: Both Firestore and localStorage failed!");
      alert("Failed to save profile. Please try again.");
    }
    console.log("[FINISH_PROFILE] ========================================");
  };

  const nextStep = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setStepError(null);
    
    console.log(`Next clicked on step ${step}`);
    
    if (step === 1 && !validateStep1()) {
      console.log("Step 1 validation failed");
      return;
    }
    
    if (step === 2 && !validateStep2()) {
      console.log("Step 2 validation failed");
      return;
    }
    
    if (step === 3 && !validateStep3()) {
      console.log("Step 3 validation failed");
      return;
    }
    
    if (step === 4 && !validateStep4()) {
      console.log("Step 4 validation failed");
      return;
    }
    
    console.log(`Moving from step ${step} to step ${step + 1}`);
    setStep(s => s + 1);
  };
  
  const prevStep = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setStepError(null);
    console.log(`Back clicked, moving from step ${step} to step ${step - 1}`);
    setStep(s => s - 1);
  };

  const stepLabels = ["Basics", "Your Gender", "Interests", "Values", "Preferences"];

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col justify-center max-w-md mx-auto">
      <div className="flex justify-center mb-6">
        <img 
          src={trustsparkLogo} 
          alt="TrustSpark" 
          className="h-16 w-auto object-contain"
          data-testid="img-logo"
        />
      </div>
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
          {step === 2 && "Your Gender"}
          {step === 3 && "What are you into?"}
          {step === 4 && "Core Values"}
          {step === 5 && "Who do you want to meet?"}
        </h2>
        <p className="text-muted-foreground mt-2">
          {step === 1 && "Let's start with the basics."}
          {step === 2 && "How do you identify? Select all that apply."}
          {step === 3 && "Pick your interests."}
          {step === 4 && "Select values that matter to you."}
          {step === 5 && "Select who you'd like to see."}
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
            {YOUR_GENDER_OPTIONS.map(option => (
              <button
                key={option.value}
                type="button"
                data-testid={`button-gender-${option.value}`}
                onClick={() => toggleGender(option.value)}
                className={clsx(
                  "p-4 rounded-xl text-sm font-semibold transition-all duration-200 border-2",
                  watchedGender.includes(option.value)
                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                    : "border-transparent bg-white dark:bg-muted shadow-sm hover:border-primary/20 text-muted-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        {step === 3 && (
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

        {step === 4 && (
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

        {step === 5 && (
          <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-right-8 duration-300">
            {GENDER_PREF_OPTIONS.map(option => (
              <button
                key={option.value}
                type="button"
                data-testid={`button-gender-pref-${option.value}`}
                onClick={() => toggleGenderPreference(option.value)}
                className={clsx(
                  "p-4 rounded-xl text-sm font-semibold transition-all duration-200 border-2",
                  watchedGenderPreference.includes(option.value)
                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                    : "border-transparent bg-white dark:bg-muted shadow-sm hover:border-primary/20 text-muted-foreground"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        {stepError && (
          <p className="text-destructive text-sm text-center animate-in fade-in" data-testid="text-step-error">
            {stepError}
          </p>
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
