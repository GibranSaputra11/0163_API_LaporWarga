const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.peran) {
      return res.status(401).json({
        message: "Autentikasi diperlukan."
      });
    }

    if (!allowedRoles.includes(req.user.peran)) {
      return res.status(403).json({
        message: "Akses ditolak. Peran Anda tidak memiliki izin untuk fitur ini."
      });
    }

    return next();
  };
};

module.exports = requireRole;
