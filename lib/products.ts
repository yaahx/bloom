import defaultProducts from "@/data/products.json";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { Product } from "@/types/product";

export const BASE_CATEGORIES = ["Shoes", "T-Shirts", "Hoodies", "Accessories"];
const CUSTOM_PRODUCTS_KEY = "bloom_custom_products";
const DELETED_PRODUCTS_KEY = "bloom_deleted_products";
const CUSTOM_CATEGORIES_KEY = "bloom_custom_categories";
export const PRODUCTS_UPDATED_EVENT = "bloom:products-updated";

interface DbProductRow {
  id: number;
  name: string;
  price: number;
  original_price: number | null;
  category: string;
  image: string;
  images: string[] | null;
  description: string;
  badge: string | null;
  rating: number | string | null;
  reviews_count: number | null;
  is_sold_out: boolean;
}

function mapDbRowToProduct(row: DbProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    originalPrice: row.original_price ?? undefined,
    category: row.category,
    image: row.image,
    images: row.images && row.images.length > 0 ? row.images : [row.image],
    description: row.description,
    badge: row.badge ?? undefined,
    rating: row.rating !== null ? Number(row.rating) : 5.0,
    reviewsCount: row.reviews_count ?? 0,
    isSoldOut: row.is_sold_out,
  };
}

export function notifyProductsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PRODUCTS_UPDATED_EVENT));
    window.dispatchEvent(new Event("storage"));
  }
}

// ─── LocalStorage fallback helpers ──────────────────────────────────────────

export function getCustomProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(CUSTOM_PRODUCTS_KEY);
    return stored ? (JSON.parse(stored) as Product[]) : [];
  } catch {
    return [];
  }
}

export function getDeletedProductIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(DELETED_PRODUCTS_KEY);
    return stored ? (JSON.parse(stored) as number[]) : [];
  } catch {
    return [];
  }
}

export function getStoredProducts(): Product[] {
  const defaults = defaultProducts as Product[];
  if (typeof window === "undefined") return defaults;

  const customList = getCustomProducts();
  const deletedSet = new Set(getDeletedProductIds());

  const customById = new Map<number, Product>();
  customList.forEach((p) => customById.set(p.id, p));

  const defaultIds = new Set(defaults.map((p) => p.id));

  const createdProducts = customList.filter(
    (p) => !defaultIds.has(p.id) && !deletedSet.has(p.id)
  );

  const mergedDefaults = defaults
    .filter((p) => !deletedSet.has(p.id))
    .map((p) => customById.get(p.id) ?? p);

  return [...createdProducts, ...mergedDefaults];
}

export function saveProductUpdate(updated: Product): void {
  if (typeof window === "undefined") return;
  const customList = getCustomProducts();
  const existingIndex = customList.findIndex((p) => p.id === updated.id);

  if (existingIndex >= 0) {
    customList[existingIndex] = updated;
  } else {
    customList.unshift(updated);
  }

  localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(customList));
  notifyProductsUpdated();
}

export function deleteStoredProduct(id: number): void {
  if (typeof window === "undefined") return;

  const customList = getCustomProducts().filter((p) => p.id !== id);
  localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(customList));

  const defaults = defaultProducts as Product[];
  if (defaults.some((p) => p.id === id)) {
    const deleted = new Set(getDeletedProductIds());
    deleted.add(id);
    localStorage.setItem(
      DELETED_PRODUCTS_KEY,
      JSON.stringify(Array.from(deleted))
    );
  }

  notifyProductsUpdated();
}

// ─── Supabase Storage Upload (via authenticated admin API) ──────────────────

function dataUrlToBlob(dataUrl: string): Blob | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mimeType = match[1] || "image/jpeg";
  const base64 = match[2];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function uploadProductImage(dataUrlOrUrl: string): Promise<string> {
  if (!dataUrlOrUrl.startsWith("data:") || !isSupabaseConfigured) {
    return dataUrlOrUrl;
  }

  try {
    let blob = dataUrlToBlob(dataUrlOrUrl);
    if (!blob) {
      const res = await fetch(dataUrlOrUrl);
      blob = await res.blob();
    }

    const formData = new FormData();
    const rawSubtype = blob.type.split("/")[1] || "jpg";
    const ext = rawSubtype === "jpeg" ? "jpg" : rawSubtype;
    formData.append("file", blob, `upload.${ext}`);

    const uploadRes = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    const data = await uploadRes.json().catch(() => ({}));
    if (!uploadRes.ok) {
      throw new Error(data?.error || "Could not upload product image.");
    }

    if (!data?.url) {
      throw new Error("Could not upload product image.");
    }

    return data.url as string;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : "Could not upload product image."
    );
  }
}

// ─── Supabase Products CRUD ─────────────────────────────────────────────────

export async function fetchProducts(): Promise<Product[]> {
  if (!supabase || !isSupabaseConfigured) {
    return getStoredProducts();
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return getStoredProducts();
  }

  return (data as DbProductRow[]).map(mapDbRowToProduct);
}

export async function fetchProductById(id: number): Promise<Product | null> {
  if (!Number.isFinite(id)) return null;

  if (!supabase || !isSupabaseConfigured) {
    return getStoredProducts().find((p) => p.id === id) ?? null;
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return getStoredProducts().find((p) => p.id === id) ?? null;
  }

  if (!data) return null;
  return mapDbRowToProduct(data as DbProductRow);
}

export async function createProductInDb(
  input: Omit<Product, "id">
): Promise<{ product: Product | null; error?: string }> {
  try {
    const uploadedImages = await Promise.all(
      (input.images && input.images.length > 0 ? input.images : [input.image]).map(
        (img) => uploadProductImage(img)
      )
    );

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        image: uploadedImages[0],
        images: uploadedImages,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.product) {
      return {
        product: null,
        error: data?.error || "Failed to save product to database.",
      };
    }

    const created = data.product as Product;
    if (!isSupabaseConfigured) {
      saveProductUpdate(created);
    } else {
      notifyProductsUpdated();
    }
    return { product: created };
  } catch (err) {
    return {
      product: null,
      error: err instanceof Error ? err.message : "Failed to save product.",
    };
  }
}

export async function updateProductInDb(
  updated: Product
): Promise<{ product: Product | null; error?: string }> {
  try {
    const uploadedImages = await Promise.all(
      (updated.images && updated.images.length > 0
        ? updated.images
        : [updated.image]
      ).map((img) => uploadProductImage(img))
    );

    const res = await fetch(`/api/admin/products/${encodeURIComponent(String(updated.id))}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...updated,
        image: uploadedImages[0],
        images: uploadedImages,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.product) {
      return {
        product: null,
        error: data?.error || "Failed to update product in database.",
      };
    }

    const mapped = data.product as Product;
    if (!isSupabaseConfigured) {
      saveProductUpdate(mapped);
    } else {
      notifyProductsUpdated();
    }
    return { product: mapped };
  } catch (err) {
    return {
      product: null,
      error: err instanceof Error ? err.message : "Failed to update product.",
    };
  }
}

export async function deleteProductInDb(
  id: number
): Promise<{ error?: string }> {
  try {
    const res = await fetch(`/api/admin/products/${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error || "Failed to delete product." };
    }

    if (!isSupabaseConfigured) {
      deleteStoredProduct(id);
    } else {
      notifyProductsUpdated();
    }
    return {};
  } catch {
    return { error: "Failed to delete product." };
  }
}

// ─── Supabase Categories ────────────────────────────────────────────────────

export function getLocalCategories(): string[] {
  if (typeof window === "undefined") return BASE_CATEGORIES;
  try {
    const storedCats = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!storedCats) return BASE_CATEGORIES;
    const custom: string[] = JSON.parse(storedCats);
    return Array.from(new Set([...BASE_CATEGORIES, ...custom]));
  } catch {
    return BASE_CATEGORIES;
  }
}

export async function fetchCategories(): Promise<string[]> {
  if (!supabase || !isSupabaseConfigured) {
    return getLocalCategories();
  }

  const { data, error } = await supabase
    .from("categories")
    .select("name")
    .order("name", { ascending: true });

  if (error || !data) {
    return getLocalCategories();
  }

  return Array.from(
    new Set((data as { name: string }[]).map((r) => r.name))
  );
}

export async function deleteCategoryInDb(
  name: string
): Promise<{ error?: string }> {
  const trimmed = name.trim();
  if (!trimmed) return {};

  try {
    const res = await fetch("/api/admin/categories", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error || "Failed to delete category." };
    }

    if (typeof window !== "undefined") {
      try {
        const storedCustom: string[] = JSON.parse(
          localStorage.getItem(CUSTOM_CATEGORIES_KEY) || "[]"
        );
        const filtered = storedCustom.filter(
          (c) => c.toLowerCase() !== trimmed.toLowerCase()
        );
        localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(filtered));
      } catch {
        // ignore
      }
    }

    notifyProductsUpdated();
    return {};
  } catch {
    return { error: "Failed to delete category." };
  }
}

export async function createCategoryInDb(
  name: string
): Promise<{ error?: string }> {
  const trimmed = name.trim();
  if (!trimmed) return {};

  try {
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error || "Failed to create category." };
    }

    if (typeof window !== "undefined") {
      try {
        const storedCustom: string[] = JSON.parse(
          localStorage.getItem(CUSTOM_CATEGORIES_KEY) || "[]"
        );
        if (!storedCustom.includes(trimmed)) {
          storedCustom.push(trimmed);
          localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(storedCustom));
        }
      } catch {
        // ignore
      }
    }

    notifyProductsUpdated();
    return {};
  } catch {
    return { error: "Failed to create category." };
  }
}
