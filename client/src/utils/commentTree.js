// Comments are one level deep in the UI: root comments, each with its replies

export const addToTree = (comments, comment, parentId) =>
  parentId
    ? comments.map((c) =>
        c._id === parentId ? { ...c, replies: [...(c.replies || []), comment] } : c
      )
    : [...comments, comment];

export const removeFromTree = (comments, commentId) =>
  comments
    .filter((c) => c._id !== commentId)
    .map((c) => ({ ...c, replies: (c.replies || []).filter((r) => r._id !== commentId) }));

export const countTree = (comments) =>
  comments.reduce((total, c) => total + 1 + (c.replies?.length || 0), 0);
