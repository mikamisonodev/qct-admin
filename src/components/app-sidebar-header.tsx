import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type AppSidebarHeaderProps = Omit<React.ComponentProps<"header">, "title"> & {
    /** Title displayed at the start of the header. */
    title: React.ReactNode;
};

/**
 * Header for the content area next to the sidebar.
 *
 * Place it inside `SidebarInset` so its width automatically adapts to the
 * sidebar width (grows when the sidebar collapses, shrinks when it expands).
 */
const AppSidebarHeader = ({ title, className, children, ...props }: AppSidebarHeaderProps) => {
    return (
        <header
            data-slot="app-sidebar-header"
            className={cn(
                "sticky top-0 z-10 flex h-14 w-full min-w-0 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/60",
                className,
            )}
            {...props}
        >
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-6 my-auto mr-2" />
            <h1 className="min-w-0 truncate text-base font-semibold">{title}</h1>
            {children ? <div className="ml-auto flex shrink-0 items-center gap-2">{children}</div> : null}
        </header>
    );
};

export default AppSidebarHeader;
