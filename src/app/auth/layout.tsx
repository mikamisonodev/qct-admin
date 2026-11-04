const Layout = ({ children }: LayoutProps<"/">) => {
    return <div className="flex min-h-screen flex-col items-center justify-center">{children}</div>;
};

export default Layout;
