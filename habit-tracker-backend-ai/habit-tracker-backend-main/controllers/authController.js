import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createUser, findUserByEmail, getUserById, updateUser } from "../models/userModel.js";

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existing = await findUserByEmail(email);
    if (existing.data) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data, error } = await createUser({
      name,
      email,
      password: hashedPassword
    });

    if (error) throw error;

    const { password: _, ...userWithoutPassword } = data[0];

    return res.status(201).json({
      user: userWithoutPassword,
      token: generateToken(data[0].id)
    });
  } catch (error) {
    console.error("Registration error:", error);
    // detect common fetch failure from Supabase (network connectivity issues)
    if (error.message && error.message.toLowerCase().includes("fetch failed")) {
      return res.status(503).json({
        message: "Unable to reach database server. Please check your network or Supabase configuration.",
        error: error.message,
      });
    }
    return res.status(500).json({ message: "Registration failed", error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data } = await findUserByEmail(email);

    if (!data || !(await bcrypt.compare(password, data.password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const { password: _, ...userWithoutPassword } = data;

    return res.json({
      user: userWithoutPassword,
      token: generateToken(data.id)
    });
  } catch (error) {
    console.error("Login error:", error);
    if (error.message && error.message.toLowerCase().includes("fetch failed")) {
      return res.status(503).json({
        message: "Unable to reach database server. Please check your network or Supabase configuration.",
        error: error.message,
      });
    }
    return res.status(500).json({ message: "Login failed", error: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const { data, error } = await getUserById(req.user.id);
    
    if (error || !data) {
      return res.status(404).json({ message: "User not found" });
    }

    const { password: _, ...userWithoutPassword } = data;
    return res.json(userWithoutPassword);
  } catch (error) {
    console.error("Get profile error:", error);
    return res.status(500).json({ message: "Failed to fetch profile", error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, email, avatar_url } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (avatar_url) updateData.avatar_url = avatar_url;

    const { data, error } = await updateUser(req.user.id, updateData);
    
    if (error || !data || !data[0]) {
      return res.status(400).json({ message: "Failed to update profile" });
    }

    const { password: _, ...userWithoutPassword } = data[0];
    return res.json(userWithoutPassword);
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({ message: "Failed to update profile", error: error.message });
  }
};