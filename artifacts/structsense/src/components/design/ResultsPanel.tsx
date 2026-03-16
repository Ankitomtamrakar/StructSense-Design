import { Card } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { CheckCircle2, XCircle, AlertTriangle, Download, Save } from "lucide-react";
import { exportDesignToPDF } from "@/lib/pdf";

interface ResultsPanelProps {
  title: string;
  inputs: any;
  result: any;
  onSave?: () => void;
  isSaving?: boolean;
}

export function ResultsPanel({ title, inputs, result, onSave, isSaving }: ResultsPanelProps) {
  if (!result) return null;

  const handleExport = () => {
    exportDesignToPDF(title, inputs, result);
  };

  // Generic extraction of top level numeric results for the summary cards
  const summaryMetrics = Object.entries(result).filter(([k, v]) => 
    typeof v === 'number' || typeof v === 'string'
  ).filter(([k]) => k !== 'summary' && k !== 'columnType');

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{title} Results</h2>
          <p className="text-muted-foreground mt-1">{result.summary || "Design completed successfully."}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
          {onSave && (
            <button
              onClick={onSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-white bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:transform-none"
            >
              <Save className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Design"}
            </button>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {summaryMetrics.map(([key, value]) => (
          <Card key={key} className="p-5 border shadow-sm hover:shadow-md transition-shadow bg-white">
            <p className="text-sm font-medium text-muted-foreground capitalize">
              {key.replace(/([A-Z])/g, ' $1').trim()}
            </p>
            <div className="mt-2 text-2xl tech-data">
              {typeof value === 'number' ? value.toFixed(2) : value as string}
            </div>
          </Card>
        ))}
      </div>

      {/* SFD / BMD Chart */}
      {result.diagramPoints && result.diagramPoints.length > 0 && (
        <Card className="p-6 border shadow-sm bg-white overflow-hidden">
          <h3 className="text-lg font-bold mb-6">Shear Force & Bending Moment Diagram</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.diagramPoints} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorShear" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMoment" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="x" name="Distance (m)" unit="m" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} stroke="hsl(var(--muted-foreground))" />
                <YAxis yAxisId="left" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} stroke="hsl(var(--muted-foreground))" />
                <YAxis yAxisId="right" orientation="right" tick={{fontSize: 12, fontFamily: 'JetBrains Mono'}} stroke="hsl(var(--muted-foreground))" />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: 'hsl(var(--foreground))' }}
                />
                <Legend iconType="circle" />
                <Area yAxisId="left" type="monotone" dataKey="shear" name="Shear Force (kN)" stroke="hsl(var(--primary))" strokeWidth={2} fillOpacity={1} fill="url(#colorShear)" />
                <Area yAxisId="right" type="monotone" dataKey="moment" name="Bending Moment (kN.m)" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorMoment)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Design Checks */}
      {result.checks && result.checks.length > 0 && (
        <Card className="p-6 border shadow-sm bg-white overflow-hidden">
          <h3 className="text-lg font-bold mb-4">Design Checks</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b">
                <tr>
                  <th className="py-3 px-4 rounded-tl-xl">Check</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actual</th>
                  <th className="py-3 px-4 text-right">Allowable</th>
                  <th className="py-3 px-4">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.checks.map((check: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-medium">{check.name}</td>
                    <td className="py-3 px-4">
                      {check.status === 'pass' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3.5 h-3.5" /> Pass</span>}
                      {check.status === 'fail' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200"><XCircle className="w-3.5 h-3.5" /> Fail</span>}
                      {check.status === 'warning' && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200"><AlertTriangle className="w-3.5 h-3.5" /> Warning</span>}
                    </td>
                    <td className="py-3 px-4 text-right tech-data">{check.actual?.toFixed(2) || '-'} {check.unit}</td>
                    <td className="py-3 px-4 text-right tech-data">{check.allowable?.toFixed(2) || '-'} {check.unit}</td>
                    <td className="py-3 px-4 text-muted-foreground">{check.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Reinforcement */}
      {result.reinforcement && result.reinforcement.length > 0 && (
        <Card className="p-6 border shadow-sm bg-white overflow-hidden">
          <h3 className="text-lg font-bold mb-4">Reinforcement Details</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b">
                <tr>
                  <th className="py-3 px-4 rounded-tl-xl">Location</th>
                  <th className="py-3 px-4 text-center">Dia (mm)</th>
                  <th className="py-3 px-4 text-center">Provision</th>
                  <th className="py-3 px-4 text-right">Area (mm²)</th>
                  <th className="py-3 px-4 rounded-tr-xl">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.reinforcement.map((bar: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-medium">{bar.location}</td>
                    <td className="py-3 px-4 text-center tech-data">{bar.diameter}</td>
                    <td className="py-3 px-4 text-center tech-data">
                      {bar.count ? `${bar.count} bars` : (bar.spacing ? `@ ${bar.spacing} c/c` : '-')}
                    </td>
                    <td className="py-3 px-4 text-right tech-data text-primary">{bar.area.toFixed(2)}</td>
                    <td className="py-3 px-4 text-muted-foreground">{bar.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

    </div>
  );
}
