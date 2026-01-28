const mongoose = require("mongoose");

const TokenBlacklistSchema = new mongoose.Schema(
  {
    // The JWT token that's being blacklisted
    token: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    // User who logged out
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // Organization for scoped queries
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },

    // When the token was added to blacklist
    blacklistedAt: {
      type: Date,
      default: Date.now
    },

    // When the token will expire (should match JWT expiration)
    expiresAt: {
      type: Date,
      required: true,
      index: true
      // TTL index: MongoDB will auto-delete after this date
    },

    // Reason for blacklist (logout, password change, etc.)
    reason: {
      type: String,
      enum: ["LOGOUT", "PASSWORD_CHANGE", "ACCOUNT_DEACTIVATION", "SECURITY_EVENT"],
      default: "LOGOUT"
    }
  },
  { timestamps: true }
);

// TTL index: automatically delete documents 1 second after expiresAt
TokenBlacklistSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 1 });

// Compound index for efficient org + user queries
TokenBlacklistSchema.index({ orgId: 1, userId: 1 });

module.exports = mongoose.model("TokenBlacklist", TokenBlacklistSchema);
