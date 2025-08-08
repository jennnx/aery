import StepTitle from "@/components/onboarding/common/step-title";
import { Input } from "@workspace/ui/components/input";
import { Button } from "@workspace/ui/components/button";

type Props = {
  businessName: string;
  websiteUrl: string;
  setBusinessName: (value: string) => void;
  setWebsiteUrl: (value: string) => void;
  isValid: boolean;
  onStart: () => void | Promise<void>;
};

export default function Step0BeforeStart({
  businessName,
  websiteUrl,
  setBusinessName,
  setWebsiteUrl,
  isValid,
  onStart,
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
            disabled={!isValid}
            onClick={onStart}
            className="bg-gray-900 hover:bg-gray-800 text-white px-4 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Start research
          </Button>
        </div>
      </div>
    </>
  );
}
