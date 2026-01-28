const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    // Core identity
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Invalid email format"]
    },

    passwordHash: {
      type: String,
      required: true
    },

    firstName: {
      type: String,
      trim: true,
      default: ""
    },

    lastName: {
      type: String,
      trim: true,
      default: ""
    },

    // Organization assignment
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },

    // Role-based access control
    role: {
      type: String,
      enum: ["ADMIN", "OPERATOR", "VIEWER"],
      default: "VIEWER",
      index: true
    },

    // Permissions (flexible for future use)
    permissions: {
      type: [String],
      default: []
    },

    // Account status
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    // Last login tracking
    lastLoginAt: {
      type: Date,
      default: null
    },

    // Optional: phone, avatar, preferences
    phone: {
      type: String,
      default: ""
    },

    avatarUrl: {
      type: String,
      default: ""
    },

    preferences: {
      theme: { type: String, enum: ["light", "dark"], default: "light" },
      timezone: { type: String, default: "UTC" },
      notifications: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

// Compound index for efficient org + email queries
UserSchema.index({ orgId: 1, email: 1 });

// Compound index for org + role queries
UserSchema.index({ orgId: 1, role: 1 });

// Hash password before saving
UserSchema.pre("save", async function (next) {
  if (!this.isModified("passwordHash")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Method to compare passwords
UserSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

// Method to get public user data (exclude password)
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model("User", UserSchema);
