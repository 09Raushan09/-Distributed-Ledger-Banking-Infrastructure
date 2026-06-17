import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

import authRouter from './routes/auth.route.js';
import accountRouter from './routes/account.route.js';
import transactionRoutes from './routes/transaction.route.js';

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173", 
    credentials: true 
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "Bank Transaction Ledger API is running smoothly."
    });
});

app.use("/api/auth", authRouter);
app.use("/api/accounts", accountRouter);
app.use("/api/transactions", transactionRoutes);

app.use((err, req, res, next) => {
    console.error("Error Logged:", err.message || err);
    
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        status: "error",
        message: err.message || "Internal Server Error"
    });
});

export default app;