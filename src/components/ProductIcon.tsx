import {
  IconBeach,
  IconBeer,
  IconBottle,
  IconBowlSpoon,
  IconBread,
  IconBurger,
  IconCheese,
  IconCookie,
  IconDiamond,
  IconDroplet,
  IconGlass,
  IconGlassCocktail,
  IconGlassFull,
  IconHanger,
  IconIceCream2,
  IconMagnet,
  IconMeat,
  IconNut,
  IconShirt,
  IconShoe,
  IconShoppingBag,
  IconSpray,
  IconSunHigh,
  IconSunglasses,
  IconToolsKitchen2,
  IconWheat,
  type Icon,
} from '@tabler/icons-react';
import { cn } from '../lib/cn';

/** Ícone de cada produto do catálogo, no mesmo traço do resto do app (no lugar dos emojis). */
const ICONS: Record<string, Icon> = {
  coco: IconGlassFull,
  caipirinha: IconGlassCocktail,
  queijo: IconCheese,
  canga: IconHanger,
  milho: IconWheat,
  acai: IconBowlSpoon,
  cerveja: IconBeer,
  picole: IconIceCream2,
  biscoito: IconCookie,
  pulseira: IconDiamond,
  oculos: IconSunglasses,
  chapeu: IconSunHigh,
  protetor: IconSpray,
  cadeira: IconBeach,
  chinelo: IconShoe,
  agua: IconDroplet,
  refrigerante: IconBottle,
  caldo: IconGlass,
  pastel: IconToolsKitchen2,
  tapioca: IconBread,
  acaraje: IconBurger,
  espetinho: IconMeat,
  castanha: IconNut,
  ima: IconMagnet,
  camiseta: IconShirt,
};

/** Item fora do catálogo (veio da foto ou foi digitado): sacola de compras. */
export function ProductIcon({ productId, className }: { productId?: string | null; className?: string }) {
  const Glyph = (productId && ICONS[productId]) || IconShoppingBag;
  return <Glyph aria-hidden className={cn('h-6 w-6 shrink-0 text-petrol', className)} />;
}
