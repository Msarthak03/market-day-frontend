import { z } from "zod";
export const product = z.object({
  productId: z.number(),
  productName: z.string().nullish(),
  image: z.string().nullish(),
  description: z.string().nullish(),
  quantity: z.number().nullish(),
  discount: z.number(),
  price: z.number(),
  specialPrice: z.number(),
});
export type Product = z.infer<typeof product>;
export const amount = (v: number) =>
  v.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const segment = (s: string) => encodeURIComponent(s);
export function listing(
  page: number,
  keyword: string,
  category: string,
  sort: string,
  order: string,
) {
  const path = keyword
    ? "/public/products/keyword/" + segment(keyword)
    : category
      ? "/public/categories/" + category + "/products"
      : "/public/products";
  return {
    path,
    params: {
      pageNumber: category && !keyword ? page - 1 : page,
      pageSize: 12,
      sortBy: sort,
      sortOrder: order,
    },
  };
}
