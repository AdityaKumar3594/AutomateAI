import express from "express";
import { login, logout, me } from "../controllers/auth.controller.js";
import protect from "../middleware/protect.js";

const authRouter = express.Router();

authRouter.post("/login", login);
authRouter.get("/me",protect, me);
authRouter.post("/logout", logout);


export default authRouter;