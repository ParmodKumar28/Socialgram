import { useState } from "react";
import { Check } from "lucide-react";
import { ALL_AVATARS, MALE_AVATARS, FEMALE_AVATARS, NEUTRAL_AVATARS } from "../../../constants";

const CATEGORIES = [
  { id: "all", label: "All", avatars: ALL_AVATARS },
  { id: "male", label: "Male", avatars: MALE_AVATARS },
  { id: "female", label: "Female", avatars: FEMALE_AVATARS },
  { id: "neutral", label: "Neutral", avatars: NEUTRAL_AVATARS },
];

export function AvatarPicker({ selectedUrl, disabled, onSelect }) {
  const [category, setCategory] = useState("all");
  const { avatars } = CATEGORIES.find(({ id }) => id === category);

  return (
    <div className="w-full mt-5 pt-4 border-t border-gray-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center space-x-1.5">
          <span>Preset Avatars</span>
          <span className="text-[10px] text-gray-400 font-normal">({avatars.length})</span>
        </span>
        <div className="flex space-x-1 bg-gray-100 p-0.5 rounded-lg text-xs self-start sm:self-auto">
          {CATEGORIES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                category === id
                  ? "bg-white text-[#0095F6] shadow-xs"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center space-x-3 overflow-x-auto pb-2 pt-1 scrollbar-none">
        {avatars.map((avatarUrl, idx) => {
          const isSelected = selectedUrl === avatarUrl;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(avatarUrl)}
              title={`Select preset avatar #${idx + 1}`}
              className={`relative flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden transition-all duration-200 transform hover:scale-105 focus:outline-none cursor-pointer ${
                isSelected
                  ? "ring-2 ring-[#0095F6] ring-offset-2 scale-105 shadow-md"
                  : "opacity-85 hover:opacity-100 border border-gray-200 shadow-2xs"
              }`}
            >
              <img
                src={avatarUrl}
                alt={`Avatar ${idx + 1}`}
                className="w-full h-full object-cover bg-gray-50"
                loading="lazy"
              />
              {isSelected && (
                <div className="absolute inset-0 bg-[#0095F6]/30 backdrop-blur-[0.5px] flex items-center justify-center">
                  <Check size={16} className="text-white drop-shadow font-bold" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default AvatarPicker;
