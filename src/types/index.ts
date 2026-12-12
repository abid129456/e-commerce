export type Category = { id: string; name: string; slug: string; imageUrl: string };
export type Product = { id: string; name: string; slug: string; description: string; price: number; compareAtPrice?: number; imageUrl: string; category: Category; rating?: number; reviewCount?: number };
