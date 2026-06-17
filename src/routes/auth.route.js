import express from 'express';
import { 
  userRegisterController, 
  userLoginController, 
  userLogoutController 
} from '../controllers/auth.controller.js';

const authRouter = express.Router();

authRouter.post("/register", userRegisterController);

authRouter.post("/login", userLoginController);

authRouter.post("/logout", userLogoutController);

export default authRouter;