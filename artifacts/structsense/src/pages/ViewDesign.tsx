import { useParams, Link } from "wouter";
import { useGetDesign } from "@workspace/api-client-react";
import { ResultsPanel } from "@/components/design/ResultsPanel";
import { Loader2, ArrowLeft } from "lucide-react";

export default function ViewDesign() {
  const { id } = useParams<{ id: string }>();
  const { data: design, isLoading, error } = useGetDesign(Number(id));

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !design) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-destructive mb-2">Design Not Found</h2>
        <p className="text-muted-foreground mb-6">The design you are looking for does not exist or was deleted.</p>
        <Link href="/designs" className="text-primary hover:underline font-medium">
          Return to Saved Designs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <Link href="/designs" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Designs
        </Link>
        <div className="flex items-center gap-3">
          <span className="uppercase tracking-wider font-semibold text-xs text-primary bg-primary/10 px-2.5 py-1 rounded">
            {design.type}
          </span>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">{design.name}</h1>
        </div>
      </div>

      <ResultsPanel 
        title={design.type.charAt(0).toUpperCase() + design.type.slice(1)}
        inputs={design.inputData}
        result={design.resultData}
      />
    </div>
  );
}
