
import { Router } from "express";

import {
    register,
    login,
    refresh,
    getMe,
    logout
} from "../controllers/users.controller.js";

import {
    registerSchema,
    loginSchema
} from "../validators/auth.validator.js";

import { validate } from "../middleware/validate.middleware.js";
import { authLimiter } from "../middleware/security.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";
import { protectCsrf } from "../middleware/csrf.middleware.js";
const router = Router();

router.post(
    "/register",
    authLimiter,
    validate(registerSchema),
    register
);

router.post(
    "/login",
    authLimiter,
    protectCsrf,
    validate(loginSchema),
    login
);

router.post("/refresh", authLimiter, protectCsrf, refresh);
router.get("/me", authenticate, getMe);
router.post("/logout", authenticate, protectCsrf, logout);
router.get(
    "/admin/check",
    authenticate,
    authorize("admin"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Admin access granted"
        });
    }
);

router.route("/add_to_activity");
router.route("/get_all_activity");

export default router;
