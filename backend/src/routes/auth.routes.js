import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";

const authRouter = Router();

authRouter.post("/register", authController.register);

authRouter.get("/get-me", authController.getMe);

authRouter.get("/refresh-token", authController.refreshToken);
authRouter.post("/refresh-token", authController.refreshToken);

authRouter.get("/logout", authController.logout);
authRouter.post("/logout", authController.logout);

authRouter.post("/login", authController.login);

authRouter.post("/verify-email", authController.verifyEmail);

export default authRouter;
