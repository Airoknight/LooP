"use client";

import { useState, useRef, useEffect } from "react";
import { db } from "../lib/firebase";
import { collection, query, where, orderBy, onSnapshot, limit, doc, updateDoc } from "firebase/firestore";
import Avatar from "./Avatar";
import { useRouter } from "next/navigation";
import { useAuth } from "../app/contexts/AuthContext";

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

export default function NotificationDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { userProfile } = useAuth();
  const router = useRouter();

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

  // Do not render dropdown trigger if no userProfile (though Navbar protects this slightly)
  if (!userProfile) return null;

  return (
    <div className="relative">
      <button 
        onClick={() => router.push('/notifications')}
        className="relative w-10 h-10 rounded-full hover:bg-[#ecedf7] transition-colors flex items-center justify-center cursor-pointer"
      >
        <span className="material-symbols-outlined text-[#414754] text-xl">notifications</span>
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 flex w-2.5 h-2.5">
             <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#fa3e3e] opacity-75"></span>
             <span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-[#fa3e3e] border-2 border-white"></span>
          </span>
        )}
      </button>

    </div>
  );
}
