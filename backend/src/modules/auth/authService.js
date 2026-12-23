import prisma from "../../prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../../config/config.js";

export const registerUser = async ({ name, email, password }) => {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new Error("Email already registered");

    if (!name || !email || !password) {
        throw new Error("All fields are required");
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
        data: { name, email, password: hashed, role: "ADMIN" },
    });

    console.log("Registration is successful!");
    console.log("Registered User:", { id: user.id, name: user.name, email: user.email, role: user.role })
    return user;
};


export const loginUser = async ({ email, password }) => {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user?.password) throw new Error("Invalid credentials");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new Error("Invalid credentials");

    // generate JWT
    const token = jwt.sign(
        { id: user.id, role: user.role },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRATION }
    );
    console.log("Login is successful!");
    console.log("Logged in User:", { id: user.id, name: user.name, email: user.email, role: user.role });
    return { user, token };
};
