import { useState } from "react";
import type { IdeationConcept } from "@/hooks/use-ideation";
import { Card } from "@aery/ui/components/card";
import { Button } from "@aery/ui/components/button";
import { Badge } from "@aery/ui/components/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@aery/ui/components/tooltip";
import {
  Trophy,
  Lightbulb,
  ExternalLink,
  Info,
  ArrowRight,
} from "lucide-react";
import {
  AISparkleMicro,
  AISparkleMini,
} from "@/components/onboarding/icons/ai-sparkle";
import { cn } from "@aery/ui/lib/utils";
import { RegenerateDialog } from "@/components/onboarding/common/regenerate-dialog";
import { useMutation } from "convex/react";
import { api } from "@aery/backend/_generated/api";
import type { Id } from "@aery/backend/_generated/dataModel";
import { useLocation, useNavigate } from "react-router";
import { toast } from "@aery/ui/components/sonner";

type IdeationResultsProps = {
  concepts: ReadonlyArray<IdeationConcept>;
  businessProfileId?: Id<"businessProfiles">;
  ideationId?: Id<"quizIdeations">;
  onSelect?: (concept: IdeationConcept) => void;
  onStartOver?: () => void;
  onRegenerate?: (tweak?: string) => void;
};

export function IdeationResults({
  concepts,
  businessProfileId,
  ideationId,
  onSelect,
  onStartOver,
  onRegenerate,
}: IdeationResultsProps) {
  const [selectedConcept, setSelectedConcept] =
    useState<IdeationConcept | null>(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Set<string>>(
    new Set(),
  );
  const [creating, setCreating] = useState(false);
  const createMinimalQuiz = useMutation(
    api.quizzes.mutations.createMinimalQuiz,
  );
  const navigate = useNavigate();
  const location = useLocation();

  const getRibbonConfig = (
    slot: IdeationConcept["slot"],
  ): {
    label: string;
    // Accept any React component for icon
    icon: React.ComponentType<{ className?: string }> | null;
    className: string;
  } => {
    switch (slot) {
      case "best":
        return {
          label: "Recommended",
          icon: Trophy,
          className: "bg-amber-100 text-amber-800 border-amber-200",
        };
      case "runner_up":
        return {
          label: "Runner-up",
          icon: null,
          className: "bg-blue-100 text-blue-800 border-blue-200",
        };
      case "creative":
        return {
          label: "Creative",
          icon: Lightbulb,
          className: "bg-purple-100 text-purple-800 border-purple-200",
        };
      default:
        return { label: "", icon: null, className: "" };
    }
  };

  const getDomainFromUrl = (url: string) => {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return url;
    }
  };

  const isExpanded = (title: string) => expandedDescriptions.has(title);
  const toggleDescription = (title: string) => {
    const next = new Set(expandedDescriptions);
    if (next.has(title)) next.delete(title);
    else next.add(title);
    setExpandedDescriptions(next);
  };

  const Description = ({ title, text }: { title: string; text: string }) => {
    const expanded = isExpanded(title);
    const needsExpansion = text.length > 300;
    const visibleText = expanded
      ? text
      : text.slice(0, 300) + (needsExpansion ? "…" : "");
    const parts = visibleText.split("**");
    return (
      <div className="text-sm text-muted-foreground mb-6 leading-relaxed">
        <div className="mb-2">
          {parts.map((p, i) =>
            i % 2 === 1 ? (
              <strong key={i}>{p}</strong>
            ) : (
              <span key={i}>{p}</span>
            ),
          )}
        </div>
        {needsExpansion && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleDescription(title);
            }}
            className="text-primary hover:text-primary/80 text-sm font-medium"
          >
            {expanded ? "Read less" : "Read more"}
          </button>
        )}
      </div>
    );
  };

  const IdeaCard = ({ concept }: { concept: IdeationConcept }) => {
    const ribbon = getRibbonConfig(concept.slot);
    const RibbonIcon = ribbon.icon;
    const isSelected = selectedConcept?.title === concept.title;
    return (
      <Card
        key={concept.title}
        className={
          "relative p-7 lg:p-8 cursor-pointer transition-all duration-200 hover:shadow-lg hover:border-solid flex flex-col h-full " +
          (isSelected
            ? "ring-1 ring-primary/60 border-primary/60"
            : "border-border/50 hover:border-border") +
          (concept.slot === "best" ? " ring-1 ring-amber-200/50" : "")
        }
        onClick={() => setSelectedConcept(concept)}
      >
        <div className="mb-3">
          <Badge
            variant="secondary"
            className={cn(
              "flex items-center text-[0.7rem] gap-1 max-w-fit",
              ribbon.className,
            )}
          >
            {RibbonIcon && <RibbonIcon className="h-3 w-3" />}
            {ribbon.label}
          </Badge>
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {concept.title}
        </h3>

        <Description title={concept.title} text={concept.description} />

        <div className="mt-auto space-y-4">
          {concept.isDynamic && (
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs">
                <Badge
                  variant="secondary"
                  className="bg-emerald-100 text-emerald-800 border-emerald-200 flex items-center gap-1"
                >
                  <AISparkleMicro className="h-3 w-3" />
                  Dynamic
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Personalized results are generated by AI from each user's
                      answers.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              {concept.dynamicDescription && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3 text-xs text-emerald-800 mb-4">
                  {concept.dynamicDescription}
                </div>
              )}
            </div>
          )}

          {concept.supportingStat?.text && (
            <div className="border-l-2 border-primary/20 pl-4 bg-muted/30 py-3 rounded-r-md">
              <blockquote className="text-xs font-medium text-foreground mb-2">
                “{concept.supportingStat.text}”
              </blockquote>
              {concept.supportingStat.source && (
                <a
                  href={concept.supportingStat.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Source: {getDomainFromUrl(concept.supportingStat.source)}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          <Button
            className="w-full"
            variant={isSelected ? "default" : "outline"}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedConcept(concept);
            }}
          >
            {isSelected ? "Selected" : "Select this idea"}
          </Button>
        </div>
      </Card>
    );
  };

  const handleContinue = async () => {
    if (!selectedConcept || creating) return;
    try {
      setCreating(true);
      if (businessProfileId && ideationId) {
        const quizId = await createMinimalQuiz({
          businessProfileId,
          title: selectedConcept.title,
          idea: {
            slot: selectedConcept.slot,
            isDynamic: selectedConcept.isDynamic,
            ideationId,
          },
        });
        // Clean up the ideationId in URL upon creation
        const params = new URLSearchParams(location.search);
        params.delete("ideationId");
        navigate(`/quiz/${quizId}/edit`);
      } else if (onSelect) {
        await Promise.resolve(onSelect(selectedConcept));
      }
    } catch {
      toast.error("Failed to create quiz. Please try again.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="pt-16 pb-24 space-y-6">
        <h1 className="text-3xl mb-6">Here&apos;s what we recommend</h1>
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <AISparkleMini className="h-5 w-5 text-primary mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Aery's AI analyzed your inputs and market data to propose three
              evidence-backed quiz ideas.
            </p>
          </div>
          {onStartOver && onRegenerate ? (
            <div className="shrink-0">
              <RegenerateDialog
                onStartOver={onStartOver}
                onRegenerate={onRegenerate}
              />
            </div>
          ) : null}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {concepts.map((concept) => (
            <IdeaCard key={concept.slot} concept={concept} />
          ))}
        </div>
      </div>

      {selectedConcept && (
        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border p-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Selected:</span>
              <Badge
                variant="secondary"
                className={getRibbonConfig(selectedConcept.slot).className}
              >
                {getRibbonConfig(selectedConcept.slot).label}
              </Badge>
              <span className="font-medium">{selectedConcept.title}</span>
            </div>
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                onClick={handleContinue}
                disabled={creating}
                aria-busy={creating}
                aria-live="polite"
              >
                {creating ? (
                  <>
                    <span
                      className="inline-block h-4 w-4 rounded-full border border-white/60 border-t-white animate-spin"
                      aria-hidden
                    />
                    Creating…
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
