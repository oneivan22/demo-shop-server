const { User } = require("../models");

module.exports = async function auth(req, res, next) {
  try {
    const userId = req.header("x-user-id");

    if (!userId) {
      return res.status(401).json({
        message: "Не передан заголовок x-user-id",
      });
    }

    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(401).json({
        message: "Пользователь не найден",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
