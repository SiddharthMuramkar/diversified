import Link from 'next/link';
import { BRAND_NAME } from '@/lib/brand';
import { HOME_HREF } from '@/lib/site-nav';
import BrandMark from './brand-mark';

export default function BrandLink() {
  return (
    <Link className="brand" href={HOME_HREF}>
      <BrandMark />
      <span className="brand-wordmark">{BRAND_NAME}</span>
    </Link>
  );
}
