const sequelize = require("../config/database");

async function addOrderStatuses() {
  try {
    console.log("Adding order status values to enum...");

    await sequelize.query(`
      DO $$
      BEGIN
        ALTER TYPE "enum_orders_status" ADD VALUE IF NOT EXISTS 'processing';
        ALTER TYPE "enum_orders_status" ADD VALUE IF NOT EXISTS 'delivery_pickup';
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);

    console.log("✓ Successfully added order status values");
    process.exit(0);
  } catch (error) {
    console.error("Error adding order status values:", error);
    process.exit(1);
  }
}

addOrderStatuses();
