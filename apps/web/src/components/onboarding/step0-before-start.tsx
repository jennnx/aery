import StepTitle from "@/components/onboarding/common/step-title";
import { Input } from "@aery/ui/components/input";
import { Button } from "@aery/ui/components/button";

type Props = {
  businessName: string;
  websiteUrl: string;
  setBusinessName: (value: string) => void;
  setWebsiteUrl: (value: string) => void;
  isValid: boolean;
  onStart: () => void | Promise<void>;
  isStarting?: boolean;
};

export default function Step0BeforeStart({
  businessName,
  websiteUrl,
  setBusinessName,
  setWebsiteUrl,
  isValid,
  onStart,
  isStarting = false,
}: Props) {
  return (
    <>
      <StepTitle html="Tell us about your <strong>business</strong>" />
      <div className="space-y-3 mb-8">
        <Input
          placeholder="Business name"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="text-sm"
        />
        <Input
          placeholder="Website URL (e.g., example.com)"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          className="text-sm"
        />
        <div className="text-xs text-gray-500">
          We’ll use your site to research your business in the background.
        </div>
        <div className="pt-2">
          <Button
            type="button"
            disabled={!isValid || isStarting}
            onClick={onStart}
            className="bg-gray-900 hover:bg-gray-800 text-white px-4 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isStarting ? (
              <>
                <span
                  className="inline-block h-4 w-4 rounded-full border border-white/60 border-t-white animate-spin"
                  aria-hidden
                />
                Starting…
              </>
            ) : (
              "Start research"
            )}
          </Button>
        </div>
      </div>
    </>
  );
}
