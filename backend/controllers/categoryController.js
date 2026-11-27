import Category from "../models/Category.js";
import { classifyService } from "../utils/assistant.js";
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

// POST /api/services/classify - suggest a category for a problem description
export const classifyProblem = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !String(text).trim()) {
    throw new ApiError(400, "Please describe your problem");
  }

  const result = classifyService(String(text).slice(0, 500));
  if (!result) {
    return res.json({ success: true, suggestion: null });
  }

  const category = await Category.findOne({ slug: result.categorySlug, isActive: true });
  if (!category) return res.json({ success: true, suggestion: null });

  res.json({
    success: true,
    suggestion: {
      categoryId: category._id,
      slug: category.slug,
      name: category.name,
      icon: category.icon,
      matched: result.matched,
      confidence: result.confidence,
    },
  });
});
