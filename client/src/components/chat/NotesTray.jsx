import Avatar from "../common/Avatar";

export function NotesTray({ signedUser, storyGroups, onOpenStory }) {
  return (
    <div className="px-5 py-3 border-b border-gray-100 flex items-center space-x-4 overflow-x-auto scrollbar-none">
      <div className="flex flex-col items-center flex-shrink-0 cursor-pointer group">
        <div className="relative mb-1">
          <div className="w-14 h-14 rounded-full overflow-hidden border border-gray-200">
            <Avatar
              src={signedUser?.profilePic}
              alt={signedUser?.username}
              gender={signedUser?.gender}
              username={signedUser?.username}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 bg-gray-100 text-[10px] text-gray-500 font-medium px-2 py-0.5 rounded-full border border-gray-200 shadow-2xs whitespace-nowrap">
            + Note...
          </span>
        </div>
        <span className="text-[11px] text-gray-500 truncate max-w-[60px]">
          Your note
        </span>
      </div>

      {storyGroups.slice(0, 4).map((storyGroup) => {
        const u = storyGroup.user;
        const uname = u?.username || "friend";
        return (
          <div
            key={u?._id || uname}
            onClick={() => onOpenStory(storyGroup)}
            className="flex flex-col items-center flex-shrink-0 cursor-pointer group"
          >
            <div className="relative mb-1">
              <div className="w-14 h-14 rounded-full p-[2px] ig-story-ring flex-shrink-0">
                <Avatar
                  src={u?.profilePic}
                  alt={uname}
                  gender={u?.gender}
                  username={uname}
                  className="w-full h-full rounded-full object-cover border-2 border-white bg-white"
                />
              </div>
            </div>
            <span className="text-[11px] text-gray-700 truncate max-w-[60px]">
              {uname}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default NotesTray;
