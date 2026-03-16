import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDesignBeam, useSaveDesign } from "@workspace/api-client-react";
import { ResultsPanel } from "@/components/design/ResultsPanel";
import { Loader2, Calculator, Minus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  span: z.coerce.number().min(0.1, "Minimum span is 0.1m"),
  width: z.coerce.number().min(100, "Minimum width is 100mm"),
  depth: z.coerce.number().min(150, "Minimum depth is 150mm"),
  deadLoad: z.coerce.number().min(0),
  liveLoad: z.coerce.number().min(0),
  fck: z.coerce.number().min(15),
  fy: z.coerce.number().min(250),
  supportCondition: z.enum(["simply-supported", "continuous", "cantilever"]),
  coverClear: z.coerce.number().min(20),
});

type FormValues = z.infer<typeof formSchema>;

export default function BeamDesign() {
  const { toast } = useToast();
  const [result, setResult] = useState<any>(null);
  const [lastInputs, setLastInputs] = useState<FormValues | null>(null);
  
  const { mutate: designBeam, isPending: isDesigning } = useDesignBeam();
  const { mutate: saveDesign, isPending: isSaving } = useSaveDesign();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      span: 5.0,
      width: 230,
      depth: 450,
      deadLoad: 15.0,
      liveLoad: 12.0,
      fck: 25,
      fy: 500,
      supportCondition: "simply-supported",
      coverClear: 25
    }
  });

  const onSubmit = (data: FormValues) => {
    designBeam(
      { data: data as any }, 
      {
        onSuccess: (res) => {
          setResult(res);
          setLastInputs(data);
          toast({ title: "Design Complete", description: "Beam analyzed successfully." });
        },
        onError: (err: any) => {
          toast({ variant: "destructive", title: "Design Failed", description: err.message || "An error occurred" });
        }
      }
    );
  };

  const handleSave = () => {
    if (!result || !lastInputs) return;
    const name = prompt("Enter a name for this design:", `Beam Design - ${new Date().toLocaleDateString()}`);
    if (!name) return;

    saveDesign(
      { data: { name, type: "beam", inputData: lastInputs, resultData: result } },
      {
        onSuccess: () => toast({ title: "Saved successfully!" }),
        onError: () => toast({ variant: "destructive", title: "Failed to save" })
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 mb-8">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Beam Design</h1>
        <p className="text-muted-foreground">Design rectangular RCC beam sections as per IS456.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        <Card className="xl:col-span-4 p-6 border shadow-sm bg-white h-fit">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            
            <div className="space-y-2">
              <Label>Effective Span (m)</Label>
              <Input type="number" step="0.1" {...form.register("span")} className="bg-slate-50 tech-data" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Width (mm)</Label>
                <Input type="number" {...form.register("width")} className="bg-slate-50 tech-data" />
              </div>
              <div className="space-y-2">
                <Label>Overall Depth (mm)</Label>
                <Input type="number" {...form.register("depth")} className="bg-slate-50 tech-data" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Dead Load (kN/m)</Label>
                <Input type="number" step="0.1" {...form.register("deadLoad")} className="bg-slate-50 tech-data" />
              </div>
              <div className="space-y-2">
                <Label>Live Load (kN/m)</Label>
                <Input type="number" step="0.1" {...form.register("liveLoad")} className="bg-slate-50 tech-data" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Concrete (fck)</Label>
                <Select onValueChange={(v) => form.setValue("fck", Number(v))} defaultValue={String(form.getValues("fck"))}>
                  <SelectTrigger className="bg-slate-50 tech-data"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[15, 20, 25, 30, 35, 40].map(v => <SelectItem key={v} value={String(v)}>M{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Steel (fy)</Label>
                <Select onValueChange={(v) => form.setValue("fy", Number(v))} defaultValue={String(form.getValues("fy"))}>
                  <SelectTrigger className="bg-slate-50 tech-data"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[250, 415, 500, 550].map(v => <SelectItem key={v} value={String(v)}>Fe{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Support Condition</Label>
              <Select onValueChange={(v) => form.setValue("supportCondition", v as any)} defaultValue={form.getValues("supportCondition")}>
                <SelectTrigger className="bg-slate-50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="simply-supported">Simply Supported</SelectItem>
                  <SelectItem value="continuous">Continuous</SelectItem>
                  <SelectItem value="cantilever">Cantilever</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Clear Cover (mm)</Label>
              <Input type="number" {...form.register("coverClear")} className="bg-slate-50 tech-data" />
            </div>

            <button 
              type="submit" 
              disabled={isDesigning}
              className="w-full mt-6 flex justify-center items-center gap-2 py-3 px-4 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/25 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:transform-none"
            >
              {isDesigning ? <Loader2 className="w-5 h-5 animate-spin" /> : <Calculator className="w-5 h-5" />}
              {isDesigning ? "Analyzing..." : "Calculate Design"}
            </button>
          </form>
        </Card>

        <div className="xl:col-span-8">
          {result ? (
            <ResultsPanel 
              title="Beam" 
              inputs={lastInputs} 
              result={result} 
              onSave={handleSave} 
              isSaving={isSaving} 
            />
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-muted-foreground bg-slate-50/50 rounded-2xl border border-dashed border-border p-12 text-center">
              <Minus className="w-16 h-16 mb-4 opacity-20" />
              <h3 className="text-lg font-semibold text-foreground">Awaiting Input</h3>
              <p className="max-w-md mt-2">Enter the beam parameters in the form and click calculate to view the design results, reinforcement details, and charts.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
