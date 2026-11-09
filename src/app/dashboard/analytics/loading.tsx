import { AnalyticsPageSkeleton } from "@/app/dashboard/analytics/page";
import AppSidebarHeader from "@/components/app-sidebar-header";

const Loading = () => {
    return (
        <div className="flex flex-1 flex-col">
            <AppSidebarHeader title="Analytics" />
            <AnalyticsPageSkeleton />
        </div>
    );
};

export default Loading;
