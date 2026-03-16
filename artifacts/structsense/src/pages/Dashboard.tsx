import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { 
  Square, Minus, Columns2, Box, 
  ArrowRight, FileStack, Trash2, Loader2, Activity, FolderOpen
} from "lucide-react";
import { useListDesigns, useDeleteDesign } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const modules = [
  { title: "Slab Design", desc: "One-way and two-way slabs", icon: Square, url: "/slab", color: "text-blue-500", bg: "bg-blue-500/10" },
  { title: "Beam Design", desc: "Rectangular beam sections", icon: Minus, url: "/beam", color: "text-indigo-500", bg: "bg-indigo-500/10" },
  { title: "Column Design", desc: "Short and slender columns", icon: Columns2, url: "/column", color: "text-emerald-500", bg: "bg-emerald-500/10" },
  { title: "Footing Design", desc: "Isolated spread footings", icon: Box, url: "/footing", color: "text-orange-500", bg: "bg-orange-500/10" },
];

export default function Dashboard() {
  const { data: designs, isLoading } = useListDesigns();
  const { mutate: deleteDesign, isPending: isDeleting } = useDeleteDesign();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleDelete = (id: number) => {
    if (!confirm("Are you sure you want to delete this design?")) return;
    deleteDesign({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/designs"] });
        toast({ title: "Deleted successfully" });
      }
    });
  };

  const counts = {
    total: designs?.length || 0,
    slab: designs?.filter(d => d.type === "slab").length || 0,
    beam: designs?.filter(d => d.type === "beam").length || 0,
    column: designs?.filter(d => d.type === "column").length || 0,
    footing: designs?.filter(d => d.type === "footing").length || 0,
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header Area */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Engineering Dashboard</h1>
        <p className="text-muted-foreground text-lg">Select a module to start a new IS456 structural design.</p>
      </div>

      {/* Module Quick Starts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {modules.map((mod) => (
          <Link key={mod.title} href={mod.url} className="block group">
            <Card className="p-6 h-full border hover:border-primary/50 hover:shadow-lg transition-all duration-300 bg-white hover:-translate-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110" />
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${mod.bg} ${mod.color}`}>
                <mod.icon className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-foreground">{mod.title}</h3>
              <p className="text-muted-foreground text-sm mt-1 mb-4">{mod.desc}</p>
              <div className="flex items-center text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                Launch Tool <ArrowRight className="w-4 h-4 ml-1" />
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Stats & Recent Designs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Stats Column */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="p-6 bg-gradient-to-br from-sidebar to-sidebar-accent text-white border-0 shadow-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                <FileStack className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-semibold text-lg">Design Summary</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-end border-b border-white/10 pb-4">
                <span className="text-white/70">Total Saved</span>
                <span className="text-3xl font-bold font-mono">{counts.total}</span>
              </div>
              <div className="space-y-2 pt-2">
                {[
                  { label: "Slabs", val: counts.slab, color: "bg-blue-400" },
                  { label: "Beams", val: counts.beam, color: "bg-indigo-400" },
                  { label: "Columns", val: counts.column, color: "bg-emerald-400" },
                  { label: "Footings", val: counts.footing, color: "bg-orange-400" }
                ].map(stat => (
                  <div key={stat.label} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${stat.color}`} />
                      <span className="text-white/80">{stat.label}</span>
                    </div>
                    <span className="font-mono font-medium">{stat.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* Recent Designs Column */}
        <div className="lg:col-span-2">
          <Card className="h-full border shadow-sm bg-white flex flex-col">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Recent Activity
              </h3>
              <Link href="/designs" className="text-sm font-semibold text-primary hover:underline">
                View All
              </Link>
            </div>
            <div className="p-0 flex-1">
              {isLoading ? (
                <div className="flex items-center justify-center h-48">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : designs && designs.length > 0 ? (
                <div className="divide-y divide-border">
                  {designs.slice(0, 5).map(design => (
                    <div key={design.id} className="p-4 px-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center
                          ${design.type === 'slab' ? 'bg-blue-50 text-blue-600' :
                            design.type === 'beam' ? 'bg-indigo-50 text-indigo-600' :
                            design.type === 'column' ? 'bg-emerald-50 text-emerald-600' :
                            'bg-orange-50 text-orange-600'
                          }
                        `}>
                          {design.type === 'slab' && <Square className="w-5 h-5" />}
                          {design.type === 'beam' && <Minus className="w-5 h-5" />}
                          {design.type === 'column' && <Columns2 className="w-5 h-5" />}
                          {design.type === 'footing' && <Box className="w-5 h-5" />}
                        </div>
                        <div>
                          <Link href={`/designs/${design.id}`} className="font-semibold text-foreground hover:text-primary transition-colors block">
                            {design.name}
                          </Link>
                          <div className="text-xs text-muted-foreground flex gap-2 mt-0.5">
                            <span className="uppercase tracking-wider font-medium">{design.type}</span>
                            <span>•</span>
                            <span>{format(new Date(design.createdAt), "MMM d, yyyy")}</span>
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDelete(design.id)}
                        disabled={isDeleting}
                        className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                  <FolderOpen className="w-8 h-8 mb-2 opacity-20" />
                  <p>No designs saved yet.</p>
                </div>
              )}
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
