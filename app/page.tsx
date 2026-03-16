"use client";

import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Avatar from "@/components/Avatar";
import { useState, useEffect } from "react";
import { useAuth } from "./contexts/AuthContext";
import { db } from "../lib/firebase";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, arrayUnion, arrayRemove } from "firebase/firestore";
import { useRouter } from "next/navigation";

interface Post {
  id: string;
  author: string;
  authorId: string;
  time: string;
  type: string;
  typeColor: string;
  title: string;
  content: string;
  tags: string[];
  upvotes: number;
  upvotedBy: string[];
  comments: number;
  savedBy?: string[];
}

const contributors = [
  { name: "Sneha Iyer", points: "1,240 pts", details: "24 Ideas shared" },
  { name: "Marcus Chen", points: "980 pts", details: "18 Circles joined" },
  { name: "Aditya Kumar", points: "872 pts", details: "56 Doubts answered" },
];

export default function HomePage() {
  const { userProfile } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [openCommentPostId, setOpenCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, any[]>>({});

  // Fetch posts from Firestore real-time
  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPosts = snapshot.docs.map(doc => {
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
          type: data.type || "Update",
          typeColor: data.typeColor || "bg-[#f2f3fd] text-[#414754]",
          title: data.title || "",
          content: data.content || "",
          tags: data.tags || [],
          upvotes: data.upvotes || 0,
          upvotedBy: data.upvotedBy || [],
          comments: data.comments || 0,
          savedBy: data.savedBy || [],
        } as Post;
      });
      setPosts(fetchedPosts);
    });
    return () => unsubscribe();
  }, []);



  useEffect(() => {
    if (!openCommentPostId) return;
    const q = collection(db, `posts/${openCommentPostId}/comments`);
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) })).sort((a: any, b: any) => {
          const tA = a.timestamp ? a.timestamp.toDate().getTime() : Infinity;
          const tB = b.timestamp ? b.timestamp.toDate().getTime() : Infinity;
          return tA - tB;
      });
      setComments(prev => ({ ...prev, [openCommentPostId]: fetched }));
    });
    return () => unsubscribe();
  }, [openCommentPostId]);

  const toggleUpvote = async (postId: string, currentUpvotedBy: string[], currentUpvotes: number) => {
    if (!userProfile) return;
    const postRef = doc(db, "posts", postId);

    if (currentUpvotedBy.includes(userProfile.uid)) {
      await updateDoc(postRef, {
        upvotedBy: arrayRemove(userProfile.uid),
        upvotes: Math.max(0, currentUpvotes - 1)
      });
    } else {
      await updateDoc(postRef, {
        upvotedBy: arrayUnion(userProfile.uid),
        upvotes: currentUpvotes + 1
      });
    }
  };

  const toggleSave = async (postId: string, currentSavedBy: string[]) => {
    if (!userProfile) return;
    const postRef = doc(db, "posts", postId);
    if (currentSavedBy.includes(userProfile.uid)) {
      await updateDoc(postRef, { savedBy: arrayRemove(userProfile.uid) });
    } else {
      await updateDoc(postRef, { savedBy: arrayUnion(userProfile.uid) });
    }
  };

  const handleAddComment = async (postId: string, currentCommentsCount: number, parentId: string | null = null) => {
    const txt = parentId ? replyText : commentText;
    if (!txt.trim() || !userProfile) return;

    if (parentId) {
       setReplyText("");
       setReplyingTo(null);
    } else {
       setCommentText("");
    }

    try {
      await addDoc(collection(db, `posts/${postId}/comments`), {
        text: txt,
        author: userProfile.name,
        authorId: userProfile.uid,
        timestamp: serverTimestamp(),
        parentId: parentId
      });
      await updateDoc(doc(db, "posts", postId), { comments: currentCommentsCount + 1 });
    } catch(e) { 
        console.error(e); 
        // fallback
        if (parentId) {
            setReplyText(txt);
        } else {
            setCommentText(txt);
        }
    }
  };

  const renderComments = (postId: string, postCommentsCount: number, parentId: string | null = null, depth = 0) => {
     const cList = (comments[postId] || []).filter(c => (c.parentId || null) === parentId);
     return cList.map(comment => (
        <div key={comment.id} className={`flex gap-2 text-sm z-10 relative ${depth > 0 ? 'ml-8 mt-3' : 'mt-4'}`}>
            <div 
                className="cursor-pointer flex-shrink-0"
                onClick={(e) => { e.stopPropagation(); router.push(`/profile/${comment.authorId}`); }}
            >
                <Avatar name={comment.author} size={28} />
            </div>
            <div className="flex-1">
               <div className="bg-[#f2f3fd] rounded-xl px-4 py-2.5 relative inline-block max-w-full">
                  <span className="font-bold text-[#191c23] mr-2 text-xs">{comment.author}</span>
                  <p className="text-[#414754] text-[13px] mt-0.5 whitespace-pre-wrap">{comment.text}</p>
               </div>
               <div className="flex gap-3 text-[10px] font-bold text-[#414754]/80 mt-1 ml-2">
                   <button onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)} className="hover:text-[#005bbf] transition-colors">Reply</button>
               </div>
               
               {replyingTo === comment.id && (
                   <div className="flex gap-2 mt-2 ml-2">
                      <input 
                          type="text" 
                          value={replyText}
                          onChange={e => setReplyText(e.target.value)}
                          onKeyDown={e => { if(e.key === "Enter") handleAddComment(postId, postCommentsCount, comment.id); }}
                          placeholder="Reply to thread..."
                          className="flex-1 bg-white border border-[#c1c6d6]/40 rounded-full px-4 py-1.5 text-xs outline-none focus:border-[#5b00df]"
                      />
                      <button 
                        onClick={() => handleAddComment(postId, postCommentsCount, comment.id)}
                        disabled={!replyText.trim()}
                        className="bg-[#005bbf] text-white px-3 py-1.5 rounded-full text-xs font-bold disabled:opacity-50"
                      >
                        Reply
                      </button>
                   </div>
               )}
               
               {renderComments(postId, postCommentsCount, comment.id, depth + 1)}
            </div>
        </div>
     ));
  };

  return (
    <div className="min-h-screen bg-[#f9f9ff]">
      <Navbar />

      <main className="pt-20 pb-24 max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
          {/* Left Sidebar */}
          {/* Main Feed */}
          <div className="lg:col-span-8 lg:col-start-3 space-y-6">

            {/* Feed */}
            <div className="space-y-6">
              {posts.length === 0 ? (
                <div className="text-center py-10 text-[#414754] editorial-shadow bg-white rounded-2xl">
                  <p>No posts yet. Be the first to share something!</p>
                </div>
              ) : (
                posts.map((post) => {
                  const hasUpvoted = userProfile && post.upvotedBy.includes(userProfile.uid);

                  return (
                    <article
                      key={post.id}
                      className="bg-white rounded-2xl p-6 editorial-shadow hover:shadow-[0_24px_48px_rgba(25,28,35,0.09)] transition-all group cursor-pointer"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div 
                             className="cursor-pointer flex-shrink-0"
                             onClick={(e) => { e.stopPropagation(); router.push(`/profile/${post.authorId}`); }}
                          >
                             <Avatar name={post.author} size={44} />
                          </div>
                          <div>
                            <p className="font-body font-bold text-[#191c23] text-sm">{post.author}</p>
                            <p className="font-label text-xs text-[#414754]/70">{post.time}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${post.typeColor}`}>
                          {post.type}
                        </span>
                      </div>
                      {post.title && (
                        <h2 className="font-headline font-extrabold text-xl mb-2 leading-snug group-hover:text-[#005bbf] transition-colors">
                          {post.title}
                        </h2>
                      )}
                      <p className="font-body text-sm text-[#414754] leading-relaxed mb-4 whitespace-pre-wrap">{post.content}</p>

                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-5">
                          {post.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-3 py-1 bg-[#f2f3fd] text-[#414754] text-xs font-medium rounded-full hover:bg-[#d8e2ff] hover:text-[#005bbf] transition-colors cursor-pointer"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-4 border-t border-[#c1c6d6]/20">
                        <div className="flex items-center gap-5">
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleUpvote(post.id, post.upvotedBy, post.upvotes); }}
                            className={`flex items-center gap-2 transition-colors group/btn ${hasUpvoted ? "text-[#005bbf]" : "text-[#414754] hover:text-[#005bbf]"}`}
                          >
                            <span className="material-symbols-outlined group-hover/btn:scale-125 transition-transform" style={{ fontVariationSettings: hasUpvoted ? "'FILL' 1" : "'FILL' 0" }}>
                              thumb_up
                            </span>
                            <span className="font-label text-sm font-semibold">{post.upvotes}</span>
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setOpenCommentPostId(openCommentPostId === post.id ? null : post.id); }}
                            className={`flex items-center gap-2 transition-colors group/btn ${openCommentPostId === post.id ? "text-[#5b00df]" : "text-[#414754] hover:text-[#5b00df]"}`}
                          >
                            <span className="material-symbols-outlined group-hover/btn:scale-125 transition-transform" style={{ fontVariationSettings: openCommentPostId === post.id ? "'FILL' 1" : "'FILL' 0" }}>
                              chat_bubble
                            </span>
                            <span className="font-label text-sm font-semibold">{post.comments || 0}</span>
                          </button>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleSave(post.id, post.savedBy || []); }}
                          className={`transition-colors ${(post.savedBy || []).includes(userProfile?.uid || "") ? "text-[#005bbf]" : "text-[#414754] hover:text-[#005bbf]"}`}
                        >
                          <span className="material-symbols-outlined" style={{ fontVariationSettings: (post.savedBy || []).includes(userProfile?.uid || "") ? "'FILL' 1" : "'FILL' 0" }}>
                            bookmark
                          </span>
                        </button>
                      </div>

                      {openCommentPostId === post.id && (
                        <div className="mt-4 pt-4 border-t border-[#c1c6d6]/20 animate-in fade-in slide-in-from-top-2" onClick={e => e.stopPropagation()}>
                           <div className="mb-5 max-h-[300px] overflow-y-auto pr-2 pb-2">
                              {renderComments(post.id, post.comments, null, 0)}
                              {(!comments[post.id] || comments[post.id].length === 0) && (
                                <p className="text-center text-xs text-[#414754]/70 mt-3">No comments yet. Start a thread!</p>
                              )}
                           </div>
                           <div className="flex gap-2">
                              <input 
                                 type="text" 
                                 value={commentText}
                                 onChange={e => setCommentText(e.target.value)}
                                 onKeyDown={e => { if(e.key === "Enter") handleAddComment(post.id, post.comments); }}
                                 placeholder="Write a comment..."
                                 className="flex-1 bg-[#f2f3fd] rounded-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#5b00df]/20 transition-all font-body"
                              />
                              <button 
                                onClick={() => handleAddComment(post.id, post.comments)}
                                disabled={!commentText.trim()}
                                className="bg-[#005bbf] text-white px-5 py-2.5 rounded-full text-sm font-bold disabled:opacity-50 hover:bg-[#1a73e8] transition-colors"
                              >
                                Send
                              </button>
                           </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
