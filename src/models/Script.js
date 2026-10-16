import mongoose from "mongoose";

const scriptSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    content: {
      type: String,
      required: true,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Script", scriptSchema);
