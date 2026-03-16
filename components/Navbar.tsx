"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Avatar from "./Avatar";
import { useAuth } from "../app/contexts/AuthContext";
import NotificationDropdown from "./NotificationDropdown";

export default function Navbar() {
    const pathname = usePathname();
    const { userProfile } = useAuth();

    return (
        <header className="fixed top-0 left-0 right-0 z-50 glass-nav border-b border-[#c1c6d6]/20">
            <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                {/* Logo */}
                <div className="flex items-center">
                    <h1 className="font-headline font-extrabold text-2xl text-[#191c23] leading-none tracking-tight">Loop</h1>
                </div>

                {/* Desktop search */}
                {pathname !== "/" && pathname !== "/doubts" && (
                    <div className="hidden md:flex items-center bg-[#f2f3fd] rounded-full px-4 py-2.5 gap-2 w-72 border border-[#c1c6d6]/30 transition-all">
                        <span className="material-symbols-outlined text-[#414754] text-xl">search</span>
                        <input
                            type="text"
                            placeholder="Search College Knowledge"
                            className="bg-transparent border-none outline-none text-sm text-[#191c23] placeholder:text-[#414754]/60 w-full font-body"
                        />
                    </div>
                )}

                {/* Right: Notifications + Profile */}
                <div className="flex items-center gap-3">
                    <NotificationDropdown />
                    {/* Profile avatar */}
                    <Link href="/profile">
                        <Avatar name={userProfile?.name || "User"} size={38} />
                    </Link>
                </div>
            </div>
        </header>
    );
}
