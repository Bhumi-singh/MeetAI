
export const protectCsrf = (req, res, next) => {
    const origin = req.get("Origin");
    const allowedOrigin = process.env.CLIENT_URL;

    if (origin !== allowedOrigin) {
        return res.status(403).json({
            success: false,
            message: "Invalid request origin"
        });
    }

    next();
};
