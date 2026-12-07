import mongoose from "mongoose";

const EmployeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: String,
    phone: String,
    cnic: String,
    designation: String,
    department: String,
    address: String,
    joiningDate: { type: Date, required: [true, "Joining date is required"] }, // the experience letter is generated from this
    lastWorkingDate: Date, // filled in when the employee resigns
    // active = working here, resigned = left by choice, terminated = company ended the employment
    status: { type: String, enum: ["active", "resigned", "terminated"], default: "active" },
    emergencyContact: {
      name: String,
      relation: String,
      phone: String,
    },
  },
  { timestamps: true }
);

// In dev mode, avoid compiling the model twice by checking first
export default mongoose.models.Employee || mongoose.model("Employee", EmployeeSchema);
