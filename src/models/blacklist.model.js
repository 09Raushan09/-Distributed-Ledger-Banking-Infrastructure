import mongoose from 'mongoose';

const tokenBlacklistSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required"],
        unique: true
    }
}, { 
    timestamps: true 
});

tokenBlacklistSchema.index({ createdAt: 1 }, { expireAfterSeconds: 259200 });

export const tokenBlackListModel = mongoose.models.tokenBlackList || mongoose.model("tokenBlackList", tokenBlacklistSchema);
export default tokenBlackListModel;