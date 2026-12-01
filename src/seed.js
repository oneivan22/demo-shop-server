const { sequelize, Category, User, Product, Order } = require("./models");
const mockData = require("../data/mockData.json");

const data = mockData.variantA;

function dateInMonth(monthOffset, day) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + monthOffset, day, 12, 0, 0);
}

async function seed() {
  await sequelize.sync({ force: true });

  const categoryMap = new Map();
  for (const category of data.categories) {
    const created = await Category.create({ name: category.name });
    categoryMap.set(category.id, created.id);
  }

  const userMap = new Map();
  for (const user of data.users) {
    const created = await User.create({
      login: user.login,
      fullName: user.full_name,
      role: user.role_code,
    });
    userMap.set(user.id, created.id);
  }

  const productMap = new Map();
  for (const product of data.products) {
    const stock = product.variants.reduce(
      (sum, variant) => sum + variant.quantity,
      0
    );

    const created = await Product.create({
      name: product.name,
      description: product.description,
      price: product.base_price,
      stock,
      image: product.image || null,
      manufacturer: product.manufacturer_name,
      composition: product.composition,
      variants: product.variants,
      categoryId: categoryMap.get(product.category_id),
    });

    productMap.set(product.id, created.id);
  }

  // Даты заказов сдвигаем относительно текущего месяца,
  // чтобы скидка проверялась как в mockData.
  const orderDates = [dateInMonth(-1, 15), dateInMonth(-2, 12)];

  for (let index = 0; index < data.orders.length; index += 1) {
    const order = data.orders[index];

    for (const item of order.items) {
      await Order.create({
        userId: userMap.get(order.user_id),
        productId: productMap.get(item.product_id),
        quantity: item.quantity,
        totalPrice: item.unit_price * item.quantity,
        status: "new",
        createdAt: orderDates[index] || new Date(),
      });
    }
  }

  console.log("База заполнена");
  console.log(`Категорий: ${await Category.count()}`);
  console.log(`Пользователей: ${await User.count()}`);
  console.log(`Товаров: ${await Product.count()}`);
  console.log(`Заказов: ${await Order.count()}`);

  await sequelize.close();
}

seed().catch((error) => {
  console.error("Ошибка заполнения базы:", error);
  process.exit(1);
});
