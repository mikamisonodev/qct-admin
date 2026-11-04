import Image from "next/image";

import loginPageBackground from "@/assets/login-page.jpg";

const Layout = ({ children }: LayoutProps<"/auth">) => {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center relative">
            <Image src={loginPageBackground} className="-z-1" alt="Login background" fill />
            {children}
        </div>
    );
};

export default Layout;
