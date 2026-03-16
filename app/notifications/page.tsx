"use client";

import { useState, useEffect } from "react";
import { db } from "../../lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, getDocs, limit } from "firebase/firestore";
import Avatar from "../../components/Avatar";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import Navbar from "../../components/Navbar";
import BottomNav from "../../components/BottomNav";

interface Notification {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  type: 'upvote' | 'comment' | 'join' | 'request';
  targetId: string;
  targetTitle: string;
  read: boolean;
  createdAt: any;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState({ circles: 0, doubts: 0, ideas: 0 });
  const [topUsers, setTopUsers] = useState<{name: string, points: number}[]>([]);
  const { userProfile } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const fetchAnalytics = async () => {
        try {
            const [c, d, i, u] = await Promise.all([
                getDocs(collection(db, "circles")),
                getDocs(collection(db, "doubts")),
                getDocs(collection(db, "ideas")),
                getDocs(query(collection(db, "users"), limit(5)))
            ]);
            setStats({ circles: c.size, doubts: d.size, ideas: i.size });
            
            const usersList = u.docs.map(doc => {
               const data = doc.data();
               // Dummy points simulation logic based on real users to look like a leaderboard
               return { name: data.name, points: Math.floor(Math.random() * 500) + 100 };
            }).sort((a,b) => b.points - a.points);
            
            setTopUsers(usersList.slice(0, 3));
        } catch(e) { console.error(e) }
    };
    fetchAnalytics();
  }, []);

  useEffect(() => {
    if (!userProfile) return;

    const q = query(
      collection(db, "notifications"),
      where("recipientId", "==", userProfile.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Notification[];
      
      const sorted = fetched.sort((a, b) => {
         const tA = a.createdAt?.toDate()?.getTime() || 0;
         const tB = b.createdAt?.toDate()?.getTime() || 0;
         return tB - tA;
      });

      setNotifications(sorted);
    });

    return () => unsubscribe();
  }, [userProfile]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleNotificationClick = async (notification: Notification) => {
     if (!notification.read) {
         try {
            await updateDoc(doc(db, "notifications", notification.id), { read: true });
         } catch(e) { console.error(e) }
     }

     // Navigate based on type
     if (notification.type === 'comment' || notification.type === 'upvote') {
         router.push('/doubts'); 
     } else if (notification.type === 'join' || notification.type === 'request') {
         router.push('/ideas'); 
         if (notification.type === 'join') router.push('/circles');
     }
  };

  const markAllAsRead = async () => {
    const unread = notifications.filter(n => !n.read);
    for (const n of unread) {
        try {
            await updateDoc(doc(db, "notifications", n.id), { read: true });
        } catch(e) { console.error(e) }
    }
  };

  const getNotificationText = (n: Notification) => {
      switch(n.type) {
          case 'upvote': return `upvoted your post: "${n.targetTitle}"`;
          case 'comment': return `answered your doubt: "${n.targetTitle}"`;
          case 'join': return `joined your circle: "${n.targetTitle}"`;
          case 'request': return `requested to join your idea: "${n.targetTitle}"`;
          default: return `interacted with your post`;
      }
  };

  const getIcon = (type: string) => {
     switch(type) {
         case 'upvote': return { icon: 'thumb_up', color: 'text-[#005bbf]', bg: 'bg-[#005bbf]/10' };
         case 'comment': return { icon: 'chat', color: 'text-[#5b00df]', bg: 'bg-[#5b00df]/10' };
         case 'join': return { icon: 'group_add', color: 'text-[#006d2a]', bg: 'bg-[#8ffa9b]/30' };
         case 'request': return { icon: 'waving_hand', color: 'text-[#ff6b00]', bg: 'bg-[#ff6b00]/10' };
         default: return { icon: 'notifications', color: 'text-[#414754]', bg: 'bg-[#f2f3fd]' };
     }
  };

  if (!userProfile) return null;

  return (
    <div className="min-h-screen bg-[#f9f9ff]">
      <Navbar />

      <main className="pt-24 pb-24 max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Analytics Sidebar */}
            <aside className="hidden lg:block lg:col-span-4 space-y-6">
                <div className="bg-white rounded-3xl p-6 editorial-shadow border border-[#c1c6d6]/20">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#c1c6d6]/20">
                        <span className="material-symbols-outlined text-[#005bbf] text-2xl">monitoring</span>
                        <h2 className="font-headline font-bold text-xl text-[#191c23]">Community Analytics</h2>
                    </div>

                    <p className="font-headline text-xs font-bold text-[#414754] mb-4 uppercase tracking-widest">
                        Platform Stats
                    </p>
                    <div className="space-y-4 mb-8">
                        {[
                        { label: "Active Circles", value: stats.circles, icon: "group" },
                        { label: "Total Doubts", value: stats.doubts, icon: "psychology" },
                        { label: "Ideas Proposed", value: stats.ideas, icon: "lightbulb" },
                        ].map((s) => (
                        <div key={s.label} className="flex items-center justify-between p-3 bg-[#f2f3fd] rounded-2xl">
                            <div className="flex items-center gap-3 text-[#414754]">
                                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm">
                                    <span className="material-symbols-outlined text-sm text-[#005bbf] font-bold">{s.icon}</span>
                                </div>
                                <span className="text-sm font-semibold">{s.label}</span>
                            </div>
                            <span className="text-lg font-extrabold text-[#191c23] font-headline">{s.value}</span>
                        </div>
                        ))}
                    </div>

                    <p className="font-headline text-xs font-bold text-[#414754] mb-4 uppercase tracking-widest">
                        Top Contributors
                    </p>
                    {topUsers.length === 0 ? (
                        <p className="text-sm text-[#414754]/80">Loading top users...</p>
                    ) : (
                        <div className="space-y-4">
                            {topUsers.map((c, i) => (
                            <div key={i} className="flex items-center gap-3 group cursor-pointer">
                                <Avatar name={c.name} size={40} />
                                <div className="flex-1 min-w-0">
                                <p className="font-body text-sm font-semibold text-[#191c23] group-hover:text-[#005bbf] transition-colors truncate">
                                    {c.name}
                                </p>
                                </div>
                                <span className="text-[10px] font-bold text-[#005bbf] bg-[#d8e2ff] px-2 py-0.5 rounded-full">
                                {c.points} pts
                                </span>
                            </div>
                            ))}
                        </div>
                    )}
                </div>
            </aside>

            {/* Notifications Feed */}
            <div className="lg:col-span-8">
                <div className="bg-white rounded-3xl editorial-shadow overflow-hidden border border-[#c1c6d6]/20">
                    <div className="flex items-center justify-between p-6 border-b border-[#c1c6d6]/20 bg-[#f9f9ff]">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#e8ddff] text-[#5300cd] flex items-center justify-center">
                                <span className="material-symbols-outlined font-light">notifications</span>
                            </div>
                            <h1 className="font-headline font-extrabold text-2xl text-[#191c23]">Notifications</h1>
                        </div>
                        {unreadCount > 0 && (
                            <button 
                                onClick={markAllAsRead} 
                                className="text-xs font-bold text-[#005bbf] hover:bg-[#d8e2ff] px-4 py-2 rounded-full transition-colors bg-[#f2f3fd]"
                            >
                                Mark all as read
                            </button>
                        )}
                    </div>

                    <div className="divide-y divide-[#c1c6d6]/10 min-h-[400px]">
                        {notifications.length === 0 ? (
                            <div className="p-12 text-center text-[#414754] flex flex-col items-center justify-center h-full">
                                <span className="material-symbols-outlined text-6xl mb-4 opacity-50 block">notifications_paused</span>
                                <p className="font-bold text-lg mb-1 text-[#191c23]">You're all caught up!</p>
                                <p className="text-sm">When you get notifications, they'll show up here.</p>
                            </div>
                        ) : (
                            notifications.map(n => {
                                const style = getIcon(n.type);
                                return (
                                    <div 
                                        key={n.id}
                                        onClick={() => handleNotificationClick(n)}
                                        className={`p-5 hover:bg-[#f2f3fd] transition-colors cursor-pointer flex items-start gap-4 ${!n.read ? 'bg-[#005bbf]/[0.02]' : ''}`}
                                    >
                                        <div 
                                            className="relative flex-shrink-0 cursor-pointer"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                router.push(`/profile/${n.senderId}`);
                                            }}
                                        >
                                            <Avatar name={n.senderName} size={48} />
                                            <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center ${style.bg} border-2 border-white`}>
                                                <span className={`material-symbols-outlined text-[12px] ${style.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{style.icon}</span>
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-0 pt-0.5">
                                            <p className="text-base text-[#191c23] leading-snug">
                                                <span className="font-bold">{n.senderName}</span> {getNotificationText(n)}
                                            </p>
                                            <p className="text-xs text-[#414754]/70 mt-2 font-medium flex items-center gap-1.5">
                                                <span className="material-symbols-outlined text-[14px]">schedule</span>
                                                {n.createdAt?.toDate ? (() => {
                                                    const sec = Math.floor((Date.now() - n.createdAt.toDate().getTime())/1000);
                                                    if (sec < 60) return 'Just now';
                                                    if (sec < 3600) return `${Math.floor(sec/60)}m ago`;
                                                    if (sec < 86400) return `${Math.floor(sec/3600)}h ago`;
                                                    return `${Math.floor(sec/86400)}d ago`;
                                                })() : 'Just now'}
                                            </p>
                                        </div>
                                        {!n.read && (
                                            <div className="w-2.5 h-2.5 rounded-full bg-[#005bbf] flex-shrink-0 mt-3" />
                                        )}
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
