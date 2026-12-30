// The photo and crop that stand for each category
export const CATEGORY_PHOTOS = {
  Clothing: ['hoodie', '50% 25%'],
  Electronics: ['electronics', '45% 50%'],
  Gaming: ['gaming', '66% 50%'],
  Home: ['living-room', '30% 50%'],
  Sports: ['boxing', '50% 20%'],
};

// A photo from public/home. `at` is the part of the photo that stays in view when it is cropped.
export default function Photo({ name, at, className, eager }) {
  return (
    <img
      src={`/home/${name}.webp`}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      style={at ? { objectPosition: at } : undefined}
    />
  );
}
