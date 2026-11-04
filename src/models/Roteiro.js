import mongoose from "mongoose";
import { blocoSchema } from "./Bloco.js";
import { omitInternalMetadata } from "./jsonTransform.js";

const roteiroSchema = new mongoose.Schema(
  {
    titulo: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    blocos: {
      type: [blocoSchema],
      default: [],
    },
    produto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    edicao: {
      data: { type: Date, default: null },
      turno: {
        type: String,
        trim: true,
        default: null,
        validate: {
          validator: (value) => value === null || value.length > 0,
          message: "Edition shift cannot be empty",
        },
      },
    },
    status: {
      type: String,
      enum: ["Rascunho", "Aprovado", "Em Teste", "Finalizado"],
      default: "Rascunho",
    },
  },
  {
    timestamps: true,
    collection: "scripts",
    toJSON: { transform: omitInternalMetadata },
  },
);

roteiroSchema.index({ status: 1, updatedAt: -1 });
roteiroSchema.index({ produto: 1, "edicao.data": -1 });

export default mongoose.model("Roteiro", roteiroSchema);
