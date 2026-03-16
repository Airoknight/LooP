"use client";

import { useState, useEffect } from "react";
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../../lib/firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";

export default function LoginPage() {
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    useEffect(() => {
        // Redirect if already logged in
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                router.push("/");
            }
        });
        return () => unsubscribe();
    }, [router]);

    const handleGoogleLogin = async () => {
        setLoading(true);
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            // Check if user exists in Firestore
            const userRef = doc(db, "users", user.uid);
            const userSnap = await getDoc(userRef);

            if (!userSnap.exists()) {
                // Create new user profile in Firestore
                await setDoc(userRef, {
                    uid: user.uid,
                    name: user.displayName,
                    email: user.email,
                    photoURL: user.photoURL,
                    score: 10, // Starting knowledge score
                    createdAt: new Date().toISOString(),
                });
            }

            router.push("/");
        } catch (error) {
            console.error("Login Error:", error);
            alert("Failed to log in. Please try again or check console for details.");
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f9f9ff] flex flex-col items-center justify-center p-4 relative overflow-hidden">
            {/* Decorative Background */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] hero-gradient opacity-10 rounded-full blur-[80px] -mr-40 -mt-20 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] secondary-gradient opacity-10 rounded-full blur-[80px] -ml-20 -mb-20 pointer-events-none" />

            <div className="bg-white rounded-3xl p-10 max-w-sm w-full editorial-shadow relative z-10 flex flex-col items-center text-center">
                {/* Logo */}
                <h1 className="font-headline font-extrabold text-5xl text-[#191c23] tracking-tight mb-2">
                    Loop
                </h1>
                <p className="text-[#414754] text-sm mb-10 leading-relaxed">
                    The exclusive college knowledge network. Connect, build, and share ideas.
                </p>

                <button
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="w-full relative group"
                >
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-[#005bbf] to-[#7531ff] rounded-full blur opacity-30 group-hover:opacity-50 transition duration-500"></div>
                    <div className="relative flex items-center justify-center gap-3 bg-white border border-[#c1c6d6]/40 px-6 py-4 rounded-full hover:bg-[#f2f3fd] transition-all disabled:opacity-70 disabled:cursor-not-allowed">
                        {loading ? (
                            <span className="material-symbols-outlined animate-spin text-[#414754]">sync</span>
                        ) : (
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                        )}
                        <span className="font-bold text-[#191c23] text-sm group-hover:text-[#005bbf] transition-colors">
                            {loading ? "Signing in..." : "Continue with Google"}
                        </span>
                    </div>
                </button>

                <p className="mt-8 text-[11px] text-[#414754]/60 font-medium">
                    By signing in, you agree to our Terms of Service & Privacy Policy.
                </p>
            </div>
        </div>
    );
}
