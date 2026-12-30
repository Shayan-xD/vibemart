import { useCutouts } from '../../app/cutout';

// A product photo without its white background. Photos that show a scene fill the space instead.
export default function ProductPhoto({ url, size, alt = '', style }) {
  const cut = useCutouts([url], size)?.[url];
  if (!cut) return null;
  if (!cut.src) return <span className="font-semibold">No photo</span>;
  return <img data-product-photo src={cut.src} alt={alt} style={style} className={cut.framed ? 'is-scene' : 'is-cut'} />;
}
