import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Square, 
  Minus, 
  Columns2, 
  Box, 
  FolderOpen,
  Menu,
  Activity
} from "lucide-react";
import { SidebarProvider, SidebarTrigger, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader } from "@/components/ui/sidebar";

const navItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Slab Design", url: "/slab", icon: Square },
  { title: "Beam Design", url: "/beam", icon: Minus },
  { title: "Column Design", url: "/column", icon: Columns2 },
  { title: "Footing Design", url: "/footing", icon: Box },
  { title: "Saved Designs", url: "/designs", icon: FolderOpen },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const style = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "4rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={style}>
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <Sidebar variant="sidebar" collapsible="icon">
          <SidebarHeader className="bg-sidebar p-4 border-b border-sidebar-border">
            <div className="flex items-center gap-3 text-sidebar-foreground px-2 py-1">
              <div className="bg-primary/20 p-2 rounded-lg">
                <Activity className="w-6 h-6 text-primary" />
              </div>
              <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent group-data-[collapsible=icon]:hidden">
                StructSense
              </span>
            </div>
          </SidebarHeader>
          <SidebarContent className="bg-sidebar">
            <SidebarGroup>
              <SidebarGroupLabel className="text-sidebar-foreground/50 text-xs uppercase tracking-wider mt-4 mb-2 ml-2">Engineering Modules</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => {
                    const isActive = location === item.url || (item.url !== "/" && location.startsWith(item.url));
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton 
                          asChild 
                          isActive={isActive}
                          tooltip={item.title}
                          className={`
                            transition-all duration-200 mx-2 my-1 rounded-xl px-3 py-6
                            ${isActive 
                              ? 'bg-primary/15 text-primary hover:bg-primary/25 hover:text-primary font-medium shadow-sm shadow-primary/5' 
                              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                            }
                          `}
                        >
                          <Link href={item.url} className="flex items-center gap-3">
                            <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-sidebar-foreground/50'}`} />
                            <span className="text-[15px]">{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-col flex-1 min-w-0">
          <header className="h-16 flex items-center px-6 border-b bg-white/80 backdrop-blur-md sticky top-0 z-10 shadow-sm shadow-black/5">
            <SidebarTrigger className="hover:bg-accent hover:text-accent-foreground p-2 rounded-md transition-colors" />
            <div className="ml-4 font-medium text-muted-foreground flex items-center gap-2 text-sm">
              <span className="text-primary font-semibold">IS456</span> Toolkit
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
