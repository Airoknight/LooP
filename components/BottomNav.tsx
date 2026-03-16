"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
    { href: "/", label: "Home", icon: "home" },
    { href: "/doubts", label: "Doubts", icon: "help_center" },
    { href: "/circles", label: "Circles", icon: "group" },
    { href: "/ideas", label: "Ideas", icon: "lightbulb" },
];

export default function BottomNav() {
    const pathname = usePathname();

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 glass-nav border-t border-[#c1c6d6]/20">
            <div className="max-w-md mx-auto px-6 py-3 flex items-center justify-between">
                {navItems.map((item) => {
                    const isActive = item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex flex-col items-center gap-1 transition-all ${isActive ? "text-[#005bbf]" : "text-[#414754] hover:text-[#005bbf]"
                                }`}
                        >
                            <span
                                className="material-symbols-outlined text-2xl transition-all"
                                style={{
                                    fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                                }}
                            >
                                {item.icon}
                            </span>
                            <span className={`text-[10px] font-${isActive ? "bold" : "medium"} leading-none`}>
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
