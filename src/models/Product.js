import mongoose from "mongoose";
import { omitInternalMetadata } from "./jsonTransform.js";

const productSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: omitInternalMetadata },
  },
);

export default mongoose.model("Product", productSchema);
