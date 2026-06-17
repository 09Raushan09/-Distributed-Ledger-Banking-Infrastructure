import userModel from "../models/user.model.js";
import jwt from "jsonwebtoken";
import tokenBlackListModel from "../models/blacklist.model.js";
import { sendRegistrationEmail } from "../services/email.service.js";

export const userRegisterController = async (req, res) => {
    try {
        const { email, password, name } = req.body;
        
        if (!email || !password || !name) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const isExists = await userModel.findOne({ email });
        if (isExists) {
            return res.status(400).json({ message: "This email is already registered" });
        }

        const user = await userModel.create({ email, password, name });
        
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "3d" });

        res.cookie("token", token, { 
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
        });

        try {
            sendRegistrationEmail(user.email, user.name);
        } catch (emailError) {
            console.error("Failed to send welcome email:", emailError.message);
        }

        return res.status(201).json({ 
            message: "Registration successful", 
            user: { _id: user._id, email: user.email, name: user.name }, 
            token 
        });

    } catch (error) {
        return res.status(500).json({ message: "Error registering user", error: error.message });
    }
};

export const userLoginController = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await userModel.findOne({ email }).select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "3d" });
        
        res.cookie("token", token, { 
            httpOnly: true, 
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
        });

        return res.status(200).json({ 
            message: "Login successful", 
            user: { _id: user._id, email: user.email, name: user.name }, 
            token 
        });

    } catch (error) {
        return res.status(500).json({ message: "Error during login", error: error.message });
    }
};

export const userLogoutController = async (req, res) => {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];
        
        if (!token) {
            return res.status(200).json({ message: "Already logged out" });
        }

        await tokenBlackListModel.create({ token });
        
        res.clearCookie("token");
        
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Error during logout", error: error.message });
    }
};