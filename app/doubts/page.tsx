"use client";

import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Avatar from "@/components/Avatar";
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../../lib/firebase";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, arrayUnion, arrayRemove } from "firebase/firestore";
import { useRouter } from "next/navigation";

interface Doubt {
    id: string;
    author: string;
    authorId: string;
    time: string;
    title: string;
    content: string;
    tags: string[];
    answers: number;
    upvotes: number;
    upvotedBy: string[];
}

export default function DoubtsPage() {
    const { userProfile } = useAuth();
    const router = useRouter();
    const [filter, setFilter] = useState("Latest");
    const [tagFilter, setTagFilter] = useState<string>("All");
    const [isTopicDropdownOpen, setIsTopicDropdownOpen] = useState(false);
    const [doubts, setDoubts] = useState<Doubt[]>([]);
    
    // Answers State
    const [openAnswerDoubtId, setOpenAnswerDoubtId] = useState<string | null>(null);
    const [answerText, setAnswerText] = useState("");
    const [replyText, setReplyText] = useState("");
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [answers, setAnswers] = useState<Record<string, any[]>>({});

    const defaultTags = ["Java", "Python", "DSA", "React", "C++", "ML", "Networking"];
    const allTags = [...defaultTags, ...doubts.flatMap(d => d.tags || [])].filter(Boolean);
    const uniqueTagsMap = new Map();
    allTags.forEach(t => {
        const lower = t.toLowerCase();
        if (!uniqueTagsMap.has(lower)) {
            uniqueTagsMap.set(lower, t);
        }
    });
    const availableTags = Array.from(uniqueTagsMap.values());

    const sortedDoubts = [...doubts].sort((a, b) => {
        if (filter === "Most Voted") return b.upvotes - a.upvotes;
        return 0; // "Latest" and "Unanswered" keep their default time-based sorting
    });

    const displayDoubts = sortedDoubts.filter(d => {
        const matchTag = tagFilter === "All" || (d.tags && d.tags.some(t => t.toLowerCase() === tagFilter.toLowerCase()));
        const matchStatus = filter === "Unanswered" ? d.answers === 0 : true;
        return matchTag && matchStatus;
    });

    useEffect(() => {
        const q = query(collection(db, "doubts"), orderBy("createdAt", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedDoubts = snapshot.docs.map(doc => {
                const data = doc.data();
                let timeStr = "Just now";
                if (data.createdAt) {
                    const seconds = Math.floor((new Date().getTime() - data.createdAt.toDate().getTime()) / 1000);
                    if (seconds < 60) timeStr = `${seconds}s ago`;
                    else if (seconds < 3600) timeStr = `${Math.floor(seconds / 60)}m ago`;
                    else if (seconds < 86400) timeStr = `${Math.floor(seconds / 3600)}h ago`;
                    else timeStr = `${Math.floor(seconds / 86400)}d ago`;
                }

                return {
                    id: doc.id,
                    author: data.author || "Unknown",
                    authorId: data.authorId || "",
                    time: timeStr,
                    title: data.title || "",
                    content: data.content || "",
                    tags: data.tags || [],
                    answers: data.answers || 0,
                    upvotes: data.upvotes || 0,
                    upvotedBy: data.upvotedBy || [],
                } as Doubt;
            });
            setDoubts(fetchedDoubts);
        });
        return () => unsubscribe();
    }, []);

    // Listen to answers for the currently opened doubt
    useEffect(() => {
        if (!openAnswerDoubtId) return;
        const q = collection(db, `doubts/${openAnswerDoubtId}/answers`);
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) })).sort((a: any, b: any) => {
                const tA = a.timestamp ? a.timestamp.toDate().getTime() : Infinity;
                const tB = b.timestamp ? b.timestamp.toDate().getTime() : Infinity;
                return tA - tB; // Default oldest first (reverse for newest)
            });
            setAnswers(prev => ({ ...prev, [openAnswerDoubtId]: fetched }));
        });
        return () => unsubscribe();
    }, [openAnswerDoubtId]);

    const handleAddAnswer = async (doubtId: string, currentAnswersCount: number, parentId: string | null = null) => {
        const txt = parentId ? replyText : answerText;
        if (!txt.trim() || !userProfile) return;

        if (parentId) {
            setReplyText("");
            setReplyingTo(null);
        } else {
            setAnswerText(""); // Optimistic clear
        }

        try {
            await addDoc(collection(db, `doubts/${doubtId}/answers`), {
                text: txt,
                author: userProfile.name,
                authorId: userProfile.uid,
                timestamp: serverTimestamp(),
                parentId: parentId
            });
            await updateDoc(doc(db, "doubts", doubtId), { answers: currentAnswersCount + 1 });
            
            // Notify doubt author
            const doubt = doubts.find(d => d.id === doubtId);
            if (doubt && doubt.authorId && doubt.authorId !== userProfile.uid) {
                await addDoc(collection(db, "notifications"), {
                    recipientId: doubt.authorId,
                    senderId: userProfile.uid,
                    senderName: userProfile.name,
                    type: "comment",
                    targetId: doubt.id,
                    targetTitle: doubt.title,
                    read: false,
                    createdAt: serverTimestamp()
                });
            }
        } catch (e) { 
            console.error(e);
            if (parentId) {
                setReplyText(txt);
            } else {
                setAnswerText(txt); // fallback
            }
        }
    };

    const renderAnswers = (doubtId: string, doubtAnswersCount: number, doubtAuthorId: string, parentId: string | null = null, depth = 0) => {
         const aList = (answers[doubtId] || []).filter(a => (a.parentId || null) === parentId);
         return aList.map(answer => (
            <div key={answer.id} className={`flex gap-2 text-sm z-10 relative ${depth > 0 ? 'ml-8 mt-3' : 'mt-4'}`}>
                <div 
                    className="cursor-pointer flex-shrink-0"
                    onClick={(e) => { e.stopPropagation(); router.push(`/profile/${answer.authorId}`); }}
                >
                    <Avatar name={answer.author} size={28} />
                </div>
                <div className="flex-1">
                   <div className="bg-[#f2f3fd] rounded-xl px-4 py-2.5 relative inline-block max-w-full">
                      <span className="font-bold text-[#191c23] mr-2 text-xs">{answer.author}</span>
                      <p className="text-[#414754] text-[13px] mt-0.5 whitespace-pre-wrap">{answer.text}</p>
                   </div>
                   <div className="flex gap-3 text-[10px] font-bold text-[#414754]/80 mt-1 ml-2">
                       <button onClick={() => setReplyingTo(replyingTo === answer.id ? null : answer.id)} className="hover:text-[#005bbf] transition-colors">Reply</button>
                   </div>
                   
                   {replyingTo === answer.id && (
                       <div className="flex gap-2 mt-2 ml-2">
                          <input 
                              type="text" 
                              value={replyText}
                              onChange={e => setReplyText(e.target.value)}
                              onKeyDown={e => { if(e.key === "Enter") handleAddAnswer(doubtId, doubtAnswersCount, answer.id); }}
                              placeholder="Reply..."
                              className="flex-1 bg-white border border-[#c1c6d6]/40 rounded-full px-4 py-1.5 text-xs outline-none focus:border-[#5b00df]"
                          />
                          <button 
                            onClick={() => handleAddAnswer(doubtId, doubtAnswersCount, answer.id)}
                            disabled={!replyText.trim()}
                            className="bg-[#005bbf] text-white px-3 py-1.5 rounded-full text-xs font-bold disabled:opacity-50"
                          >
                            Reply
                          </button>
                       </div>
                   )}
                   
                   {renderAnswers(doubtId, doubtAnswersCount, doubtAuthorId, answer.id, depth + 1)}
                </div>
            </div>
         ));
    };

    const toggleUpvote = async (doubt: Doubt) => {
        if (!userProfile) return;
        const doubtRef = doc(db, "doubts", doubt.id);

        if (doubt.upvotedBy.includes(userProfile.uid)) {
            await updateDoc(doubtRef, {
                upvotedBy: arrayRemove(userProfile.uid),
                upvotes: Math.max(0, doubt.upvotes - 1)
            });
        } else {
            await updateDoc(doubtRef, {
                upvotedBy: arrayUnion(userProfile.uid),
                upvotes: doubt.upvotes + 1
            });
            if (doubt.authorId && doubt.authorId !== userProfile.uid) {
                await addDoc(collection(db, "notifications"), {
                    recipientId: doubt.authorId,
                    senderId: userProfile.uid,
                    senderName: userProfile.name,
                    type: "upvote",
                    targetId: doubt.id,
                    targetTitle: doubt.title,
                    read: false,
                    createdAt: serverTimestamp()
                });
            }
        }
    };

    return (
        <div className="min-h-screen bg-[#f9f9ff]">
            <Navbar />

            <main className="pt-20 pb-24 max-w-7xl mx-auto px-4 mt-6">
                {/* Filters */}
                <div className="flex items-center justify-between mb-8 bg-white p-4 rounded-2xl editorial-shadow">
                    <div className="flex items-center gap-4 relative">
                        <span className="text-[#414754] font-semibold text-sm">Filter by Topic:</span>
                        
                        <div className="relative">
                            <button 
                                onClick={() => setIsTopicDropdownOpen(!isTopicDropdownOpen)}
                                className="bg-[#f2f3fd] text-[#191c23] px-5 py-2 rounded-xl text-sm font-semibold flex items-center justify-between min-w-[160px] border border-transparent hover:border-[#005bbf]/20 transition-all font-body"
                            >
                                {tagFilter === "All" ? "All Topics" : tagFilter}
                                <span className={`material-symbols-outlined text-xl transition-transform ${isTopicDropdownOpen ? 'rotate-180' : ''}`}>
                                    expand_more
                                </span>
                            </button>

                            {isTopicDropdownOpen && (
                                <div className="absolute top-12 left-0 w-full min-w-[200px] max-h-64 overflow-y-auto bg-white rounded-2xl editorial-shadow border border-[#c1c6d6]/20 z-50 animate-in fade-in slide-in-from-top-2">
                                    <div className="p-2 flex flex-col gap-1">
                                        <button
                                            onClick={() => { setTagFilter("All"); setIsTopicDropdownOpen(false); }}
                                            className={`px-4 py-2 text-left rounded-xl text-sm font-semibold transition-colors ${tagFilter === "All" ? "bg-[#005bbf] text-white" : "text-[#414754] hover:bg-[#f2f3fd]"}`}
                                        >
                                            All Topics
                                        </button>
                                        {availableTags.map(tag => (
                                            <button
                                                key={tag}
                                                onClick={() => { setTagFilter(tag); setIsTopicDropdownOpen(false); }}
                                                className={`px-4 py-2 text-left rounded-xl text-sm font-semibold transition-colors ${tagFilter === tag ? "bg-[#005bbf] text-white" : "text-[#414754] hover:bg-[#f2f3fd]"}`}
                                            >
                                                {tag}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-8 space-y-8">

                        {/* Feed Header */}
                        <div className="flex items-center justify-between border-b border-[#c1c6d6]/20 pb-3">
                            <h2 className="font-headline font-bold text-xl text-[#191c23]">Recent Doubts</h2>
                            <div className="flex gap-1">
                                {["Latest", "Unanswered", "Most Voted"].map((f) => (
                                    <button
                                        key={f}
                                        onClick={() => setFilter(f)}
                                        className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${filter === f
                                                ? "bg-[#005bbf] text-white"
                                                : "text-[#414754] hover:text-[#005bbf]"
                                            }`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Doubt Cards Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {displayDoubts.length === 0 ? (
                                <div className="col-span-full text-center py-10 bg-white rounded-2xl editorial-shadow text-[#414754]">
                                    No doubts found for the current filter.
                                </div>
                            ) : (
                                displayDoubts.map((d) => {
                                    const hasUpvoted = userProfile && d.upvotedBy.includes(userProfile.uid);
                                    return (
                                        <div
                                            key={d.id}
                                            className="bg-white p-6 rounded-2xl border border-[#c1c6d6]/10 editorial-shadow hover:shadow-[0_24px_48px_rgba(25,28,35,0.09)] transition-all group cursor-pointer flex flex-col justify-between"
                                        >
                                            <div>
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div 
                                                        className="cursor-pointer flex-shrink-0"
                                                        onClick={(e) => { e.stopPropagation(); router.push(`/profile/${d.authorId}`); }}
                                                    >
                                                        <Avatar name={d.author} size={32} />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-[#191c23]">{d.author}</p>
                                                        <p className="text-[10px] text-[#414754]/70">{d.time}</p>
                                                    </div>
                                                </div>
                                                <h3 className="font-headline text-base font-bold text-[#191c23] mb-3 leading-snug group-hover:text-[#005bbf] transition-colors whitespace-pre-wrap">
                                                    {d.title}
                                                </h3>
                                                {d.tags && d.tags.length > 0 && (
                                                    <div className="flex gap-2 mb-5 flex-wrap">
                                                        {d.tags.map((tag) => (
                                                            <span
                                                                key={tag}
                                                                className="px-3 py-1 bg-[#f2f3fd] text-[#414754] rounded-full text-[10px] font-bold"
                                                            >
                                                                {tag}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between mt-auto pt-4">
                                                <div 
                                                    className="flex items-center gap-2 text-[#414754] cursor-pointer hover:text-[#005bbf] transition-colors"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOpenAnswerDoubtId(openAnswerDoubtId === d.id ? null : d.id);
                                                    }}
                                                >
                                                    <span className="material-symbols-outlined text-sm">forum</span>
                                                    <span className="text-xs font-semibold">{d.answers} Answers</span>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleUpvote(d);
                                                        }}
                                                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors text-xs font-bold ${hasUpvoted
                                                                ? "bg-[#d8e2ff] text-[#005bbf]"
                                                                : "hover:bg-[#f2f3fd] text-[#414754]"
                                                            }`}
                                                    >
                                                        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: hasUpvoted ? "'FILL' 1" : "'FILL' 0" }}>
                                                            expand_less
                                                        </span>
                                                        {d.upvotes}
                                                    </button>
                                                    {userProfile?.uid !== d.authorId && (
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenAnswerDoubtId(openAnswerDoubtId === d.id ? null : d.id);
                                                            }}
                                                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${openAnswerDoubtId === d.id ? "bg-[#005bbf] text-white" : "bg-[#f2f3fd] text-[#004493] hover:bg-[#005bbf] hover:text-white"}`}
                                                        >
                                                            Answer
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Expandable Answers Section */}
                                            {openAnswerDoubtId === d.id && (
                                                <div className="mt-4 pt-4 border-t border-[#c1c6d6]/20 animate-in fade-in slide-in-from-top-2" onClick={e => e.stopPropagation()}>
                                                    <div className="mb-5 max-h-[300px] overflow-y-auto pr-2 pb-2">
                                                        {renderAnswers(d.id, d.answers, d.authorId, null, 0)}
                                                        {(!answers[d.id] || answers[d.id].length === 0) && (
                                                            <p className="text-center text-xs text-[#414754]/70 mt-3 p-4">No answers yet. Be the first to help out!</p>
                                                        )}
                                                    </div>
                                                    {userProfile?.uid !== d.authorId && (
                                                        <div className="flex gap-2 mt-4">
                                                            <input 
                                                                type="text" 
                                                                value={answerText}
                                                                onChange={e => setAnswerText(e.target.value)}
                                                                onKeyDown={e => { if(e.key === "Enter") handleAddAnswer(d.id, d.answers); }}
                                                                placeholder="Write an answer..."
                                                                className="flex-1 bg-white border border-[#c1c6d6]/40 rounded-full px-4 py-2 text-sm outline-none focus:border-[#5b00df] transition-colors"
                                                            />
                                                            <button 
                                                                onClick={() => handleAddAnswer(d.id, d.answers)}
                                                                disabled={!answerText.trim()}
                                                                className="bg-[#005bbf] text-white px-5 py-2 rounded-full text-sm font-bold disabled:opacity-50 hover:bg-[#1a73e8] transition-colors"
                                                            >
                                                                Send
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Right Sidebar */}
                    <aside className="lg:col-span-4 space-y-6">
                        <div className="bg-[#7531ff] rounded-2xl p-6 text-white">
                            <span
                                className="material-symbols-outlined text-3xl mb-3 block text-[#e8ddff]"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                                lightbulb
                            </span>
                            <h3 className="font-headline text-lg font-bold mb-2">Think before you ask</h3>
                            <p className="text-sm opacity-90 leading-relaxed">
                                Specific questions get 3× faster responses. Include code snippets or error messages for clarity.
                            </p>
                        </div>
                    </aside>
                </div>
            </main>

            <BottomNav />
        </div>
    );
}
