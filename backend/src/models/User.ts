import mongoose, { InferSchemaType } from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
    createdAt: { type: Date, default: () => new Date(), required: true },
    updatedAt: { type: Date, default: () => new Date(), required: true },
  },
  { versionKey: false },
);

UserSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

export type UserDocument = InferSchemaType<typeof UserSchema>;

/**
 * User model for authentication.
 */
export const User = mongoose.model<UserDocument>("User", UserSchema);

