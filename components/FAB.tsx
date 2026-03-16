"use client";

import { useState, useRef, useEffect } from "react";
import CreateModal from "./CreateModal";

export default function FAB() {
  const [isOpen, setIsOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"post" | "doubt" | "circle" | "idea">("post");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleActionClick = (type: "post" | "doubt" | "circle" | "idea") => {
    setModalType(type);
    setModalOpen(true);
    setIsOpen(false);
  };

  const actions = [
    { type: "idea" as const, label: "Post Idea", icon: "lightbulb", color: "text-[#5b00df]", bg: "bg-[#e8ddff]" },
    { type: "circle" as const, label: "Create Circle", icon: "groups", color: "text-[#006d2a]", bg: "bg-[#8ffa9b]/30" },
    { type: "doubt" as const, label: "Ask Doubt", icon: "help_center", color: "text-[#ff6b00]", bg: "bg-[#ff6b00]/10" },
    { type: "post" as const, label: "Create Post", icon: "edit_document", color: "text-[#005bbf]", bg: "bg-[#005bbf]/10" },
  ];

  return (
    <>
      <div className="fixed bottom-24 right-6 z-50 flex flex-col items-end gap-4" ref={menuRef}>
        {/* Expanded Menu */}
        <div 
            className={`flex flex-col items-end gap-3 transition-all duration-300 origin-bottom ${
                isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-50 opacity-0 translate-y-10 pointer-events-none"
            }`}
        >
          {actions.map((action, idx) => (
            <button
              key={action.type}
              onClick={() => handleActionClick(action.type)}
              className="flex items-center gap-3 group"
              style={{ transitionDelay: `${isOpen ? (actions.length - 1 - idx) * 50 : 0}ms` }}
            >
              <span className="bg-white px-3 py-1.5 rounded-lg text-sm font-bold text-[#191c23] shadow-md opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200">
                {action.label}
              </span>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg bg-white border border-[#c1c6d6]/20 hover:scale-110 transition-transform`}>
                 <div className={`w-10 h-10 rounded-full flex items-center justify-center ${action.bg}`}>
                    <span className={`material-symbols-outlined ${action.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                        {action.icon}
                    </span>
                 </div>
              </div>
            </button>
          ))}
        </div>

        {/* Main FAB */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-300 ${
            isOpen ? "bg-white text-[#191c23] rotate-45" : "hero-gradient text-white hover:scale-105"
          }`}
        >
          <span className="material-symbols-outlined text-3xl font-light">
            {isOpen ? "close" : "add"}
          </span>
        </button>
      </div>

      <CreateModal 
        isOpen={modalOpen} 
        onClose={() => setModalOpen(false)} 
        initialTab={modalType} 
      />
    </>
  );
}
