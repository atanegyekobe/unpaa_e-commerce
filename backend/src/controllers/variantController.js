const { Product, ProductVariant } = require("../models");

// Get all variants for a product
exports.getVariantsByProduct = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const variants = await ProductVariant.findAll({
      where: { ProductId: productId },
      order: [["createdAt", "ASC"]],
    });
    res.json({ variants });
  } catch (error) {
    next(error);
  }
};

// Get single variant
exports.getVariant = async (req, res, next) => {
  try {
    const { variantId } = req.params;
    const variant = await ProductVariant.findByPk(variantId, {
      include: [{ model: Product, attributes: ["id", "name", "price"] }],
    });

    if (!variant) {
      return res.status(404).json({ error: "Variant not found" });
    }

    res.json({ variant });
  } catch (error) {
    next(error);
  }
};

// Create variant
exports.createVariant = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { attributes, sku, price, stock, imageUrl } = req.body;

    // Validate product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Validate attributes
    if (!attributes || typeof attributes !== "object") {
      return res.status(400).json({ error: "Attributes must be a valid object" });
    }

    // Validate stock
    if (typeof stock !== "number" || stock < 0) {
      return res.status(400).json({ error: "Stock must be a non-negative number" });
    }

    const variant = await ProductVariant.create({
      ProductId: productId,
      attributes,
      sku: sku || null,
      price: price ? parseFloat(price) : null,
      stock: parseInt(stock) || 0,
      imageUrl: imageUrl || null,
    });

    res.status(201).json({ variant });
  } catch (error) {
    next(error);
  }
};

// Update variant
exports.updateVariant = async (req, res, next) => {
  try {
    const { variantId } = req.params;
    const { attributes, sku, price, stock, imageUrl, status } = req.body;

    const variant = await ProductVariant.findByPk(variantId);
    if (!variant) {
      return res.status(404).json({ error: "Variant not found" });
    }

    // Only allow updating specific fields
    if (attributes !== undefined) {
      if (typeof attributes !== "object") {
        return res.status(400).json({ error: "Attributes must be a valid object" });
      }
      variant.attributes = attributes;
    }

    if (sku !== undefined) variant.sku = sku;
    if (price !== undefined) variant.price = price ? parseFloat(price) : null;
    if (stock !== undefined) {
      if (typeof stock !== "number" || stock < 0) {
        return res.status(400).json({ error: "Stock must be a non-negative number" });
      }
      variant.stock = parseInt(stock);
    }
    if (imageUrl !== undefined) variant.imageUrl = imageUrl || null;
    if (status !== undefined && ["active", "inactive"].includes(status)) {
      variant.status = status;
    }

    await variant.save();
    res.json({ variant });
  } catch (error) {
    next(error);
  }
};

// Delete variant
exports.deleteVariant = async (req, res, next) => {
  try {
    const { variantId } = req.params;

    const variant = await ProductVariant.findByPk(variantId);
    if (!variant) {
      return res.status(404).json({ error: "Variant not found" });
    }

    await variant.destroy();
    res.json({ message: "Variant deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// Bulk update variant stock
exports.updateVariantStock = async (req, res, next) => {
  try {
    const { variantId } = req.params;
    const { operation, value } = req.body;

    if (!["add", "subtract", "set"].includes(operation)) {
      return res.status(400).json({ 
        error: "Operation must be 'add', 'subtract', or 'set'" 
      });
    }

    if (typeof value !== "number" || value < 0) {
      return res.status(400).json({ error: "Value must be a non-negative number" });
    }

    const variant = await ProductVariant.findByPk(variantId);
    if (!variant) {
      return res.status(404).json({ error: "Variant not found" });
    }

    let newStock = variant.stock;
    if (operation === "add") {
      newStock += value;
    } else if (operation === "subtract") {
      newStock = Math.max(0, newStock - value);
    } else if (operation === "set") {
      newStock = value;
    }

    variant.stock = newStock;
    await variant.save();

    res.json({ variant, message: `Variant stock updated to ${newStock}` });
  } catch (error) {
    next(error);
  }
};

// Get variant with stock info (for storefront)
exports.getVariantBySkuOrAttributes = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { sku, attributes } = req.query;

    let variant;
    if (sku) {
      variant = await ProductVariant.findOne({
        where: { ProductId: productId, sku },
        include: [{ model: Product }],
      });
    } else if (attributes) {
      // Parse JSON attributes from query string
      const parsedAttrs = JSON.parse(decodeURIComponent(attributes));
      variant = await ProductVariant.findOne({
        where: {
          ProductId: productId,
          attributes: sequelize.where(
            sequelize.literal("attributes"),
            "??",
            JSON.stringify(parsedAttrs)
          ),
        },
        include: [{ model: Product }],
      });
    }

    if (!variant) {
      return res.status(404).json({ error: "Variant not found" });
    }

    res.json({ variant });
  } catch (error) {
    next(error);
  }
};
