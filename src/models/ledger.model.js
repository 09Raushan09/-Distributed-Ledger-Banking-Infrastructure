import mongoose from 'mongoose';

const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Account association is required"],
        index: true,
        immutable: true
    },
    amount: {
        type: Number,
        required: [true, "Amount is required"],
        min: [1, "Amount must be at least 1"],
        immutable: true
    },
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction",
        required: [true, "Transaction association is required"],
        index: true,
        immutable: true
    },
    type: {
        type: String,
        enum: ["CREDIT", "DEBIT"],
        required: [true, "Ledger entry type (CREDIT/DEBIT) is required"],
        immutable: true
    }
}, { 
    timestamps: true 
});

function blockModification(next) {
    next(new Error("Ledger entries are strictly immutable. Update or delete operations are not allowed."));
}

ledgerSchema.pre('updateOne', blockModification);
ledgerSchema.pre('updateMany', blockModification);
ledgerSchema.pre('findOneAndUpdate', blockModification);
ledgerSchema.pre('deleteOne', blockModification);
ledgerSchema.pre('deleteMany', blockModification);
ledgerSchema.pre('findOneAndDelete', blockModification);

export const ledgerModel = mongoose.models.ledger || mongoose.model('ledger', ledgerSchema);
export default ledgerModel;