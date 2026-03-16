import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AppLayout } from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import SlabDesign from "@/pages/SlabDesign";
import BeamDesign from "@/pages/BeamDesign";
import ColumnDesign from "@/pages/ColumnDesign";
import FootingDesign from "@/pages/FootingDesign";
import SavedDesigns from "@/pages/SavedDesigns";
import ViewDesign from "@/pages/ViewDesign";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/slab" component={SlabDesign} />
      <Route path="/beam" component={BeamDesign} />
      <Route path="/column" component={ColumnDesign} />
      <Route path="/footing" component={FootingDesign} />
      <Route path="/designs" component={SavedDesigns} />
      <Route path="/designs/:id" component={ViewDesign} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppLayout>
            <Router />
          </AppLayout>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
