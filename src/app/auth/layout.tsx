const Layout = ({ children }: LayoutProps<"/auth">) => {
    return <div className="flex min-h-screen flex-col items-center justify-center">{children}</div>;
};

export default Layout;
