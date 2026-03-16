"use client";

import { useEffect, useState } from "react";

interface ConfettiProps {
    active: boolean;
    onDone?: () => void;
}

const COLORS = ["#005bbf", "#5b00df", "#1a73e8", "#7531ff", "#8ffa9b", "#73dc82", "#adc7ff", "#cfbdff"];

function randomBetween(a: number, b: number) {
    return a + Math.random() * (b - a);
}

export default function Confetti({ active, onDone }: ConfettiProps) {
    const [particles, setParticles] = useState<
        { id: number; x: number; color: string; rotate: number; duration: number; delay: number; size: number }[]
    >([]);

    useEffect(() => {
        if (!active) return;
        const newParticles = Array.from({ length: 60 }, (_, i) => ({
            id: i,
            x: randomBetween(5, 95),
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotate: randomBetween(0, 360),
            duration: randomBetween(1.5, 3),
            delay: randomBetween(0, 0.8),
            size: randomBetween(6, 12),
        }));
        setParticles(newParticles);
        const timer = setTimeout(() => {
            setParticles([]);
            onDone?.();
        }, 4000);
        return () => clearTimeout(timer);
    }, [active]);

    if (!particles.length) return null;

    return (
        <>
            {particles.map((p) => (
                <div
                    key={p.id}
                    className="confetti-particle"
                    style={{
                        left: `${p.x}%`,
                        top: "-20px",
                        width: p.size,
                        height: p.size,
                        backgroundColor: p.color,
                        animationDuration: `${p.duration}s`,
                        animationDelay: `${p.delay}s`,
                        borderRadius: Math.random() > 0.5 ? "50%" : "2px",
                    }}
                />
            ))}
        </>
    );
}
