import mongoose from "mongoose";

const followersSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    following: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    isApprovedRequest: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const FollowerModel = mongoose.model("Follower", followersSchema);

export default FollowerModel;
