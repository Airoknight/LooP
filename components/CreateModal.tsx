"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../app/contexts/AuthContext";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab: "post" | "doubt" | "circle" | "idea";
}

const themeIcons = [
    { icon: "psychology", iconBg: "bg-[#e8ddff]", iconColor: "text-[#5300cd]" },
    { icon: "history_edu", iconBg: "bg-[#d8e2ff]", iconColor: "text-[#004493]" },
    { icon: "terminal", iconBg: "bg-[#8ffa9b]/30", iconColor: "text-[#006d2a]" },
    { icon: "calculate", iconBg: "bg-[#005bbf]/10", iconColor: "text-[#005bbf]" },
];

export default function CreateModal({ isOpen, onClose, initialTab }: CreateModalProps) {
  const { userProfile } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);

  // Post State
  const [postType, setPostType] = useState<string | null>(null);
  const [postContent, setPostContent] = useState("");

  // Doubt State
  const [doubtTitle, setDoubtTitle] = useState("");
  const [doubtTags, setDoubtTags] = useState<string[]>([]);
  const [doubtCustomTag, setDoubtCustomTag] = useState("");
  const availableTags = ["Java", "Python", "DSA", "React", "C++", "ML", "Networking"];

  // Circle State
  const [circleName, setCircleName] = useState("");
  const [circleLocation, setCircleLocation] = useState("");
  const [circleTime, setCircleTime] = useState("");

  // Idea State
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDesc, setIdeaDesc] = useState("");
  const [ideaSkills, setIdeaSkills] = useState("");

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      // Reset forms
      setPostContent(""); setPostType(null);
      setDoubtTitle(""); setDoubtTags([]);
      setCircleName(""); setCircleLocation(""); setCircleTime("");
      setIdeaTitle(""); setIdeaDesc(""); setIdeaSkills("");
    }
  }, [isOpen, initialTab]);

  if (!isOpen || !userProfile) return null;

  const handlePostSubmit = async () => {
    if (!postContent.trim()) return;
    setLoading(true);
    try {
      let typeLabel = "Update";
      let tColor = "bg-[#f2f3fd] text-[#414754]";
      if (postType === "Learning Path") { typeLabel = "Learning Path"; tColor = "bg-[#d8e2ff] text-[#004493]"; }
      else if (postType === "Achievement") { typeLabel = "Achievement"; tColor = "bg-[#8ffa9b] text-[#00531e]"; }
      else if (postType === "Project Update") { typeLabel = "Project Update"; tColor = "bg-[#e8ddff] text-[#5300cd]"; }

      await addDoc(collection(db, "posts"), {
        author: userProfile.name, authorId: userProfile.uid,
        type: typeLabel, typeColor: tColor, content: postContent,
        tags: [], upvotes: 0, upvotedBy: [], comments: 0, createdAt: serverTimestamp(),
      });
      onClose();
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleDoubtSubmit = async () => {
    if (!doubtTitle.trim()) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "doubts"), {
        author: userProfile.name, authorId: userProfile.uid,
        title: doubtTitle, content: "", tags: doubtTags,
        answers: 0, upvotes: 0, upvotedBy: [], createdAt: serverTimestamp(),
      });
      onClose();
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleCircleSubmit = async () => {
    if (!circleName.trim()) return;
    setLoading(true);
    const theme = themeIcons[Math.floor(Math.random() * themeIcons.length)];
    try {
      await addDoc(collection(db, "circles"), {
        name: circleName, icon: theme.icon, iconBg: theme.iconBg, iconColor: theme.iconColor,
        status: "Active", statusBg: "bg-[#8ffa9b] text-[#002108]",
        members: [userProfile.uid], maxMembers: 15, location: circleLocation || "Campus",
        time: circleTime || "TBD", ownerId: userProfile.uid, createdAt: serverTimestamp(),
      });
      onClose();
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleIdeaSubmit = async () => {
    if (!ideaTitle.trim() || !ideaDesc.trim()) return;
    setLoading(true);
    const skillsArray = ideaSkills.split(",").map(s => s.trim()).filter(s => s.length > 0);
    try {
      await addDoc(collection(db, "ideas"), {
        author: userProfile.name, authorId: userProfile.uid,
        category: "Project", title: ideaTitle, description: ideaDesc,
        skills: skillsArray, members: 1, upvotes: 0, upvotedBy: [], requestedBy: [],
        createdAt: serverTimestamp(),
      });
      onClose();
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#191c23]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto editorial-shadow flex flex-col scale-in-center">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#c1c6d6]/20 sticky top-0 bg-white z-10 rounded-t-3xl">
          <h2 className="font-headline font-extrabold text-2xl text-[#191c23]">Create</h2>
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-[#f2f3fd] flex items-center justify-center text-[#414754] hover:bg-[#ecedf7] transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6">
            {/* Tabs */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-6 border-b border-[#c1c6d6]/10 mb-6">
                {[
                    { id: "post", label: "Post", icon: "edit_document" },
                    { id: "doubt", label: "Doubt", icon: "help_center" },
                    { id: "circle", label: "Circle", icon: "groups" },
                    { id: "idea", label: "Idea", icon: "lightbulb" }
                ].map(t => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as any)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition-colors ${
                            activeTab === t.id ? "bg-[#191c23] text-white" : "bg-[#f2f3fd] text-[#414754] hover:bg-[#e6e8f2]"
                        }`}
                    >
                        <span className="material-symbols-outlined text-sm">{t.icon}</span>
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Forms */}
            <div className="min-h-[250px]">
                {activeTab === "post" && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <textarea
                            value={postContent}
                            onChange={(e) => setPostContent(e.target.value)}
                            placeholder="Share what you learned or built today..."
                            className="w-full min-h-[140px] bg-[#f2f3fd] rounded-2xl p-5 text-base text-[#191c23] placeholder:text-[#414754]/50 resize-none focus:outline-none focus:ring-2 focus:ring-[#005bbf]/20 transition-all font-body"
                        />
                        <div className="flex flex-wrap gap-2">
                            {["Learning Path", "Project Update", "Achievement"].map((type) => (
                                <button
                                    key={type}
                                    onClick={() => setPostType(postType === type ? null : type)}
                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                                        postType === type ? "bg-[#005bbf] text-white shadow-md shadow-[#005bbf]/20" : "bg-white border border-[#c1c6d6]/40 text-[#414754] hover:bg-[#f2f3fd]"
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-sm">
                                        {type === "Learning Path" ? "map" : type === "Project Update" ? "rocket_launch" : "workspace_premium"}
                                    </span>
                                    {type}
                                </button>
                            ))}
                        </div>
                        <button disabled={loading || !postContent.trim()} onClick={handlePostSubmit} className="btn-gradient w-full text-white py-3.5 rounded-xl font-bold text-base mt-2 disabled:opacity-50">
                            {loading ? "Posting..." : "Create Post"}
                        </button>
                    </div>
                )}

                {activeTab === "doubt" && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <textarea
                            value={doubtTitle}
                            onChange={(e) => setDoubtTitle(e.target.value)}
                            className="w-full min-h-[120px] bg-[#f2f3fd] rounded-2xl p-5 text-base text-[#191c23] placeholder:text-[#414754]/50 resize-none focus:outline-none focus:ring-2 focus:ring-[#005bbf]/20 transition-all"
                            placeholder="What do you need help with? Be specific."
                        />
                        <div className="flex flex-wrap gap-2 items-center">
                            <span className="text-xs font-bold text-[#414754] py-1">Tags:</span>
                            {availableTags.map((tag) => (
                                <button
                                    key={tag}
                                    onClick={() => setDoubtTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])}
                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                                        doubtTags.includes(tag) ? "bg-[#5b00df] text-white" : "bg-[#e8ddff] text-[#5300cd] hover:bg-[#d8c3ff]"
                                    }`}
                                >
                                    {tag}
                                </button>
                            ))}
                            {doubtTags.filter(t => !availableTags.includes(t)).map(tag => (
                                <button
                                    key={tag}
                                    onClick={() => setDoubtTags(prev => prev.filter(t => t !== tag))}
                                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#5b00df] text-white transition-colors"
                                >
                                    {tag} <span className="ml-1 text-[10px]">✕</span>
                                </button>
                            ))}
                            <input
                                type="text"
                                placeholder="+ Custom Tag (Enter)"
                                value={doubtCustomTag}
                                onChange={(e) => setDoubtCustomTag(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && doubtCustomTag.trim()) {
                                        if (!doubtTags.includes(doubtCustomTag.trim())) {
                                            setDoubtTags(prev => [...prev, doubtCustomTag.trim()]);
                                        }
                                        setDoubtCustomTag("");
                                    }
                                }}
                                className="px-3 py-1.5 min-w-[120px] text-xs font-semibold border border-[#c1c6d6]/60 rounded-full outline-none focus:border-[#5b00df] bg-transparent"
                            />
                        </div>
                        <button disabled={loading || !doubtTitle.trim()} onClick={handleDoubtSubmit} className="btn-gradient w-full text-white py-3.5 rounded-xl font-bold text-base mt-2 disabled:opacity-50">
                            {loading ? "Posting..." : "Ask Question"}
                        </button>
                    </div>
                )}

                {activeTab === "circle" && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <input
                            type="text"
                            placeholder="Circle Name (e.g. Robotics Club)"
                            value={circleName}
                            onChange={(e) => setCircleName(e.target.value)}
                            className="w-full bg-[#f2f3fd] rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#005bbf]/20"
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <input
                                type="text"
                                placeholder="Location (e.g. Library)"
                                value={circleLocation}
                                onChange={(e) => setCircleLocation(e.target.value)}
                                className="w-full bg-[#f2f3fd] rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#005bbf]/20"
                            />
                            <input
                                type="text"
                                placeholder="Time (e.g. Fridays 5pm)"
                                value={circleTime}
                                onChange={(e) => setCircleTime(e.target.value)}
                                className="w-full bg-[#f2f3fd] rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#005bbf]/20"
                            />
                        </div>
                        <button disabled={loading || !circleName.trim()} onClick={handleCircleSubmit} className="btn-gradient w-full text-white py-3.5 rounded-xl font-bold text-base mt-2 disabled:opacity-50">
                            {loading ? "Creating..." : "Create Circle"}
                        </button>
                    </div>
                )}

                {activeTab === "idea" && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                        <input
                            type="text"
                            value={ideaTitle}
                            onChange={(e) => setIdeaTitle(e.target.value)}
                            placeholder="Concept Title (e.g. Sustainable Campus App)"
                            className="w-full bg-[#f2f3fd] rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#5b00df]/20"
                        />
                        <textarea
                            value={ideaDesc}
                            onChange={(e) => setIdeaDesc(e.target.value)}
                            placeholder="Share your vision in detail... *"
                            rows={3}
                            className="w-full bg-[#f2f3fd] rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#5b00df]/20 resize-none"
                        />
                        <input
                            type="text"
                            value={ideaSkills}
                            onChange={(e) => setIdeaSkills(e.target.value)}
                            placeholder="Skills Needed (comma separated)"
                            className="w-full bg-[#f2f3fd] rounded-xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#5b00df]/20"
                        />
                        <button disabled={loading || !ideaTitle.trim() || !ideaDesc.trim()} onClick={handleIdeaSubmit} className="secondary-gradient w-full flex items-center justify-center gap-2 text-white py-3.5 rounded-xl font-bold text-base mt-2 disabled:opacity-50">
                            {loading ? "Publishing..." : "Publish Idea"}
                            <span className="material-symbols-outlined text-xl">send</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
}
