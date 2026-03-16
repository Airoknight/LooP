"use client";

import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Avatar from "@/components/Avatar";
import Confetti from "@/components/Confetti";
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../../lib/firebase";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, arrayUnion, arrayRemove } from "firebase/firestore";
import { useRouter } from "next/navigation";

interface CircleMessage {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    timestamp: any;
}

interface Circle {
    id: string;
    name: string;
    icon: string;
    iconBg: string;
    iconColor: string;
    status: string;
    statusBg: string;
    members: string[]; // array of UIDs
    maxMembers: number;
    location: string;
    time: string;
    ownerId: string;
}



export default function CirclesPage() {
    const { userProfile } = useAuth();
    const router = useRouter();
    const [allCircles, setAllCircles] = useState<Circle[]>([]);

    // UI state
    const [showConfetti, setShowConfetti] = useState(false);
    const [openCircleId, setOpenCircleId] = useState<string | null>(null);
    const [messages, setMessages] = useState<Record<string, CircleMessage[]>>({});
    const [newMessageText, setNewMessageText] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    // Empty new states here, removed local create states

    useEffect(() => {
        const q = query(collection(db, "circles"), orderBy("createdAt", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetched = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Circle));
            setAllCircles(fetched);
        });
        return () => unsubscribe();
    }, []);

    // Listen to messages for the open circle
    useEffect(() => {
        if (!openCircleId) return;
        const msgQuery = collection(db, `circles/${openCircleId}/messages`);
        const unsubscribeMsg = onSnapshot(msgQuery, (snapshot) => {
            const fetchedMsgs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as CircleMessage)).sort((a: any, b: any) => {
                const tA = a.timestamp ? a.timestamp.toDate().getTime() : Infinity;
                const tB = b.timestamp ? b.timestamp.toDate().getTime() : Infinity;
                return tA - tB;
            });
            setMessages(prev => ({ ...prev, [openCircleId]: fetchedMsgs }));
        });
        return () => unsubscribeMsg();
    }, [openCircleId]);



    const handleJoinCircle = async (circle: Circle) => {
        if (!userProfile) return;
        if (!circle.members.includes(userProfile.uid)) {
            const ref = doc(db, "circles", circle.id);
            await updateDoc(ref, {
                members: arrayUnion(userProfile.uid)
            });
            if (circle.ownerId && circle.ownerId !== userProfile.uid) {
                await addDoc(collection(db, "notifications"), {
                    recipientId: circle.ownerId,
                    senderId: userProfile.uid,
                    senderName: userProfile.name,
                    type: "join",
                    targetId: circle.id,
                    targetTitle: circle.name,
                    read: false,
                    createdAt: serverTimestamp()
                });
            }
            setShowConfetti(true);
        }
    };

    const handleSendMessage = async (circleId: string) => {
        if (!newMessageText.trim() || !userProfile) return;

        const txt = newMessageText;
        setNewMessageText("");

        try {
            await addDoc(collection(db, `circles/${circleId}/messages`), {
                text: txt,
                senderId: userProfile.uid,
                senderName: userProfile.name,
                timestamp: serverTimestamp()
            });
        } catch (e) {
            console.error(e);
            setNewMessageText(txt);
        }
    };

    // Derived lists
    const match = (c: Circle) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q) || c.time.toLowerCase().includes(q);
    };
    const myCircles = allCircles.filter(c => userProfile && c.members.includes(userProfile.uid) && match(c));
    const exploreCircles = allCircles.filter(c => userProfile && !c.members.includes(userProfile.uid) && match(c));

    return (
        <div className="min-h-screen bg-[#f9f9ff]">
            <Navbar />
            <Confetti active={showConfetti} onDone={() => setShowConfetti(false)} />

            <main className="pt-20 pb-24 max-w-7xl mx-auto px-4 mt-6">
                {/* Search + Create */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
                    <div className="relative w-full md:max-w-md">
                        <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#414754]">search</span>
                        <input
                            type="text"
                            placeholder="Search circles by name or keyword..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white rounded-xl border border-[#c1c6d6]/30 outline-none text-sm focus:border-[#005bbf] transition-colors"
                        />
                    </div>
                </div>



                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* My Circles */}
                    <div className="lg:col-span-8 space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="font-headline font-extrabold text-2xl text-[#191c23]">My Circles</h2>
                            <span className="bg-[#e6e8f2] text-[#414754] text-xs font-bold px-3 py-1 rounded-full">
                                {myCircles.length} Active
                            </span>
                        </div>

                        <div className="space-y-4">
                            {myCircles.length === 0 ? (
                                <p className="text-[#414754] text-sm py-4">You haven't joined any circles yet. Create one or explore below!</p>
                            ) : myCircles.map((circle) => (
                                <div
                                    key={circle.id}
                                    className="bg-white rounded-2xl p-6 editorial-shadow hover:shadow-[0_24px_48px_rgba(25,28,35,0.08)] transition-all group relative overflow-hidden"
                                >
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-12 h-12 rounded-xl ${circle.iconBg} flex items-center justify-center`}>
                                                    <span className={`material-symbols-outlined ${circle.iconColor}`}>{circle.icon}</span>
                                                </div>
                                                <div>
                                                    <h3 className="font-headline text-lg font-bold text-[#191c23]">{circle.name}</h3>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${circle.statusBg}`}>
                                                            {circle.status}
                                                        </span>
                                                        <span className="text-[#414754] text-xs flex items-center gap-1">
                                                            <span className="material-symbols-outlined text-[14px]">group</span>
                                                            {circle.members.length} / {circle.maxMembers}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="flex items-center gap-2 text-[#414754]">
                                                    <span className="material-symbols-outlined text-sm text-[#005bbf]">location_on</span>
                                                    <span className="text-xs">{circle.location}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-[#414754]">
                                                    <span className="material-symbols-outlined text-sm text-[#005bbf]">schedule</span>
                                                    <span className="text-xs">{circle.time}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setOpenCircleId(openCircleId === circle.id ? null : circle.id)}
                                                className="px-5 py-2.5 bg-[#005bbf] text-white font-bold text-sm rounded-full hover:bg-[#1a73e8] transition-colors"
                                            >
                                                {openCircleId === circle.id ? "Close" : "Open Chat"}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Inline Chat Panel */}
                                    {openCircleId === circle.id && (
                                        <div className="mt-5 pt-5 border-t border-[#c1c6d6]/20">
                                            <div className="bg-[#f2f3fd] rounded-xl p-4 min-h-[150px] max-h-[300px] overflow-y-auto mb-3 space-y-3">
                                                {(messages[circle.id] || []).map(msg => {
                                                    const isMe = userProfile && msg.senderId === userProfile.uid;
                                                    return (
                                                        <div key={msg.id} className={`flex items-start gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                                                            <div 
                                                                className="cursor-pointer flex-shrink-0"
                                                                onClick={(e) => { e.stopPropagation(); router.push(`/profile/${msg.senderId}`); }}
                                                            >
                                                                <Avatar name={msg.senderName} size={24} />
                                                            </div>
                                                            <div className={`rounded-xl px-3 py-2 text-xs max-w-[80%] ${isMe
                                                                    ? "bg-[#005bbf] text-white rounded-tr-none"
                                                                    : "bg-white text-[#191c23] rounded-tl-none border border-white"
                                                                }`}>
                                                                <p className="font-bold mb-0.5 opacity-80 text-[10px]">{msg.senderName}</p>
                                                                {msg.text}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                {(!messages[circle.id] || messages[circle.id].length === 0) && (
                                                    <p className="text-center text-[#414754] text-xs pt-4">No messages yet. Say hi!</p>
                                                )}
                                            </div>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={newMessageText}
                                                    onChange={(e) => setNewMessageText(e.target.value)}
                                                    onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(circle.id); }}
                                                    placeholder="Type a message..."
                                                    className="flex-1 bg-white border border-[#c1c6d6]/30 rounded-full px-4 py-2 text-sm outline-none"
                                                />
                                                <button onClick={() => handleSendMessage(circle.id)} className="btn-gradient text-white px-4 py-2 rounded-full text-sm font-bold">
                                                    Send
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="bg-white rounded-2xl p-6 editorial-shadow">
                            <h3 className="font-headline font-bold text-[#191c23] mb-4 flex items-center gap-2">
                                <span className="material-symbols-outlined text-[#5b00df]">explore</span>
                                Explore New Circles
                            </h3>
                            <div className="space-y-3">
                                {exploreCircles.length === 0 ? (
                                    <p className="text-[#414754] text-sm">No new circles to join right now.</p>
                                ) : exploreCircles.map((c) => (
                                    <div
                                        key={c.id}
                                        className="bg-[#f2f3fd] p-4 rounded-xl border border-transparent hover:border-[#5b00df]/20 transition-all cursor-pointer group"
                                    >
                                        <p className="font-bold text-sm text-[#191c23] group-hover:text-[#5b00df] transition-colors">
                                            {c.name}
                                        </p>
                                        <p className="text-xs text-[#414754]/70 mt-0.5 mb-3">{c.members.length} members</p>
                                        <div className="flex items-center justify-between">
                                            <button
                                                onClick={() => handleJoinCircle(c)}
                                                className="text-xs font-bold px-4 py-1.5 rounded-full transition-colors bg-[#005bbf] text-white hover:bg-[#1a73e8]"
                                            >
                                                Join
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <BottomNav />
        </div>
    );
}
