const express = require("express");
const { sequelize, Order, Product, User } = require("../models");
const { getDiscountPercent } = require("../utils/discount");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const where = {};

    if (req.user.role === "client") {
      where.userId = req.user.id;
    }

    const orders = await Order.findAll({
      where,
      include: [
        { model: Product, as: "product" },
        { model: User, as: "user" },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const productId = Number(req.body.productId);
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(productId)) {
      return res.status(400).json({ message: "Неверный productId" });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: "Количество должно быть больше нуля" });
    }

    const order = await sequelize.transaction(async (transaction) => {
      const product = await Product.findByPk(productId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!product) {
        const error = new Error("Товар не найден");
        error.status = 404;
        throw error;
      }

      if (product.stock < quantity) {
        const error = new Error("Недостаточно товара на складе");
        error.status = 400;
        throw error;
      }

      const discountPercent = await getDiscountPercent(product.id, transaction);
      const finalPrice = Math.round(
        product.price * (1 - discountPercent / 100)
      );
      const totalPrice = finalPrice * quantity;

      await product.update(
        { stock: product.stock - quantity },
        { transaction }
      );

      return Order.create(
        {
          userId: req.user.id,
          productId: product.id,
          quantity,
          totalPrice,
          status: "new",
        },
        { transaction }
      );
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const { status } = req.body;

    if (!["new", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Неверный статус заказа" });
    }

    const order = await Order.findByPk(req.params.id, {
      include: [{ model: Product, as: "product" }],
    });

    if (!order) {
      return res.status(404).json({ message: "Заказ не найден" });
    }

    if (req.user.role === "client" && order.userId !== req.user.id) {
      return res.status(403).json({ message: "Нет доступа к этому заказу" });
    }

    if (status === "cancelled") {
      if (order.status === "cancelled") {
        return res.status(400).json({ message: "Заказ уже отменён" });
      }

      await sequelize.transaction(async (transaction) => {
        await order.update({ status }, { transaction });
        await order.product.update(
          { stock: order.product.stock + order.quantity },
          { transaction }
        );
      });
    } else {
      await order.update({ status });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Удалять заказы может только администратор" });
    }

    const order = await Order.findByPk(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Заказ не найден" });
    }

    await order.destroy();
    res.json({ message: "Заказ удалён" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
