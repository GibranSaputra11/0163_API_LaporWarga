const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../models");
const {
  validateUsername,
  validateEmail,
  validateNoTelepon,
  validateAlamat,
  validatePassword
} = require("../utils/validator");

const User = db.User;

function sanitizeUser(user) {
  return {
    user_id: user.user_id,
    username: user.username,
    email: user.email,
    no_telepon: user.no_telepon,
    alamat: user.alamat,
    peran: user.peran
  };
}

function generateTokens(user) {
  const accessToken = jwt.sign(
    {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      peran: user.peran
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || "15m" }
  );

  const refreshToken = jwt.sign(
    {
      user_id: user.user_id,
      type: "refresh"
    },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d" }
  );

  return { accessToken, refreshToken };
}

async function register(req, res) {
  try {
    const { username, email, no_telepon, alamat, password } = req.body || {};

    const vUsername = validateUsername(username);
    if (!vUsername.valid) return res.status(400).json({ message: vUsername.message });

    const vEmail = validateEmail(email);
    if (!vEmail.valid) return res.status(400).json({ message: vEmail.message });

    const vTelepon = validateNoTelepon(no_telepon);
    if (!vTelepon.valid) return res.status(400).json({ message: vTelepon.message });

    const vAlamat = validateAlamat(alamat);
    if (!vAlamat.valid) return res.status(400).json({ message: vAlamat.message });

    const vPassword = validatePassword(password);
    if (!vPassword.valid) return res.status(400).json({ message: vPassword.message });

    const existingUser = await User.findOne({
      where: { email: vEmail.value }
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email sudah terdaftar. Gunakan email lain atau silakan masuk."
      });
    }

    const hashedPassword = await bcrypt.hash(vPassword.value, 10);

    const newUser = await User.create({
      username: vUsername.value,
      email: vEmail.value,
      password: hashedPassword,
      no_telepon: vTelepon.value,
      alamat: vAlamat.value,
      peran: "WARGA"
    });

    return res.status(201).json({
      message: "Registrasi berhasil. Silakan masuk menggunakan akun Anda.",
      data: sanitizeUser(newUser)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat melakukan registrasi.",
      error: error.message
    });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    const vEmail = validateEmail(email);
    if (!vEmail.valid) return res.status(400).json({ message: vEmail.message });

    const rawPassword = typeof password === "string" ? password : "";
    if (!rawPassword || !rawPassword.trim()) {
      return res.status(400).json({
        message: "Email dan kata sandi wajib diisi."
      });
    }

    const user = await User.findOne({
      where: { email: vEmail.value }
    });

    if (!user) {
      return res.status(401).json({
        message: "Email atau kata sandi salah."
      });
    }

    const validPassword = await bcrypt.compare(rawPassword, user.password);
    if (!validPassword) {
      return res.status(401).json({
        message: "Email atau kata sandi salah."
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    return res.status(200).json({
      message: "Login berhasil.",
      access_token: accessToken,
      refresh_token: refreshToken,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat melakukan login.",
      error: error.message
    });
  }
}

async function refresh(req, res) {
  try {
    const { refresh_token } = req.body || {};

    if (!refresh_token || typeof refresh_token !== "string") {
      return res.status(400).json({
        message: "Refresh token wajib disertakan."
      });
    }

    const decoded = jwt.verify(
      refresh_token,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );

    if (decoded.type !== "refresh" || !decoded.user_id) {
      return res.status(401).json({
        message: "Sesi Anda telah berakhir, silakan masuk kembali."
      });
    }

    const user = await User.findByPk(decoded.user_id);
    if (!user) {
      return res.status(401).json({
        message: "Akun pengguna tidak ditemukan. Silakan masuk kembali."
      });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    return res.status(200).json({
      message: "Token berhasil diperbarui.",
      access_token: accessToken,
      refresh_token: refreshToken,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(401).json({
      message: "Sesi Anda telah berakhir, silakan masuk kembali."
    });
  }
}

async function me(req, res) {
  try {
    const user = await User.findByPk(req.user.user_id);
    if (!user) {
      return res.status(404).json({
        message: "Data pengguna tidak ditemukan."
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil profil pengguna.",
      data: sanitizeUser(user)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil profil pengguna.",
      error: error.message
    });
  }
}

module.exports = {
  register,
  login,
  refresh,
  me
};
