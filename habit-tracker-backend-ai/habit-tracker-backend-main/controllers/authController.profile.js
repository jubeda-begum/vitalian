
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
