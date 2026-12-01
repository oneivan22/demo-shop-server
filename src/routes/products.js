const express = require("express");
const { Op } = require("sequelize");
const { Product, Category } = require("../models");
const { getDiscountPercent, withDiscount } = require("../utils/discount");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { search, categoryId, sort } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    const products = await Product.findAll({
      where,
      include: [{ model: Category, as: "category" }],
      order: [["id", "ASC"]],
    });

    const result = [];

    for (const product of products) {
      const discountPercent = await getDiscountPercent(product.id);
      result.push(withDiscount(product, discountPercent));
    }

    if (sort === "price_asc") {
      result.sort((first, second) => first.finalPrice - second.finalPrice);
    }

    if (sort === "price_desc") {
      result.sort((first, second) => second.finalPrice - first.finalPrice);
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: Category, as: "category" }],
    });

    if (!product) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    const discountPercent = await getDiscountPercent(product.id);
    res.json(withDiscount(product, discountPercent));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
