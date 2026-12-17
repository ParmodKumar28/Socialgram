export const filterConversations = (conversations, query) => {
  const needle = query.toLowerCase();
  return conversations.filter(({ participant }) =>
    [participant?.username, participant?.name].some((value) =>
      (value || "").toLowerCase().includes(needle)
    )
  );
};
