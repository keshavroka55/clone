import prisma from "../../prisma.js";
import bcrypt from "bcryptjs";
import { registerUser, loginUser } from "./authService.js";
import { config } from "../../config/config.js";

const isStoreProfileCompleted = (profile) =>
    Boolean(
        profile &&
        profile.storeName?.trim() &&
        profile.address?.trim() &&
        profile.phone?.trim() &&
        profile.pan?.trim()
    );

const getStoreProfileIfSupported = async (userId) => {
    // In case server is running with an old Prisma client instance
    if (!prisma.storeProfile || typeof prisma.storeProfile.findUnique !== "function") {
        return null;
    }

    try {
        return await prisma.storeProfile.findUnique({
            where: { userId },
            select: { id: true, storeName: true, address: true, phone: true, pan: true },
        });
    } catch {
        return null;
    }
};

export const register = async (req, res) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ message: "Request body missing" });
        }

        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const user = await registerUser({ name, email, password });

        res.status(201).json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (err) {
        console.error("Register error:", err);
        res.status(400).json({ message: err.message || "Registration failed" });
    }
};


export const login = async (req, res) => {
    try {
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ message: "Request body missing" });
        }

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password required" });
        }

        const { user, token } = await loginUser({ email, password });
        const decodedTokenPayload = JSON.parse(
            Buffer.from(token.split(".")[1], "base64url").toString("utf8")
        );
        const tokenExpiresAt = decodedTokenPayload?.exp
            ? new Date(decodedTokenPayload.exp * 1000).toISOString()
            : null;

        const storeProfile = await getStoreProfileIfSupported(user.id);
        const storeProfileCompleted = isStoreProfileCompleted(storeProfile);

        res.cookie("token", token, {
            httpOnly: true,
            maxAge: 30 * 24 * 60 * 60 * 1000,
            sameSite: "lax",
            secure: config.NODE_ENV === "production",
        });

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                storeProfileCompleted,
                tokenExpiresAt,
            },
        });
    } catch (err) {
        console.error("Login error:", err);
        res.status(400).json({ message: err.message || "Login failed" });
    }
};


export const getMe = async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });

    const storeProfile = await getStoreProfileIfSupported(req.user.id);
    const storeProfileCompleted = isStoreProfileCompleted(storeProfile);

    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        storeProfileCompleted,
        tokenExpiresAt: req.tokenExp ? new Date(req.tokenExp * 1000).toISOString() : null,
    });
};

export const logout = (req, res) => {
    res.clearCookie("token");
    res.json({ message: "Logged out" });
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: "currentPassword and newPassword are required" });
        }

        if (String(newPassword).length < 6) {
            return res.status(400).json({ message: "New password must be at least 6 characters" });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { id: true, password: true },
        });

        if (!user?.password) {
            return res.status(400).json({ message: "Use Forgot password to set a password first" });
        }
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }

        const hashed = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hashed },
        });

        return res.json({ message: "Password updated successfully" });
    } catch (err) {
        console.error("Change password error:", err);
        return res.status(500).json({ message: "Failed to update password" });
    }
};

