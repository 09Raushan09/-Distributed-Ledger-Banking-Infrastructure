import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
    fromAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Sender account is required"],
        index: true
    },
    toAccount: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Receiver account is required"],
        index: true
    },
    amount: {
        type: Number,
        required: [true, "Transaction amount is required"],
        min: [1, "Amount must be at least 1"]
    },
    status: {
        type: String,
        enum: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
        default: "PENDING"
    },
    idempotencyKey: {
        type: String,
        required: [true, "Idempotency key is required"],
        unique: true 
    }
}, {
    timestamps: true
});

transactionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 172800 });

export const transactionModel = mongoose.models.transaction || mongoose.model("transaction", transactionSchema);
export default transactionModel; 