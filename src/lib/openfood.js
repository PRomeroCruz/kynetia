/* Producto de Open Food Facts → alimento de Kynetia (valores por 100 g o 100 ml) */
const num = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 10) / 10 : null);

export function offToFood(product, code) {
  if (!product) return null;
  const nut = product.nutriments || {};
  const kcal = num(nut['energy-kcal_100g']) ?? (num(nut.energy_100g) != null ? Math.round(num(nut.energy_100g) / 4.184) : null);
  if (kcal == null) return null;
  const name = String(product.product_name_es || product.product_name || '').trim() || `Producto ${code}`;
  const brand = String(product.brands || '').split(',')[0].trim();
  const liquid = /\bml\b|\bcl\b|\bl\b/i.test(String(product.quantity || '')) || /bebida|zumo|leche|refresco/i.test(name);
  const serving = num(product.serving_quantity);
  return {
    n: `${name}${brand && !name.toLowerCase().includes(brand.toLowerCase()) ? ` (${brand})` : ''}${liquid ? ' (ml)' : ''}`.slice(0, 70),
    k: Math.round(kcal),
    p: num(nut.proteins_100g) ?? 0,
    c: num(nut.carbohydrates_100g) ?? 0,
    f: num(nut.fat_100g) ?? 0,
    g: serving && serving > 0 && serving < 2000 ? serving : 100,
    ean: code
  };
}
