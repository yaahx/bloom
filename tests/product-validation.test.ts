import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapDbRowToProduct,
  validateProductInput,
  type DbProductRow,
} from "../lib/product-validation.ts";

describe("validateProductInput", () => {
  it("accepts valid product input, sanitizes text, and rounds prices", () => {
    const result = validateProductInput({
      name: "  Heavyweight Hoodie  ",
      category: "  Hoodies ",
      price: 2499.6,
      originalPrice: 3200.4,
      description: "  Warm cotton fleece  ",
      badge: " New ",
      images: [
        " https://images.unsplash.com/photo-1 ",
        "/images/hoodie.jpg",
      ],
      isSoldOut: false,
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.deepEqual(result.data, {
      name: "Heavyweight Hoodie",
      category: "Hoodies",
      price: 2500,
      originalPrice: 3200,
      description: "Warm cotton fleece",
      badge: "New",
      image: "https://images.unsplash.com/photo-1",
      images: [
        "https://images.unsplash.com/photo-1",
        "/images/hoodie.jpg",
      ],
      isSoldOut: false,
    });
  });

  it("rejects missing or whitespace-only required fields and invalid prices", () => {
    const base = {
      name: "Classic Tee",
      category: "T-Shirts",
      price: 1500,
      images: ["https://images.unsplash.com/photo-1"],
    };

    assert.equal(validateProductInput(null).ok, false);
    assert.equal(validateProductInput({ ...base, name: "   " }).ok, false);
    assert.equal(validateProductInput({ ...base, category: "  " }).ok, false);
    assert.equal(validateProductInput({ ...base, price: 0 }).ok, false);
    assert.equal(validateProductInput({ ...base, price: -100 }).ok, false);
    assert.equal(validateProductInput({ ...base, price: Infinity }).ok, false);
    assert.equal(validateProductInput({ ...base, price: 10_000_001 }).ok, false);
    assert.equal(
      validateProductInput({ ...base, originalPrice: "not-a-number" }).ok,
      false
    );
    assert.equal(
      validateProductInput({ ...base, originalPrice: -10 }).ok,
      false
    );
    assert.equal(
      validateProductInput({ ...base, originalPrice: 10_000_001 }).ok,
      false
    );
  });

  it("rejects unsafe image URLs and requires at least one valid image", () => {
    const base = {
      name: "Classic Tee",
      category: "T-Shirts",
      price: 1500,
    };

    assert.equal(
      validateProductInput({
        ...base,
        images: [
          "javascript:alert(1)",
          "http://insecure.example.com/a.jpg",
          "data:image/svg+xml,<svg onload=alert(1)>",
          "/images/../../etc/passwd",
        ],
      }).ok,
      false
    );
  });

  it("rejects base64 raster data URLs by default, but allows them in local fallback mode", () => {
    const payload = {
      name: "Local Sneaker",
      category: "Shoes",
      price: 4500,
      images: ["data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/"],
    };

    const strictResult = validateProductInput(payload);
    assert.equal(strictResult.ok, false);

    const fallbackResult = validateProductInput(payload, {
      allowRasterDataUrls: true,
    });
    assert.equal(fallbackResult.ok, true);
    if (fallbackResult.ok) {
      assert.equal(
        fallbackResult.data.image,
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/"
      );
    }

    // SVG data URLs must remain blocked even in local fallback mode
    const svgResult = validateProductInput(
      {
        ...payload,
        images: ["data:image/svg+xml,<svg onload=alert(1)>"],
      },
      { allowRasterDataUrls: true }
    );
    assert.equal(svgResult.ok, false);
  });
});

describe("mapDbRowToProduct", () => {
  it("maps snake_case DB rows to Product with sensible defaults", () => {
    const row: DbProductRow = {
      id: 42,
      name: "Denim Jacket",
      price: 5500,
      original_price: null,
      category: "Hoodies",
      image: "https://images.unsplash.com/jacket.jpg",
      images: null,
      description: "Selvedge denim",
      badge: null,
      rating: null,
      reviews_count: null,
      is_sold_out: false,
    };

    assert.deepEqual(mapDbRowToProduct(row), {
      id: 42,
      name: "Denim Jacket",
      price: 5500,
      originalPrice: undefined,
      category: "Hoodies",
      image: "https://images.unsplash.com/jacket.jpg",
      images: ["https://images.unsplash.com/jacket.jpg"],
      description: "Selvedge denim",
      badge: undefined,
      rating: 5.0,
      reviewsCount: 0,
      isSoldOut: false,
    });
  });

  it("preserves optional fields when present", () => {
    const row: DbProductRow = {
      id: 7,
      name: "Canvas Tote",
      price: 1200,
      original_price: 1800,
      category: "Accessories",
      image: "/images/tote-1.jpg",
      images: ["/images/tote-1.jpg", "/images/tote-2.jpg"],
      description: "Heavy canvas",
      badge: "Sale",
      rating: "4.8",
      reviews_count: 19,
      is_sold_out: true,
    };

    assert.deepEqual(mapDbRowToProduct(row), {
      id: 7,
      name: "Canvas Tote",
      price: 1200,
      originalPrice: 1800,
      category: "Accessories",
      image: "/images/tote-1.jpg",
      images: ["/images/tote-1.jpg", "/images/tote-2.jpg"],
      description: "Heavy canvas",
      badge: "Sale",
      rating: 4.8,
      reviewsCount: 19,
      isSoldOut: true,
    });
  });
});
