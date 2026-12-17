const OPTIONS = [
  {
    value: "public",
    id: "accountTypePublic",
    title: "Public Account",
    description: "Anyone on or off Socialgram can see your profile, posts, and reels.",
  },
  {
    value: "private",
    id: "accountTypePrivate",
    title: "Private Account",
    description: "Only approved followers can view your posts, reels, and stories.",
  },
];

export function PrivacyOptions({ value, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">
          Account Privacy
        </label>
        <div className="space-y-3">
          {OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`flex items-start space-x-3.5 p-3.5 sm:p-4 border rounded-xl cursor-pointer transition ${
                value === option.value
                  ? "border-[#0095F6] bg-blue-50/40 ring-1 ring-[#0095F6]/30"
                  : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="accountType"
                id={option.id}
                value={option.value}
                checked={value === option.value}
                onChange={onChange}
                className="mt-0.5 text-[#0095F6] focus:ring-[#0095F6] cursor-pointer"
              />
              <div className="flex-1">
                <span className="block text-sm font-semibold text-gray-900">{option.title}</span>
                <span className="block text-xs text-gray-500 mt-0.5 leading-relaxed">
                  {option.description}
                </span>
              </div>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

export default PrivacyOptions;
