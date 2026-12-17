import { Link } from "react-router-dom";
import Avatar from "../common/Avatar";

const SIZES = {
  md: { ring: "w-9 h-9 sm:w-10 sm:h-10", plain: "w-8 h-8 sm:w-9 sm:h-9" },
  lg: { ring: "w-11 h-11", plain: "w-10 h-10" },
};

// Opens the author's story when there is one, otherwise their profile
export function ReelAuthorAvatar({ user, username, storyGroup, onOpenStory, size = "md" }) {
  const avatar = (
    <Avatar
      src={user?.profilePic}
      alt={username}
      gender={user?.gender}
      username={username}
      className={`w-full h-full rounded-full object-cover ${
        storyGroup ? "border-2 border-white bg-white" : ""
      }`}
    />
  );

  if (!storyGroup) {
    return (
      <Link
        to={`/profile/${user?._id || ""}`}
        className={`${SIZES[size].plain} rounded-full flex-shrink-0 overflow-hidden hover:opacity-90`}
      >
        {avatar}
      </Link>
    );
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onOpenStory(storyGroup);
      }}
      className={`${SIZES[size].ring} rounded-full p-[2px] ig-story-ring flex-shrink-0 cursor-pointer hover:scale-105 transition-transform`}
      title={`View ${username}'s story`}
    >
      {avatar}
    </div>
  );
}

export default ReelAuthorAvatar;
