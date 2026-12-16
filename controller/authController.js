const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../models");

const User = db.User;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10,15}$/;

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

    const cleanUsername = typeof username === "string" ? username.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanTelepon = typeof no_telepon === "string" ? no_telepon.trim() : "";
    const cleanAlamat = typeof alamat === "string" ? alamat.trim() : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!cleanUsername || !cleanEmail || !cleanTelepon || !cleanAlamat || !rawPassword) {
      return res.status(400).json({
        message: "Semua kolom wajib diisi (username, email, no_telepon, alamat, password)."
      });
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({
        message: "Username harus terdiri dari 3 hingga 30 karakter."
      });
    }

    if (!EMAIL_REGEX.test(cleanEmail) || cleanEmail.length > 255) {
      return res.status(400).json({
        message: "Format email tidak valid."
      });
    }

    if (!PHONE_REGEX.test(cleanTelepon)) {
      return res.status(400).json({
        message: "Nomor telepon harus terdiri dari 10 hingga 15 digit angka."
      });
    }

    if (cleanAlamat.length < 5 || cleanAlamat.length > 100) {
      return res.status(400).json({
        message: "Alamat tempat tinggal harus terdiri dari 5 hingga 100 karakter."
      });
    }

    if (rawPassword.length < 8) {
      return res.status(400).json({
        message: "Kata sandi minimal 8 karakter."
      });
    }

    const existingUser = await User.findOne({
      where: { email: cleanEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email sudah terdaftar. Gunakan email lain atau silakan masuk."
      });
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    // REQ-AUTH-03: Akun baru melalui registrasi publik selalu berperan sebagai WARGA
    const newUser = await User.create({
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      no_telepon: cleanTelepon,
      alamat: cleanAlamat,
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

    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const rawPassword = typeof password === "string" ? password : "";

    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({
        message: "Email dan kata sandi wajib diisi."
      });
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        message: "Format email tidak valid."
      });
    }

    const user = await User.findOne({
      where: { email: cleanEmail }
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
