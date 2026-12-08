import Image from 'next/image';

export function ProjectImage({ src, alt, sizes, className = 'object-cover' }: {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
}) {
  if (!src) return null;
  const url = URL.parse(src);
  if (!url || url.protocol !== 'https:' || url.username || url.password) return null;
  return <Image src={url.href} alt={alt} fill sizes={sizes} className={className}
    unoptimized={url.hostname !== 'images.unsplash.com'} referrerPolicy="no-referrer" />;
}
