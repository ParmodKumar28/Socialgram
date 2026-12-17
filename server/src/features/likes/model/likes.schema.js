import mongoose from "mongoose";

const likesSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: "User",
  },
  likeable: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: "on_model",
  },
  on_model: {
    type: String,
    enum: ["Post", "Comment"],
    required: true,
  },
}, {timestamps: true});

const LikeModel = mongoose.model("Like", likesSchema);

export default LikeModel;
