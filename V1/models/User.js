import mongoose from "mongoose";
import { UserSchema } from "./userSchema.mjs";

// In dev mode, avoid compiling the model twice by checking first
export default mongoose.models.User || mongoose.model("User", UserSchema);
