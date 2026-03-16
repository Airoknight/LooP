"use client";

import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Avatar from "@/components/Avatar";
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { auth, db } from "../../lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

type Tab = "ideas" | "circles";

export default function ProfilePage() {
    const { userProfile } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<Tab>("ideas");

    const [myIdeas, setMyIdeas] = useState<any[]>([]);
    const [myCircles, setMyCircles] = useState<any[]>([]);

    useEffect(() => {
        if (!userProfile) return;

        const fetchProfileData = async () => {
            try {
                // Fetch User's Ideas
                const ideasQ = query(collection(db, "ideas"), where("authorId", "==", userProfile.uid));
                const ideasSnap = await getDocs(ideasQ);
                setMyIdeas(ideasSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

                // Fetch User's Circles
                const circlesQ = query(collection(db, "circles"), where("members", "array-contains", userProfile.uid));
                const circlesSnap = await getDocs(circlesQ);
                setMyCircles(circlesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

            } catch (error) {
                console.error("Error fetching profile data:", error);
            }
        };

        fetchProfileData();
    }, [userProfile]);

    if (!userProfile) {
        return <div className="min-h-screen bg-[#f9f9ff] flex items-center justify-center font-bold text-[#414754]">Loading Profile...</div>;
    }

    const pct = Math.min((userProfile.score || 0) / 200, 1);
    const circumference = 2 * Math.PI * 50;
    const dashOffset = circumference * (1 - pct);

    return (
        <div className="min-h-screen bg-[#f9f9ff]">
            <Navbar />

            <main className="pt-20 pb-24 max-w-7xl mx-auto px-4 mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Profile Bio Card */}
                    <div className="lg:col-span-8 bg-white rounded-2xl p-8 editorial-shadow relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-48 h-48 hero-gradient opacity-5 rounded-bl-[80px]" />
                        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start relative z-10">
                            {/* Avatar with badge */}
                            <div className="relative flex-shrink-0">
                                <div className="w-28 h-28 rounded-2xl ring-4 ring-[#005bbf]/10 overflow-hidden">
                                    <Avatar name={userProfile.name} size={112} className="!rounded-2xl" />
                                </div>
                                <div className="absolute -bottom-2 -right-2 bg-[#006d2a] text-white px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-lg">
                                    <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                                    Verified
                                </div>
                            </div>
                            {/* Info */}
                            <div className="flex-1 text-center md:text-left">
                                <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
                                    <h1 className="font-headline font-extrabold text-3xl text-[#191c23]">{userProfile.name}</h1>
                                </div>
                                <p className="text-[#414754] font-medium mb-2 flex items-center justify-center md:justify-start gap-2">
                                    <span className="material-symbols-outlined text-sm">mail</span>
                                    {userProfile.email}
                                </p>
                                <p className="text-xs text-[#414754]/60 mb-6 flex items-center justify-center md:justify-start gap-1">
                                    <span className="material-symbols-outlined text-sm">schedule</span>
                                    Joined Loop Community
                                </p>
                                <div className="flex flex-wrap justify-center md:justify-start gap-3">
                                    <button className="hero-gradient text-white px-6 py-2.5 rounded-full font-semibold text-sm hover:shadow-md hover:shadow-[#005bbf]/30 transition-all flex items-center gap-2 active:scale-95">
                                        <span className="material-symbols-outlined text-sm">edit</span>
                                        Edit Profile
                                    </button>
                                    <button 
                                        onClick={async () => {
                                            try { await signOut(auth); router.push("/login"); } 
                                            catch (e) { console.error("Logout failed:", e); }
                                        }}
                                        className="bg-[#f2f3fd] text-[#d32f2f] px-6 py-2.5 rounded-full font-semibold text-sm hover:bg-[#ffebee] transition-all flex items-center gap-2 active:scale-95 border border-transparent hover:border-[#d32f2f]/20"
                                    >
                                        <span className="material-symbols-outlined text-sm">logout</span>
                                        Logout
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Knowledge Score Card */}
                    <div className="lg:col-span-4">
                        <div className="secondary-gradient rounded-2xl p-8 flex flex-col items-center justify-center text-center text-white h-full relative overflow-hidden score-pulse">
                            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,white,transparent)]" />
                            <div className="relative z-10">
                                {/* SVG Ring */}
                                <div className="relative w-32 h-32 mb-4">
                                    <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                                        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="10" />
                                        <circle
                                            cx="60"
                                            cy="60"
                                            r="50"
                                            fill="none"
                                            stroke="white"
                                            strokeWidth="10"
                                            strokeLinecap="round"
                                            strokeDasharray={circumference}
                                            strokeDashoffset={dashOffset}
                                            className="score-ring"
                                            style={{ "--ring-offset": dashOffset } as any}
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="font-headline font-black text-3xl">{userProfile.score || 0}</span>
                                        <span className="text-[10px] opacity-70">pts</span>
                                    </div>
                                </div>
                                <h3 className="text-xs font-bold uppercase tracking-widest opacity-80 mb-2">Knowledge Score</h3>
                            </div>
                        </div>
                    </div>

                    {/* Content Tabs */}
                    <div className="lg:col-span-12 space-y-6">
                        {/* Tab Bar */}
                        <div className="flex gap-6 border-b border-[#c1c6d6]/20 overflow-x-auto no-scrollbar">
                            {([
                                { id: "ideas" as Tab, label: "Ideas Posted", icon: "lightbulb", count: myIdeas.length },
                                { id: "circles" as Tab, label: "Circles Joined", icon: "group", count: myCircles.length },
                            ] as const).map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setActiveTab(t.id)}
                                    className={`flex items-center gap-2 pb-4 font-semibold text-sm whitespace-nowrap transition-colors border-b-2 ${activeTab === t.id
                                        ? "text-[#005bbf] border-[#005bbf]"
                                        : "text-[#414754] border-transparent hover:text-[#191c23]"
                                        }`}
                                >
                                    <span className="material-symbols-outlined text-sm">{t.icon}</span>
                                    {t.label}
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${activeTab === t.id ? "bg-[#d8e2ff] text-[#005bbf]" : "bg-[#e6e8f2] text-[#414754]"
                                        }`}>
                                        {t.count}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {/* Tab Content */}
                        <div className="page-enter">
                            {activeTab === "ideas" && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {myIdeas.length === 0 ? (
                                        <p className="text-[#414754] text-sm py-8 text-center col-span-full bg-white rounded-2xl">You haven't posted any ideas yet.</p>
                                    ) : myIdeas.map((idea) => (
                                        <div key={idea.id} className="bg-white p-6 rounded-2xl editorial-shadow hover:shadow-[0_20px_40px_rgba(25,28,35,0.08)] transition-all group cursor-pointer border-l-4 border-l-[#005bbf]">
                                            <div className="flex justify-between items-start mb-4">
                                                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded bg-[#005bbf]/5 text-[#005bbf]`}>
                                                    {idea.category}
                                                </span>
                                            </div>
                                            <h4 className="font-headline font-bold text-lg text-[#191c23] mb-2 group-hover:text-[#005bbf] transition-colors">
                                                {idea.title}
                                            </h4>
                                            <p className="text-[#414754] text-sm leading-relaxed mb-4 line-clamp-2">{idea.description}</p>
                                            <div className="flex items-center justify-between pt-4 border-t border-[#c1c6d6]/15">
                                                <div className="flex items-center gap-3 text-[#414754]">
                                                    <span className="flex items-center gap-1 text-xs font-bold">
                                                        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>thumb_up</span> {idea.upvotes || 0}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === "circles" && (
                                <div className="space-y-4">
                                    {myCircles.length === 0 ? (
                                        <p className="text-[#414754] text-sm py-8 text-center bg-white rounded-2xl">You haven't joined any circles yet.</p>
                                    ) : myCircles.map((c) => (
                                        <div key={c.id} className="bg-white p-5 rounded-2xl editorial-shadow flex items-center gap-4">
                                            <div className={`w-12 h-12 ${c.iconBg || "bg-[#f2f3fd]"} rounded-xl flex items-center justify-center`}>
                                                <span className={`material-symbols-outlined ${c.iconColor || "text-[#414754]"}`}>{c.icon || "group"}</span>
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-bold text-[#191c23]">{c.name}</p>
                                                <p className="text-xs text-[#414754] mt-0.5">{c.members?.length || 1} Members · {c.location}</p>
                                            </div>
                                            <span className="px-3 py-1 bg-[#8ffa9b] text-[#002108] text-[10px] font-bold rounded-full uppercase">
                                                {c.ownerId === userProfile.uid ? "Owner" : "Member"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            <BottomNav />
        </div>
    );
}
