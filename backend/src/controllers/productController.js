const { Category, Product, ProductVariant } = require("../models");

const slugify = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

const list = async (req, res, next) => {
  try {
    const products = await Product.findAll({
      include: [
        { model: Category },
        { model: ProductVariant, attributes: ["id", "attributes", "price", "stock"] },
      ],
      order: [["createdAt", "DESC"]],
    });
    return res.json({ products });
  } catch (error) {
    return next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: Category },
        { model: ProductVariant, order: [["createdAt", "ASC"]] },
      ],
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { name, description, price, cost, sku, stock, status, categoryId } = req.body;
    if (!name || !price || !categoryId) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    // Validation: Price and cost
    const warnings = [];
    const priceDec = parseFloat(price);
    const costDec = cost ? parseFloat(cost) : null;

    if (costDec && priceDec < costDec) {
      warnings.push("Price is less than cost - this product will lose money.");
    }

    // Validation: SKU uniqueness
    if (sku) {
      const existingSku = await Product.findOne({ where: { sku } });
      if (existingSku) {
        return res.status(400).json({ message: "SKU already exists for another product." });
      }
    }

    // Validation: Description
    if (!description || description.trim().length === 0) {
      warnings.push("Missing product description - consider adding one for better SEO and customer engagement.");
    }

    const category = await Category.findByPk(categoryId);
    if (!category) {
      return res.status(400).json({ message: "Invalid category." });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const slug = slugify(name);

    // Validate slug (should be non-empty and unique)
    if (!slug || slug.length === 0) {
      return res.status(400).json({ message: "Invalid product name - cannot generate slug." });
    }

    const existingSlug = await Product.findOne({ where: { slug } });
    if (existingSlug) {
      return res.status(400).json({ message: "A product with this name already exists." });
    }

    const product = await Product.create({
      name,
      slug,
      description,
      price,
      cost: costDec,
      sku,
      stock: stock ?? 0,
      status: status ?? "active",
      imageUrl,
      CategoryId: categoryId,
    });

    return res.status(201).json({ product, warnings: warnings.length > 0 ? warnings : null });
  } catch (error) {
    return next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const warnings = [];
    const updates = {};

    // Handle name and slug
    if (req.body.name && req.body.name !== product.name) {
      updates.name = req.body.name;
      const newSlug = slugify(req.body.name);
      
      if (!newSlug || newSlug.length === 0) {
        return res.status(400).json({ message: "Invalid product name - cannot generate slug." });
      }

      const existingSlug = await Product.findOne({ 
        where: { slug: newSlug, id: { [require("sequelize").Op.ne]: product.id } } 
      });
      if (existingSlug) {
        return res.status(400).json({ message: "A product with this name already exists." });
      }
      updates.slug = newSlug;
    }

    // Handle price and cost
    if (req.body.price !== undefined || req.body.cost !== undefined) {
      const newPrice = req.body.price !== undefined ? parseFloat(req.body.price) : parseFloat(product.price);
      const newCost = req.body.cost !== undefined ? (req.body.cost ? parseFloat(req.body.cost) : null) : (product.cost ? parseFloat(product.cost) : null);

      if (newCost && newPrice < newCost) {
        warnings.push("Price is less than cost - this product will lose money.");
      }

      if (req.body.price !== undefined) updates.price = newPrice;
      if (req.body.cost !== undefined) updates.cost = newCost;
    }

    // Handle SKU
    if (req.body.sku !== undefined) {
      if (req.body.sku && req.body.sku !== product.sku) {
        const existingSku = await Product.findOne({ 
          where: { sku: req.body.sku, id: { [require("sequelize").Op.ne]: product.id } } 
        });
        if (existingSku) {
          return res.status(400).json({ message: "SKU already exists for another product." });
        }
      }
      updates.sku = req.body.sku || null;
    }

    // Handle description
    if (req.body.description !== undefined) {
      updates.description = req.body.description;
      if (!req.body.description || req.body.description.trim().length === 0) {
        warnings.push("Missing product description - consider adding one for better SEO and customer engagement.");
      }
    } else if (!product.description || product.description.trim().length === 0) {
      warnings.push("Missing product description - consider adding one for better SEO and customer engagement.");
    }

    // Handle other fields
    if (req.body.stock !== undefined) updates.stock = req.body.stock;
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.categoryId !== undefined) updates.CategoryId = req.body.categoryId;

    // Handle image
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : product.imageUrl;
    updates.imageUrl = imageUrl;

    await product.update(updates);

    return res.json({ product, warnings: warnings.length > 0 ? warnings : null });
  } catch (error) {
    return next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    await product.destroy();
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
};

// Bulk operations
const bulkUpdatePrice = async (req, res, next) => {
  try {
    const { productIds, operation, value } = req.body;
    
    if (!productIds?.length || !operation || value === undefined) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const products = await Product.findAll({ where: { id: productIds } });
    
    for (const product of products) {
      let newPrice;
      const previousPrice = parseFloat(product.price);
      if (operation === "increase") {
        newPrice = previousPrice * (1 + value / 100);
      } else if (operation === "decrease") {
        newPrice = previousPrice * (1 - value / 100);
      } else if (operation === "set") {
        newPrice = value;
      }
      await product.update({ 
        price: newPrice,
        compareAtPrice: previousPrice,
      });
    }

    return res.json({ updated: products.length });
  } catch (error) {
    return next(error);
  }
};

const bulkUpdateCategory = async (req, res, next) => {
  try {
    const { productIds, categoryId } = req.body;
    
    if (!productIds?.length || !categoryId) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const category = await Category.findByPk(categoryId);
    if (!category) {
      return res.status(400).json({ message: "Invalid category." });
    }

    const updated = await Product.update(
      { CategoryId: categoryId },
      { where: { id: productIds } }
    );

    return res.json({ updated: updated[0] });
  } catch (error) {
    return next(error);
  }
};

const bulkUpdateStock = async (req, res, next) => {
  try {
    const { productIds, operation, value } = req.body;
    
    if (!productIds?.length || !operation || value === undefined) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const products = await Product.findAll({ where: { id: productIds } });
    
    for (const product of products) {
      let newStock;
      if (operation === "add") {
        newStock = product.stock + value;
      } else if (operation === "subtract") {
        newStock = Math.max(0, product.stock - value);
      } else if (operation === "set") {
        newStock = value;
      }
      await product.update({ stock: newStock });
    }

    return res.json({ updated: products.length });
  } catch (error) {
    return next(error);
  }
};

const bulkUpdateStatus = async (req, res, next) => {
  try {
    const { productIds, status: newStatus } = req.body;
    
    if (!productIds?.length || !newStatus) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const updated = await Product.update(
      { status: newStatus },
      { where: { id: productIds } }
    );

    return res.json({ updated: updated[0] });
  } catch (error) {
    return next(error);
  }
};

const bulkDelete = async (req, res, next) => {
  try {
    const { productIds } = req.body;
    
    if (!productIds?.length) {
      return res.status(400).json({ message: "No products selected." });
    }

    const deleted = await Product.destroy({
      where: { id: productIds },
    });

    return res.json({ deleted });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  bulkUpdatePrice,
  bulkUpdateCategory,
  bulkUpdateStock,
  bulkUpdateStatus,
  bulkDelete,
};
