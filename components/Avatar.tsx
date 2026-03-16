"use client";

// Generates a deterministic color+initials avatar from a name string
function hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
        hash = hash & hash;
    }
    return Math.abs(hash);
}

const AVATAR_COLORS = [
    ["#005bbf", "#d8e2ff"],  // primary
    ["#5b00df", "#e8ddff"],  // secondary
    ["#006d2a", "#8ffa9b"],  // tertiary
    ["#1a73e8", "#d8e2ff"],  // blue
    ["#7531ff", "#eadfff"],  // purple
    ["#16893a", "#8ffa9b"],  // green
];

interface AvatarProps {
    name: string;
    size?: number;
    className?: string;
}

export default function Avatar({ name, size = 40, className = "" }: AvatarProps) {
    const hash = hashCode(name);
    const [bg, text] = AVATAR_COLORS[hash % AVATAR_COLORS.length];
    const initials = name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    return (
        <div
            style={{
                width: size,
                height: size,
                backgroundColor: text,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                cursor: "pointer",
                position: "relative",
                overflow: "hidden",
                border: `2px solid ${bg}30`,
                boxShadow: `0 2px 8px ${bg}30`,
            }}
            className={`transition-transform hover:scale-105 ${className}`}
        >
            <span
                style={{
                    color: bg,
                    fontSize: size * 0.37,
                    fontWeight: 800,
                    fontFamily: "Manrope, sans-serif",
                    lineHeight: 1,
                    userSelect: "none",
                }}
            >
                {initials}
            </span>
        </div>
    );
}
