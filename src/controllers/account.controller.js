import mongoose from "mongoose";
import accountModel from "../models/account.model.js";

export const createAccountController = async (req, res) => {
    try {
        const existingAccount = await accountModel.findOne({ user: req.user._id });
        if (existingAccount) {
            return res.status(400).json({ message: "Account already exists for this user" });
        }

        const account = await accountModel.create({ user: req.user._id });
        return res.status(201).json({ message: "Account created successfully", account });
    } catch (error) {
        return res.status(500).json({ message: "Error creating account", error: error.message });
    }
};

export const getUserAccountsController = async (req, res) => {
    try {
        const accounts = await accountModel.find({ user: req.user._id });
        return res.status(200).json({ accounts });
    } catch (error) {
        return res.status(500).json({ message: "Error fetching user accounts", error: error.message });
    }
};

export const getAccountBalanceController = async (req, res) => {
    try {
        const { accountId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(accountId)) {
            return res.status(400).json({ message: "Invalid account ID format" });
        }

        const account = await accountModel.findOne({ _id: accountId, user: req.user._id });
        if (!account) {
            return res.status(404).json({ message: "Account not found or access denied" });
        }

        const balance = await account.getBalance();
        return res.status(200).json({ accountId: account._id, balance });
    } catch (error) {
        return res.status(500).json({ message: "Error calculating account balance", error: error.message });
    }
};