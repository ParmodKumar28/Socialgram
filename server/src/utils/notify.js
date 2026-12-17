import { emitToUser } from "../socket/index.js";

export const notifyUser = (recipientId, sender, payload) => {
  emitToUser(recipientId, "new_notification", {
    ...payload,
    sender: {
      _id: sender._id,
      username: sender.username,
      name: sender.name,
      profilePic: sender.profilePic,
      gender: sender.gender,
    },
    createdAt: new Date(),
  });
};

export const truncate = (text = "", length = 30) =>
  text.length > length ? `${text.slice(0, length)}...` : text;
