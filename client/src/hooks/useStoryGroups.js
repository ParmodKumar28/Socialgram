import { useSelector } from "react-redux";
import { storiesSelector } from "../redux/slices/storiesSlice";

// Returns a lookup for a user's active stories (undefined when they have none)
export function useStoryGroups() {
  const { feedStories = [] } = useSelector(storiesSelector);
  const findStoryGroup = (userId) =>
    userId
      ? feedStories.find(
          (group) =>
            String(group.user?._id || group.user?.id) === String(userId) && group.stories?.length > 0
        )
      : undefined;
  return { feedStories, findStoryGroup };
}
