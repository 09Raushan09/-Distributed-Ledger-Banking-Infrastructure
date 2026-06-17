import express from 'express';
import { authMiddleware, authSystemUserMiddleware } from '../middleware/auth.middleware.js';
import { createTransaction, createInitialFundsTransaction } from '../controllers/transaction.controller.js';

const transactionRouter = express.Router();

transactionRouter.post("/transfer", authMiddleware, createTransaction);

transactionRouter.post("/system/initial-funds", authSystemUserMiddleware, createInitialFundsTransaction);

export default transactionRouter;