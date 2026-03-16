import { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListDesigns, useDeleteDesign } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  FolderOpen, Search, Trash2, Loader2, ArrowRight,
  Square, Minus, Columns2, Box 
} from "lucide-react";

export default function SavedDesigns() {
  const { data: designs, isLoading } = useListDesigns();
  const { mutate: deleteDesign } = useDeleteDesign();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const handleDelete = (id: number) => {
    if (!confirm("Are you sure you want to delete this design?")) return;
    deleteDesign({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/designs"] });
        toast({ title: "Deleted successfully" });
      }
    });
  };

  const filteredDesigns = designs?.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === "all" || d.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Saved Designs</h1>
          <p className="text-muted-foreground">Manage and export your previously calculated designs.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search designs..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-full md:w-[250px] bg-white"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[140px] bg-white">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="slab">Slabs</SelectItem>
              <SelectItem value="beam">Beams</SelectItem>
              <SelectItem value="column">Columns</SelectItem>
              <SelectItem value="footing">Footings</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="border shadow-sm bg-white overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
            <p>Loading designs...</p>
          </div>
        ) : filteredDesigns && filteredDesigns.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-medium border-b">
                <tr>
                  <th className="py-4 px-6 rounded-tl-xl">Design Name</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6">Date Saved</th>
                  <th className="py-4 px-6 text-right rounded-tr-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDesigns.map((design) => (
                  <tr key={design.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded flex items-center justify-center
                          ${design.type === 'slab' ? 'bg-blue-100 text-blue-600' :
                            design.type === 'beam' ? 'bg-indigo-100 text-indigo-600' :
                            design.type === 'column' ? 'bg-emerald-100 text-emerald-600' :
                            'bg-orange-100 text-orange-600'
                          }
                        `}>
                          {design.type === 'slab' && <Square className="w-4 h-4" />}
                          {design.type === 'beam' && <Minus className="w-4 h-4" />}
                          {design.type === 'column' && <Columns2 className="w-4 h-4" />}
                          {design.type === 'footing' && <Box className="w-4 h-4" />}
                        </div>
                        <span className="font-semibold text-foreground text-base">{design.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="uppercase tracking-wider font-semibold text-xs text-muted-foreground bg-slate-100 px-2 py-1 rounded">
                        {design.type}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-muted-foreground tech-data">
                      {format(new Date(design.createdAt), "MMM dd, yyyy HH:mm")}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/designs/${design.id}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors font-medium">
                          View Results <ArrowRight className="w-4 h-4" />
                        </Link>
                        <button 
                          onClick={() => handleDelete(design.id)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <FolderOpen className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg font-medium text-foreground">No designs found</p>
            <p className="mt-1">Try changing your search or create a new design.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
