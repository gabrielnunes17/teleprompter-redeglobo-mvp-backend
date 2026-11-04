import mongoose from "mongoose";
import { omitInternalMetadata } from "./jsonTransform.js";

export const blocoSchema = new mongoose.Schema(
  {
    retranca: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    lauda: {
      type: String,
      default: "",
    },
  },
  {
    _id: true,
    toJSON: { transform: omitInternalMetadata },
  },
);
