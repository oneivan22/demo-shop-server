const { Op } = require("sequelize");
const { Order } = require("../models");

function getPreviousMonthRange(today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const end = new Date(today.getFullYear(), today.getMonth(), 1);
  return { start, end };
}

async function getDiscountPercent(productId, transaction) {
  const { start, end } = getPreviousMonthRange();

  const count = await Order.count({
    where: {
      productId,
      status: { [Op.ne]: "cancelled" },
      createdAt: {
        [Op.gte]: start,
        [Op.lt]: end,
      },
    },
    transaction,
  });

  return count > 0 ? 0 : 25;
}

function withDiscount(product, discountPercent) {
  const data = product.toJSON();
  const finalPrice = Math.round(data.price * (1 - discountPercent / 100));

  return {
    ...data,
    discountPercent,
    finalPrice,
  };
}

module.exports = {
  getPreviousMonthRange,
  getDiscountPercent,
  withDiscount,
};
