import { PackageOpen } from "lucide-react";
import { useState } from "react";
import type { Product } from "./model";

const photos = new Map<string, string>([
  ["Honeycrisp Apples", "red-apples"],
  ["Country Sourdough", "sourdough-bread"],
  ["Wildflower Honey", "honey-jar"],
  ["Cold Brew Coffee", "cold-brew-coffee"],
  ["Canvas Market Tote", "canvas-tote-bag"],
  ["Alphonso Mangoes", "mangoes"],
  ["Mango Juice", "mango-juice"],
  ["Butter Croissants", "croissants"],
  ["Crunchy Peanut Butter", "peanut-butter"],
  ["Jasmine Green Tea", "green-tea"],
  ["Speckled Stoneware Mug", "pottery-mug"],
  ["Cherry Tomatoes", "cherry-tomatoes"],
  ["Dark Chocolate Cookies", "chocolate-chip-cookies"],
  ["Maple Almond Granola", "granola"],
  ["Sparkling Ginger Lime", "lime-drink"],
  ["Bamboo Serving Board", "cutting-board"],
]);

export function ProductPhoto({
  product,
  small = false,
}: {
  product: Product;
  small?: boolean;
}) {
  const photo = photos.get(product.productName ?? "");
  const [failed, setFailed] = useState<string>();
  const frame = small ? "size-20 shrink-0" : "aspect-[4/3] w-full";
  if (photo && photo !== failed)
    return (
      <img
        width={900}
        height={675}
        src={"/products/" + photo + ".webp"}
        alt=""
        loading="lazy"
        onError={() => setFailed(photo)}
        className={frame + " rounded-xl object-cover"}
      />
    );
  return (
    <div className={frame + " rounded-xl bg-amber-100 grid place-items-center"}>
      <PackageOpen aria-hidden size={44} strokeWidth={1.2} />
    </div>
  );
}
