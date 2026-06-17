import mongoose from "mongoose";
import transactionModel from "../models/transaction.model.js";
import ledgerModel from "../models/ledger.model.js";
import accountModel from "../models/account.model.js";
import { sendTransactionEmail, sendTransactionFailureEmail } from "../services/email.service.js";

export const createTransaction = async (req, res) => {
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

    // Base inputs validation
    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: "All fields are required" });
    }
    if (amount <= 0) {
        return res.status(400).json({ message: "Transaction amount must be greater than zero" });
    }
    if (fromAccount === toAccount) {
        return res.status(400).json({ message: "Sender and receiver accounts cannot be the same" });
    }

    // Idempotency check: Double-payment request prevention
    const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey });
    if (isTransactionAlreadyExists) {
        return res.status(400).json({ 
            message: "Transaction already processed or in progress", 
            transaction: isTransactionAlreadyExists 
        });
    }

    // Fetch accounts details
    const fromUserAccount = await accountModel.findById(fromAccount);
    const toUserAccount = await accountModel.findById(toAccount);

    if (!fromUserAccount || !toUserAccount) {
        return res.status(404).json({ message: "One or both accounts not found" });
    }

    // Security check: Verify if both accounts are active
    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({ message: "Transaction cannot proceed with inactive accounts" });
    }

    // Balance evaluation
    const balance = await fromUserAccount.getBalance();
    if (balance < amount) {
        return res.status(400).json({ message: `Insufficient balance. Available: ${balance}` });
    }

    // Start Mongoose ACID Transaction Session
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Step A: Create dynamic pending entry
        const [transaction] = await transactionModel.create([{
            fromAccount, toAccount, amount, idempotencyKey, status: "PENDING"
        }], { session });

        // Step B: Double-entry ledger registration (DEBIT sender)
        await ledgerModel.create([{
            account: fromAccount, amount: amount, transaction: transaction._id, type: "DEBIT"
        }], { session });

        // Step C: Double-entry ledger registration (CREDIT receiver)
        await ledgerModel.create([{
            account: toAccount, amount: amount, transaction: transaction._id, type: "CREDIT"
        }], { session });

        // Step D: Mark transaction status as COMPLETED
        const completedTransaction = await transactionModel.findByIdAndUpdate(
            transaction._id, 
            { status: "COMPLETED" }, 
            { session, new: true }
        );

        // Commit all changes to the database atomically
        await session.commitTransaction();
        session.endSession();

        // Trigger asynchronous success email alert
        try {
            sendTransactionEmail(req.user.email, req.user.name, amount, toAccount);
        } catch (emailErr) {
            console.error("Success email alert failed:", emailErr.message);
        }

        return res.status(201).json({ 
            message: "Transaction completed successfully", 
            transaction: completedTransaction 
        });

    } catch (error) {
        // Rollback all database operations if any step fails
        await session.abortTransaction();
        session.endSession();

        // Trigger failure email alert
        try {
            sendTransactionFailureEmail(req.user.email, req.user.name, amount, toAccount);
        } catch (emailErr) {
            console.error("Failure email alert failed:", emailErr.message);
        }

        return res.status(500).json({ message: "Transaction failed and rolled back", error: error.message });
    }
};

export const createInitialFundsTransaction = async (req, res) => {
    const { toAccount, amount, idempotencyKey } = req.body;

    // Base validation
    if (!toAccount || !amount || !idempotencyKey) {
        return res.status(400).json({ message: "All fields are required" });
    }

    // Verify target user account exists
    const toUserAccount = await accountModel.findById(toAccount);
    if (!toUserAccount) {
        return res.status(404).json({ message: "Target user account not found" });
    }

    if (amount <= 0) {
        return res.status(400).json({ message: "Injection amount must be greater than zero" });
    }

    // Idempotency check for systemic injection
    const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey });
    if (isTransactionAlreadyExists) {
        return res.status(400).json({ 
            message: "This initial funding key has already been used", 
            transaction: isTransactionAlreadyExists 
        });
    }

    // 🌟 CENTRAL BANK VAULT REFERENCE
    // Is static zero-address se funds inject honge taaki target user par sirf CREDIT entry lage
    const SYSTEM_VAULT_ID = "000000000000000000000000"; 

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        // Step A: Main transaction log book mein entry save karein
        const [transaction] = await transactionModel.create([{
            fromAccount: SYSTEM_VAULT_ID, 
            toAccount, 
            amount, 
            idempotencyKey, 
            status: "COMPLETED"
        }], { session });

        await ledgerModel.create([{
            account: SYSTEM_VAULT_ID, 
            amount: amount, 
            transaction: transaction._id, 
            type: "DEBIT"
        }], { session });

        // Step B: Sirf Target user ke ledger account mein CREDIT entry pass karein
        // Isse koi self-debit transaction collision nahi hoga aur balance correct add hoga
        await ledgerModel.create([{
            account: toAccount, 
            amount: amount, 
            transaction: transaction._id, 
            type: "CREDIT"
        }], { session });

        // Commit execution block to MongoDB
        await session.commitTransaction();
        session.endSession();

        return res.status(201).json({ 
            message: "Initial funds injected successfully from Central Vault", 
            transaction 
        });
    } catch (error) {
        // Rollback on any failure
        await session.abortTransaction();
        session.endSession();
        return res.status(500).json({ message: "System fund injection failed", error: error.message });
    }
};

// import mongoose from "mongoose";
// import transactionModel from "../models/transaction.model.js";
// import ledgerModel from "../models/ledger.model.js";
// import accountModel from "../models/account.model.js";
// import { sendTransactionEmail, sendTransactionFailureEmail } from "../services/email.service.js";

// // 1. Peer-to-Peer (P2P) Fund Transfer
// export const createTransaction = async (req, res) => {
//     const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

//     // Base inputs validation
//     if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
//         return res.status(400).json({ message: "All fields are required" });
//     }
//     if (amount <= 0) {
//         return res.status(400).json({ message: "Transaction amount must be greater than zero" });
//     }
//     if (fromAccount === toAccount) {
//         return res.status(400).json({ message: "Sender and receiver accounts cannot be the same" });
//     }

//     // Idempotency check: Double-payment request prevention
//     const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey });
//     if (isTransactionAlreadyExists) {
//         return res.status(400).json({ 
//             message: "Transaction already processed or in progress", 
//             transaction: isTransactionAlreadyExists 
//         });
//     }

//     // Fetch accounts details
//     const fromUserAccount = await accountModel.findById(fromAccount);
//     const toUserAccount = await accountModel.findById(toAccount);

//     if (!fromUserAccount || !toUserAccount) {
//         return res.status(404).json({ message: "One or both accounts not found" });
//     }

//     // Security check: Verify if both accounts are active
//     if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
//         return res.status(400).json({ message: "Transaction cannot proceed with inactive accounts" });
//     }

//     // Balance evaluation
//     const balance = await fromUserAccount.getBalance();
//     if (balance < amount) {
//         return res.status(400).json({ message: `Insufficient balance. Available: ${balance}` });
//     }

//     // Start Mongoose ACID Transaction Session
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//         // Step A: Create dynamic pending entry
//         const [transaction] = await transactionModel.create([{
//             fromAccount, toAccount, amount, idempotencyKey, status: "PENDING"
//         }], { session });

//         // Step B: Double-entry ledger registration (DEBIT sender)
//         await ledgerModel.create([{
//             account: fromAccount, amount: amount, transaction: transaction._id, type: "DEBIT"
//         }], { session });

//         // Step C: Double-entry ledger registration (CREDIT receiver)
//         await ledgerModel.create([{
//             account: toAccount, amount: amount, transaction: transaction._id, type: "CREDIT"
//         }], { session });

//         // Step D: Mark transaction status as COMPLETED
//         const completedTransaction = await transactionModel.findByIdAndUpdate(
//             transaction._id, 
//             { status: "COMPLETED" }, 
//             { session, new: true }
//         );

//         // Commit all changes to the database atomically
//         await session.commitTransaction();
//         session.endSession();

//         // Trigger asynchronous success email alert
//         try {
//             sendTransactionEmail(req.user.email, req.user.name, amount, toAccount);
//         } catch (emailErr) {
//             console.error("Success email alert failed:", emailErr.message);
//         }

//         return res.status(201).json({ 
//             message: "Transaction completed successfully", 
//             transaction: completedTransaction 
//         });

//     } catch (error) {
//         // Rollback all database operations if any step fails
//         await session.abortTransaction();
//         session.endSession();

//         // Trigger failure email alert
//         try {
//             sendTransactionFailureEmail(req.user.email, req.user.name, amount, toAccount);
//         } catch (emailErr) {
//             console.error("Failure email alert failed:", emailErr.message);
//         }

//         return res.status(500).json({ message: "Transaction failed and rolled back", error: error.message });
//     }
// };

// // 2. System/Admin Initial Funds Injection
// export const createInitialFundsTransaction = async (req, res) => {
//     const { toAccount, amount, idempotencyKey } = req.body;

//     if (!toAccount || !amount || !idempotencyKey) {
//         return res.status(400).json({ message: "All fields are required" });
//     }

//     const toUserAccount = await accountModel.findById(toAccount);
//     if (!toUserAccount) {
//         return res.status(404).json({ message: "Target user account not found" });
//     }

//     // Admin account trace
//     const fromUserAccount = await accountModel.findOne({ user: req.user._id });
//     if (!fromUserAccount) {
//         return res.status(404).json({ message: "System master account not found" });
//     }

//     // Prevention guard: Check if admin is trying to loop funds into their own account
//     // if (fromUserAccount._id.toString() === toAccount.toString()) {
//     //     return res.status(400).json({ message: "Cannot inject initial funds into the system master account itself" });
//     // }

//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//         const [transaction] = await transactionModel.create([{
//             fromAccount: fromUserAccount._id, toAccount, amount, idempotencyKey, status: "COMPLETED"
//         }], { session });

//         await ledgerModel.create([{
//             account: fromUserAccount._id, amount: amount, transaction: transaction._id, type: "DEBIT"
//         }], { session });

//         await ledgerModel.create([{
//             account: toAccount, amount: amount, transaction: transaction._id, type: "CREDIT"
//         }], { session });

//         await session.commitTransaction();
//         session.endSession();

//         return res.status(201).json({ message: "Initial systemic capital injection processed", transaction });
//     } catch (error) {
//         await session.abortTransaction();
//         session.endSession();
//         return res.status(500).json({ message: "System fund injection failed", error: error.message });
//     }
// };