import jwt from 'jsonwebtoken';
import userModel from '../models/user.model.js';
import tokenBlackListModel from '../models/blacklist.model.js';

export const authMiddleware = async (req, res, next) => {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "No token provided, access denied" });
        }

        const isBlacklisted = await tokenBlackListModel.findOne({ token });
        if (isBlacklisted) {
            return res.status(401).json({ message: "Session expired, please login again" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        
        const user = await userModel.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }
        
        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};

export const authSystemUserMiddleware = async (req, res, next) => {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "No token provided, access denied" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY); 
        
        const user = await userModel.findById(decoded.userId).select("+systemUser");
        
        if (!user || !user.systemUser) {
            return res.status(403).json({ message: "Access denied: Admin privileges required" });
        }

        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Authentication failed" });
    }
};