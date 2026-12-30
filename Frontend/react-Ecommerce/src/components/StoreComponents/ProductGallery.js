import { useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';
import { photo } from '../../app/catalog';
import { useMediaQuery } from '../../app/useMediaQuery';
import Dialog from './Dialog';
import ProductPhoto from './ProductPhoto';

// Only the main photo loses its white background. The others can show packaging or text, so they stay
// whole, with the small copy that is already loaded behind them until the large one arrives.
function StagePhoto({ url, isMain, size, alt, style }) {
  if (isMain) return <ProductPhoto url={url} size={size} alt={alt} style={style} />;
  return <img data-product-photo src={photo(url, 1400)} alt={alt} className="is-scene" style={{ backgroundImage: `url("${photo(url, 144)}")`, ...style }} />;
}

export default function ProductGallery({ images, name }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(null); // pointer position in %, while hovering
  const [fullScreen, setFullScreen] = useState(false);
  const strip = useRef(null);
  const wide = useMediaQuery('(min-width: 1024px)');
  const many = images.length > 1;
  const alt = (i) => (many ? `${name}, photo ${i + 1} of ${images.length}` : name);

  const step = (change) => setIndex((i) => (i + change + images.length) % images.length);

  const trackPointer = (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    setZoom({ x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 });
  };

  const closeFullScreen = () => {
    setFullScreen(false);
    strip.current?.scrollTo({ left: index * strip.current.clientWidth });
  };

  if (images.length === 0) {
    return <div className="stage grid place-items-center font-semibold">No photo available</div>;
  }

  return (
    <div className="min-w-0">
      {/* Desktop: thumbnails beside the main photo */}
      {wide && <div className="flex gap-4">
        {many && (
          <ul className="flex w-[84px] shrink-0 flex-col gap-2.5">
            {images.map((image, i) => (
              <li key={image}>
                <button
                  type="button"
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === index}
                  onClick={() => setIndex(i)}
                  onMouseEnter={() => setIndex(i)}
                  className={`block aspect-square w-full overflow-hidden rounded-[3px] border-4 bg-white p-1 ${i === index ? 'border-tape' : 'border-white hover:border-brand'}`}
                >
                  <img src={photo(image, 144)} alt="" loading="lazy" className="h-full w-full object-contain" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          aria-label="Open full-screen photos"
          onClick={() => setFullScreen(true)}
          onPointerMove={trackPointer}
          onPointerLeave={() => setZoom(null)}
          className="stage min-w-0 flex-1 cursor-zoom-in"
        >
          <StagePhoto
            key={images[index]}
            url={images[index]}
            isMain={index === 0}
            size={1000}
            alt={alt(index)}
            style={zoom ? { transform: 'scale(2.2)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        </button>
      </div>}

      {/* Mobile: swipe through the photos */}
      {!wide && <div className="relative">
        <ul
          ref={strip}
          aria-label="Product photos"
          onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
          className="store-snap flex overflow-x-auto"
        >
          {images.map((image, i) => (
            <li key={image} className="w-full shrink-0 snap-center">
              <button type="button" aria-label={`Open photo ${i + 1} full screen`} onClick={() => setFullScreen(true)} className="stage w-full">
                <StagePhoto url={image} isMain={i === 0} size={700} alt={alt(i)} />
              </button>
            </li>
          ))}
        </ul>
        {many && (
          <span className="pointer-events-none absolute bottom-3 right-3 rounded-[3px] bg-white px-2.5 py-1 text-[15px] font-semibold">
            {index + 1} of {images.length}
          </span>
        )}
      </div>}

      <Dialog
        open={fullScreen}
        onClose={closeFullScreen}
        label={`Photos of ${name}`}
        className="store-fade h-dvh max-h-none w-screen max-w-none bg-white"
      >
        <div
          className="flex h-full flex-col"
          onKeyDown={(event) => {
            if (many && event.key === 'ArrowRight') step(1);
            if (many && event.key === 'ArrowLeft') step(-1);
          }}
        >
          <div className="flex items-center justify-between py-2 pl-5 pr-2">
            <span className="font-semibold">{index + 1} of {images.length}</span>
            <button type="button" autoFocus aria-label="Close photos" onClick={closeFullScreen} className="p-4 text-lg"><FaTimes /></button>
          </div>
          <div className="relative min-h-0 flex-1">
            <img key={images[index]} src={photo(images[index], 1600)} alt={alt(index)} className="store-fade h-full w-full object-contain p-4" />
            {many && (
              <>
                <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded bg-white/90 p-4 hover:text-brand"><FaChevronLeft /></button>
                <button type="button" aria-label="Next photo" onClick={() => step(1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-white/90 p-4 hover:text-brand"><FaChevronRight /></button>
              </>
            )}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
