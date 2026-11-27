import Category from "../models/Category.js";
import { asyncHandler, ApiError } from "../utils/helpers.js";

// GET /api/services - list active categories (public)
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, categories });
});

// GET /api/services/:slug - single category
export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug });
  if (!category) throw new ApiError(404, "Category not found");
  res.json({ success: true, category });
});
