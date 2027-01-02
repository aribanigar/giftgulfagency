/**
 * next/image loader: rewrites the width in our Cloudinary URLs (see photos.ts)
 * to the one the screen needs, never above the size photos.ts asked for.
 * Local files are returned as they are.
 */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  return src.replace(/(res\.cloudinary\.com\/.*?,w_)(\d+)/, (_, head: string, max: string) => `${head}${Math.min(width, Number(max))}`);
}
