"use client";

import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Avatar from "@/components/Avatar";
import Confetti from "@/components/Confetti";
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../../lib/firebase";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, arrayUnion, arrayRemove, getDocs, where, deleteDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";

interface Idea {
    id: string;
    author: string;
    authorId: string;
    category: string;
    title: string;
    description: string;
    skills: string[];
    members: number;
    upvotes: number;
    upvotedBy: string[];
    requestedBy: string[];
}

const colorThemes = [
    {
        categoryColor: "text-[#005bbf]",
        categoryBg: "bg-[#005bbf]/5 border-[#005bbf]/10",
        borderColor: "border-l-[#005bbf]",
        skillBg: "bg-[#f2f3fd] text-[#414754]",
        hoverColor: "group-hover:text-[#005bbf]",
        joinColor: "text-[#005bbf] bg-[#005bbf]/5 hover:bg-[#005bbf] hover:text-white border-[#005bbf]/20",
    },
    {
        categoryColor: "text-[#5b00df]",
        categoryBg: "bg-[#5b00df]/5 border-[#5b00df]/10",
        borderColor: "border-l-[#5b00df]",
        skillBg: "bg-[#e8ddff] text-[#5300cd]",
        hoverColor: "group-hover:text-[#5b00df]",
        joinColor: "text-[#5b00df] bg-[#5b00df]/5 hover:bg-[#5b00df] hover:text-white border-[#5b00df]/20",
    },
    {
        categoryColor: "text-[#006d2a]",
        categoryBg: "bg-[#006d2a]/5 border-[#006d2a]/10",
        borderColor: "border-l-[#006d2a]",
        skillBg: "bg-[#8ffa9b]/30 text-[#002108]",
        hoverColor: "group-hover:text-[#006d2a]",
        joinColor: "text-[#006d2a] bg-[#006d2a]/5 hover:bg-[#006d2a] hover:text-white border-[#006d2a]/20",
    }
];

export default function IdeasPage() {
    const { userProfile } = useAuth();
    const router = useRouter();
    const [ideas, setIdeas] = useState<Idea[]>([]);
    const [showConfetti, setShowConfetti] = useState(false);

    // Request Join State
    const [requestModalIdea, setRequestModalIdea] = useState<Idea | null>(null);
    const [requestMessage, setRequestMessage] = useState("");
    const [submittingRequest, setSubmittingRequest] = useState(false);

    // Owner Dashboard State
    const [ownerDashboardIdea, setOwnerDashboardIdea] = useState<Idea | null>(null);
    const [ideaRequests, setIdeaRequests] = useState<any[]>([]);
    const [loadingRequests, setLoadingRequests] = useState(false);

    useEffect(() => {
        const q = query(collection(db, "ideas"), orderBy("createdAt", "desc"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedIdeas = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    author: data.author || "Unknown",
                    authorId: data.authorId || "",
                    category: data.category || "Project",
                    title: data.title || "",
                    description: data.description || "",
                    skills: data.skills || [],
                    members: data.members || 1,
                    upvotes: data.upvotes || 0,
                    upvotedBy: data.upvotedBy || [],
                    requestedBy: data.requestedBy || []
                } as Idea;
            });
            setIdeas(fetchedIdeas);
        });
        return () => unsubscribe();
    }, []);



    const toggleUpvote = async (idea: Idea) => {
        if (!userProfile) return;
        const ref = doc(db, "ideas", idea.id);

        if (idea.upvotedBy.includes(userProfile.uid)) {
            await updateDoc(ref, {
                upvotedBy: arrayRemove(userProfile.uid),
                upvotes: Math.max(0, idea.upvotes - 1)
            });
        } else {
            await updateDoc(ref, {
                upvotedBy: arrayUnion(userProfile.uid),
                upvotes: idea.upvotes + 1
            });
            if (idea.authorId && idea.authorId !== userProfile.uid) {
                await addDoc(collection(db, "notifications"), {
                    recipientId: idea.authorId,
                    senderId: userProfile.uid,
                    senderName: userProfile.name,
                    type: "upvote",
                    targetId: idea.id,
                    targetTitle: idea.title,
                    read: false,
                    createdAt: serverTimestamp()
                });
            }
        }
    };

    const openRequestModal = (idea: Idea) => {
        if (!userProfile) return;
        setRequestModalIdea(idea);
        setRequestMessage("");
    };

    const submitRequest = async () => {
        if (!userProfile || !requestModalIdea || !requestMessage.trim() || submittingRequest) return;
        setSubmittingRequest(true);
        const idea = requestModalIdea;
        const ref = doc(db, "ideas", idea.id);

        try {
            // Add request to subcollection
            await addDoc(collection(db, `ideas/${idea.id}/requests`), {
                uid: userProfile.uid,
                userProfileName: userProfile.name,
                message: requestMessage,
                status: 'pending',
                createdAt: serverTimestamp()
            });

            // Update main document array
            await updateDoc(ref, {
                requestedBy: arrayUnion(userProfile.uid)
            });

            // Notify owner
            if (idea.authorId && idea.authorId !== userProfile.uid) {
                await addDoc(collection(db, "notifications"), {
                    recipientId: idea.authorId,
                    senderId: userProfile.uid,
                    senderName: userProfile.name,
                    type: "request",
                    targetId: idea.id,
                    targetTitle: idea.title,
                    read: false,
                    createdAt: serverTimestamp()
                });
            }

            setShowConfetti(true);
            setRequestModalIdea(null);
        } catch (e) {
            console.error(e);
        } finally {
            setSubmittingRequest(false);
        }
    };

    const openOwnerDashboard = async (idea: Idea) => {
        setOwnerDashboardIdea(idea);
        setLoadingRequests(true);
        try {
            const reqsSnap = await getDocs(query(collection(db, `ideas/${idea.id}/requests`), where("status", "==", "pending")));
            setIdeaRequests(reqsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
        } catch (e) {
            console.error("Failed to load requests", e);
        }
        setLoadingRequests(false);
    };

    const handleAcceptRequest = async (request: any) => {
        if (!ownerDashboardIdea || !userProfile) return;
        const ideaId = ownerDashboardIdea.id;
        try {
            // Update request status
            await updateDoc(doc(db, `ideas/${ideaId}/requests`, request.id), { status: 'accepted' });
            // Add to members count
            await updateDoc(doc(db, "ideas", ideaId), { 
                members: ownerDashboardIdea.members + 1 
            });
            // Notify accepted user
            await addDoc(collection(db, "notifications"), {
                recipientId: request.uid,
                senderId: userProfile.uid,
                senderName: userProfile.name,
                type: "join",
                targetId: ideaId,
                targetTitle: ownerDashboardIdea.title,
                read: false,
                createdAt: serverTimestamp()
            });
            // Update local state to remove from list
            setIdeaRequests(prev => prev.filter(r => r.id !== request.id));
        } catch (e) {
            console.error(e);
        }
    };

    const handleRejectRequest = async (request: any) => {
        if (!ownerDashboardIdea) return;
        const ideaId = ownerDashboardIdea.id;
        try {
            await deleteDoc(doc(db, `ideas/${ideaId}/requests`, request.id));
            await updateDoc(doc(db, "ideas", ideaId), {
                requestedBy: arrayRemove(request.uid)
            });
            setIdeaRequests(prev => prev.filter(r => r.id !== request.id));
        } catch(e) { console.error(e); }
    };

    return (
        <div className="min-h-screen bg-[#f9f9ff]">
            <Navbar />

            <main className="pt-20 pb-24 max-w-7xl mx-auto px-4 mt-6">
                <div className="max-w-4xl mx-auto space-y-8">
                    <section className="space-y-8">
                        <div className="flex items-baseline justify-between">
                            <div>
                                <h2 className="font-headline font-extrabold text-4xl text-[#191c23] tracking-tight">
                                    Incubating Ideas
                                </h2>
                                <p className="text-[#414754] mt-1 text-base">Collaborate with peers to bring concepts to life.</p>
                            </div>
                            <button className="p-2 rounded-full bg-[#ecedf7] hover:bg-[#e6e8f2] transition-colors">
                                <span className="material-symbols-outlined text-[#414754]">tune</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {ideas.length === 0 ? (
                                <div className="col-span-full text-center py-10 bg-white rounded-2xl editorial-shadow text-[#414754]">
                                    No ideas posted yet. Be the first to publish one!
                                </div>
                            ) : (
                                ideas.map((idea, idx) => {
                                    const theme = colorThemes[idx % colorThemes.length];
                                    const hasUpvoted = userProfile && idea.upvotedBy.includes(userProfile.uid);
                                    const hasRequested = userProfile && idea.requestedBy.includes(userProfile.uid);

                                    return (
                                        <article
                                            key={idea.id}
                                            className={`bg-white p-8 rounded-2xl editorial-shadow hover:shadow-[0_24px_48px_rgba(25,28,35,0.08)] transition-all group border-l-4 ${theme.borderColor} flex flex-col justify-between`}
                                        >
                                            <div>
                                                <div className="flex justify-between items-start mb-6">
                                                    <div className={`px-3 py-1 rounded-full border ${theme.categoryBg}`}>
                                                        <span className={`text-[10px] font-bold uppercase tracking-widest ${theme.categoryColor}`}>
                                                            {idea.category}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-[#414754]">
                                                        <span className="material-symbols-outlined text-lg">group</span>
                                                        <span className="text-sm font-semibold">{idea.members} Members</span>
                                                    </div>
                                                </div>
                                                <h3 className={`font-headline text-2xl font-bold text-[#191c23] mb-3 transition-colors ${theme.hoverColor} whitespace-pre-wrap`}>
                                                    {idea.title}
                                                </h3>
                                                <p className="text-[#414754] leading-relaxed mb-6 text-sm">{idea.description}</p>

                                                {idea.skills && idea.skills.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 mb-8">
                                                        {idea.skills.map((s) => (
                                                            <span key={s} className={`px-3 py-1 rounded-full text-xs font-medium ${theme.skillBg}`}>
                                                                {s}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex items-center justify-between pt-5 border-t border-[#c1c6d6]/15 mt-auto">
                                                <button
                                                    onClick={() => toggleUpvote(idea)}
                                                    className="flex items-center gap-1.5 group/up transition-all"
                                                >
                                                    <span
                                                        className={`material-symbols-outlined group-hover/up:scale-125 transition-transform ${hasUpvoted ? theme.categoryColor : "text-[#414754]"}`}
                                                        style={{ fontVariationSettings: hasUpvoted ? "'FILL' 1" : "'FILL' 0" }}
                                                    >
                                                        thumb_up
                                                    </span>
                                                    <span className="font-bold text-[#191c23]">
                                                        {idea.upvotes}
                                                    </span>
                                                </button>
                                                {userProfile?.uid === idea.authorId ? (
                                                    <button
                                                        onClick={() => openOwnerDashboard(idea)}
                                                        className="text-sm font-bold px-5 py-2 rounded-full border bg-white border-[#c1c6d6]/60 text-[#414754] hover:bg-[#f2f3fd] transition-all flex items-center gap-2"
                                                    >
                                                        <span className="material-symbols-outlined text-sm">visibility</span>
                                                        View Requests
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => openRequestModal(idea)}
                                                        disabled={hasRequested}
                                                        className={`text-sm font-bold px-5 py-2 rounded-full border transition-all ${hasRequested
                                                            ? "bg-[#8ffa9b] text-[#002108] border-[#8ffa9b] cursor-default"
                                                            : theme.joinColor
                                                            }`}
                                                    >
                                                        {hasRequested ? "✓ Requested!" : "Request to Join"}
                                                    </button>
                                                )}
                                            </div>
                                        </article>
                                    );
                                })
                            )}
                        </div>
                    </section>
                </div>
            </main>

            <BottomNav />

            {/* Request Join Modal */}
            {requestModalIdea && (
                <div className="fixed inset-0 z-[100] bg-[#191c23]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-md p-6 editorial-shadow flex flex-col scale-in-center">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="font-headline font-extrabold text-xl text-[#191c23]">Join Idea</h3>
                                <p className="text-[#414754] text-sm mt-1">Requesting to join "{requestModalIdea.title}"</p>
                            </div>
                            <button onClick={() => setRequestModalIdea(null)} className="p-2 rounded-full bg-[#f2f3fd] text-[#414754] hover:bg-[#e6e8f2]">
                                <span className="material-symbols-outlined text-sm">close</span>
                            </button>
                        </div>
                        
                        <label className="text-sm font-bold text-[#191c23] mb-2 block">Why should they pick you?</label>
                        <textarea
                            value={requestMessage}
                            onChange={e => setRequestMessage(e.target.value)}
                            placeholder="I have experience in React and would love to help build the frontend..."
                            className="w-full h-32 bg-[#f2f3fd] rounded-xl p-4 text-sm text-[#191c23] outline-none focus:ring-2 focus:ring-[#005bbf]/20 resize-none mb-4"
                        />
                        <button 
                            disabled={!requestMessage.trim() || submittingRequest} 
                            onClick={submitRequest}
                            className="bg-[#005bbf] text-white w-full py-3 rounded-xl font-bold disabled:opacity-50 hover:bg-[#1a73e8] transition-colors"
                        >
                            {submittingRequest ? "Sending..." : "Send Request"}
                        </button>
                    </div>
                </div>
            )}

            {/* Owner Dashboard Modal */}
            {ownerDashboardIdea && (
                <div className="fixed inset-0 z-[100] bg-[#191c23]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-lg max-h-[80vh] overflow-y-auto editorial-shadow flex flex-col scale-in-center">
                        <div className="flex justify-between items-start p-6 border-b border-[#c1c6d6]/20 sticky top-0 bg-white rounded-t-3xl z-10">
                            <div>
                                <h3 className="font-headline font-extrabold text-xl text-[#191c23]">Pending Requests</h3>
                                <p className="text-[#414754] text-sm mt-1">{ownerDashboardIdea.title}</p>
                            </div>
                            <button onClick={() => setOwnerDashboardIdea(null)} className="p-2 rounded-full bg-[#f2f3fd] text-[#414754] hover:bg-[#e6e8f2]">
                                <span className="material-symbols-outlined text-sm">close</span>
                            </button>
                        </div>

                        <div className="p-6">
                            {loadingRequests ? (
                                <p className="text-center text-[#414754] py-8">Loading requests...</p>
                            ) : ideaRequests.length === 0 ? (
                                <div className="text-center py-10 opacity-60">
                                    <span className="material-symbols-outlined text-4xl mb-2">inbox</span>
                                    <p>No pending requests at the moment.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {ideaRequests.map(req => (
                                        <div key={req.id} className="bg-[#f2f3fd] rounded-2xl p-4 border border-[#c1c6d6]/20">
                                            <div className="flex items-center gap-3 mb-3">
                                                <div 
                                                    className="cursor-pointer flex-shrink-0"
                                                    onClick={(e) => { e.stopPropagation(); router.push(`/profile/${req.uid}`); }}
                                                >
                                                    <Avatar name={req.userProfileName} size={36} />
                                                </div>
                                                <p className="font-bold text-[#191c23] text-sm">{req.userProfileName}</p>
                                                <span className="text-[10px] text-[#414754] ml-auto">
                                                    {req.createdAt?.toDate ? new Date(req.createdAt.toDate()).toLocaleDateString() : 'Just now'}
                                                </span>
                                            </div>
                                            <div className="bg-white rounded-xl p-3 text-sm text-[#414754] mb-4 shadow-sm">
                                                "{req.message}"
                                            </div>
                                            <div className="flex gap-2">
                                                <button onClick={() => handleAcceptRequest(req)} className="flex-1 bg-[#8ffa9b] text-[#002108] py-2 rounded-xl text-xs font-bold hover:brightness-95 transition-all">Accept</button>
                                                <button onClick={() => handleRejectRequest(req)} className="flex-1 bg-white border border-[#c1c6d6] text-[#414754] py-2 rounded-xl text-xs font-bold hover:bg-[#ffebee] hover:text-[#d32f2f] hover:border-[#ffebee] transition-all">Decline</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
